/* eslint-disable @typescript-eslint/no-require-imports -- Node loads the feature's TypeScript modules. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { test } = require("node:test");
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

const { window } = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/platforms" });
for (const name of ["window", "document", "navigator", "HTMLElement", "MutationObserver"]) {
  Object.defineProperty(global, name, { configurable: true, value: name === "window" ? window : window[name] });
}
global.IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const owner = { id: 1, username: "owner" };
const router = { replace() {} };
let accounts;
const connected = [];
const codeforces = { id: 1, platform: "codeforces", handle: "solver", profile_url: "https://codeforces.com/profile/solver", handle_validated: true, can_sync: true, sync_cooldown_seconds: 0 };

const originalResolve = Module._resolveFilename;
const originalLoad = Module._load;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request.startsWith("@/")) request = path.join(__dirname, "../src", request.slice(2));
  return originalResolve.call(this, request, parent, ...rest);
};
Module._load = function (request, parent, ...rest) {
  if (request === "next/navigation") return { useRouter: () => router };
  if (request === "next/image") return { default: ({ src, alt }) => React.createElement("img", { src, alt }) };
  if (request === "next/link") return { default: ({ href, children }) => React.createElement("a", { href }, children) };
  if (request === "@/hooks/use-auth") return { useAuth: () => ({ user: owner, isLoading: false }) };
  if (request === "sonner") return { toast: { success() {}, error() {} } };
  if (request === "@/features/platforms/api") return {
    listPlatformAccounts: async () => accounts,
    connectPlatformAccount: async (payload) => {
      connected.push(payload);
      return { ...payload, id: 2, profile_url: "https://ctftime.org/team/1005", can_sync: true, sync_cooldown_seconds: 0 };
    },
  };
  return originalLoad.call(this, request, parent, ...rest);
};
const { PlatformsManager } = require("../src/features/platforms/components/platforms-manager.tsx");
Module._load = originalLoad;
Module._resolveFilename = originalResolve;

async function mount(t, initial) {
  accounts = initial;
  connected.length = 0;
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  t.after(() => act(async () => root.unmount()));
  await act(async () => root.render(React.createElement(PlatformsManager)));
}

const form = () => document.getElementById("platform-connection");
const toggle = () => document.querySelector('button[aria-controls="platform-connection"]');
const platforms = () => [...form().querySelectorAll("option")].map(({ value }) => value);

test("an empty platform list opens the connection form", async (t) => {
  await mount(t, []);
  assert.equal(form().hidden, false);
  assert.deepEqual(platforms(), ["codeforces", "atcoder", "leetcode", "ctftime", "kaggle"]);
  assert.match(document.body.textContent, /No platforms connected yet/);
  await act(async () => toggle().click());
  assert.equal(document.activeElement.id, "platform");
});

test("linking another account uses an available provider and updates the connected list", async (t) => {
  await mount(t, [codeforces]);
  assert.equal(form().hidden, true);
  assert.ok(document.querySelector('a[href="https://codeforces.com/profile/solver"]'));
  await act(async () => toggle().click());
  assert.equal(toggle().getAttribute("aria-expanded"), "true");
  assert.deepEqual(platforms(), ["atcoder", "leetcode", "ctftime", "kaggle"]);

  const select = document.getElementById("platform");
  await act(async () => {
    select.value = "ctftime";
    select.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
  const handle = document.getElementById("handle");
  assert.equal(handle.inputMode, "numeric");
  assert.equal(document.querySelector('label[for="handle"]').textContent.trim(), "Team ID");
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(handle, " 1005 ");
    handle.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await act(async () => handle.form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));

  assert.deepEqual(connected, [{ platform: "ctftime", handle: "1005" }]);
  assert.equal(form().hidden, true);
  assert.equal(document.activeElement.id, "connected-accounts-heading");
  assert.match(document.body.textContent, /2 linked/);
  assert.ok(document.querySelector('a[href="https://ctftime.org/team/1005"]'));
});
