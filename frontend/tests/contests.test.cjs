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

const { window } = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/competitive-programming" });
for (const name of ["window", "document", "navigator", "HTMLElement", "MutationObserver", "Event", "FormData", "File"]) {
  Object.defineProperty(global, name, { configurable: true, value: name === "window" ? window : window[name] });
}
global.IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");

let calls;
let stored;
const contestApi = {
  list: async () => stored,
  create: async (payload) => {
    calls.push(["create", payload]);
    return entry({ id: 99, name: payload.get("name"), is_public: payload.get("is_public") === "true", certificate_kind: payload.get("certificate") ? "pdf" : null });
  },
  update: async (id, payload) => { calls.push(["update", id, payload]); return entry({ id }); },
  setPublic: async (id, isPublic) => { calls.push(["setPublic", id, isPublic]); return entry({ id, certificate_kind: "pdf", is_public: isPublic }); },
  remove: async (id) => { calls.push(["remove", id]); },
};

const originalResolve = Module._resolveFilename;
const originalLoad = Module._load;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request.startsWith("@/")) request = path.join(__dirname, "../src", request.slice(2));
  return originalResolve.call(this, request, parent, ...rest);
};
Module._load = function (request, parent, ...rest) {
  if (request === "sonner") return { toast: { success() {}, error() {} } };
  if (request === "../api" && parent?.filename.includes("contests")) {
    return { contestApi, ownCertificatePath: (id) => `/own/${id}`, publicCertificatePath: (name, id) => `/${name}/${id}`, openCertificate: async (certificate) => { calls.push(["open", certificate]); } };
  }
  return originalLoad.call(this, request, parent, ...rest);
};
const { ContestRecords } = require("../src/features/contests/components/contest-records.tsx");
const { PublicContestsSection } = require("../src/features/contests/components/public-contests-section.tsx");
const { contestDomains, contestTypeLabels, formatContestRank } = require("../src/features/contests/domains.ts");
const { certificateError, contestFormValues, contestPayload, contestSchema } = require("../src/features/contests/schema.ts");
Module._load = originalLoad;
Module._resolveFilename = originalResolve;

function entry(changes = {}) {
  return {
    id: 1, domain: "competitive_programming", name: "ICPC Dhaka", contest_type: "icpc_regional", mode: "onsite",
    contest_date: "2025-11-08", rank: 12, total_participants: 150, participation: "team", team_name: "Null Pointers",
    award: "", organizer: "", location: "", description: "", proof_url: "", certificate_kind: null, is_public: false, ...changes,
  };
}

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });

async function mount(t, entries) {
  stored = entries;
  calls = [];
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  t.after(() => act(async () => root.unmount()));
  await act(async () => root.render(React.createElement(ContestRecords, { domain: "competitive_programming" })));
  await settle();
}

const button = (text) => [...document.querySelectorAll("button")].find((item) => item.textContent.trim() === text);
const field = (text) => document.getElementById([...document.querySelectorAll("label")].find((item) => item.textContent.startsWith(text)).htmlFor);
async function click(element) { await act(async () => element.click()); await settle(); }
async function fill(element, value) {
  const prototype = window[element.tagName === "SELECT" ? "HTMLSelectElement" : element.tagName === "TEXTAREA" ? "HTMLTextAreaElement" : "HTMLInputElement"].prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(element, value);
    element.dispatchEvent(new window.Event(element.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  });
}
async function choose(file) {
  const input = document.querySelector('input[type="file"]');
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  await act(async () => input.dispatchEvent(new window.Event("change", { bubbles: true })));
}

test("entries show their publishing state and open their proof", async (t) => {
  await mount(t, [
    entry({ id: 1, name: "Draft" }),
    entry({ id: 2, name: "Hidden", certificate_kind: "pdf" }),
    entry({ id: 3, name: "Shown", certificate_kind: "image", proof_url: "https://example.com/proof", is_public: true }),
    entry({ id: 4, name: "Unsafe", proof_url: "javascript:alert(1)" }),
  ]);
  const rows = [...document.querySelectorAll("li")];
  assert.match(rows[0].textContent, /Needs proof/);
  assert.equal(rows[0].querySelector('[aria-label="Publish Draft"]'), null);
  assert.match(rows[1].textContent, /Private/);
  assert.match(rows[2].textContent, /Published/);
  const link = rows[2].querySelector("a");
  assert.equal(link.getAttribute("href"), "https://example.com/proof");
  assert.equal(link.target, "_blank");
  assert.equal(rows[3].querySelector("a"), null);

  await click(rows[2].querySelector('[aria-label="View certificate for Shown"]'));
  await click(rows[1].querySelector('[aria-label="Publish Hidden"]'));
  assert.deepEqual(calls, [["open", "/own/3"], ["setPublic", 2, true]]);
});

test("a contest is saved privately until it has proof", async (t) => {
  await mount(t, []);
  await click(button("Add contest"));
  await click(button("Save contest"));
  assert.match(document.body.textContent, /Contest name is required/);
  assert.match(document.body.textContent, /Enter your rank/);
  assert.match(document.body.textContent, /Without proof, this contest is saved privately/);
  assert.equal(calls.length, 0);

  await fill(field("Contest name"), "IUPC 2025");
  await fill(field("Contest type"), "iupc");
  await fill(field("Contest date"), "2025-05-01");
  await fill(field("Rank"), "4");
  await click(button("Save contest"));
  assert.equal(calls[0][0], "create");
  assert.equal(calls[0][1].get("is_public"), "false");
  assert.match(document.querySelector("li").textContent, /IUPC 2025.*Needs proof/);
});

test("uploading a certificate allows publishing", async (t) => {
  await mount(t, []);
  await click(button("Add contest"));
  await fill(field("Contest name"), "Meta Hacker Cup");
  await fill(field("Contest type"), "meta_hacker_cup");
  await fill(field("Contest date"), "2025-10-01");
  await fill(field("Rank"), "800");
  await choose(new window.File(["x"], "notes.txt", { type: "text/plain" }));
  assert.match(document.body.textContent, /Upload a PDF, JPG, PNG, or WebP file/);
  assert.match(document.body.textContent, /Without proof/);
  await choose(new window.File(["%PDF-"], "certificate.pdf", { type: "application/pdf" }));
  assert.match(document.body.textContent, /Show on my public profile/);
  await click(button("Save contest"));
  assert.equal(calls[0][1].get("is_public"), "true");
  assert.equal(calls[0][1].get("certificate").name, "certificate.pdf");
  assert.match(document.querySelector("li").textContent, /Published/);
});

test("the public profile groups contests by area and links to their proof", async (t) => {
  calls = [];
  document.body.innerHTML = "<div id='root'></div>";
  const root = createRoot(document.getElementById("root"));
  t.after(() => act(async () => root.unmount()));
  const contests = [
    entry({ id: 5, domain: "datathon", name: "Data Day", proof_url: "https://example.com/data" }),
    entry({ id: 6, name: "Regional", certificate_kind: "pdf" }),
  ];
  await act(async () => root.render(React.createElement(PublicContestsSection, { username: "sam", contests })));
  assert.deepEqual([...document.querySelectorAll("h3")].map((item) => item.textContent), ["Competitive programming", "Datathon / Data Science"]);
  assert.match(document.body.textContent, /Proof provided/);
  assert.doesNotMatch(document.body.textContent, /Verified/i);
  await click(button("View certificate"));
  assert.deepEqual(calls, [["open", "/sam/6"]]);
  assert.equal(document.querySelector("a").getAttribute("href"), "https://example.com/data");

  await act(async () => root.render(React.createElement(PublicContestsSection, { username: "sam", contests: [] })));
  assert.equal(document.getElementById("root").textContent, "");
});

test("form values become a complete payload", () => {
  const base = { ...contestFormValues(entry()), no_rank: true, rank: "12" };
  const payload = contestPayload("ctf", base, { file: null, removeCertificate: true, hasProof: false });
  assert.equal(payload.get("domain"), "ctf");
  assert.equal(payload.get("rank"), "");
  assert.equal(payload.get("no_rank"), null);
  assert.equal(payload.get("remove_certificate"), "true");
  assert.equal(payload.get("is_public"), "false");

  const issues = (changes) => (contestSchema.safeParse({ ...contestFormValues(entry()), ...changes }).error?.issues ?? []).map(({ path: [name] }) => name);
  assert.deepEqual(issues({}), []);
  assert.deepEqual(issues({ rank: "151" }), ["rank"]);
  assert.deepEqual(issues({ rank: "", no_rank: true }), []);
  assert.deepEqual(issues({ proof_url: "javascript:alert(1)" }), ["proof_url"]);
  assert.deepEqual(issues({ contest_date: "2999-01-01" }), ["contest_date"]);
  assert.equal(certificateError({ type: "application/pdf", size: 6 * 1024 * 1024 }), "Certificate must be 5 MB or smaller.");
  // An entry the user hid stays hidden; one that only lacked proof is ready to publish.
  assert.equal(contestFormValues(entry({ certificate_kind: "pdf" })).is_public, false);
  assert.equal(contestFormValues(entry()).is_public, true);
});

test("ranks and contest types read naturally", () => {
  assert.equal(formatContestRank(entry()), "#12 of 150 teams");
  assert.equal(formatContestRank(entry({ participation: "solo", total_participants: null })), "#12");
  assert.equal(formatContestRank(entry({ rank: null })), "No official rank · 150 teams");
  for (const { types } of Object.values(contestDomains)) assert.ok(types.every((type) => contestTypeLabels[type]));
});
