// Lab 11 tests — Node's built-in test runner, plus the express package pinned
// in this lab's package.json. Install it once, inside the lab folder:
//   cd assignments/lab11-express-api && npm ci && cd ../..
// Then run from the repository root with:
//   node --test assignments/lab11-express-api/tests/test.js
//
// Every test loads a FRESH copy of app.js (so the books array starts again
// with the two starting books), starts it on a free port, sends real HTTP
// requests with fetch, and closes it again.
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.join(import.meta.dirname, "..");
const read = (file) => fs.readFileSync(path.join(dir, file), "utf8");
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");

const START = [
  { id: 1, title: "Clean Code", author: "Robert Martin" },
  { id: 2, title: "Eloquent JavaScript", author: "Marijn Haverbeke" },
];
const WORDS = ["river", "garden", "lantern", "monsoon", "falcon", "harbour", "citadel", "orchard", "comet", "bazaar"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const randomBook = () => ({
  title: `The ${pick(WORDS)} of ${pick(WORDS)} ${randInt(10, 999)}`,
  author: `${pick(["Ayesha", "Bilal", "Fatima", "Hamza", "Sana", "Usman"])} ${pick(["Khan", "Malik", "Qureshi", "Raza"])}`,
});

// ---------- loading the student's app ----------

let loads = 0;
async function freshApp() {
  assert.ok(fs.existsSync(path.join(dir, "node_modules", "express")),
    "express is not installed. In Git Bash run:  cd assignments/lab11-express-api && npm ci && cd ../..   then run the tests again");
  const code = stripComments(read("app.js"));
  assert.ok(!/\.listen\s*\(/.test(code),
    "app.js must not call app.listen(...). server.js already does that, and the tests start the app themselves. Remove it from app.js");
  let mod;
  try {
    mod = await import(pathToFileURL(path.join(dir, "app.js")).href + "?load=" + ++loads);
  } catch (err) {
    assert.fail(`app.js could not be loaded: ${err.message}. Run  npm start  inside the lab folder to see the error and its line number`);
  }
  assert.ok(mod.app && typeof mod.app.use === "function",
    "app.js must export the app. Keep the line:  export const app = express();");
  return mod.app;
}

// Everything the app prints with console.log / console.error while a test runs.
let logs = [];
const realLog = console.log;
const realError = console.error;

// Start a fresh app on a free port, run fn(call), then always close it.
async function withServer(fn) {
  const app = await freshApp();
  const server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  logs = [];
  console.log = (...args) => logs.push(args.join(" "));
  console.error = (...args) => logs.push(args.join(" "));

  // call("POST", "/books", { title: "x" }) -> { status, body, text }
  // Pass rawBody to send text exactly as given (used to send broken JSON).
  async function call(method, url, body, rawBody) {
    const options = { method, signal: AbortSignal.timeout(4000) };
    if (body !== undefined || rawBody !== undefined) {
      options.headers = { "Content-Type": "application/json" };
      options.body = rawBody !== undefined ? rawBody : JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(base + url, options);
    } catch (err) {
      assert.fail(`${method} ${url} got no answer within 4 seconds. Does a middleware forget to call next(), or a route forget to send a response?`);
    }
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = undefined; }
    return { status: res.status, body: json, text, what: `${method} ${url}` };
  }

  try {
    await fn(call);
  } finally {
    console.log = realLog;
    console.error = realError;
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

// Check the status code, with a plain-English hint for the usual mistakes.
function expectStatus(r, want) {
  if (r.status === want) return;
  let hint = "";
  const missing = r.text.match(/Cannot (GET|POST|PUT|DELETE) ([^<\s]+)/);
  if (r.status === 404 && missing) hint = ` Express has no route for ${missing[1]} ${missing[2]} — did you write app.${missing[1].toLowerCase()}("${missing[2].replace(/\/\d+$/, "/:id")}", ...)?`;
  else if (r.status === 500) hint = " Your code threw an error — run  npm start  and watch the terminal while you send this request.";
  assert.fail(`${r.what} should answer status ${want}, but it answered ${r.status}.${hint} (body: ${r.text.slice(0, 120)})`);
}
function expectJson(r, want, label) {
  assert.ok(r.body !== undefined, `${r.what} must answer with JSON (use res.json(...)), but it sent: ${r.text.slice(0, 120)}`);
  assert.deepEqual(r.body, want, `${r.what}: ${label}`);
}
const T = { timeout: 15000 };

// ---------- Part B ----------

test("B1: GET /books lists every book, and ?q= keeps only titles that contain the word", T, async () => {
  await withServer(async (call) => {
    const all = await call("GET", "/books");
    expectStatus(all, 200);
    expectJson(all, START, "with no ?q= it must answer the full array of the two starting books");

    // A random piece of one starting title, in random upper/lower case.
    const i = randInt(0, 1);
    const own = START[i].title.toLowerCase().replace(/\s/g, "");
    const other = START[1 - i].title.toLowerCase();
    let word;
    do {
      const len = randInt(3, 5);
      const at = randInt(0, own.length - len);
      word = own.slice(at, at + len);
    } while (other.includes(word) || !START[i].title.toLowerCase().includes(word));
    word = [...word].map((c) => (Math.random() < 0.5 ? c.toUpperCase() : c)).join("");
    const some = await call("GET", "/books?q=" + encodeURIComponent(word));
    expectStatus(some, 200);
    expectJson(some, [START[i]], `?q=${word} must keep only "${START[i].title}" (compare in lower case on both sides)`);

    const none = await call("GET", "/books?q=zqxj");
    expectStatus(none, 200);
    expectJson(none, [], "when no title contains the word, answer an empty array []");
  });
});

test("B2: POST /books creates a book with the next id and answers 201", T, async () => {
  await withServer(async (call) => {
    const a = randomBook();
    const b = randomBook();
    const ra = await call("POST", "/books", a);
    expectStatus(ra, 201);
    expectJson(ra, { id: 3, ...a }, "must answer the new book { id, title, author }, and the first new book gets id 3");
    const rb = await call("POST", "/books", b);
    expectStatus(rb, 201);
    expectJson(rb, { id: 4, ...b }, "the second new book must get id 4 (use nextId++)");
    const all = await call("GET", "/books");
    expectJson(all, [...START, { id: 3, ...a }, { id: 4, ...b }], "after two POSTs, GET /books must list 4 books (push the new book into the array)");
  });
});

test("B3: POST /books copies only title and author from the body", T, async () => {
  await withServer(async (call) => {
    const book = randomBook();
    const r = await call("POST", "/books", { ...book, id: randInt(50, 99), admin: true });
    expectStatus(r, 201);
    expectJson(r, { id: 3, ...book }, "copy ONLY title and author from req.body; the id comes from nextId, and extra fields like admin are dropped");
  });
});

test("B4: PUT /books/:id changes title and author, or answers 404", T, async () => {
  await withServer(async (call) => {
    const id = randInt(1, 2);
    const change = randomBook();
    const r = await call("PUT", "/books/" + id, change);
    expectStatus(r, 200);
    expectJson(r, { id, ...change }, `must answer the changed book with id ${id}`);
    const all = await call("GET", "/books");
    const want = START.map((b) => (b.id === id ? { id, ...change } : b));
    expectJson(all, want, `after PUT /books/${id}, GET /books must show the new title and author (change the book in the array)`);

    const missing = randInt(100, 999);
    const r404 = await call("PUT", "/books/" + missing, randomBook());
    expectStatus(r404, 404);
    expectJson(r404, { error: "Book not found" }, "a missing id must answer exactly { \"error\": \"Book not found\" }");
  });
});

test("B5: DELETE /books/:id removes the book, or answers 404", T, async () => {
  await withServer(async (call) => {
    const id = randInt(1, 2);
    const r = await call("DELETE", "/books/" + id);
    expectStatus(r, 200);
    expectJson(r, START[id - 1], "must answer the book that was removed");
    const all = await call("GET", "/books");
    expectJson(all, START.filter((b) => b.id !== id), `after DELETE /books/${id}, GET /books must list only the other book (use splice)`);
    const again = await call("DELETE", "/books/" + id);
    expectStatus(again, 404);
    expectJson(again, { error: "Book not found" }, "deleting the same book twice must answer { \"error\": \"Book not found\" }");
  });
});

test("B6: the first line of app.js names your own GitHub username", () => {
  const m = read("app.js").match(/\/\/\s*author:\s*(\S+)/i);
  assert.ok(m, "keep the comment // author: your-github-username at the top of app.js");
  const name = m[1];
  assert.notEqual(name.toLowerCase(), "your-github-username", "replace the placeholder with your real GitHub username");
  // PR_AUTHOR is the GitHub account that opened the Pull Request (set by Autograde).
  if (process.env.PR_AUTHOR) {
    assert.equal(name.toLowerCase(), process.env.PR_AUTHOR.toLowerCase(),
      `author comment says "${name}" but this Pull Request was opened by GitHub user "${process.env.PR_AUTHOR}"`);
  } else {
    realLog("  (running locally: the username match is checked automatically on your Pull Request)");
  }
});

// ---------- Part C ----------

test("C7: GET /books/:id finds the book (the bug is fixed), or answers 404", T, async () => {
  await withServer(async (call) => {
    const id = randInt(1, 2);
    const r = await call("GET", "/books/" + id);
    if (r.status === 404) {
      assert.fail(`GET /books/${id} still answers 404. req.params.id is TEXT ("${id}") but b.id is a NUMBER, so === is never true. Turn the text into a number first`);
    }
    expectStatus(r, 200);
    expectJson(r, START[id - 1], `must answer book ${id}`);
    const missing = randInt(100, 999);
    const r404 = await call("GET", "/books/" + missing);
    expectStatus(r404, 404);
    expectJson(r404, { error: "Book not found" }, "a missing id must still answer { \"error\": \"Book not found\" }");
  });
});

test("C8: a logger middleware prints the method and URL of every request, but never the body", T, async () => {
  await withServer(async (call) => {
    const word = pick(WORDS) + randInt(100, 999);
    const r = await call("GET", "/books?q=" + word);
    expectStatus(r, 200);
    assert.ok(logs.some((l) => l.includes("GET") && l.includes("/books?q=" + word)),
      `GET /books?q=${word} printed no log line like "GET /books?q=${word}". Write logger(req, res, next) that does console.log(req.method + " " + req.url) and then next(), and app.use(logger) ABOVE the routes`);

    const secret = "secret" + randInt(10000, 99999);
    const book = { title: "Diary " + secret, author: "Anon " + secret };
    logs = [];
    const p = await call("POST", "/books", book);
    expectStatus(p, 201);
    assert.ok(logs.some((l) => l.includes("POST") && l.includes("/books")), "POST /books printed no log line like \"POST /books\"");
    assert.ok(!logs.some((l) => l.includes(secret)), "the logger printed the request body. Print only the method and URL: a body can hold private data");
  });
});

test("C9: validateBook stops a bad POST with 400 and stores trimmed values", T, async () => {
  await withServer(async (call) => {
    const author = randomBook().author;
    const title = randomBook().title;
    const bad = [
      [{ author }, "title is required", "no title"],
      [{ title: "   ", author }, "title is required", "a title of only spaces"],
      [{ title: randInt(1, 99), author }, "title is required", "a title that is a number, not text"],
      [{ title }, "author is required", "no author"],
      [{ title, author: "  " }, "author is required", "an author of only spaces"],
    ];
    for (const [body, error, label] of bad) {
      const r = await call("POST", "/books", body);
      assert.equal(r.status, 400, `POST /books with ${label} must answer 400, but it answered ${r.status}. Use validateBook on the POST route`);
      expectJson(r, { error }, `with ${label} the answer must be exactly { "error": "${error}" }`);
    }
    const empty = await call("POST", "/books");
    assert.equal(empty.status, 400, `POST /books with no body at all must answer 400, but it answered ${empty.status}. Read the body with  req.body ?? {}  as in R20`);
    expectJson(empty, { error: "title is required" }, "with no body the answer must be { \"error\": \"title is required\" }");

    const all = await call("GET", "/books");
    expectJson(all, START, "a rejected POST must not add anything: GET /books must still list only the two starting books");

    const r = await call("POST", "/books", { title: "  " + title + "  ", author: " " + author + "   " });
    expectStatus(r, 201);
    expectJson(r, { id: 3, title, author }, "store title and author with the spaces at both ends removed (.trim())");
  });
});

test("C10: validateBook also guards PUT, and the book stays unchanged", T, async () => {
  await withServer(async (call) => {
    const id = randInt(1, 2);
    const r = await call("PUT", "/books/" + id, { title: "", author: randomBook().author });
    assert.equal(r.status, 400, `PUT /books/${id} with an empty title must answer 400, but it answered ${r.status}. Put validateBook on the PUT route too`);
    expectJson(r, { error: "title is required" }, "the answer must be exactly { \"error\": \"title is required\" }");
    const all = await call("GET", "/books");
    expectJson(all, START, "a rejected PUT must not change the book");
  });
});

test("C11: a title longer than 100 characters gets 400 \"title is too long\"", T, async () => {
  await withServer(async (call) => {
    const author = randomBook().author;
    const long = "x".repeat(randInt(101, 160));
    const r = await call("POST", "/books", { title: long, author });
    assert.equal(r.status, 400, `a ${long.length}-character title must answer 400, but it answered ${r.status}`);
    expectJson(r, { error: "title is too long" }, "the answer must be exactly { \"error\": \"title is too long\" }");
    const pr = await call("PUT", "/books/1", { title: long, author });
    assert.equal(pr.status, 400, `PUT with a ${long.length}-character title must answer 400 too, but it answered ${pr.status}`);

    const exact = "y".repeat(100);
    const ok = await call("POST", "/books", { title: exact + "   ", author });
    assert.equal(ok.status, 201, `a title of exactly 100 characters (after trim) is allowed and must answer 201, but it answered ${ok.status}. Check the TRIMMED length, and use > 100, not >= 100`);
  });
});

test("C12: an error handler answers 500 for a crash and 400 for broken JSON, with no inside details", T, async () => {
  await withServer(async (call) => {
    const boom = await call("GET", "/boom");
    assert.equal(boom.status, 500, `GET /boom must answer 500, but it answered ${boom.status}. Keep the /boom route`);
    assert.ok(boom.body !== undefined,
      "GET /boom answered with an HTML error page, not JSON. Add the error handler: app.use((err, req, res, next) => { ... }) with FOUR parameters, as the LAST app.use in app.js");
    assert.deepEqual(boom.body, { error: "Something went wrong" }, "for a crash the answer must be exactly { \"error\": \"Something went wrong\" }");
    assert.ok(!/kitchen|at .*\.js/.test(boom.text), "never send the error message or stack to the client; send a plain sentence");

    const broken = await call("POST", "/books", undefined, '{"title": "Half a book",');
    assert.equal(broken.status, 400, `a POST with broken JSON must answer 400, but it answered ${broken.status}. In the error handler use err.status when it is 400–499`);
    assert.deepEqual(broken.body, { error: "Bad request" }, "for broken JSON the answer must be exactly { \"error\": \"Bad request\" }");
  });
});

test("server.js is unchanged (start the app with npm start; edit app.js only)", () => {
  const src = read("server.js").replace(/\s+/g, " ").trim();
  const hash = crypto.createHash("sha256").update(src).digest("hex");
  assert.equal(hash, "c1650d77e9d8a2a220b40ee7e666dc6795c9c3c6079b94b1a6d2cd1a233b397b",
    "server.js was edited — undo your changes to it (git checkout -- server.js) and make your changes in app.js");
});

// ---------- Part D ----------

test("D: W1–W4 one-word answers are correct", () => {
  const answers = read("answers.md");
  const expected = { W1: "201", W2: "text", W3: "put", W4: "400" };
  for (const [key, want] of Object.entries(expected)) {
    // Greedy ".*:" takes the LAST colon on the line.
    const m = answers.match(new RegExp(`^- ${key}\\b.*:[ \\t]*(.*)$`, "m"));
    assert.ok(m, `the line for ${key} is missing from answers.md — don't delete lines`);
    const got = m[1].trim().replace(/[*_.`"]/g, "").toLowerCase();
    assert.ok(got, `${key}: write one word or number after the colon`);
    assert.equal(got, want, `${key}: "${m[1].trim()}" is not right — re-read R19 and R20 and try again`);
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
