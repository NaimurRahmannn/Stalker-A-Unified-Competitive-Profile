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
    get: async (url, { params }) => { calls.push(["get", url, params.page]); if (failure) throw failure; return { data: pages[params.page] }; },
  } };
  if (request === "sonner") return { toast: { success() {}, error: (message) => calls.push(["toast", message]) } };
  if (request === "next/link") return { default: ({ href, children, ...props }) => React.createElement("a", { href, ...props }, children) };
  return originalLoad.call(this, request, parent, ...rest);
};
// jsdom has no modal dialogs.
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
window.HTMLDialogElement.prototype.close = function () { this.open = false; };
const { ProfileHero } = require("../src/features/profile/components/profile-hero.tsx");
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
