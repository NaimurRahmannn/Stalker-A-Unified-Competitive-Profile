/* eslint-disable @typescript-eslint/no-require-imports -- The Node tests load TypeScript components directly. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const { test } = require("node:test");
const { JSDOM } = require("jsdom");
const ts = require("typescript");

const { window } = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/" });
global.window = window;
global.document = window.document;
global.IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
let user;

for (const ext of [".ts", ".tsx"]) {
  require.extensions[ext] = (module, filename) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      fileName: filename,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    });
    module._compile(outputText, filename);
  };
}

const load = Module._load;
Module._load = function (request, parent, ...args) {
  if (request === "@/hooks/use-auth") return { useAuth: () => ({ user }) };
  if (request === "next/image") return { default: ({ src, alt }) => React.createElement("img", { src, alt }) };
  if (request === "next/link") return { default: "a" };
  if (request.endsWith(".module.css")) return { default: {} };
  if (request.startsWith("@/")) request = path.join(__dirname, "../src", request.slice(2));
  return load.call(this, request, parent, ...args);
};
const HomePage = require("../src/app/page.tsx").default;
Module._load = load;

async function mount(t, account = null) {
  user = account;
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  t.after(() => act(async () => root.unmount()));
  await act(async () => root.render(React.createElement(HomePage)));
}

test("visitors can register, sign in and navigate to each advertised section", async (t) => {
  await mount(t);
  assert.ok(document.querySelector('header a[href="/login"]'));
  assert.ok(document.querySelector('main a[href="/register"]'));
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    assert.ok(document.getElementById(link.hash.slice(1)), link.hash);
  }
  const toggle = document.querySelector('[aria-controls="home-nav"]');
  await act(async () => toggle.click());
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  const item = document.querySelector("nav a");
  item.focus();
  await act(async () => item.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(document.activeElement, toggle);
});

test("signed-in visitors can reach their dashboard and public profile", async (t) => {
  await mount(t, { username: "a+b" });
  assert.ok(document.querySelector('header a[href="/profile/a%2Bb"]'));
  assert.ok(document.querySelector('main a[href="/dashboard"]'));
  assert.ok(document.querySelector('footer a[href="/dashboard"]'));
  assert.equal(document.querySelector('a[href="/register"], a[href="/login"]'), null);
});

test("the illustrated walkthrough leads to a footer with account and section links", async (t) => {
  await mount(t);
  const steps = document.querySelectorAll("#how-it-works ol > li");
  assert.equal(steps.length, 3);
  for (const step of steps) {
    assert.ok(step.querySelector("h3").textContent);
    assert.ok(step.querySelector("p").textContent);
  }
  assert.ok(document.querySelector('footer a[href="/register"]'));
  const destinations = [...document.querySelectorAll("footer nav a")].map((link) => link.hash);
  assert.deepEqual(destinations, ["#platforms", "#features", "#how-it-works", "#faq"]);
  assert.match(document.querySelector('footer a[href="#overview"]:last-child').textContent, /Back to top/);
});

test("the FAQ starts with platform support open and lets visitors toggle each answer", async (t) => {
  await mount(t);
  const faq = document.getElementById("faq");
  const questions = faq.querySelectorAll('details[name="faq"]');
  assert.equal(questions.length, 5);
  assert.equal(faq.querySelectorAll("details[open]").length, 1);
  assert.match(questions[0].querySelector("p").textContent, /Codeforces/);
  assert.ok(questions[0].open);
  for (const question of questions) {
    const summary = question.querySelector("summary");
    assert.ok(summary.textContent.trim());
    assert.ok(question.querySelector("p").textContent.trim());
    if (!question.open) summary.click();
    assert.ok(question.open);
    summary.click();
    assert.equal(question.open, false);
  }
});

test("changing disciplines updates the example and keeps one selection active", async (t) => {
  await mount(t);
  const preview = document.getElementById("sample-profile");
  const controls = document.querySelectorAll('[aria-controls="sample-profile"]');
  assert.equal(controls.length, 4);
  for (const button of controls) {
    await act(async () => button.click());
    assert.equal(document.querySelectorAll('[aria-pressed="true"]').length, 1);
    assert.equal(button.getAttribute("aria-pressed"), "true");
    assert.equal(preview.querySelector("h3").textContent, button.textContent);
    assert.equal(preview.querySelectorAll("dd").length, 3);
  }
});
