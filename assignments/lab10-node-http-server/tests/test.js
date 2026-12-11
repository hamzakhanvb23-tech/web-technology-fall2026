// Lab 10 tests — zero external dependencies (Node.js 22).
// Each test starts YOUR server.js on a free port (it sets PORT), sends it
// real HTTP requests, checks the answers, and then stops the server.
// Run from the repository root with:
//   node --test assignments/lab10-node-http-server/tests/test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");

const dir = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const LIMIT = { timeout: 20000 };
const randomInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

// ---------- start and stop the student's server ----------
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}
// A plain TCP connect: it does not send an HTTP request, so it is never counted.
function canConnect(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => { socket.destroy(); resolve(true); });
    socket.once("error", () => resolve(false));
  });
}
const running = new Set();
test.after(() => { for (const child of running) child.kill(); });

async function startServer() {
  const port = await freePort();
  const child = spawn(process.execPath, ["server.js"], { cwd: dir, env: { ...process.env, PORT: String(port) } });
  running.add(child);
  let stderr = "";
  let exited = false;
  child.stdout.on("data", () => {});
  child.stderr.on("data", (d) => { stderr += d; });
  const gone = new Promise((resolve) => child.on("exit", () => { exited = true; running.delete(child); resolve(); }));
  const stop = async () => { if (!exited) { child.kill(); await gone; } };
  const deadline = Date.now() + 5000;
  for (;;) {
    if (exited) {
      const line = stderr.split("\n").find((l) => /Error|error/.test(l)) || stderr.split("\n")[0] || "";
      assert.fail(`server.js stopped as soon as it started. Run "node server.js" yourself to see the error.${line ? " It said: " + line.trim() : ""}`);
    }
    if (await canConnect(port)) break;
    if (Date.now() > deadline) {
      await stop();
      assert.fail("server.js started but never opened its port — keep the line const PORT = process.env.PORT || 3000; and call server.listen(PORT, ...)");
    }
    await delay(100);
  }
  return { get: (urlPath) => get(port, urlPath), stop };
}

// One GET request. Gives back { status, type, body }.
function get(port, urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: "127.0.0.1", port, path: urlPath, agent: false }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (d) => { body += d; });
      res.on("end", () => resolve({ status: res.statusCode, type: String(res.headers["content-type"] || ""), body }));
    });
    req.setTimeout(3000, () => {
      req.destroy();
      reject(new Error(`the server did not answer GET ${urlPath} within 3 seconds — does every branch end with res.end(...)?`));
    });
    req.on("error", (e) => reject(new Error(`GET ${urlPath} failed: ${e.message}`)));
  });
}
function parseJson(r, urlPath) {
  assert.notEqual(r.body, "Not found",
    `GET ${urlPath} answered "Not found" — add a branch for it: else if (req.url === "${urlPath}") { ... }`);
  assert.ok(r.type.startsWith("application/json"),
    `GET ${urlPath} must send the header "Content-Type": "application/json" (it sent "${r.type}")`);
  try {
    return JSON.parse(r.body);
  } catch (e) {
    assert.fail(`GET ${urlPath} must send JSON text made with JSON.stringify(...) — the body was: ${r.body.slice(0, 80)}`);
  }
}
// Runs one test body against a fresh server, and always stops it.
async function withServer(body) {
  const server = await startServer();
  try {
    await body(server);
  } finally {
    await server.stop();
  }
}

// ---------- Part B ----------

test("B1: package.json has type 'module', a start script and no packages", () => {
  assert.ok(fs.existsSync(path.join(dir, "package.json")),
    "package.json is missing — in this lab's folder run: npm init -y   (Part B1 of README.md)");
  let pkg;
  try {
    pkg = JSON.parse(read("package.json"));
  } catch (e) {
    assert.fail(`package.json is not valid JSON: ${e.message} — check every comma, quote and brace`);
  }
  assert.equal(pkg.type, "module", `package.json must have "type": "module" so server.js can use import (it has ${JSON.stringify(pkg.type)})`);
  assert.ok(pkg.scripts && typeof pkg.scripts === "object", 'package.json needs a "scripts" section');
  assert.equal(pkg.scripts.start, "node server.js",
    `package.json needs "start": "node server.js" inside "scripts", so that npm start runs your server (found ${JSON.stringify(pkg.scripts.start)})`);
  const deps = Object.keys(pkg.dependencies || {}).concat(Object.keys(pkg.devDependencies || {}));
  assert.equal(deps.length, 0, `this lab uses no packages, only node:http — remove these from package.json: ${deps.join(", ")}`);
});

test("B2: GET / answers 200, plain text, 'Welcome to the Lab 10 kitchen!'", LIMIT, () => withServer(async (server) => {
  const r = await server.get("/");
  assert.equal(r.status, 200, `GET / should answer with status 200 (it answered ${r.status})`);
  assert.ok(r.type.startsWith("text/plain"), `GET / must send "Content-Type": "text/plain" (it sent "${r.type}")`);
  assert.equal(r.body, "Welcome to the Lab 10 kitchen!", `GET / should send "Welcome to the Lab 10 kitchen!" (it sent "${r.body}")`);
}));

test("B3: GET /menu answers 200 with the menu as JSON (at least 4 items)", LIMIT, () => withServer(async (server) => {
  const r = await server.get("/menu");
  const menu = parseJson(r, "/menu");
  assert.equal(r.status, 200, `GET /menu should answer with status 200 (it answered ${r.status})`);
  assert.ok(Array.isArray(menu), "GET /menu must send the menu ARRAY: res.end(JSON.stringify(menu))");
  assert.ok(menu.length >= 4, `the menu must have at least 4 items — add one of your own (it has ${menu.length})`);
  for (const item of menu) {
    assert.ok(item && typeof item.name === "string" && item.name.trim(),
      `every menu item needs a name in quotes, like { name: "Lassi", price: 90 } — found ${JSON.stringify(item)}`);
    assert.ok(typeof item.price === "number",
      `every menu item needs a price that is a number (no quotes), like { name: "Lassi", price: 90 } — found ${JSON.stringify(item)}`);
  }
}));

test("B4: any other path answers 404, plain text, 'Not found'", LIMIT, () => withServer(async (server) => {
  const paths = ["/menu/5", "/Menu", "/abc" + randomInt(100, 999), "/" + Math.random().toString(36).slice(2, 8)];
  for (const p of paths) {
    const r = await server.get(p);
    assert.equal(r.status, 404, `GET ${p} should answer with status 404 (it answered ${r.status}) — check the status code in the last else branch`);
    assert.ok(r.type.startsWith("text/plain"), `GET ${p} must send "Content-Type": "text/plain" (it sent "${r.type}")`);
    assert.equal(r.body, "Not found", `GET ${p} should send "Not found" (it sent "${r.body}")`);
  }
}));

test("B5: the first line names your own GitHub username", () => {
  const m = read("server.js").match(/^\s*\/\/\s*author:\s*(\S+)/im);
  assert.ok(m, "keep the line // author: your-github-username at the top of server.js");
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

test("C6: GET /visits counts its own requests: 1, 2, 3, ...", LIMIT, () => withServer(async (server) => {
  const k = randomInt(2, 6);
  for (let i = 1; i <= k; i++) {
    const r = await server.get("/visits");
    const data = parseJson(r, "/visits");
    assert.equal(r.status, 200, `GET /visits should answer with status 200 (it answered ${r.status})`);
    assert.deepEqual(data, { visits: i },
      `request number ${i} to /visits should get {"visits":${i}} (it got ${r.body}) — keep let visits = 0; OUTSIDE createServer and add 1 in the /visits branch`);
  }
  await server.get("/");
  await server.get("/menu");
  const r = await server.get("/visits");
  assert.equal(r.body, JSON.stringify({ visits: k + 1 }),
    `after ${k} visits plus one request to / and one to /menu, /visits should say {"visits":${k + 1}} (it said ${r.body}) — only requests to /visits are counted`);
}));

test("C7: GET /cheap answers with the menu items that cost less than 100", LIMIT, () => withServer(async (server) => {
  const src = stripComments(read("server.js"));
  assert.match(src, /\bfor\s*\(/, "build the /cheap list with a for loop over the menu");
  assert.match(src, /\.push\s*\(/, "add each cheap item to a new array with .push(...)");
  const menu = parseJson(await server.get("/menu"), "/menu");
  const want = menu.filter((item) => item.price < 100);
  assert.ok(want.length > 0 && want.length < menu.length,
    "your menu needs at least one item under 100 and at least one item of 100 or more, so the test can check /cheap");
  const r = await server.get("/cheap");
  const got = parseJson(r, "/cheap");
  assert.equal(r.status, 200, `GET /cheap should answer with status 200 (it answered ${r.status})`);
  assert.deepEqual(got, want,
    `GET /cheap should send ${JSON.stringify(want)} (it sent ${r.body}) — keep the items in menu order, and only those with price < 100`);
}));

// ---------- Part D ----------

test("D: W1–W4 one-word answers are correct", () => {
  const answers = read("answers.md");
  const expected = { W1: "3000", W2: "200", W3: "404", W4: "node_modules" };
  for (const [key, want] of Object.entries(expected)) {
    // Greedy ".*:" takes the LAST colon on the line.
    const m = answers.match(new RegExp(`^- ${key}\\b.*:[ \\t]*(.*)$`, "m"));
    assert.ok(m, `the line for ${key} is missing from answers.md — don't delete lines`);
    const got = m[1].trim().replace(/[*`"'/]/g, "").replace(/\.$/, "").toLowerCase();
    assert.ok(got, `${key}: write one word or number after the colon`);
    assert.equal(got, want, `${key}: "${m[1].trim()}" is not right — re-read R18 and try again`);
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
