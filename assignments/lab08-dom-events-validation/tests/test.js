// Lab 8 tests — zero external dependencies (Node.js 18+).
// script.js is ordinary browser JavaScript. The tests run it against a tiny
// pretend copy of index.html (a "fake DOM"), then click, type and submit,
// and check what changed on the pretend page.
// Run from the repository root with:
//   node --test assignments/lab08-dom-events-validation/tests/test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const dir = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const js = read("script.js");

// ---------- a very small fake DOM, the same elements as index.html ----------
// [tag, attributes, text, index of the parent element in this list or -1]
const PAGE = [
  ["title", {}, "Lab 8 — Study Circle", -1],
  ["body", {}, "", -1],
  ["h1", { id: "title" }, "Study Circle", 1],
  ["p", { class: "tip" }, "Bring your own notes.", 1],
  ["p", { class: "tip" }, "Keep your phone on silent.", 1],
  ["p", { id: "welcome", class: "hidden" }, "Welcome back! This week's notes are ready.", 1],
  ["h2", {}, "Likes", 1],
  ["button", { id: "likeBtn" }, "Like", 1],
  ["p", {}, "Likes: 0", 1],
  ["span", { id: "likeCount" }, "0", 8],
  ["h2", {}, "Rules", 1],
  ["button", { id: "rulesBtn" }, "Show / hide rules", 1],
  ["p", { id: "rules" }, "Help one classmate every week.", 1],
  ["h2", {}, "Join the circle", 1],
  ["form", { id: "joinForm" }, "", 1],
  ["input", { id: "username", type: "text" }, "", 14],
  ["button", { type: "submit" }, "Join", 14],
  ["p", { id: "preview" }, "", 1],
  ["p", { id: "message" }, "", 1],
  ["script", {}, "", 1],
];

class FakeElement {
  constructor(tag, attrs, text, parent) {
    this.tagName = tag.toUpperCase();
    this.id = attrs.id || "";
    this.type = attrs.type || "";
    this.parentElement = parent;
    this.value = "";
    this.style = { display: "" };
    this.listeners = {};
    this._text = text;
    const classes = attrs.class ? attrs.class.split(" ") : [];
    this._classes = classes;
    this.classList = {
      add: (...names) => names.forEach((n) => { if (!classes.includes(n)) classes.push(n); }),
      remove: (...names) => names.forEach((n) => { const i = classes.indexOf(n); if (i >= 0) classes.splice(i, 1); }),
      contains: (n) => classes.includes(n),
      toggle: (n, force) => {
        const on = force === undefined ? !classes.includes(n) : Boolean(force);
        if (on) this.classList.add(n); else this.classList.remove(n);
        return on;
      },
    };
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); }
  get innerText() { return this._text; }
  set innerText(v) { this._text = String(v); }
  get innerHTML() { return this._text; }
  set innerHTML(v) { this._text = String(v); }
  get className() { return this._classes.join(" "); }
  set className(v) { this._classes.splice(0, this._classes.length, ...String(v).split(/\s+/).filter(Boolean)); }
  addEventListener(type, handler) { (this.listeners[type] = this.listeners[type] || []).push(handler); }
  removeEventListener(type, handler) {
    this.listeners[type] = (this.listeners[type] || []).filter((h) => h !== handler);
  }
  count(type) { return (this.listeners[type] || []).length; }
}

// Does one simple selector part ("p", ".tip", "#title", "p.tip") match el?
function matchesPart(el, part) {
  const m = part.match(/^([a-zA-Z][a-zA-Z0-9]*)?(#[\w-]+)?((?:\.[\w-]+)*)$/);
  if (!m || !part) return false;
  if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
  if (m[2] && el.id !== m[2].slice(1)) return false;
  for (const c of m[3].split(".").filter(Boolean)) if (!el.classList.contains(c)) return false;
  return true;
}
// Supports "tag", "#id", ".class", "tag.class" and "ancestor descendant".
function matches(el, selector) {
  const parts = String(selector).trim().split(/\s+/);
  if (!matchesPart(el, parts.pop())) return false;
  let node = el.parentElement;
  while (parts.length && node) {
    if (matchesPart(node, parts[parts.length - 1])) parts.pop();
    node = node.parentElement;
  }
  return parts.length === 0;
}

function loadPage() {
  const all = [];
  for (const [tag, attrs, text, parent] of PAGE) all.push(new FakeElement(tag, attrs, text, parent >= 0 ? all[parent] : null));
  const byId = (id) => all.find((e) => e.id === id) || null;
  const docListeners = new FakeElement("document", {}, "", null);
  const document = {
    getElementById: (id) => byId(String(id)),
    querySelector: (sel) => all.find((e) => matches(e, sel)) || null,
    querySelectorAll: (sel) => all.filter((e) => matches(e, sel)),
    addEventListener: (t, h) => docListeners.addEventListener(t, h),
    body: all[1],
  };
  const window = { document, addEventListener: (t, h) => docListeners.addEventListener(t, h), onload: null };
  const sandbox = { document, window, console: { log() {}, warn() {}, error() {}, info() {} }, alert() {} };
  vm.createContext(sandbox);
  let error = null;
  try {
    vm.runInContext(js, sandbox, { filename: "script.js", timeout: 2000 });
    // Also support code wrapped in DOMContentLoaded / window.onload.
    for (const h of docListeners.listeners.DOMContentLoaded || []) h({ type: "DOMContentLoaded" });
    for (const h of docListeners.listeners.load || []) h({ type: "load" });
    if (typeof window.onload === "function") window.onload({ type: "load" });
  } catch (e) {
    error = e;
  }
  return { el: byId, tips: [all[3], all[4]], error };
}

// What a user does: click, type, submit. Events bubble up to the parents.
function fire(el, type) {
  const event = {
    type, target: el, currentTarget: el, defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() {},
  };
  for (let node = el; node; node = node.parentElement) {
    event.currentTarget = node;
    for (const h of [...(node.listeners[type] || [])]) {
      try {
        h.call(node, event);
      } catch (e) {
        assert.fail(`your "${type}" listener stopped with an error: ${e.message}`);
      }
    }
  }
  return event;
}

// Added to messages when script.js crashed part-way, so the student knows why.
function crashNote(page) {
  if (!page.error) return "";
  return ` (note: script.js stopped with an error, so the lines after it never ran: ${page.error.message})`;
}

const NAMES = ["Sara", "Ali", "Hina", "Bilal", "Zoya", "Omar", "Fatima", "Usman", "Ayesha", "Hamza"];
const randomName = () => NAMES[Math.floor(Math.random() * NAMES.length)] + (10 + Math.floor(Math.random() * 90));
const randomInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

// ---------- Part B ----------

test("B1: #title says exactly 'Study Circle - Week 8'", () => {
  const page = loadPage();
  const got = page.el("title").textContent;
  assert.equal(got, "Study Circle - Week 8",
    `#title says "${got}" — select it with document.querySelector("#title") and set its .textContent to "Study Circle - Week 8"${crashNote(page)}`);
});

test("B2: only the FIRST .tip has the class 'highlight'", () => {
  const page = loadPage();
  const [first, second] = page.tips;
  assert.ok(first.classList.contains("highlight"),
    `the first .tip paragraph does not have the class "highlight" — use .classList.add("highlight")${crashNote(page)}`);
  assert.ok(!second.classList.contains("highlight"),
    'the second .tip paragraph must NOT be highlighted — document.querySelector(".tip") gives back only the first one');
});

test("B3: #welcome no longer has the class 'hidden'", () => {
  const page = loadPage();
  assert.ok(!page.el("welcome").classList.contains("hidden"),
    `#welcome still has the class "hidden" — use .classList.remove("hidden")${crashNote(page)}`);
});

test("B4: each click on #likeBtn adds 1 to #likeCount", () => {
  const page = loadPage();
  const btn = page.el("likeBtn");
  const shown = page.el("likeCount");
  assert.ok(btn.count("click") >= 1,
    `no "click" listener on #likeBtn — use likeBtn.addEventListener("click", function () { ... })${crashNote(page)}`);
  assert.equal(shown.textContent, "0", `before any click, #likeCount must still show 0 (it shows "${shown.textContent}")`);
  fire(btn, "click");
  assert.equal(shown.textContent, "1", `after 1 click, #likeCount should show 1 (it shows "${shown.textContent}")`);
  const more = randomInt(2, 9);
  for (let i = 0; i < more; i++) fire(btn, "click");
  assert.equal(shown.textContent, String(1 + more),
    `after ${1 + more} clicks, #likeCount should show ${1 + more} (it shows "${shown.textContent}") — keep count in a variable OUTSIDE the function`);
});

test("B5: #rulesBtn hides #rules, then shows it, then hides it", () => {
  const page = loadPage();
  const btn = page.el("rulesBtn");
  const rules = page.el("rules");
  assert.ok(btn.count("click") >= 1,
    `no "click" listener on #rulesBtn — use rulesBtn.addEventListener("click", function () { ... })${crashNote(page)}`);
  assert.notEqual(rules.style.display, "none", "#rules must be visible before any click — do not hide it when the page loads");
  const want = ["none", "block", "none", "block"];
  for (let i = 0; i < want.length; i++) {
    fire(btn, "click");
    assert.equal(rules.style.display, want[i],
      `after ${i + 1} click(s), rules.style.display should be "${want[i]}" (it is "${rules.style.display}") — use if / else to check the current state and flip it`);
  }
  const fresh = loadPage();
  const k = randomInt(1, 9);
  for (let i = 0; i < k; i++) fire(fresh.el("rulesBtn"), "click");
  const expected = k % 2 === 1 ? "none" : "block";
  assert.equal(fresh.el("rules").style.display, expected, `after ${k} clicks, rules.style.display should be "${expected}"`);
});

test("B6: the first line names your own GitHub username", () => {
  const m = js.match(/^\s*\/\/\s*author:\s*(\S+)/im);
  assert.ok(m, "keep the line // author: your-github-username at the top of script.js");
  const name = m[1];
  assert.notEqual(name.toLowerCase(), "your-github-username", "replace the placeholder with your real GitHub username");
  // PR_AUTHOR is the GitHub account that opened the Pull Request (set by Autograde).
  if (process.env.PR_AUTHOR) {
    assert.equal(name.toLowerCase(), process.env.PR_AUTHOR.toLowerCase(),
      `author line says "${name}" but this Pull Request was opened by GitHub user "${process.env.PR_AUTHOR}"`);
  } else {
    console.log("  (running locally: the username match is checked automatically on your Pull Request)");
  }
});

// ---------- Part C ----------

test("C7: script.js runs to the end and the form has a 'submit' listener", () => {
  const page = loadPage();
  if (page.error) {
    const hint = /null/.test(page.error.message)
      ? " — a querySelector(...) found nothing and gave back null. Check each selector: an id needs a # in front of it"
      : "";
    assert.fail(`script.js stopped with an error: ${page.error.message}${hint}`);
  }
  assert.ok(page.el("joinForm").count("submit") >= 1,
    'no "submit" listener on #joinForm — keep form.addEventListener("submit", function (event) { ... })');
});

test("C7: submitting the form calls event.preventDefault()", () => {
  const page = loadPage();
  page.el("username").value = randomName();
  const event = fire(page.el("joinForm"), "submit");
  assert.ok(event.defaultPrevented,
    `the form does not call event.preventDefault() — without it the page reloads and the message is lost${crashNote(page)}`);
});

test("C7: an empty name and a typed name get the right message", () => {
  const page = loadPage();
  const form = page.el("joinForm");
  const message = page.el("message");
  page.el("username").value = "";
  fire(form, "submit");
  assert.equal(message.textContent, "Please type your name.",
    `with the box empty, #message should say "Please type your name." (it says "${message.textContent}")${crashNote(page)}`);
  for (let i = 0; i < 3; i++) {
    const name = randomName();
    page.el("username").value = name;
    fire(form, "submit");
    assert.equal(message.textContent, `Welcome, ${name}!`,
      `with "${name}" typed in the box, #message should say "Welcome, ${name}!" (it says "${message.textContent}") — read what the user typed with .value, not .textContent`);
  }
});

test("C8: #message gets the class 'error' only when the name is empty", () => {
  const page = loadPage();
  const form = page.el("joinForm");
  const message = page.el("message");
  page.el("username").value = "";
  fire(form, "submit");
  assert.ok(message.classList.contains("error"),
    `after submitting an empty name, #message must have the class "error" — use message.classList.add("error")${crashNote(page)}`);
  page.el("username").value = randomName();
  fire(form, "submit");
  assert.ok(!message.classList.contains("error"),
    'after submitting a real name, the class "error" must be removed again — use message.classList.remove("error")');
  page.el("username").value = "";
  fire(form, "submit");
  assert.ok(message.classList.contains("error"), 'an empty name submitted again must bring the class "error" back');
});

test("C9: typing in #username updates #preview on every 'input' event", () => {
  const page = loadPage();
  const box = page.el("username");
  const preview = page.el("preview");
  assert.equal(preview.textContent, "", "#preview must stay empty until the user types — set it inside the listener only");
  for (let i = 0; i < 3; i++) {
    const typed = randomName();
    box.value = typed;
    fire(box, "input");
    assert.equal(preview.textContent, `Your badge: ${typed}`,
      `after typing "${typed}", #preview should say "Your badge: ${typed}" (it says "${preview.textContent}") — add an "input" listener to #username${crashNote(page)}`);
  }
});

test("index.html is unchanged (Lab 8 is done in script.js only)", () => {
  const page = read("index.html").replace(/\s+/g, " ").trim();
  const hash = crypto.createHash("sha256").update(page).digest("hex");
  assert.equal(hash, "08f416dff371671ed0439a10394f9656de18aec08b9288a617be09c018e7baaf",
    "index.html was edited — undo your changes to it (git checkout -- index.html) and write your code in script.js");
});

// ---------- Part D ----------

test("D: W1–W4 one-word answers are correct", () => {
  const answers = read("answers.md");
  const expected = { W1: "1", W2: "null", W3: "8", W4: "value" };
  for (const [key, want] of Object.entries(expected)) {
    // Greedy ".*:" takes the LAST colon on the line.
    const m = answers.match(new RegExp(`^- ${key}\\b.*:[ \\t]*(.*)$`, "m"));
    assert.ok(m, `the line for ${key} is missing from answers.md — don't delete lines`);
    const got = m[1].trim().replace(/[*_.`]/g, "").toLowerCase();
    assert.ok(got, `${key}: write one word or number after the colon`);
    assert.equal(got, want, `${key}: "${m[1].trim()}" is not right — re-read R15 and R16 and try again`);
  }
});

test("D: Q1 and Q2 each have an answer of at least 15 words", () => {
  const answers = read("answers.md");
  for (const q of ["Q1", "Q2"]) {
    const m = answers.match(new RegExp(`## ${q}\\.[^\\n]*\\n([\\s\\S]*?)(?=\\n## Q|$)`));
    assert.ok(m, `the heading for ${q} is missing from answers.md — don't delete question lines`);
    const words = m[1].replace(/Your answer:/i, "").split(/\s+/).filter(Boolean).length;
    assert.ok(words >= 15, `${q}: write at least 2 full sentences (found ${words} words)`);
  }
});
