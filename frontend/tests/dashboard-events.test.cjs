/* eslint-disable @typescript-eslint/no-require-imports -- Node loads the feature's TypeScript modules. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const test = require("node:test");
const ts = require("typescript");
const { JSDOM } = require("jsdom");

const previousTimezone = process.env.TZ;
process.env.TZ = "Asia/Dhaka";
test.after(() => {
  if (previousTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = previousTimezone;
});

for (const extension of [".ts", ".tsx"]) require.extensions[extension] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
  }, fileName: filename });
  module._compile(compiled.outputText, filename);
};

const dom = new JSDOM("<!doctype html><html><body><div id='root'></div></body></html>", { url: "http://localhost/" });
for (const name of ["window", "document", "navigator", "HTMLElement", "Event", "MouseEvent", "MutationObserver"]) {
  Object.defineProperty(global, name, { configurable: true, value: dom.window[name] });
}
global.IS_REACT_ACT_ENVIRONMENT = true;
const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const { renderToStaticMarkup } = require("react-dom/server");

let fetchEvents = () => Promise.resolve({ status: "ready", events: [], source: "CLIST", updated_at: "2026-11-14T00:00:00Z", next_page: null });
let currentUser = { id: 1, username: "viewer", full_name: "Contest Viewer", avatar: null };
let redirectPath = null;
const mockRouter = { replace: (path) => { redirectPath = path; } };
const originalResolve = Module._resolveFilename;
const originalLoad = Module._load;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request.startsWith("@/")) request = path.join(__dirname, "../src", request.slice(2));
  return originalResolve.call(this, request, parent, ...rest);
};
Module._load = function (request, parent, ...rest) {
  if (request === "next/image") return { default: ({ src, alt }) => React.createElement("img", { src, alt }) };
  if (request === "next/link") return {
    default: ({ href, children, onNavigate, onClick, ...props }) => React.createElement("a", {
      href,
      ...props,
      onClick(event) {
        onClick?.(event);
        if (onNavigate && !event.defaultPrevented) {
          event.preventDefault();
          onNavigate();
        }
      },
    }, children),
  };
  if (request === "next/navigation") return { useRouter: () => mockRouter };
  if (request === "@/hooks/use-auth") return { useAuth: () => ({ user: currentUser, isLoading: false }) };
  if (request === "../api" && ["clist-events-card.tsx", "contests-page-content.tsx"].some((name) => parent?.filename.endsWith(name))) return { getDashboardEvents: (page) => fetchEvents(page) };
  return originalLoad.call(this, request, parent, ...rest);
};

const { RightWidgetsPanel } = require("../src/features/dashboard/components/right-widgets-panel.tsx");
const { ContestsPageContent } = require("../src/features/dashboard/components/contests-page-content.tsx");
const { DashboardSidebar } = require("../src/components/layout/dashboard-sidebar.tsx");
const { DashboardMobileNav } = require("../src/components/layout/dashboard-mobile-nav.tsx");
const contestAgenda = '[aria-labelledby="contest-agenda-heading"]';

async function mount() {
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  await act(async () => root.render(React.createElement(RightWidgetsPanel)));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
  return root;
}

test("right sidebar shows a full-width contest list and streak without the bottom image", async () => {
  fetchEvents = () => Promise.resolve({ status: "ready", source: "CLIST", updated_at: "2026-11-14T00:00:00Z", next_page: null, events: [
    { id: 4, title: "Weekend Challenge", platform: "example.org", start: "2026-11-15T10:00:00Z", end: "2026-11-15T12:00:00Z", url: "https://example.org/contest", ongoing: false },
  ] });
  const root = await mount();
  assert.match(document.body.textContent, /Live and upcoming contests/);
  assert.match(document.body.textContent, /Weekend Challenge/);
  assert.match(document.body.textContent, /Streak summary/);
  const streakSummary = document.querySelector('section[aria-labelledby="streak-summary-heading"]');
  assert.equal(streakSummary.querySelector("figcaption").textContent, "12-week activity calendar");
  assert.match(streakSummary.querySelector("figure").textContent, /Daily activity data is unavailable/);
  assert.deepEqual([...streakSummary.querySelectorAll("dt")].map((label) => label.textContent), ["Current streak", "Longest streak"]);
  assert.deepEqual([...streakSummary.querySelectorAll("dd .sr-only")].map((value) => value.textContent), ["Unavailable", "Unavailable"]);
  assert.ok(streakSummary.querySelector('a[href="/competitive-programming"]'));
  assert.doesNotMatch(document.body.textContent, /Profile Completion|Next Steps/);
  assert.equal(document.querySelector("a[href='https://example.org/contest']").getAttribute("rel"), "noopener noreferrer");
  assert.ok(document.querySelector("a[href='/contests']"));
  assert.equal(document.querySelector("a[href='https://clist.by/']"), null);
  assert.ok(document.querySelector("section[aria-labelledby='sidebar-contests-heading']"));
  assert.equal(document.querySelector("img[src='/images/stalker_right_bg.png']"), null);
  await act(async () => root.unmount());
});

test("streak calendar distinguishes submissions, inactive days, and incomplete coverage", () => {
  const asOf = "2026-11-12";
  const seenCounts = { "2026-11-10": 0, "2026-11-11": 2, "2026-11-12": 1 };
  const days = Array.from({ length: 84 }, (_, day) => {
    const date = new Date(Date.UTC(2026, 7, 24 + day)).toISOString().slice(0, 10);
    return { date, count: date > asOf ? null : seenCounts[date] ?? 0 };
  });
  const streak = {
    timezone: "UTC",
    as_of: asOf,
    status: "ready",
    sources: ["codeforces", "atcoder"],
    days,
    current_streak: 2,
    longest_streak: 7,
  };
  const renderStreak = (data) => JSDOM.fragment(renderToStaticMarkup(React.createElement(RightWidgetsPanel, { streak: data })))
    .querySelector('section[aria-labelledby="streak-summary-heading"]');
  const calendar = renderStreak(streak);
  assert.equal(calendar.querySelectorAll("time").length, 84);
  assert.match(calendar.textContent, /Codeforces, AtCoder · UTC/);
  assert.match(calendar.querySelector('time[datetime="2026-11-10"]').title, /0 recorded accepted submissions/);
  assert.match(calendar.querySelector('time[datetime="2026-11-11"]').title, /2 recorded accepted submissions/);
  assert.match(calendar.querySelector('time[datetime="2026-11-12"]').title, /1 recorded accepted submission$/);
  assert.match(calendar.querySelector('time[datetime="2026-11-13"]').title, /future date/);
  assert.deepEqual([...calendar.querySelectorAll("dd")].map((value) => value.textContent), ["2 days", "7 days"]);

  const partial = renderStreak({
    ...streak,
    status: "partial",
    sources: [...streak.sources, "leetcode"],
    days: days.map((day) => day.date === "2026-11-09" ? { ...day, count: null } : day),
  });
  assert.match(partial.textContent, /Codeforces, AtCoder, LeetCode · UTC/);
  assert.match(partial.querySelector('time[datetime="2026-11-09"]').title, /activity unavailable/);
  assert.match(partial.textContent, /Submission history is incomplete/);
  assert.equal(partial.querySelector("dd .sr-only").textContent, "At least ");
  assert.ok(partial.querySelector('a[href="/platforms"]'));

  const unavailable = renderStreak({
    ...streak,
    status: "unavailable",
    sources: [],
    days: days.map(({ date }) => ({ date, count: null })),
    current_streak: null,
    longest_streak: null,
  });
  assert.match(unavailable.textContent, /Daily activity data is unavailable/);
  assert.match(unavailable.textContent, /Codeforces, AtCoder, or LeetCode/);
  assert.doesNotMatch(unavailable.textContent, /Fewer/);
  assert.ok(unavailable.querySelector('a[href="/platforms"]'));
});

test("CLIST failure offers retry without hiding the streak section", async () => {
  fetchEvents = () => Promise.reject(new Error("provider offline"));
  const root = await mount();
  assert.match(document.body.textContent, /Contests are unavailable right now/);
  assert.match(document.body.textContent, /Streak summary/);
  fetchEvents = () => Promise.resolve({ status: "ready", source: "CLIST", updated_at: "2026-11-14T00:00:00Z", next_page: null, events: [] });
  const retry = [...document.querySelectorAll("button")].find((button) => button.textContent === "Try again");
  assert.ok(retry);
  await act(async () => retry.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
  assert.match(document.body.textContent, /No upcoming contests found/);
  await act(async () => root.unmount());
});

test("sidebar removes Activity and Goals and opens the local contest page", () => {
  const markup = renderToStaticMarkup(React.createElement(DashboardSidebar, { activeItem: "contests" }));
  const activeLink = JSDOM.fragment(markup).querySelector('a[aria-current="page"]');
  assert.equal(activeLink?.getAttribute("href"), "/contests");
  assert.doesNotMatch(markup, />Activity<|>Goals</);
});

test("mobile navigation keeps the drawer open while using the account disclosure", async () => {
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  await act(async () => root.render(React.createElement(DashboardMobileNav)));

  const opener = document.querySelector('button[aria-label="Open menu"]');
  await act(async () => opener.click());
  const drawer = document.querySelector('[role="dialog"]');
  const account = drawer.querySelector("button[aria-expanded]");
  await act(async () => account.click());
  assert.equal(account.getAttribute("aria-expanded"), "true");
  const logout = document.getElementById(account.getAttribute("aria-controls")).querySelector("button");
  logout.focus();
  await act(async () => logout.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
  assert.equal(document.activeElement, account);
  assert.equal(account.getAttribute("aria-expanded"), "false");
  assert.equal(document.querySelector('[role="dialog"]'), drawer);

  await act(async () => drawer.querySelector('a[href="/contests"]').click());
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(document.activeElement, opener);
  await act(async () => root.unmount());
});

test("contest page loads more CLIST results without leaving STALKER", async () => {
  const requestedPages = [];
  const event = (id) => ({ id, title: `Contest ${id}`, platform: "example.org", start: new Date(Date.now() + 3600_000).toISOString(), end: new Date(Date.now() + 7200_000).toISOString(), url: `https://example.org/${id}`, ongoing: false });
  fetchEvents = (page) => {
    requestedPages.push(page);
    return Promise.resolve({ status: "ready", source: "CLIST", updated_at: "2026-11-14T00:00:00Z", events: [event(page)], next_page: page === 1 ? 2 : null });
  };
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  await act(async () => root.render(React.createElement(ContestsPageContent)));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
  assert.deepEqual(requestedPages, [1]);
  assert.match(document.querySelector(`${contestAgenda} article`).textContent, /Contest 1/);
  assert.ok(document.querySelector(`${contestAgenda} article time[datetime]`));
  const loadMore = [...document.querySelectorAll("button")].find((button) => button.textContent.includes("Load more contests"));
  assert.ok(loadMore);
  await act(async () => loadMore.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
  assert.deepEqual(requestedPages, [1, 2]);
  assert.match(document.body.textContent, /Contest 1/);
  assert.match(document.body.textContent, /Contest 2/);
  assert.equal([...document.querySelectorAll("button")].some((button) => button.textContent.includes("Load more contests")), false);
  assert.equal(document.querySelector("a[href='https://example.org/2']").getAttribute("rel"), "noopener noreferrer");
  await act(async () => root.unmount());
});

test("the agenda sorts live events and groups upcoming events by local day across pages", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2026-12-10T08:00:00Z"));

  const entry = (id, title, start, end) => ({
    id,
    title,
    platform: "codeforces.com",
    start,
    end,
    url: `https://codeforces.com/contest/${id}`,
    ongoing: Date.parse(start) <= Date.now(),
  });
  const olderLive = entry(1, "Multi-day round", "2026-12-08T22:00:00Z", "2026-12-10T20:00:00Z");
  const endingSoon = entry(2, "Sprint finals", "2026-12-10T07:30:00Z", "2026-12-10T09:00:00Z");
  const beforeMidnight = entry(3, "Late round", "2026-12-10T17:59:00Z", "2026-12-10T19:59:00Z");
  const atMidnight = entry(4, "Midnight round", "2026-12-10T18:00:00Z", "2026-12-10T20:00:00Z");
  const afterMidnight = entry(5, "Night round", "2026-12-10T19:00:00Z", "2026-12-10T21:00:00Z");
  fetchEvents = async (page) => ({
    status: "ready",
    source: "CLIST",
    updated_at: new Date(Date.now()).toISOString(),
    next_page: page === 1 ? 2 : null,
    events: page === 1 ? [afterMidnight, beforeMidnight, olderLive] : [atMidnight, endingSoon],
  });

  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  t.after(() => act(async () => root.unmount()));
  await act(async () => root.render(React.createElement(ContestsPageContent)));
  const loadMore = [...document.querySelectorAll("button")].find((button) => button.textContent.trim() === "Load more contests");
  assert.ok(loadMore);
  await act(async () => loadMore.click());

  const agenda = document.querySelector(contestAgenda);
  assert.ok(agenda);
  const visibleTitles = (container) => [...container.querySelectorAll("article a")].map((link) => link.textContent.trim());
  const live = agenda.querySelector('[aria-labelledby="live-contests-heading"]');
  const today = agenda.querySelector('[aria-labelledby="contests-2026-12-10"]');
  const tomorrow = agenda.querySelector('[aria-labelledby="contests-2026-12-11"]');
  assert.ok(live);
  assert.match(today?.querySelector('time[datetime="2026-12-10"]')?.textContent ?? "", /Today/);
  assert.match(tomorrow?.querySelector('time[datetime="2026-12-11"]')?.textContent ?? "", /Tomorrow/);
  assert.deepEqual(visibleTitles(live), [endingSoon.title, olderLive.title]);
  assert.deepEqual(visibleTitles(today), [beforeMidnight.title]);
  assert.deepEqual(visibleTitles(tomorrow), [atMidnight.title, afterMidnight.title]);
  assert.deepEqual(visibleTitles(agenda), [endingSoon.title, olderLive.title, beforeMidnight.title, atMidnight.title, afterMidnight.title]);
  assert.equal(live.querySelector("article time").getAttribute("datetime"), endingSoon.end);
  const midnightClock = tomorrow.querySelector("article time");
  assert.equal(midnightClock.getAttribute("datetime"), atMidnight.start);
  assert.equal(midnightClock.textContent, new Intl.DateTimeFormat(undefined, {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Dhaka",
  }).format(new Date(atMidnight.start)));
});

test("contest schedule filters loaded live and upcoming rows", async () => {
  const futureStart = new Date(Date.now() + 3600_000).toISOString();
  const futureEnd = new Date(Date.now() + 7200_000).toISOString();
  const liveStart = new Date(Date.now() - 3600_000).toISOString();
  const event = (id, title, platform, start, ongoing) => ({ id, title, platform, start, end: futureEnd, url: `https://example.org/${id}`, ongoing });
  fetchEvents = () => Promise.resolve({ status: "ready", source: "CLIST", updated_at: new Date().toISOString(), next_page: null, events: [
    event(1, "Live Challenge", "codeforces.com", liveStart, true),
    event(2, "Upcoming Round", "atcoder.jp", futureStart, false),
  ] });
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  await act(async () => root.render(React.createElement(ContestsPageContent)));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
  const agenda = document.querySelector(contestAgenda);
  assert.equal(agenda.querySelectorAll("article").length, 2);
  const liveButton = [...document.querySelectorAll("button")].find((button) => button.textContent === "live");
  await act(async () => liveButton.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  assert.equal(agenda.querySelectorAll("article").length, 1);
  assert.match(agenda.textContent, /Live Challenge/);
  assert.doesNotMatch(agenda.textContent, /Upcoming Round/);
  const upcomingButton = [...document.querySelectorAll("button")].find((button) => button.textContent === "upcoming");
  await act(async () => upcomingButton.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  assert.match(agenda.textContent, /Upcoming Round/);
  assert.doesNotMatch(agenda.textContent, /Live Challenge/);
  await act(async () => root.unmount());
});

test("contest categories compose with status filters and apply to later pages", async (t) => {
  const now = Date.now();
  const entry = (id, title, platform, ongoing = false) => ({
    id,
    title,
    platform,
    start: new Date(now + (ongoing ? -1 : 1) * 3_600_000).toISOString(),
    end: new Date(now + 7_200_000).toISOString(),
    url: `https://${platform}/event/${id}`,
    ongoing,
  });
  const firstPage = [
    ["Hackathon", entry(1, "HackerRank RL Gym Hackathon", "hackerrank.com")],
    ["CTF", entry(2, "Overnight Signal", "ctftime.org", true)],
    ["Datathon", entry(3, "Forecast Open", "kaggle.com")],
    ["Competitive Programming", entry(4, "Rated Round 1200", "codeforces.com")],
    ["Other", entry(5, "Community Puzzle", "example.org", true)],
  ];
  const laterHackathon = entry(6, "Build Sprint", "devpost.com", true);
  const requestedPages = [];
  fetchEvents = async (page) => {
    requestedPages.push(page);
    return {
      status: "ready",
      source: "CLIST",
      updated_at: new Date(now).toISOString(),
      next_page: page === 1 ? 2 : null,
      events: page === 1 ? firstPage.map(([, event]) => event) : [laterHackathon],
    };
  };

  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  t.after(() => act(async () => root.unmount()));
  await act(async () => root.render(React.createElement(ContestsPageContent)));
  assert.deepEqual(requestedPages, [1]);

  const categoryControls = document.querySelector('[role="group"][aria-label="Contest category"]');
  assert.ok(categoryControls);
  const categoryButtons = [...categoryControls.querySelectorAll("button")];
  assert.deepEqual(categoryButtons.map((button) => button.textContent.trim()), [
    "All categories", "Hackathon", "CTF", "Datathon", "Competitive Programming", "Other",
  ]);
  const findButton = (text, container = document) => {
    const button = [...container.querySelectorAll("button")].find((candidate) => candidate.textContent.trim() === text);
    assert.ok(button, text);
    return button;
  };
  const click = (text, container) => act(async () => findButton(text, container).click());
  const visibleTitles = () => [...document.querySelectorAll(`${contestAgenda} article a`)].map((link) => link.textContent.trim());
  assert.equal(findButton("All categories", categoryControls).getAttribute("aria-pressed"), "true");
  assert.equal(visibleTitles().length, firstPage.length);

  for (const [category, event] of firstPage) {
    const eventLinks = document.querySelectorAll(`${contestAgenda} article a[href="${event.url}"]`);
    assert.equal(eventLinks.length, 1, event.title);
    const article = eventLinks[0].closest("article");
    assert.ok([...article.querySelectorAll("*")].some((element) => element.textContent.trim() === category));
    assert.ok(article.textContent.includes(event.platform));
  }
  for (const [category, event] of firstPage) {
    await click(category, categoryControls);
    assert.equal(findButton(category, categoryControls).getAttribute("aria-pressed"), "true");
    assert.deepEqual(visibleTitles(), [event.title]);
  }

  await click("All categories", categoryControls);
  const platform = document.querySelector("select");
  await act(async () => {
    platform.value = "codeforces.com";
    platform.dispatchEvent(new Event("change", { bubbles: true }));
  });
  assert.deepEqual(visibleTitles(), ["Rated Round 1200"]);
  await click("Competitive Programming", categoryControls);
  assert.equal(document.querySelector("select").value, "codeforces.com");
  await click("Hackathon", categoryControls);
  assert.equal(document.querySelector("select").value, "");
  assert.deepEqual(visibleTitles(), ["HackerRank RL Gym Hackathon"]);

  await click("live");
  assert.deepEqual(visibleTitles(), []);
  assert.ok(findButton("Clear filters"));
  await click("Load more contests");
  assert.deepEqual(requestedPages, [1, 2]);
  assert.equal(findButton("Hackathon", categoryControls).getAttribute("aria-pressed"), "true");
  assert.deepEqual(visibleTitles(), [laterHackathon.title]);

  await click("upcoming");
  assert.deepEqual(visibleTitles(), ["HackerRank RL Gym Hackathon"]);
  await click("CTF", categoryControls);
  assert.deepEqual(visibleTitles(), []);
  await click("Clear filters");
  assert.equal(findButton("All categories", categoryControls).getAttribute("aria-pressed"), "true");
  assert.equal(findButton("all").getAttribute("aria-pressed"), "true");
  assert.equal(visibleTitles().length, firstPage.length + 1);
});

test("contest page retries after a provider error", async () => {
  fetchEvents = () => Promise.reject(new Error("provider offline"));
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  await act(async () => root.render(React.createElement(ContestsPageContent)));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
  assert.match(document.body.textContent, /Contests are unavailable right now/);
  fetchEvents = () => Promise.resolve({ status: "ready", source: "CLIST", updated_at: "2026-11-14T00:00:00Z", events: [], next_page: null });
  const retry = [...document.querySelectorAll("button")].find((button) => button.textContent === "Try again");
  await act(async () => retry.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
  assert.match(document.body.textContent, /No live or upcoming contests/);
  await act(async () => root.unmount());
});

test("contest page redirects signed-out users to login", async () => {
  currentUser = null;
  redirectPath = null;
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  await act(async () => root.render(React.createElement(ContestsPageContent)));
  assert.equal(redirectPath, "/login");
  await act(async () => root.unmount());
  currentUser = { id: 1, username: "viewer", full_name: "Contest Viewer", avatar: null };
});
