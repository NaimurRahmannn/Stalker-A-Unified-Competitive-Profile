/* eslint-disable @typescript-eslint/no-require-imports -- Node loads the feature's TypeScript modules. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const test = require("node:test");
const ts = require("typescript");
const { JSDOM } = require("jsdom");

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
  assert.match(document.body.textContent, /Live & upcoming contests/);
  assert.match(document.body.textContent, /Weekend Challenge/);
  assert.match(document.body.textContent, /Streak Summary/);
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
  assert.match(document.body.textContent, /Streak Summary/);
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
  assert.match(document.body.textContent, /Contest 1/);
  assert.match(document.body.textContent, /Start time/);
  assert.match(document.body.textContent, /Time left/);
  assert.match(document.body.textContent, /Duration/);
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
  assert.equal(document.querySelectorAll("tbody tr").length, 2);
  const liveButton = [...document.querySelectorAll("button")].find((button) => button.textContent === "live");
  await act(async () => liveButton.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  assert.equal(document.querySelectorAll("tbody tr").length, 1);
  assert.match(document.querySelector("tbody").textContent, /Live Challenge/);
  assert.doesNotMatch(document.querySelector("tbody").textContent, /Upcoming Round/);
  const upcomingButton = [...document.querySelectorAll("button")].find((button) => button.textContent === "upcoming");
  await act(async () => upcomingButton.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  assert.match(document.querySelector("tbody").textContent, /Upcoming Round/);
  assert.doesNotMatch(document.querySelector("tbody").textContent, /Live Challenge/);
  await act(async () => root.unmount());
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
