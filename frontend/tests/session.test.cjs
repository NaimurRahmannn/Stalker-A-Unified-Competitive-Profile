/* eslint-disable @typescript-eslint/no-require-imports -- Node loads the app's TypeScript modules. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { test, beforeEach } = require("node:test");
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
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request.startsWith("@/")) request = path.join(__dirname, "../src", request.slice(2));
  return originalResolve.call(this, request, parent, ...rest);
};

const { window } = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/dashboard" });
for (const name of ["window", "document", "localStorage", "HTMLElement"]) {
  Object.defineProperty(global, name, { configurable: true, value: name === "window" ? window : window[name] });
}
global.IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react");
const { createRoot } = require("react-dom/client");
const axios = require("axios");
const { default: api } = require("../src/lib/api.ts");
const { getAccessToken, hasTokens, saveTokens } = require("../src/lib/token.ts");
const { AuthContext, AuthProvider } = require("../src/providers/auth-provider.tsx");

// Each path answers with a status, or with "offline" when the server can't be reached.
let answers;
const adapter = async (config) => {
  const status = answers[config.url]();
  if (status === "offline") throw new axios.AxiosError("Network Error", "ERR_NETWORK", config);
  const response = { status, data: { username: "ada", access: "new" }, headers: {}, config };
  if (status >= 400) throw new axios.AxiosError("Failed", "ERR", config, null, response);
  return response;
};
api.defaults.adapter = adapter;
axios.defaults.adapter = adapter;

const ME = "/accounts/me/";
const REFRESH = "/accounts/token/refresh/";

async function openSite() {
  let session;
  const root = createRoot(document.createElement("div"));
  const Probe = () => { session = React.useContext(AuthContext); return null; };
  await React.act(async () => root.render(React.createElement(AuthProvider, null, React.createElement(Probe))));
  while (session.isLoading) await React.act(() => new Promise((resolve) => setTimeout(resolve, 5)));
  await React.act(async () => root.unmount());
  return session;
}

beforeEach(() => { localStorage.clear(); saveTokens("old", "refresh"); });

for (const problem of [429, 500, "offline"]) {
  test(`a temporary problem (${problem}) keeps the saved sign-in`, async () => {
    answers = { [ME]: () => problem };
    assert.equal((await openSite()).user, null);
    assert.equal(hasTokens(), true);

    answers = { [ME]: () => 401, [REFRESH]: () => problem };
    await openSite();
    assert.equal(hasTokens(), true);

    answers = { [ME]: () => 200 };
    assert.equal((await openSite()).user.username, "ada");
  });
}

test("an expired access token is replaced", async () => {
  answers = { [ME]: () => (getAccessToken() === "new" ? 200 : 401), [REFRESH]: () => 200 };
  assert.equal((await openSite()).user.username, "ada");
  assert.equal(getAccessToken(), "new");
});

test("a rejected refresh token signs the person out", async () => {
  answers = { [ME]: () => 401, [REFRESH]: () => 401 };
  assert.equal((await openSite()).user, null);
  assert.equal(hasTokens(), false);
});
