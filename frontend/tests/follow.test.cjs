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
  if (request === "@/lib/api") return { default: { post: send("post"), delete: send("delete") } };
  if (request === "sonner") return { toast: { success() {}, error: (message) => calls.push(["toast", message]) } };
  if (request === "next/link") return { default: ({ href, children, ...props }) => React.createElement("a", { href, ...props }, children) };
  return originalLoad.call(this, request, parent, ...rest);
};
const { ProfileHero } = require("../src/features/profile/components/profile-hero.tsx");
Module._load = originalLoad;
Module._resolveFilename = originalResolve;

const hero = { displayName: "Ben", username: "ben", initials: "BE", avatarUrl: null, coverUrl: null, bio: null, country: null, institution: null, socialLinks: [] };
const text = () => document.body.textContent;
const follow = { followers: 1, following: 4, is_following: false };
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)); });
async function click(element) { await act(async () => element.click()); await settle(); }
async function mount() {
  await act(async () => root.render(React.createElement(ProfileHero, { hero, follow, metrics: [] })));
}

beforeEach(() => {
  calls = [];
  failure = null;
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
