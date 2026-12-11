// Lab 6 tests — zero external dependencies (Node.js 18+).
// script.js is ordinary browser JavaScript. You do NOT add module.exports
// (that is a Node idea, and it comes much later in the course). Instead, the
// tests load script.js the way a <script> tag would, inside a small sandbox
// (node:vm), and then call your functions. So the same file works in the
// browser and here, with nothing extra to learn.
// Some tests use random inputs, so a hard-coded answer will not pass.
// Run from the repository root with:
//   node --test assignments/lab06-js-basics-functions/tests/test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const source = read("script.js");
// Comments stripped, so a TODO comment can never satisfy a check.
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
const code = stripComments(source);

const functions = ["welcome", "totalPrice", "slicesLeft", "ticketPrice", "canVote", "withTax", "addPoints", "isFree"];
const variables = ["shopName", "cupsSold", "isOpen"];

const sandbox = { console: { log() {}, warn() {}, error() {} } };
vm.createContext(sandbox);
let loadError = null;
try {
  // The extra lines copy your functions and variables onto the sandbox, so
  // the tests can reach them (let and const are not visible from outside).
  const expose = [...functions, ...variables]
    .map((n) => `globalThis.${n} = typeof ${n} === "undefined" ? undefined : ${n};`).join("\n");
  vm.runInContext(source + "\n;" + expose, sandbox, { filename: "script.js", timeout: 2000 });
} catch (e) {
  loadError = e;
}
const loaded = () =>
  assert.equal(loadError, null, `script.js has an error and could not run: ${loadError && loadError.message}` +
    " — open index.html, press F12 and read the red error in the Console: it names the line");

// Each call runs inside the sandbox with a time limit. If your function
// crashes, the test says which call crashed and why.
function call(name, ...args) {
  loaded();
  assert.equal(typeof sandbox[name], "function", `${name} must be a function — don't rename or delete it`);
  sandbox.__args = args;
  try {
    return vm.runInContext(`globalThis.${name}(...globalThis.__args)`, sandbox, { timeout: 1000 });
  } catch (e) {
    assert.fail(`${name}(${args.map((a) => JSON.stringify(a)).join(", ")}) crashed with this error: ${e.message}`);
  }
}
// The code of one of your functions, without comments.
const bodyOf = (name) => {
  loaded();
  assert.equal(typeof sandbox[name], "function", `${name} must be a function — don't rename or delete it`);
  return stripComments(String(sandbox[name]));
};
const show = (v) => (typeof v === "string" ? `"${v}"` : String(v));
const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = (list) => list[rand(0, list.length - 1)];

function authorName() {
  const m = source.match(/^\s*\/\/\s*author:\s*(\S+)/im);
  return m ? m[1] : null;
}

// ---------- Part B ----------

test("B1: shopName (const, string), cupsSold (let, number) and isOpen (const, boolean)", () => {
  loaded();
  const want = [["shopName", "const", "string"], ["cupsSold", "let", "number"], ["isOpen", "const", "boolean"]];
  for (const [name, keyword, type] of want) {
    assert.ok(new RegExp(`\\b(let|const|var)\\s+${name}\\b`).test(code), `declare a variable called ${name} (B1)`);
    assert.ok(new RegExp(`\\b${keyword}\\s+${name}\\b`).test(code), `${name} must be declared with ${keyword}`);
    const value = sandbox[name];
    assert.equal(typeof value, type, `${name} must hold a ${type} (it holds ${show(value)}, which is a ${typeof value})`);
  }
  assert.ok(sandbox.shopName.trim().length > 0, "shopName must not be an empty string");
});

test("B2: welcome(name) gives back \"Welcome, <name>!\"", () => {
  const names = ["Sara", "Ali", "Hamza", "Zainab", "Bilal", "Mariam", "Usman", "Fatima"];
  for (const name of [...names.slice(0, 2), pick(names), "X" + rand(100, 999)]) {
    const want = "Welcome, " + name + "!";
    assert.equal(call("welcome", name), want, `welcome(${show(name)}) should give back ${show(want)} (check the comma, the space and the "!")`);
  }
});

test("B3: totalPrice(price, quantity) gives back price times quantity", () => {
  for (const [p, q, want] of [[50, 3, 150], [120, 1, 120], [80, 0, 0]]) {
    assert.equal(call("totalPrice", p, q), want, `totalPrice(${p}, ${q}) should give back ${want}`);
  }
  for (let i = 0; i < 10; i++) {
    const p = rand(1, 500), q = rand(1, 20);
    assert.equal(call("totalPrice", p, q), p * q, `totalPrice(${p}, ${q}) should give back ${p * q}`);
  }
});

test("B4: slicesLeft(slices, people) gives back the remainder with %", () => {
  for (const [s, p, want] of [[8, 3, 2], [12, 4, 0], [10, 6, 4]]) {
    assert.equal(call("slicesLeft", s, p), want, `slicesLeft(${s}, ${p}) should give back ${want}`);
  }
  for (let i = 0; i < 10; i++) {
    const s = rand(1, 60), p = rand(1, 9);
    assert.equal(call("slicesLeft", s, p), s % p, `slicesLeft(${s}, ${p}) should give back ${s % p}`);
  }
});

test("B5: ticketPrice(age) gives back 50 under 12, otherwise 100, using if / else", () => {
  const body = bodyOf("ticketPrice");
  assert.match(body, /\bif\s*\(/, "ticketPrice must use an if (...) { ... } else { ... }");
  assert.match(body, /\belse\b/, "ticketPrice must use an else block");
  for (const [age, want] of [[5, 50], [11, 50], [12, 100], [30, 100]]) {
    assert.equal(call("ticketPrice", age), want, `ticketPrice(${age}) should give back ${want}`);
  }
  for (let i = 0; i < 10; i++) {
    const age = rand(1, 90), want = age < 12 ? 50 : 100;
    assert.equal(call("ticketPrice", age), want, `ticketPrice(${age}) should give back ${want}`);
  }
});

test("B6: canVote(age, hasId) gives back true only for 18 or older AND hasId", () => {
  for (const [age, id, want] of [[18, true, true], [17, true, false], [25, false, false], [40, true, true], [10, false, false]]) {
    assert.equal(call("canVote", age, id), want, `canVote(${age}, ${id}) should give back ${want}`);
  }
  for (let i = 0; i < 10; i++) {
    const age = rand(10, 80), id = Math.random() < 0.5, want = age >= 18 && id;
    assert.equal(call("canVote", age, id), want, `canVote(${age}, ${id}) should give back ${want}`);
  }
});

test("B7: the first line names your own GitHub username", () => {
  const name = authorName();
  assert.ok(name, "keep the line // author: your-github-username at the top of script.js");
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

test("C8: withTax(price) RETURNS the price plus 10%", () => {
  assert.match(bodyOf("withTax"), /\breturn\b/, "withTax prints its answer but never gives it back — use return instead of console.log");
  assert.equal(call("withTax", 200), 220, "withTax(200) should give back 220");
  for (let i = 0; i < 10; i++) {
    const price = rand(1, 100) * 10, want = price + price / 10;
    const got = call("withTax", price);
    assert.ok(typeof got === "number" && Math.abs(got - want) < 1e-9, `withTax(${price}) should give back ${want}, got ${show(got)}`);
  }
});

test("C9: addPoints(score, points) works, with total declared using let", () => {
  const body = bodyOf("addPoints");
  assert.doesNotMatch(body, /\bconst\s+total\b/, "addPoints: total changes value, so it cannot be a const");
  assert.match(body, /\blet\s+total\b/, "addPoints: keep the variable total, but declare it with let");
  assert.equal(call("addPoints", 40, 5), 45, "addPoints(40, 5) should give back 45");
  for (let i = 0; i < 10; i++) {
    const s = rand(0, 200), p = rand(1, 50);
    assert.equal(call("addPoints", s, p), s + p, `addPoints(${s}, ${p}) should give back ${s + p}`);
  }
});

test("C10: isFree(price) compares with === instead of storing with =", () => {
  const body = bodyOf("isFree");
  assert.doesNotMatch(body, /if\s*\(\s*price\s*=\s*[^=]/, "isFree: `price = 0` STORES 0 in price. Use === to ASK if price is 0");
  assert.equal(call("isFree", 0), true, "isFree(0) should give back true");
  for (let i = 0; i < 5; i++) {
    const price = rand(1, 999);
    assert.equal(call("isFree", price), false, `isFree(${price}) should give back false`);
  }
});

// ---------- Part D ----------

test("D: W1–W5 short answers are correct", () => {
  const answers = read("answers.md");
  const name = authorName();
  assert.ok(name && name.toLowerCase() !== "your-github-username", "put your GitHub username in the author line first (B7) — W5 uses it");
  const expected = { W1: "72", W2: "2", W3: "boolean", W4: "undefined", W5: String(name.length * 2 + 1) };
  for (const [key, want] of Object.entries(expected)) {
    // Greedy ".*:" takes the LAST colon on the line: the question text itself contains one.
    const m = answers.match(new RegExp(`^- ${key}\\b.*:[ \\t]*(.*)$`, "m"));
    assert.ok(m, `the line for ${key} is missing from answers.md — don't delete lines`);
    const got = m[1].trim().replace(/[*_.`"']/g, "").trim().toLowerCase();
    assert.ok(got, `${key}: write your answer after the colon`);
    const hint = key === "W5" ? ` — your username "${name}" has ${name.length} characters` : " — re-read R12 and R13 and try again";
    assert.equal(got, want, `${key}: "${m[1].trim()}" is not right${hint}`);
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
