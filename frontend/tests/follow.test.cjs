/* eslint-disable @typescript-eslint/no-require-imports -- Node loads the feature's TypeScript modules. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { test, beforeEach, afterEach } = require("node:test");
const { JSDOM } = require("jsdom");
const ts = require("typescript");

for (const extension of [".ts", ".tsx"]) {
  require.extensions[extension] = (module, filename) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      fileName: filename,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    });
    module._compile(outputText, filename);
  };
}

const { window } = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/profile/ben" });
for (const name of ["window", "document", "navigator", "HTMLElement", "MutationObserver", "Event"]) {
  Object.defineProperty(global, name, { configurable: true, value: name === "window" ? window : window[name] });
}
global.IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");

let auth;
let calls;
let failure;
let pages;
let search;
let onAddressChange = () => {};
const router = { replace: (url) => calls.push(["go", url]) };
let updates;
let root;
const originalResolve = Module._resolveFilename;
const originalLoad = Module._load;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request.startsWith("@/")) request = path.join(__dirname, "../src", request.slice(2));
  return originalResolve.call(this, request, parent, ...rest);
};
const send = (method) => async (url) => {
  calls.push([method, url]);
  if (failure) throw failure;
  return { data: null };
};
Module._load = function (request, parent, ...rest) {
  if (request === "@/hooks/use-auth") return { useAuth: () => auth };
  if (request === "@/lib/api") return { default: {
    post: send("post"), delete: send("delete"),
    get: async (url, { params }) => { calls.push(params.q === undefined ? ["get", url, params.page] : ["search", params.q, params.page]); if (search) return { data: await search(params) }; if (failure) throw failure; return { data: pages[params.page] }; },
  } };
  if (request === "next/navigation") return {
    useRouter: () => router,
    useSearchParams: () => new URLSearchParams(React.useSyncExternalStore((notify) => { onAddressChange = notify; return () => {}; }, () => window.location.search)),
  };
  if (request === "sonner") return { toast: { success() {}, error: (message) => calls.push(["toast", message]) } };
  if (request === "next/link") return { default: ({ href, children, ...props }) => React.createElement("a", { href, ...props }, children) };
  return originalLoad.call(this, request, parent, ...rest);
};
// jsdom has no modal dialogs.
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
window.HTMLDialogElement.prototype.close = function () { this.open = false; };
const { ProfileHero } = require("../src/features/profile/components/profile-hero.tsx");
const { PeopleSearch } = require("../src/features/profile/components/people-search.tsx");
Module._load = originalLoad;
Module._resolveFilename = originalResolve;

const hero = { displayName: "Ben", username: "ben", initials: "BE", avatarUrl: null, coverUrl: null, bio: null, country: null, institution: null, socialLinks: [] };
const text = () => document.body.textContent;
const follow = { followers: 1, following: 4, is_following: false };
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)); });
async function click(element) { await act(async () => element.click()); await settle(); }
async function mount() {
  await act(async () => root.render(React.createElement(ProfileHero, { hero, follow, metrics: [], onProfileUpdated: () => { updates += 1; } })));
}

beforeEach(() => {
  calls = [];
  failure = null;
  updates = 0;
  search = null;
  window.history.replaceState(null, "", "/people");
  auth = { user: { username: "ann" }, isLoading: false, refreshUser() {} };
  document.body.innerHTML = "<div id='root'></div>";
  root = createRoot(document.getElementById("root"));
});
afterEach(() => act(async () => root.unmount()));

test("following and unfollowing update the button and count", async () => {
  await mount();
  assert.match(text(), /1 follower4 following/);
  await click(document.querySelector('[aria-label="Follow ben"]'));
  assert.match(text(), /2 followers/);
  await click(document.querySelector('[aria-label="Unfollow ben"]'));
  assert.match(text(), /1 follower4/);
  assert.deepEqual(calls, [["post", "/profile/ben/follow/"], ["delete", "/profile/ben/follow/"]]);
});

test("a failed follow leaves everything as it was", async () => {
  failure = new Error("offline");
  await mount();
  await click(document.querySelector('[aria-label="Follow ben"]'));
  assert.equal(calls[1][0], "toast");
  assert.match(text(), /1 follower4/);
  assert.equal(document.querySelector('[aria-label="Follow ben"]').disabled, false);
});

test("the follower list pages, follows people and refreshes the profile", async () => {
  const person = (id, changes) => ({ id, username: `user${id}`, full_name: "", avatar: null, is_following: false, ...changes });
  pages = {
    1: { count: 3, next: "/?page=2", results: [person(1), person(2, { username: "ann", full_name: "Ann" })] },
    2: { count: 3, next: null, results: [person(2, { username: "ann" }), person(3, { is_following: true })] },
  };
  await mount();
  const named = (label) => [...document.querySelectorAll("button")].find((item) => item.textContent === label);
  await click(named("1 follower"));
  await settle();
  assert.equal(document.querySelector("dialog h2").textContent, "Followers");
  assert.equal(document.querySelectorAll("dialog li").length, 2);
  assert.equal(document.querySelector('dialog a[href="/profile/ann"]').closest("li").querySelector("button"), null);

  failure = new Error("offline");
  await click(named("Show more"));
  assert.ok(document.querySelector('dialog [role="alert"]'));
  assert.equal(document.querySelectorAll("dialog li").length, 2);
  failure = null;
  await click(named("Try again"));
  assert.equal(document.querySelectorAll("dialog li").length, 3);
  assert.equal(named("Show more"), undefined);

  await click(document.querySelector('[aria-label="Unfollow user3"]'));
  assert.ok(document.querySelector('[aria-label="Follow user3"]'));
  await click(document.querySelector('dialog [aria-label="Close"]'));
  assert.equal(document.querySelector("dialog"), null);
  assert.equal(updates, 1);
});

test("visitors are sent to sign in, and nobody can follow themselves", async () => {
  auth = { ...auth, user: null };
  await mount();
  assert.equal(document.querySelector('[aria-label="Sign in to follow ben"]').getAttribute("href"), "/login");
  auth = { ...auth, user: { username: "Ben" } };
  await act(async () => root.render(null));
  await mount();
  assert.equal(document.querySelector('[aria-label*="ollow"]'), null);
  assert.match(text(), /1 follower/);
});

const found = (id, username, changes) => ({ id, username, full_name: "", avatar: null, is_following: false, institution: "", ...changes });
const pageOf = (...results) => ({ count: results.length, next: null, previous: null, results });
const searches = () => calls.filter(([kind]) => kind === "search");
async function mountSearch() { await act(async () => root.render(React.createElement(PeopleSearch))); }
async function type(value) {
  const input = document.getElementById("people-query");
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}
const pause = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 340)); onAddressChange(); await new Promise((resolve) => setTimeout(resolve, 10)); });

test("typing searches once after a pause, keeps the search in the address and follows people", async () => {
  search = async () => pageOf(found(7, "sam", { institution: "SUST" }));
  await mountSearch();
  assert.match(text(), /Type at least 2 characters/);
  await type("s");
  await type("@sam");
  await pause();
  assert.deepEqual(searches(), [["search", "sam", 1]]);
  assert.equal(window.location.search, "?q=sam");
  assert.match(text(), /1 person found/);
  assert.match(text(), /@samSUST/);
  await click(document.querySelector('[aria-label="Follow sam"]'));
  assert.ok(document.querySelector('[aria-label="Unfollow sam"]'));
  await type("s");
  await pause();
  assert.equal(document.querySelector("li"), null);
  assert.equal(searches().length, 1);
});

test("a saved search loads on arrival, and a slow older search cannot replace a newer one", async () => {
  let finishOld;
  search = ({ q }) => q === "old" ? new Promise((resolve) => { finishOld = () => resolve(pageOf(found(1, "older"))); }) : Promise.resolve(pageOf(found(2, "newer")));
  window.history.replaceState(null, "", "/people?q=old");
  await mountSearch();
  assert.equal(document.getElementById("people-query").value, "old");
  await type("new");
  await pause();
  await act(async () => finishOld());
  await settle();
  assert.match(text(), /@newer/);
  assert.doesNotMatch(text(), /@older/);
});

test("search explains empty results, recovers from errors and needs sign-in", async () => {
  let offline = true;
  search = async () => { if (offline) throw new Error("offline"); return pageOf(); };
  window.history.replaceState(null, "", "/people?q=nobody");
  await mountSearch();
  await settle();
  assert.ok(document.querySelector('[role="alert"]'));
  offline = false;
  await click([...document.querySelectorAll("button")].find((item) => item.textContent === "Try again"));
  assert.match(text(), /No public profiles match “nobody”/);
  assert.equal(document.querySelector('[role="alert"]'), null);

  auth = { ...auth, user: null };
  await act(async () => root.render(null));
  await mountSearch();
  assert.deepEqual(calls.at(-1), ["go", "/login"]);
});
