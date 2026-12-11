// Lab 9 tests — zero external dependencies (Node.js 22: uses the built-in fetch).
// The tests import your functions from menu.mjs and call them. For the fetch
// parts they open their own small kitchen (a server on this computer) that
// serves a RANDOM menu, so a hard-coded answer cannot pass.
// Run from the repository root with:
//   node --test assignments/lab09-async-fetch/tests/test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const dir = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const SORRY = "Sorry, the menu could not be loaded.";
const LIMIT = { timeout: 15000 };

// ---------- load menu.mjs once ----------
let loading = null;
async function fn(name) {
  loading = loading || import(pathToFileURL(path.join(dir, "menu.mjs")).href);
  let mod;
  try {
    mod = await loading;
  } catch (e) {
    assert.fail(`menu.mjs has an error and could not be loaded: ${e.message}`);
  }
  assert.equal(typeof mod[name], "function",
    `menu.mjs must export a function called ${name} — don't rename it or remove the word "export"`);
  return mod[name];
}

// Fails with a clear message instead of hanging when a function never finishes.
function within(promise, what) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} did not finish within 5 seconds — is something waiting forever?`)), 5000);
  });
  return Promise.race([Promise.resolve(promise), late]).finally(() => clearTimeout(timer));
}

// ---------- a small test kitchen ----------
// routes: { "/path": { status, type, body } }. Gives back { url, close, hits }.
function serve(routes) {
  return new Promise((resolve) => {
    const hits = {};
    const server = http.createServer((req, res) => {
      hits[req.url] = (hits[req.url] || 0) + 1;
      const r = routes[req.url] || { status: 404, type: "text/plain", body: "Not found" };
      res.writeHead(r.status, { "Content-Type": r.type, Connection: "close" });
      res.end(r.body);
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({
        url: "http://127.0.0.1:" + server.address().port,
        hits,
        // The short wait lets a fetch that was started without await finish
        // first, so it cannot fail later, after the test has ended.
        close: () => new Promise((done) => {
          setTimeout(() => { server.closeAllConnections(); server.close(() => done()); }, 300);
        }),
      });
    });
  });
}
const json = (data) => ({ status: 200, type: "application/json", body: JSON.stringify(data) });

const FOODS = ["Chai", "Samosa", "Paratha", "Biryani", "Lassi", "Pakora", "Kheer", "Naan", "Karahi", "Jalebi", "Haleem", "Nihari"];
const randomInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const randomPrice = () => randomInt(2, 50) * 10;
function randomMenu() {
  const pool = [...FOODS].sort(() => Math.random() - 0.5);
  return pool.slice(0, randomInt(2, 5)).map((name) => ({ name, price: randomPrice() }));
}
const lines = (text) => String(text).trim().split(/\r?\n/).map((s) => s.trim());
const expectedLines = (items) => items.map((it, i) => `${i + 1}. ${it.name} - Rs ${it.price}`);

// ---------- Part B ----------

test("B1: formatPrice is an arrow function with a template literal", async () => {
  const formatPrice = await fn("formatPrice");
  const src = String(formatPrice);
  assert.ok(src.includes("=>") && !/^\s*(async\s+)?function\b/.test(src),
    "formatPrice must be an arrow function: export const formatPrice = (price) => ...");
  assert.ok(src.includes("`") && src.includes("${"), "formatPrice must use a template literal: backticks with ${price} inside");
  for (let i = 0; i < 5; i++) {
    const p = randomPrice();
    assert.equal(formatPrice(p), `Rs ${p}`, `formatPrice(${p}) should give back "Rs ${p}" (it gave back ${JSON.stringify(formatPrice(p))})`);
  }
});

test("B2: formatItem uses destructuring and gives back 'Name - Rs price'", async () => {
  const formatItem = await fn("formatItem");
  assert.match(String(formatItem), /\{\s*\w+\s*,\s*\w+\s*\}/,
    "formatItem must use destructuring: const { name, price } = item;");
  for (const item of randomMenu()) {
    const want = `${item.name} - Rs ${item.price}`;
    const got = formatItem({ ...item });
    assert.equal(got, want, `formatItem(${JSON.stringify(item)}) should give back "${want}" (it gave back ${JSON.stringify(got)})`);
  }
});

test("B3: loadMenu(url) fetches the menu and gives back the array", LIMIT, async () => {
  const loadMenu = await fn("loadMenu");
  const menu = randomMenu();
  const kitchen = await serve({ "/menu": json(menu) });
  try {
    const result = loadMenu(kitchen.url + "/menu");
    assert.ok(result instanceof Promise, "loadMenu must be an async function (export async function loadMenu(url))");
    let got;
    try {
      got = await within(result, "loadMenu(url)");
    } catch (e) {
      assert.fail(`loadMenu(url) failed: ${e.message}`);
    }
    assert.ok(kitchen.hits["/menu"], "loadMenu did not ask the kitchen for anything — call fetch(url)");
    assert.ok(Array.isArray(got),
      `loadMenu should give back the array from response.json(), but it gave back ${got === undefined ? "nothing (did you forget return?)" : typeof got}`);
    assert.deepEqual(got, menu, "loadMenu gave back a different array from the one the kitchen sent");
  } finally {
    await kitchen.close();
  }
});

test("B4: renderMenu(items) gives back one numbered line per item", async () => {
  const renderMenu = await fn("renderMenu");
  for (let round = 0; round < 3; round++) {
    const menu = randomMenu();
    const got = renderMenu(menu.map((it) => ({ ...it })));
    assert.equal(typeof got, "string",
      `renderMenu must give back (return) the text, not print it — it gave back ${got === undefined ? "nothing" : typeof got}`);
    assert.deepEqual(lines(got), expectedLines(menu),
      `renderMenu(${JSON.stringify(menu)}) should give back these lines:\n${expectedLines(menu).join("\n")}\nbut it gave back:\n${got}`);
  }
});

test("B5: app.mjs imports from menu.mjs and kitchen.cjs, and prints the menu", LIMIT, async () => {
  const src = stripComments(read("app.mjs"));
  assert.match(src, /import\s*\{[^}]*\}\s*from\s*["']\.\/menu\.mjs["']/,
    'app.mjs needs an import line like: import { loadMenu, renderMenu, loadSpecial, showMenu } from "./menu.mjs";');
  assert.match(src, /import\s+\w+\s+from\s*["']\.\/kitchen\.cjs["']/,
    'app.mjs needs an import line like: import kitchen from "./kitchen.cjs";');
  const { stdout, stderr } = await new Promise((resolve) => {
    const child = spawn(process.execPath, ["app.mjs"], { cwd: dir });
    let out = "", err = "";
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    const timer = setTimeout(() => child.kill(), 10000);
    child.on("close", () => { clearTimeout(timer); resolve({ stdout: out, stderr: err }); });
  });
  const want = ["1. Chai - Rs 50", "2. Samosa - Rs 40", "3. Paratha - Rs 80"];
  const printed = lines(stdout);
  for (const line of want) {
    const firstError = stderr.split("\n").find((l) => /Error/.test(l)) || stderr.split("\n")[0] || "";
    assert.ok(printed.includes(line),
      `"node app.mjs" did not print the line "${line}".` + (firstError ? ` It stopped with: ${firstError.trim()}` : ""));
  }
});

test("B6: the first line names your own GitHub username", () => {
  const m = read("menu.mjs").match(/^\s*\/\/\s*author:\s*(\S+)/im);
  assert.ok(m, "keep the line // author: your-github-username at the top of menu.mjs");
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

test("C7: loadSpecial(url) waits for fetch and for response.json()", LIMIT, async () => {
  const loadSpecial = await fn("loadSpecial");
  const special = { name: FOODS[randomInt(0, FOODS.length - 1)] + " Special", price: randomPrice() };
  const kitchen = await serve({ "/special": json(special) });
  try {
    let got;
    try {
      got = await within(loadSpecial(kitchen.url + "/special"), "loadSpecial(url)");
    } catch (e) {
      assert.fail(`loadSpecial(url) failed: ${e.message} — fetch(url) gives back a Promise, so wait for it with await. response.json() needs an await too.`);
    }
    assert.equal(got, special.name,
      `loadSpecial should give back "${special.name}" (it gave back ${JSON.stringify(got)}) — did you add BOTH awaits?`);
  } finally {
    await kitchen.close();
  }
});

test("C8: showMenu(url) gives back the menu text when the kitchen works", LIMIT, async () => {
  const showMenu = await fn("showMenu");
  const menu = randomMenu();
  const kitchen = await serve({ "/menu": json(menu) });
  try {
    let got;
    try {
      got = await within(showMenu(kitchen.url + "/menu"), "showMenu(url)");
    } catch (e) {
      assert.fail(`showMenu(url) failed: ${e.message}`);
    }
    assert.equal(typeof got, "string", `showMenu must give back (return) the menu text — it gave back ${got === undefined ? "nothing" : typeof got}`);
    assert.deepEqual(lines(got), expectedLines(menu),
      `showMenu should give back the same text as renderMenu, but it gave back:\n${got}`);
  } finally {
    await kitchen.close();
  }
});

test("C8: showMenu(url) gives back the sorry message when something fails", LIMIT, async () => {
  const showMenu = await fn("showMenu");
  // 1. The kitchen answers with plain text, so response.json() fails.
  const kitchen = await serve({ "/menu": { status: 404, type: "text/plain", body: "Kitchen closed" } });
  // 2. A kitchen that is not running at all (the network "is down").
  const gone = await serve({});
  await gone.close();
  try {
    for (const [url, what] of [[kitchen.url + "/menu", "the kitchen sends text that is not JSON"], [gone.url + "/menu", "the kitchen is not running"]]) {
      let got;
      try {
        got = await within(showMenu(url), "showMenu(url)");
      } catch (e) {
        assert.fail(`when ${what}, showMenu crashed with "${e.message}" — put the risky lines inside try, and give back the sorry message in catch`);
      }
      assert.equal(got, SORRY, `when ${what}, showMenu should give back "${SORRY}" (it gave back ${JSON.stringify(got)})`);
    }
  } finally {
    await kitchen.close();
  }
});

test("kitchen.cjs is unchanged", () => {
  const page = read("kitchen.cjs").replace(/\s+/g, " ").trim();
  const hash = crypto.createHash("sha256").update(page).digest("hex");
  assert.equal(hash, "d83b26aeed03298dbe4d6a79e7e202f74a2d5bc7fb95d3f2f312790e654c3c2b",
    "kitchen.cjs was edited — undo your changes to it (git checkout -- kitchen.cjs)");
});

// ---------- Part D ----------

test("D: W1–W4 one-word answers are correct", () => {
  const answers = read("answers.md");
  const expected = { W1: "b", W2: "2", W3: "catch", W4: "cjs" };
  for (const [key, want] of Object.entries(expected)) {
    // Greedy ".*:" takes the LAST colon on the line.
    const m = answers.match(new RegExp(`^- ${key}\\b.*:[ \\t]*(.*)$`, "m"));
    assert.ok(m, `the line for ${key} is missing from answers.md — don't delete lines`);
    const got = m[1].trim().replace(/[*_.`"']/g, "").toLowerCase();
    assert.ok(got, `${key}: write one word or number after the colon`);
    assert.equal(got, want, `${key}: "${m[1].trim()}" is not right — re-read R17 and try again`);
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
