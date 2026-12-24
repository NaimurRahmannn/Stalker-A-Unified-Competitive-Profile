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
      compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    });
    module._compile(outputText, filename);
  };
}

const load = Module._load;
Module._load = function (request, parent, ...args) {
  if (request === "@/hooks/use-auth") return { useAuth: () => ({ user }) };
  if (request === "next/image") return ({ src, alt }) => React.createElement("img", { src, alt });
  if (request === "next/link") return "a";
  if (request.endsWith(".module.css")) return {};
  if (request.startsWith("@/")) request = path.join(__dirname, "../src", request.slice(2));
  return load.call(this, request, parent, ...args);
};
const HomePage = require("../src/app/page.tsx").default;
const data = require("../src/features/home/preview-data.json");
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
  await act(async () => toggle.click());
  await act(async () => document.body.dispatchEvent(new window.Event("pointerdown", { bubbles: true })));
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  await act(async () => toggle.click());
  await act(async () => item.click());
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(item.hash, "#features");
  assert.equal(document.querySelector("main a[href='#features']").textContent, "View sample profile");
});

test("signed-in visitors can reach their dashboard and public profile", async (t) => {
  await mount(t, { username: "a+b" });
  assert.ok(document.querySelector('header a[href="/profile/a%2Bb"]'));
  assert.ok(document.querySelector('main a[href="/dashboard"]'));
  assert.ok(document.querySelector('footer a[href="/dashboard"]'));
  assert.equal(document.querySelector('a[href="/register"], a[href="/login"]'), null);
});

test("the homepage brand links back to the top from both header and footer", async (t) => {
  await mount(t);
  for (const area of ["header", "footer"]) {
    const brand = document.querySelector(`${area} a[aria-label="Stalker home"]`);
    assert.equal(brand.hash, "#overview");
    assert.equal(brand.textContent.trim(), "Stalker");
    assert.equal(brand.querySelector("img").getAttribute("src"), "/images/scout/Stalker-Mark.svg");
  }
});

test("the six supported platforms appear directly between the hero and sample profile", async (t) => {
  await mount(t);
  assert.equal(document.querySelectorAll("#platforms").length, 1);
  const strip = document.querySelector("main > section:first-child + section#platforms");
  assert.equal(strip.nextElementSibling.id, "features");
  assert.equal(strip.querySelector("h2").textContent, "Supported platforms");
  const items = [...strip.querySelectorAll("ul:not([aria-hidden]) li")];
  assert.deepEqual(items.map((item) => item.textContent), [
    "Codeforces", "LeetCode", "AtCoder", "CTFtime", "Kaggle", "Devpost",
  ]);
  const repeated = [...strip.querySelectorAll('ul[aria-hidden="true"] li')];
  assert.deepEqual(repeated.map((item) => item.textContent), items.map((item) => item.textContent));
  assert.equal(strip.querySelector('button, input[type="checkbox"]'), null);
  for (const item of items) {
    const logo = item.querySelector("img");
    assert.equal(logo.alt, "");
    assert.ok(fs.existsSync(path.join(__dirname, "../public", logo.getAttribute("src"))));
  }
});

test("the walkthrough leads to a footer with account and section links", async (t) => {
  await mount(t);
  const steps = document.querySelectorAll("#how-it-works ol:not(figure ol) > li");
  assert.equal(steps.length, 3);
  for (const step of steps) {
    assert.ok(step.querySelector("h3").textContent);
    assert.ok(step.querySelector("p").textContent);
  }
  assert.ok(document.querySelector('footer a[href="/register"]'));
  const destinations = [...document.querySelectorAll("footer nav a")].map((link) => link.hash);
  assert.deepEqual(destinations, ["#features", "#how-it-works", "#faq", ""]);
  assert.ok(document.querySelector('footer nav a[href="/login"]'));
});

test("the FAQ lets visitors find platform support and toggle each answer", async (t) => {
  await mount(t);
  const faq = document.getElementById("faq");
  const questions = faq.querySelectorAll('details[name="faq"]');
  assert.equal(questions.length, 5);
  assert.equal(faq.querySelectorAll("details[open]").length, 1);
  assert.ok(questions[0].open);
  assert.match(questions[0].querySelector("p").textContent, /Codeforces/);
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

test("activity shows the sample streaks and twelve Monday-first weeks", async (t) => {
  await mount(t);
  const chart = document.querySelector("#features figure");
  const weeks = [...chart.querySelectorAll("ol li")];
  assert.equal(weeks.length, 12);
  assert.deepEqual([...document.querySelectorAll("#features dd")].map((el) => el.textContent), ["14 days", "21 days"]);
  for (const [i, week] of weeks.entries()) {
    const cells = [...week.querySelectorAll("[title]")];
    assert.equal(cells.length, 7);
    assert.match(cells[0].title, /^Monday/);
    assert.match(cells.at(-1).title, /^Sunday/);
    for (const [day, cell] of cells.entries()) {
      const count = data.weekColumnsMondayToSunday[i][day];
      const level = [1, 2, 4, 8].filter((cutoff) => count >= cutoff).length;
      const color = document.createElement("span");
      color.style.backgroundColor = data.greens[level];
      assert.equal(cell.style.backgroundColor, color.style.backgroundColor);
      assert.ok(cell.title.includes(` ${count} accepted`));
    }
  }
});

test("the dashboard deck shows four cards and one card's sample results without slide controls", async (t) => {
  await mount(t);
  const deck = document.querySelector('[aria-label="Sample dashboard cards"]');
  assert.equal(deck.querySelector('button, [role="button"], progress, [role="progressbar"], [aria-current]'), null);
  assert.equal(deck.querySelectorAll("[data-card]").length, 4);
  for (const card of data.cards) {
    assert.ok(deck.querySelector(`[data-card="${card.ico}"]`).textContent.includes(card.title));
  }

  const press = (key) => act(async () => deck.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })));
  function checkCard(card) {
    const visible = deck.querySelectorAll('[data-card][aria-hidden="false"]');
    assert.equal(visible.length, 1);
    assert.equal(deck.querySelectorAll("h3").length, 1);
    assert.ok(visible[0].querySelector("h3").textContent.includes(card.title));
    assert.ok(visible[0].textContent.includes(card.metric));
    const rows = [...visible[0].querySelectorAll("li")].map((row) => row.textContent);
    if (card === data.cards[0]) {
      assert.deepEqual(rows, data.ratings.map((row) =>
        `${row.platform}${row.solved} solved${row.rating.toLocaleString("en-US")}${row.rank}`));
      assert.equal(data.ratings.reduce((sum, row) => sum + row.solved, 0).toLocaleString("en-US"), card.metric);
    } else if (card === data.cards[1]) {
      const label = visible[0].querySelector('[role="img"]').getAttribute("aria-label");
      for (const { year, rank } of data.seasons) assert.ok(label.includes(`${year}, #${rank}`));
      assert.equal(`#${data.seasons.at(-1).rank}`, card.metric);
    } else if (card === data.cards[2]) {
      assert.deepEqual(rows, data.projects.map((row) => row.name + row.stack + row.result));
      assert.equal(String(rows.length), card.metric);
    } else {
      assert.deepEqual(rows, data.medals.map((row) => row.track + row.tier));
      assert.deepEqual([...visible[0].querySelectorAll('li [role="img"]')].map((dots) => dots.childElementCount),
        data.medals.map((row) => row.count));
      assert.equal(String(data.medals.reduce((sum, row) => sum + row.count, 0)), card.metric);
    }
  }
  checkCard(data.cards[0]);
  await press("ArrowLeft");
  checkCard(data.cards.at(-1));
  for (const card of data.cards) {
    await press("ArrowRight");
    checkCard(card);
  }
});

test("the leaderboard reports sample active days for each selected date range", async (t) => {
  await mount(t);
  const chart = document.querySelector("#how-it-works figure");
  const picker = chart.querySelector("select");
  for (const [period, days] of [[46, 38, 27, 18, 11, 5], [31, 26, 19, 12, 8, 3], [16, 14, 10, 7, 4, 2]].entries()) {
    picker.value = String(period);
    await act(async () => picker.dispatchEvent(new window.Event("change", { bubbles: true })));
    assert.match(chart.querySelector("ol").getAttribute("aria-label"), new RegExp(`${12 - period * 4} weeks`));
    assert.deepEqual([...chart.querySelectorAll("[data-count]")].map((el) => Number(el.textContent)), days);
    for (const [i, row] of chart.querySelectorAll("li").entries()) {
      assert.ok(row.textContent.includes(`${days[i]} active days`));
    }
  }
});
