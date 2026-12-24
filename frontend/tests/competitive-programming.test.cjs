/* eslint-disable @typescript-eslint/no-require-imports -- Node loads the feature's TypeScript modules. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { beforeEach, test } = require("node:test");
const ts = require("typescript");
const { JSDOM } = require("jsdom");
const { AxiosError } = require("axios");

for (const extension of [".ts", ".tsx"]) {
  require.extensions[extension] = (module, filename) => {
    const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
      fileName: filename,
    });
    module._compile(compiled.outputText, filename);
  };
}

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/competitive-programming" });
for (const name of ["window", "document", "navigator", "HTMLElement", "KeyboardEvent"]) {
  Object.defineProperty(global, name, { configurable: true, value: dom.window[name] });
}
global.IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const user = { id: 1, username: "practice", full_name: "Practice User", avatar: null };
const router = { replace() {} };
const codeforcesAccount = {
  id: 3, platform: "codeforces", handle: "cf-practice",
  profile_url: "https://codeforces.com/profile/cf-practice",
  handle_validated: true, ownership_verified: false, can_sync: true,
  sync_cooldown_seconds: 0, last_synced_at: "2026-12-10T06:00:00Z",
};
const codeforces = {
  platform: "codeforces",
  account: codeforcesAccount,
  stats: {
    handle: "cf-practice", rating: null, max_rating: null, rank: null, max_rank: null,
    solved_count: 170, attempted_count: 181, accepted_submission_count: 250, contest_count: 2,
  },
  rating_history: [],
  recent_activity: [{
    submission_id: 1, contest_id: 42, problem_index: "C", problem_name: "Weighted Paths",
    problem_rating: 1500, verdict: "OK", language: "GNU C++20", submitted_at: "2026-12-10T05:00:00Z",
  }],
  snapshots: [],
};
const emptyHistory = { stats: null, sync: null, rating_history: [], recent_activity: [], snapshots: [] };
const atcoder = {
  ...emptyHistory,
  platform: "atcoder",
  account: {
    id: 9, handle: "ac-practice", profile_url: "https://atcoder.jp/users/ac-practice",
    handle_validated: false, ownership_verified: false, can_sync: true,
    sync_cooldown_remaining_seconds: 0, last_synced_at: null,
  },
};
const leetcode = { ...emptyHistory, platform: "leetcode", account: null };
const unsyncedMetrics = {
  rating: null, max_rating: null, rank: null, solved_count: null,
  solved_count_complete: false, contest_count: null, contest_label: "Rated contests", contest_top_percentage: null,
  accepted_submission_count: null, accepted_submission_count_complete: false,
  problem_breakdown: null, data_updated_at: null,
};
const overview = {
  summary: {
    active_platforms: 2, solved_count: 170, solved_count_complete: false,
    contest_count: 2, contest_count_complete: false,
    accepted_submission_count: 250, accepted_submission_count_complete: false,
  },
  platforms: [
    {
      ...unsyncedMetrics,
      platform: "codeforces", connected: true, account_id: codeforcesAccount.id,
      handle: codeforcesAccount.handle, profile_url: codeforcesAccount.profile_url,
      solved_count: 170, solved_count_complete: true, contest_count: 2, contest_label: "Contests",
      accepted_submission_count: 250, accepted_submission_count_complete: true,
      data_updated_at: codeforcesAccount.last_synced_at,
    },
    {
      ...unsyncedMetrics,
      platform: "atcoder", connected: true, account_id: atcoder.account.id,
      handle: atcoder.account.handle, profile_url: atcoder.account.profile_url,
    },
    {
      ...unsyncedMetrics,
      platform: "leetcode", connected: false, account_id: null, handle: null, profile_url: null,
    },
  ],
  recent_activity: [],
};

let readCodeforces;
let syncAccount;
beforeEach(() => {
  readCodeforces = async () => codeforces;
  syncAccount = async () => { throw new Error("Unexpected sync"); };
});

const originalResolve = Module._resolveFilename;
const originalLoad = Module._load;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request.startsWith("@/")) request = path.join(__dirname, "../src", request.slice(2));
  return originalResolve.call(this, request, parent, ...rest);
};
Module._load = function (request, parent, ...rest) {
  if (request === "next/link") {
    return { default: ({ children, onNavigate, ...props }) => React.createElement("a", { ...props, onClick: onNavigate }, children) };
  }
  if (request === "next/image") {
    return { default: ({ src, alt }) => React.createElement("img", { src, alt }) };
  }
  if (request === "next/navigation") return { useRouter: () => router };
  if (request === "@/hooks/use-auth") return { useAuth: () => ({ user, isLoading: false }) };
  if (request === "@/features/contests/components/contest-records") return { ContestRecords: ({ domain }) => React.createElement("p", null, `Contests for ${domain}`) };
  if (request === "@/features/platforms/api") return { syncPlatformAccount: (id) => syncAccount(id) };
  if (request === "../api" && parent?.filename.endsWith("competitive-programming-page-content.tsx")) {
    return {
      getCompetitiveProgrammingOverview: async () => overview,
      getCodeforcesAnalytics: () => readCodeforces(),
      getAtCoderAnalytics: async () => atcoder,
      getLeetCodeAnalytics: async () => leetcode,
    };
  }
  return originalLoad.call(this, request, parent, ...rest);
};

const { CompetitiveProgrammingPageContent } = require("../src/features/competitive-programming/components/competitive-programming-page-content.tsx");
Module._resolveFilename = originalResolve;
Module._load = originalLoad;

async function mount(t) {
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  t.after(() => act(async () => root.unmount()));
  await act(async () => root.render(React.createElement(CompetitiveProgrammingPageContent)));
  await act(async () => new Promise((resolve) => window.setTimeout(resolve, 0)));
}

const panel = () => document.getElementById("cp-active-panel");

function assertActiveTab(platform) {
  const active = document.getElementById("cp-tab-" + platform);
  assert.equal(active.getAttribute("aria-selected"), "true");
  assert.equal(active.tabIndex, 0);
  assert.equal(active.getAttribute("aria-controls"), "cp-active-panel");
  assert.equal(panel().getAttribute("role"), "tabpanel");
  assert.equal(panel().getAttribute("aria-labelledby"), active.id);
  for (const tab of document.querySelectorAll('[role="tab"]')) {
    if (tab === active) continue;
    assert.equal(tab.getAttribute("aria-selected"), "false");
    assert.equal(tab.tabIndex, -1);
  }
  return active;
}

test("overview distinguishes known totals and platform states while opening analytics tabs", async (t) => {
  await mount(t);
  assertActiveTab("overview");
  assert.match(panel().textContent, /170\+/);
  assert.match(panel().textContent, /2\+/);
  assert.match(panel().textContent, /250\+/);

  const codeforcesAction = panel().querySelector('button[aria-label="View Codeforces analytics"]');
  const atcoderAction = panel().querySelector('button[aria-label="View AtCoder analytics"]');
  const connectAction = panel().querySelector('a[href="/platforms"][aria-label="Connect LeetCode"]');
  const codeforcesRow = codeforcesAction?.closest("li")?.textContent ?? "";
  const atcoderRow = atcoderAction?.closest("li")?.textContent ?? "";
  assert.match(codeforcesRow, /@cf-practice/);
  assert.match(codeforcesRow, /Unrated/);
  assert.match(atcoderRow, /@ac-practice/);
  assert.match(atcoderRow, /Awaiting sync/);
  assert.match(connectAction?.closest("li")?.textContent ?? "", /Not linked/);
  await act(async () => codeforcesAction.click());
  const active = assertActiveTab("codeforces");
  assert.equal(document.activeElement, active);
  assert.match(panel().textContent, /Weighted Paths/);

  await act(async () => active.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
  const atcoderTab = assertActiveTab("atcoder");
  assert.equal(document.activeElement, atcoderTab);
  await act(async () => atcoderTab.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true })));
  const contestsTab = assertActiveTab("contests");
  assert.equal(document.activeElement, contestsTab);
  assert.match(panel().textContent, /Contests for competitive_programming/);
  await act(async () => contestsTab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })));
  const leetcodeTab = assertActiveTab("leetcode");
  assert.equal(document.activeElement, leetcodeTab);
  assert.ok(panel().querySelector('a[href="/platforms"]'));
  await act(async () => leetcodeTab.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true })));
  assert.equal(document.activeElement, assertActiveTab("overview"));
});

test("the rating chart and cached analytics remain usable through a failed sync refresh", async (t) => {
  const firstContest = {
    contest_id: 41, contest_name: "Round 41", old_rating: 1400, new_rating: 1440,
    rating_change: 40, timestamp: "2026-12-08T12:00:00Z",
  };
  const latestContest = {
    contest_id: 42, contest_name: "Round 42", old_rating: 1440, new_rating: 1420,
    rating_change: -20, timestamp: "2026-12-10T05:00:00Z",
  };
  readCodeforces = async () => ({
    ...codeforces,
    stats: { ...codeforces.stats, rating: 1420, max_rating: 1440 },
    rating_history: [firstContest, latestContest],
  });
  const syncCalls = [];
  syncAccount = async (accountId) => {
    syncCalls.push(accountId);
    readCodeforces = async () => { throw new Error("Codeforces analytics are temporarily unavailable."); };
    throw new AxiosError("Rate limited", undefined, undefined, undefined, {
      status: 429,
      data: { retry_after_seconds: 45 },
    });
  };

  await mount(t);
  await act(async () => document.getElementById("cp-tab-codeforces").click());
  const previous = panel().querySelector('button[aria-label="Previous rated contest"]');
  const next = panel().querySelector('button[aria-label="Next rated contest"]');
  assert.ok(previous);
  const selectedContestTime = () => previous.closest("section").querySelector("time").dateTime;
  assert.equal(selectedContestTime(), latestContest.timestamp);
  assert.equal(next.disabled, true);
  await act(async () => previous.click());
  assert.equal(selectedContestTime(), firstContest.timestamp);
  assert.equal(previous.disabled, true);

  const syncButton = [...panel().querySelectorAll("button")].find((button) => /\bsync\b/i.test(button.textContent));
  assert.ok(syncButton);
  assert.equal(syncButton.disabled, false);
  await act(async () => syncButton.click());

  assert.deepEqual(syncCalls, [codeforcesAccount.id]);
  assert.match(panel().textContent, /Codeforces analytics are temporarily unavailable\./);
  assert.match(panel().textContent, /Weighted Paths/);
  assert.equal(selectedContestTime(), firstContest.timestamp);
  await act(async () => next.click());
  assert.equal(selectedContestTime(), latestContest.timestamp);
  const disabledSync = [...panel().querySelectorAll("button:disabled")].find((button) => /sync/i.test(button.textContent));
  assert.ok(disabledSync);
  await act(async () => disabledSync.click());
  assert.deepEqual(syncCalls, [codeforcesAccount.id]);
});

test("LeetCode ranks follow the top percentage", () => {
  const { leetcodeRank } = require("../src/features/competitive-programming/leetcode-rank.ts");
  const { LeetCodeRankBadge } = require("../src/features/competitive-programming/components/leetcode-rank-badge.tsx");
  const { renderToStaticMarkup } = require("react-dom/server");
  const cases = [
    [null, undefined], [undefined, undefined], [100, undefined], [25.01, undefined],
    [25, "Knight"], [9.2, "Knight"], [5.01, "Knight"], [5, "Guardian"], [0.1, "Guardian"],
  ];
  for (const [percentage, name] of cases) assert.equal(leetcodeRank(percentage)?.name, name, String(percentage));

  const badge = (percentage) => renderToStaticMarkup(React.createElement(LeetCodeRankBadge, { rank: leetcodeRank(percentage) }));
  assert.equal(badge(40), "");
  assert.match(badge(9.2), /top 25% of contest participants.*Knight<\/span>/);
  assert.match(badge(3), /top 5% of contest participants.*Guardian<\/span>/);
});

test("rank names use their platform's colors", () => {
  const { ratingColorClass } = require("../src/features/competitive-programming/rating-colors.ts");
  const { kaggleTierColorClass } = require("../src/features/datathons/tier-colors.ts");
  const cases = [
    ["codeforces", 1199, "newbie", "#6b6b6b"], ["codeforces", 1200, "pupil", "#008000"],
    ["codeforces", 1400, "specialist", "#027a73"], ["codeforces", 1600, "expert", "#0000ff"],
    ["codeforces", 1900, "candidate master", "#aa00aa"], ["codeforces", 2100, "master", "#ad5600"],
    ["codeforces", 2400, "grandmaster", "#d90000"], ["codeforces", 1599, null, "#027a73"],
    ["atcoder", 399, "gray", "#6b6b6b"], ["atcoder", 400, "brown", "#804000"],
    ["atcoder", 800, "green", "#008000"], ["atcoder", 1200, "cyan", "#007a7a"],
    ["atcoder", 1600, "blue", "#0000ff"], ["atcoder", 2000, "yellow", "#737300"],
    ["atcoder", 2400, "orange", "#ad5600"], ["atcoder", 2800, "red", "#d90000"],
  ];
  for (const [platform, rating, rank, color] of cases) {
    assert.equal(ratingColorClass(platform, rating, rank), `text-[${color}]`, `${platform} ${rating}`);
  }
  assert.equal(ratingColorClass("codeforces", null), undefined);
  assert.equal(ratingColorClass("leetcode", 1900), undefined);

  const tiers = ["Novice", "Contributor", "expert", "Master", "Grandmaster"].map(kaggleTierColorClass);
  assert.ok(tiers.every(Boolean));
  assert.equal(new Set(tiers).size, 5);
  assert.equal(kaggleTierColorClass(null), undefined);
});
