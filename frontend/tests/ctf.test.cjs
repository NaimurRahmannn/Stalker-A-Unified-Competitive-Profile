/* eslint-disable @typescript-eslint/no-require-imports -- Node loads the feature's TypeScript modules. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { beforeEach, test } = require("node:test");
const { JSDOM } = require("jsdom");
const ts = require("typescript");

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

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/ctf" });
for (const name of ["window", "document", "navigator", "HTMLElement", "KeyboardEvent"]) {
  Object.defineProperty(global, name, { configurable: true, value: dom.window[name] });
}
global.IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const user = { id: 1, username: "practice", full_name: "Practice User", avatar: null };
const router = { replace() {} };
const teamName = "Practice CTF Team";
const account = {
  id: 7, platform: "ctftime", handle: "11735", profile_url: "https://ctftime.org/team/11735",
  handle_validated: true, can_sync: true, sync_cooldown_seconds: 0,
  last_synced_at: "2026-11-24T11:30:00Z",
  ctf_team_profile: {
    external_team_id: "11735", name: teamName, country: "BD", logo_url: null,
    data_updated_at: "2026-11-24T11:30:00Z", updated_at: "2026-11-24T11:30:00Z",
    yearly_rankings: [
      { year: 2024, global_rank: 286, country_rank: 23, rating_points: 15.25, organizer_points: 0 },
      { year: 2026, global_rank: null, country_rank: null, rating_points: 0, organizer_points: 0 },
      { year: 2025, global_rank: 173, country_rank: 14, rating_points: 27.75, organizer_points: 0 },
    ],
  },
  ctftime_sync_state: {
    status: "success", last_attempted_at: "2026-11-24T11:30:00Z",
    last_successful_at: "2026-11-24T11:30:00Z", failure_reason: "", consecutive_failure_count: 0,
  },
};

let listAccounts;
let syncAccount;
beforeEach(() => {
  listAccounts = async () => [account];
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
  if (request === "@/features/platforms/api") {
    return { listPlatformAccounts: () => listAccounts(), syncPlatformAccount: (id) => syncAccount(id) };
  }
  return originalLoad.call(this, request, parent, ...rest);
};

const { CTFPageContent } = require("../src/features/ctf/components/ctf-page-content.tsx");
Module._resolveFilename = originalResolve;
Module._load = originalLoad;

async function mount(t) {
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  t.after(() => act(async () => root.unmount()));
  await act(async () => root.render(React.createElement(CTFPageContent)));
  await act(async () => new Promise((resolve) => window.setTimeout(resolve, 0)));
}

const panel = () => document.getElementById("ctf-active-panel");
const buttonInPanel = (label) => [...panel().querySelectorAll("button")].find((button) => button.textContent.trim() === label);

function assertActiveTab(id) {
  const tab = document.getElementById("ctf-tab-" + id);
  assert.equal(tab.getAttribute("aria-selected"), "true");
  assert.equal(tab.tabIndex, 0);
  assert.equal(tab.getAttribute("aria-controls"), "ctf-active-panel");
  assert.equal(panel().getAttribute("role"), "tabpanel");
  assert.equal(panel().getAttribute("aria-labelledby"), tab.id);
  return tab;
}

test("overview shows the latest season and keyboard navigation retains sorted rankings", async (t) => {
  await mount(t);
  assertActiveTab("overview");
  assert.match(panel().textContent, /Practice CTF Team/);
  const standings = panel().querySelector('[aria-labelledby="ctf-latest-standings"]');
  assert.ok(standings);
  assert.match(standings.textContent, /2026/);
  assert.deepEqual([...standings.querySelectorAll("dd")].map((value) => value.textContent), ["—", "—", "0.00", "0.00"]);

  const viewAnalytics = buttonInPanel("View analytics");
  assert.ok(viewAnalytics);
  await act(async () => viewAnalytics.click());
  const tab = assertActiveTab("ctftime");
  assert.equal(document.activeElement, tab);
  assert.ok(panel().querySelector('a[href="https://ctftime.org/team/11735"]'));
  const results = [...panel().querySelectorAll("tbody tr")].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent.trim()));
  assert.deepEqual(results.map(([year]) => year), ["2026", "2025", "2024"]);
  assert.deepEqual(results[0], ["2026", "—", "—", "0.00", "0.00"]);

  await act(async () => tab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })));
  const overview = assertActiveTab("overview");
  assert.equal(document.activeElement, overview);
  await act(async () => overview.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true })));
  assert.equal(document.activeElement, assertActiveTab("contests"));
  assert.match(panel().textContent, /Contests for ctf/);
});

test("a failed CTFtime sync keeps cached team standings visible", async (t) => {
  const syncedAccounts = [];
  syncAccount = async (id) => {
    syncedAccounts.push(id);
    listAccounts = async () => { throw new Error("Refresh unavailable"); };
    throw new Error("Could not sync this CTFtime team.");
  };

  await mount(t);
  await act(async () => document.getElementById("ctf-tab-ctftime").click());
  const sync = buttonInPanel("Sync now");
  assert.ok(sync);
  assert.equal(sync.disabled, false);
  await act(async () => sync.click());

  assert.deepEqual(syncedAccounts, [account.id]);
  assert.match(panel().querySelector('[role="alert"]').textContent, /Could not sync this CTFtime team\./);
  assert.match(panel().textContent, /Practice CTF Team/);
  assert.match(panel().textContent, /#173/);
});
