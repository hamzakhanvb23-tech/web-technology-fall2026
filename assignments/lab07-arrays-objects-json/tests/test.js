// Lab 7 tests — zero external dependencies (Node.js 18+).
// script.js is ordinary browser JavaScript. You do NOT add module.exports
// (that is a Node idea, and it comes much later in the course). Instead, the
// tests load script.js the way a <script> tag would, inside a small sandbox
// (node:vm), and then call your functions. So the same file works in the
// browser and here, with nothing extra to learn.
// Some tests use random inputs, so a hard-coded answer will not pass.
// Run from the repository root with:
//   node --test assignments/lab07-arrays-objects-json/tests/test.js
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

const functions = ["lastItem", "totalOf", "countAbove", "makeStudent", "namesOf", "averageOf", "orderTotal", "priceFromJson"];

const sandbox = { console: { log() {}, warn() {}, error() {} } };
vm.createContext(sandbox);
let loadError = null;
try {
  // The extra lines copy your functions onto the sandbox, so the tests can
  // reach them even if you wrote them as `const name = ...`.
  const expose = functions.map((n) => `globalThis.${n} = typeof ${n} === "undefined" ? undefined : ${n};`).join("\n");
  vm.runInContext(source + "\n;" + expose, sandbox, { filename: "script.js", timeout: 2000 });
} catch (e) {
  loadError = e;
}
const loaded = () =>
  assert.equal(loadError, null, `script.js has an error and could not run: ${loadError && loadError.message}` +
    " — open index.html, press F12 and read the red error in the Console: it names the line");

const show = (v) => (v === undefined ? "undefined" : JSON.stringify(v));
// Each call runs inside the sandbox with a time limit, so an accidental
// endless loop fails that test instead of freezing the whole run. If your
// function crashes, the test says which call crashed and why.
function call(name, ...args) {
  loaded();
  assert.equal(typeof sandbox[name], "function", `${name} must be a function — don't rename or delete it`);
  sandbox.__args = args;
  try {
    return vm.runInContext(`globalThis.${name}(...globalThis.__args)`, sandbox, { timeout: 1000 });
  } catch (e) {
    assert.fail(`${name}(${args.map(show).join(", ")}) crashed with this error: ${e.message}`);
  }
}
// Objects and arrays made inside the sandbox are copied into plain ones here,
// so they can be compared with deepEqual.
const plain = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
// The code of one of your functions, without comments.
const bodyOf = (name) => {
  loaded();
  assert.equal(typeof sandbox[name], "function", `${name} must be a function — don't rename or delete it`);
  return stripComments(String(sandbox[name]));
};
// Lab 7 practises the R14 for loop, so the shortcuts that are not taught yet
// (reduce, map, filter, forEach, for...of) are not accepted.
function usesTaughtLoop(name) {
  const body = bodyOf(name);
  assert.match(body, /\bfor\s*\(\s*let\b/, `${name} must use a for loop, like: for (let i = 0; i < list.length; i++)`);
  const shortcut = body.match(/\.(reduce|map|filter|forEach|find|some|every)\s*\(|\bfor\s*\([^)]*\bof\b/);
  assert.ok(!shortcut, `${name} uses "${shortcut && shortcut[0].trim()}", which is not taught yet — use a for loop like the ones in R14`);
  return body;
}
const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const randList = (min, max) => Array.from({ length: rand(min, max) }, () => rand(1, 99));
const NAMES = ["Ayesha", "Bilal", "Sara", "Hamza", "Zainab", "Usman", "Mariam", "Ali", "Fatima", "Omar"];

function authorName() {
  const m = source.match(/^\s*\/\/\s*author:\s*(\S+)/im);
  return m ? m[1] : null;
}

// ---------- Part B ----------

test("B1: lastItem(list) gives back the last item", () => {
  for (const [list, want] of [[[12, 7, 20, 15], 15], [["apple", "mango", "banana"], "banana"], [[42], 42]]) {
    assert.equal(call("lastItem", list), want, `lastItem(${show(list)}) should give back ${show(want)}`);
  }
  for (let i = 0; i < 10; i++) {
    const list = randList(1, 9);
    const want = list[list.length - 1];
    assert.equal(call("lastItem", list), want, `lastItem(${show(list)}) should give back ${want}`);
  }
});

test("B2: totalOf(numbers) adds up the numbers", () => {
  for (const [list, want] of [[[12, 7, 20, 15], 54], [[3, 4, 6], 13], [[], 0]]) {
    assert.equal(call("totalOf", list), want, `totalOf(${show(list)}) should give back ${want}`);
  }
  for (let i = 0; i < 10; i++) {
    const list = randList(1, 9);
    let want = 0;
    for (const n of list) want += n;
    assert.equal(call("totalOf", list), want, `totalOf(${show(list)}) should give back ${want}`);
  }
});

test("B3: countAbove(numbers, limit) counts the numbers bigger than limit", () => {
  for (const [list, limit, want] of [[[12, 7, 20, 15], 10, 3], [[5, 5, 6], 5, 1], [[1, 2], 50, 0]]) {
    assert.equal(call("countAbove", list, limit), want, `countAbove(${show(list)}, ${limit}) should give back ${want}`);
  }
  for (let i = 0; i < 10; i++) {
    const list = randList(1, 9), limit = list[rand(0, list.length - 1)];
    const want = list.filter((n) => n > limit).length;
    assert.equal(call("countAbove", list, limit), want,
      `countAbove(${show(list)}, ${limit}) should give back ${want} (a number equal to the limit is not bigger)`);
  }
});

test("B4: makeStudent(name, age) gives back an object with the keys name and age", () => {
  for (let i = 0; i < 5; i++) {
    const name = NAMES[rand(0, NAMES.length - 1)], age = rand(17, 30);
    const got = call("makeStudent", name, age);
    assert.ok(got !== null && typeof got === "object" && !Array.isArray(got),
      `makeStudent(${show(name)}, ${age}) should give back an object like { name: ${show(name)}, age: ${age} } (got ${show(got)})`);
    assert.deepEqual(plain(got), { name, age }, `makeStudent(${show(name)}, ${age}) should give back { name: ${show(name)}, age: ${age} } (got ${show(got)})`);
  }
});

test("B5: namesOf(list) gives back an array of just the names, in order", () => {
  const sample = [{ name: "Ayesha", age: 19 }, { name: "Bilal", age: 21 }, { name: "Sara", age: 20 }];
  assert.deepEqual(plain(call("namesOf", sample)), ["Ayesha", "Bilal", "Sara"], `namesOf(${show(sample)}) should give back ["Ayesha","Bilal","Sara"]`);
  assert.deepEqual(plain(call("namesOf", [])), [], "namesOf([]) should give back an empty array []");
  for (let i = 0; i < 5; i++) {
    const list = Array.from({ length: rand(1, 6) }, () => ({ name: NAMES[rand(0, NAMES.length - 1)], age: rand(17, 30) }));
    const want = list.map((s) => s.name);
    const got = call("namesOf", list);
    assert.ok(Array.isArray(got), `namesOf must give back an array (got ${show(got)})`);
    assert.deepEqual(plain(got), want, `namesOf(${show(list)}) should give back ${show(want)} (got ${show(got)})`);
  }
});

test("B6: totalOf, countAbove and namesOf use for loops (and namesOf uses push)", () => {
  usesTaughtLoop("totalOf");
  usesTaughtLoop("countAbove");
  const body = usesTaughtLoop("namesOf");
  assert.match(body, /\.push\s*\(/, "namesOf must start with an empty array and push each name into it");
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

test("C8: averageOf(numbers) is fixed: the loop stops before numbers.length", () => {
  const body = usesTaughtLoop("averageOf");
  assert.doesNotMatch(body, /<=\s*numbers\.length/,
    "averageOf: i <= numbers.length goes one step too far and reads an item that does not exist — use <");
  assert.equal(call("averageOf", [12, 7, 20, 15]), 13.5, "averageOf([12,7,20,15]) should give back 13.5");
  for (let i = 0; i < 10; i++) {
    const list = randList(1, 9);
    let sum = 0;
    for (const n of list) sum += n;
    const want = sum / list.length, got = call("averageOf", list);
    assert.ok(typeof got === "number" && Math.abs(got - want) < 1e-9, `averageOf(${show(list)}) should give back ${want}, got ${show(got)}`);
  }
});

test("C9: orderTotal(items) adds up price × qty for every item", () => {
  usesTaughtLoop("orderTotal");
  const sample = [{ item: "Tea", price: 3, qty: 2 }, { item: "Samosa", price: 2, qty: 3 }];
  assert.equal(call("orderTotal", sample), 12, `orderTotal(${show(sample)}) should give back 12`);
  assert.equal(call("orderTotal", []), 0, "orderTotal([]) should give back 0");
  const foods = ["Tea", "Coffee", "Cake", "Samosa", "Juice", "Fries"];
  for (let i = 0; i < 5; i++) {
    const items = Array.from({ length: rand(1, 5) }, () => ({ item: foods[rand(0, foods.length - 1)], price: rand(1, 9), qty: rand(1, 4) }));
    let want = 0;
    for (const it of items) want += it.price * it.qty;
    assert.equal(call("orderTotal", items), want, `orderTotal(${show(items)}) should give back ${want}`);
  }
});

test("C10: priceFromJson(text, index) uses JSON.parse and gives back that item's price", () => {
  assert.match(bodyOf("priceFromJson"), /JSON\.parse\s*\(/, "priceFromJson must turn the text into an array with JSON.parse(text)");
  const menu = '[{"item":"Tea","price":3},{"item":"Coffee","price":4},{"item":"Cake","price":6}]';
  assert.equal(call("priceFromJson", menu, 1), 4, "priceFromJson(menuText, 1) should give back 4 (the Coffee price)");
  const foods = ["Tea", "Coffee", "Cake", "Samosa", "Juice", "Fries"];
  for (let i = 0; i < 5; i++) {
    const list = Array.from({ length: rand(1, 6) }, () => ({ item: foods[rand(0, foods.length - 1)], price: rand(1, 20) }));
    const text = JSON.stringify(list), index = rand(0, list.length - 1);
    assert.equal(call("priceFromJson", text, index), list[index].price, `priceFromJson('${text}', ${index}) should give back ${list[index].price}`);
  }
});

// ---------- Part D ----------

test("D: W1–W6 short answers are correct", () => {
  const answers = read("answers.md");
  const name = authorName();
  assert.ok(name && name.toLowerCase() !== "your-github-username", "put your GitHub username in the author line first (B7) — W6 uses it");
  const expected = { W1: "15", W2: "3", W3: "5", W4: "wins", W5: "text", W6: String(name.length * 3) };
  for (const [key, want] of Object.entries(expected)) {
    // Greedy ".*:" takes the LAST colon on the line: the question text itself contains one.
    const m = answers.match(new RegExp(`^- ${key}\\b.*:[ \\t]*(.*)$`, "m"));
    assert.ok(m, `the line for ${key} is missing from answers.md — don't delete lines`);
    const got = m[1].trim().replace(/[*_.`"']/g, "").trim().toLowerCase();
    assert.ok(got, `${key}: write your answer after the colon`);
    const hint = key === "W6" ? ` — your username "${name}" has ${name.length} characters; trace the loop round by round` : " — re-read R14 and try again";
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
