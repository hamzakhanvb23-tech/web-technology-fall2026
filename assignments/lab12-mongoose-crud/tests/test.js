// Lab 12 tests — Node's built-in test runner, plus the packages pinned in this
// lab's package.json. Install them once, inside the lab folder:
//   cd assignments/lab12-mongoose-crud && npm ci && cd ../..
// Then run from the repository root with:
//   node --test assignments/lab12-mongoose-crud/tests/test.js
//
// The tests start a PRACTICE MongoDB in memory on this computer
// (mongodb-memory-server). No account and no connection string are needed.
// The first run downloads MongoDB once; later runs start in seconds.
// Before each test the books collection is emptied, so every test starts clean.
import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.join(import.meta.dirname, "..");
const read = (file) => fs.readFileSync(path.join(dir, file), "utf8");
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");

const WORDS = ["river", "garden", "lantern", "monsoon", "falcon", "harbour", "citadel", "orchard", "comet", "bazaar"];
const NAMES = ["Ayesha", "Bilal", "Fatima", "Hamza", "Sana", "Usman", "Zara", "Omar"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const randomTitle = () => `The ${pick(WORDS)} of ${pick(WORDS)} ${randInt(10, 99999)}`;
const randomAuthor = () => `${pick(NAMES)} ${pick(["Khan", "Malik", "Qureshi", "Raza"])} ${randInt(1, 999)}`;
const randomBook = () => ({ title: randomTitle(), author: randomAuthor() });
const short = (b) => ({ _id: String(b._id), title: b.title, author: b.author });
const byTitle = (a, b) => (a.title < b.title ? -1 : 1);

// ---------- setup: practice MongoDB + the student's app ----------

let mongoose, mem, server, base, Book, setupError, modelError, appError;
const realLog = console.log;
const realError = console.error;
let logs = [];

before(async () => {
  try {
    for (const pkg of ["express", "mongoose", "mongodb-memory-server"]) {
      if (!fs.existsSync(path.join(dir, "node_modules", pkg))) {
        throw new Error(`the package "${pkg}" is not installed. In Git Bash run:  cd assignments/lab12-mongoose-crud && npm ci && cd ../..   then run the tests again`);
      }
    }
    mongoose = (await import("mongoose")).default;
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    realLog("  Starting a practice MongoDB for the tests. The FIRST run downloads it (it can take several minutes)...");
    mem = await MongoMemoryServer.create();
    // The app reads its database address from MONGODB_URI, exactly like server.js does with .env.
    process.env.MONGODB_URI = mem.getUri("lab12-tests");
    await mongoose.connect(process.env.MONGODB_URI);
  } catch (err) {
    setupError = err;
    return;
  }

  try {
    Book = (await import(pathToFileURL(path.join(dir, "models", "Book.js")).href)).Book;
  } catch (err) {
    modelError = err;
  }

  try {
    const code = stripComments(read("app.js"));
    if (/\.listen\s*\(/.test(code)) throw new Error("app.js must not call app.listen(...). server.js and practice-server.js do that, and the tests start the app themselves. Remove it from app.js");
    if (/\.connect\s*\(/.test(code)) throw new Error("app.js must not call mongoose.connect(...). server.js and practice-server.js connect first, then start the app. Remove it from app.js");
    const mod = await import(pathToFileURL(path.join(dir, "app.js")).href);
    if (!mod.app || typeof mod.app.use !== "function") throw new Error("app.js must export the app. Keep the line:  export const app = express();");
    server = http.createServer(mod.app);
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    base = `http://127.0.0.1:${server.address().port}`;
  } catch (err) {
    appError = err;
  }
}, { timeout: process.env.CI ? 480000 : Infinity });

after(async () => {
  console.log = realLog;
  console.error = realError;
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose) await mongoose.disconnect();
  if (mem) await mem.stop();
});

// Every test starts with an empty books collection.
beforeEach(async () => {
  if (!setupError) await mongoose.connection.db.collection("books").deleteMany({});
});

function needDb() {
  if (setupError) assert.fail(`the practice MongoDB could not start: ${setupError.message}`);
}
function needModel() {
  needDb();
  if (modelError) assert.fail(`models/Book.js could not be loaded: ${modelError.message}. Run  npm run practice  inside the lab folder to see the error and its line number`);
  assert.ok(Book && typeof Book.find === "function" && Book.modelName === "Book",
    'models/Book.js must export the model. Keep the line:  export const Book = mongoose.model("Book", bookSchema);');
}
function needApp() {
  needDb();
  if (appError) assert.fail(appError.message.startsWith("app.js") ? appError.message
    : `app.js could not be loaded: ${appError.message}. Run  npm run practice  inside the lab folder to see the error and its line number`);
}

// The books collection, read and written directly (not through your model).
const books = () => mongoose.connection.db.collection("books");
async function seed(list) {
  const docs = list.map((b) => ({ read: false, ...b }));
  await books().insertMany(docs);
  return docs.map((d) => ({ ...d, _id: String(d._id) }));
}
const oid = (id) => new mongoose.Types.ObjectId(id);
const missingId = () => new mongoose.Types.ObjectId().toString();
const badId = () => pick(["abc", "12345", "book" + randInt(1, 99)]);

// call("POST", "/books", { title: "x" }) -> { status, body, text, what }
async function call(method, url, body) {
  needApp();
  const options = { method, signal: AbortSignal.timeout(5000) };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  logs = [];
  console.log = (...args) => logs.push(args.join(" "));
  console.error = (...args) => logs.push(args.join(" "));
  let res;
  try {
    res = await fetch(base + url, options);
  } catch (err) {
    assert.fail(`${method} ${url} got no answer within 5 seconds. Did a route forget to send a response, or forget await?`);
  } finally {
    console.log = realLog;
    console.error = realError;
  }
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = undefined; }
  return { status: res.status, body: json, text, what: `${method} ${url}` };
}

// Check the status code, with a plain-English hint for the usual mistakes.
function expectStatus(r, want) {
  if (r.status === want) return;
  let hint = "";
  const missing = r.text.match(/Cannot (GET|POST|PUT|DELETE) ([^<\s]+)/);
  if (r.status === 404 && missing) {
    const route = missing[2].replace(/\/[0-9a-f]{24}/, "/:id").replace(/\/(abc|12345|book\d+)/, "/:id");
    hint = ` Express has no route for ${missing[1]} ${route} — did you write app.${missing[1].toLowerCase()}("${route}", ...)?`;
  } else if (r.status === 500) {
    const why = logs.find((l) => l.startsWith("Error:"));
    hint = ` Your route went into catch${why ? ` and logged "${why}"` : ""}.`;
    if (/Cast to ObjectId failed/i.test(why || "")) hint += " The id has the wrong shape: write the checkId guard and put it on this route.";
  }
  assert.fail(`${r.what} should answer status ${want}, but it answered ${r.status}.${hint} (body: ${r.text.slice(0, 140)})`);
}
function expect404(r) {
  expectStatus(r, 404);
  assert.deepEqual(r.body, { error: "Book not found" }, `${r.what} must answer exactly { "error": "Book not found" }`);
}
const T = { timeout: 20000 };

// ---------- Part B ----------

test("B1: models/Book.js: title and author are required text, trimmed, at most 100 characters", T, async () => {
  needModel();
  assert.equal(Book.collection.collectionName, "books", 'name the model "Book", so Mongoose uses the collection "books"');
  for (const name of ["title", "author"]) {
    const p = Book.schema.path(name);
    assert.ok(p, `the schema in models/Book.js has no "${name}" field`);
    assert.equal(p.instance, "String", `"${name}" must be { type: String, ... }`);
    assert.equal(p.isRequired, true, `"${name}" must have required: true`);
    assert.equal(p.options.trim, true, `"${name}" must have trim: true`);
    const max = Array.isArray(p.options.maxlength) ? p.options.maxlength[0] : p.options.maxlength;
    assert.equal(max, 100, `"${name}" must have maxlength: 100`);
  }
  await assert.rejects(Book.create({ author: randomAuthor() }), { name: "ValidationError" },
    "Book.create without a title must be refused (required: true)");
  await assert.rejects(Book.create({ title: "z".repeat(randInt(101, 150)), author: randomAuthor() }), { name: "ValidationError" },
    "Book.create with a title longer than 100 characters must be refused (maxlength: 100)");
  const b = randomBook();
  const made = await Book.create({ title: "  " + b.title + "  ", author: " " + b.author + " " });
  const stored = await books().findOne({ _id: made._id });
  assert.deepEqual(short(stored), { _id: String(made._id), ...b }, "the spaces at both ends must be removed before saving (trim: true)");
});

test("B2: GET /books/:id answers one book, or 404 for a missing or wrongly shaped id", T, async () => {
  needApp();
  const list = await seed([randomBook(), randomBook(), randomBook()]);
  const one = pick(list);
  const r = await call("GET", "/books/" + one._id);
  expectStatus(r, 200);
  assert.ok(r.body && r.body._id, `${r.what} must answer the book as JSON, with its _id`);
  assert.deepEqual(short(r.body), short(one), `${r.what} must answer the book with that _id (use await Book.findById(req.params.id))`);

  expect404(await call("GET", "/books/" + missingId()));
  expect404(await call("GET", "/books/" + badId()));
});

test("B3: POST /books saves a new book in MongoDB and answers 201", T, async () => {
  needApp();
  const b = randomBook();
  const r = await call("POST", "/books", { ...b, price: randInt(100, 999) });
  expectStatus(r, 201);
  assert.ok(r.body && /^[0-9a-f]{24}$/.test(String(r.body._id)), `${r.what} must answer the saved book, including the _id MongoDB gave it (use await Book.create(...))`);
  assert.deepEqual({ title: r.body.title, author: r.body.author }, b, `${r.what} must answer the title and author that were sent`);
  assert.equal(r.body.price, undefined, "copy only title and author from req.body");
  const stored = await books().findOne({ _id: oid(r.body._id) });
  assert.ok(stored, "the new book is not in the books collection — did you await Book.create(...)?");
  assert.deepEqual(short(stored), short(r.body), "the saved book in MongoDB must have the same title and author");

  const bad = await call("POST", "/books", { author: randomAuthor() });
  assert.equal(bad.status, 400, `POST /books with no title must answer 400, but it answered ${bad.status}. Put validateBook on the POST route`);
  assert.deepEqual(bad.body, { error: "title is required" }, 'with no title the answer must be { "error": "title is required" }');
  assert.equal(await books().countDocuments(), 1, "a rejected POST must not save anything");
});

test("B4: PUT /books/:id updates the book in MongoDB, or answers 404", T, async () => {
  needApp();
  const [a, other] = await seed([randomBook(), randomBook()]);
  const change = randomBook();
  const r = await call("PUT", "/books/" + a._id, change);
  expectStatus(r, 200);
  assert.ok(r.body && r.body._id, `${r.what} must answer the book as JSON`);
  if (r.body.title === a.title) assert.fail(`${r.what} answered the OLD book. Pass { returnDocument: "after" } to findByIdAndUpdate so it answers the updated one`);
  assert.deepEqual(short(r.body), { _id: a._id, ...change }, `${r.what} must answer the updated book`);
  assert.deepEqual(short(await books().findOne({ _id: oid(a._id) })), { _id: a._id, ...change }, "the book in MongoDB must have the new title and author");
  assert.deepEqual(short(await books().findOne({ _id: oid(other._id) })), short(other), "PUT must change only the book with that _id");

  expect404(await call("PUT", "/books/" + missingId(), randomBook()));
  expect404(await call("PUT", "/books/" + badId(), randomBook()));
  const bad = await call("PUT", "/books/" + a._id, { title: "  ", author: randomAuthor() });
  assert.equal(bad.status, 400, `PUT with an empty title must answer 400, but it answered ${bad.status}. Put validateBook on the PUT route`);
  assert.deepEqual(short(await books().findOne({ _id: oid(a._id) })), { _id: a._id, ...change }, "a rejected PUT must not change the book");
});

test("B5: DELETE /books/:id removes the book from MongoDB, or answers 404", T, async () => {
  needApp();
  const list = await seed([randomBook(), randomBook(), randomBook()]);
  const gone = pick(list);
  const r = await call("DELETE", "/books/" + gone._id);
  expectStatus(r, 200);
  assert.ok(r.body && r.body._id, `${r.what} must answer the deleted book as JSON`);
  assert.deepEqual(short(r.body), short(gone), `${r.what} must answer the book that was deleted`);
  assert.equal(await books().findOne({ _id: oid(gone._id) }), null, "the book is still in MongoDB — use await Book.findByIdAndDelete(req.params.id)");
  assert.equal(await books().countDocuments(), 2, "DELETE must remove only that one book");
  expect404(await call("DELETE", "/books/" + gone._id));
  expect404(await call("DELETE", "/books/" + badId()));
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

test("C7: GET /books answers every book in MongoDB (the missing await is fixed)", T, async () => {
  needApp();
  const empty = await call("GET", "/books");
  if (empty.status === 500 || (empty.body && !Array.isArray(empty.body))) {
    assert.fail(`GET /books answered ${empty.status} ${empty.text.slice(0, 80)} instead of a list. Without await, Book.find() gives back an unfinished query, not the books. Write: const books = await Book.find();`);
  }
  expectStatus(empty, 200);
  assert.deepEqual(empty.body, [], "with no books in the collection GET /books must answer []");

  const list = await seed(Array.from({ length: randInt(2, 5) }, randomBook));
  const r = await call("GET", "/books");
  expectStatus(r, 200);
  assert.ok(Array.isArray(r.body), "GET /books must answer a JSON array");
  assert.deepEqual(r.body.map(short).sort(byTitle), list.map(short).sort(byTitle), `GET /books must answer all ${list.length} books in the collection`);
});

test("C8: a new book has read: false, and POST ignores read from the body", T, async () => {
  needModel();
  const p = Book.schema.path("read");
  assert.ok(p, 'the schema in models/Book.js has no "read" field');
  assert.equal(p.instance, "Boolean", '"read" must be { type: Boolean, ... }');
  assert.equal(p.defaultValue, false, '"read" must have default: false');
  needApp();
  const b = randomBook();
  const r = await call("POST", "/books", { ...b, read: true });
  expectStatus(r, 201);
  assert.equal(r.body.read, false, "a new book must answer read: false, even if the body says read: true (copy only title and author)");
  assert.equal((await books().findOne({ _id: oid(r.body._id) })).read, false, "the saved book must have read: false");
});

test("C9: GET /books?author=Name answers only that author's books", T, async () => {
  needApp();
  const [a1, a2] = [randomAuthor(), randomAuthor() + "x"];
  const mine = Array.from({ length: randInt(2, 3) }, () => ({ title: randomTitle(), author: a1 }));
  const theirs = Array.from({ length: randInt(1, 2) }, () => ({ title: randomTitle(), author: a2 }));
  const list = await seed([...theirs, ...mine].sort(() => Math.random() - 0.5));

  const r = await call("GET", "/books?author=" + encodeURIComponent(a1));
  expectStatus(r, 200);
  assert.ok(Array.isArray(r.body), `${r.what} must answer a JSON array`);
  assert.deepEqual(r.body.map(short).sort(byTitle), list.filter((b) => b.author === a1).map(short).sort(byTitle),
    `${r.what} must answer only the ${mine.length} books by ${a1} (use Book.find({ author: req.query.author }))`);

  const none = await call("GET", "/books?author=" + encodeURIComponent("Nobody " + randInt(1, 999)));
  expectStatus(none, 200);
  assert.deepEqual(none.body, [], "an author with no books must answer []");

  const all = await call("GET", "/books");
  expectStatus(all, 200);
  assert.equal(Array.isArray(all.body) && all.body.length, list.length, "with no ?author= GET /books must still answer every book");
});

test("C10: PUT /books/:id/read marks a book as read", T, async () => {
  needApp();
  const [a, other] = await seed([randomBook(), randomBook()]);
  const r = await call("PUT", `/books/${a._id}/read`);
  expectStatus(r, 200);
  assert.ok(r.body && r.body._id, `${r.what} must answer the book as JSON`);
  assert.equal(String(r.body._id), a._id, `${r.what} must answer the book with that _id`);
  assert.equal(r.body.read, true, `${r.what} must answer the UPDATED book with read: true (use returnDocument: "after")`);
  assert.equal((await books().findOne({ _id: oid(a._id) })).read, true, "the book in MongoDB must now have read: true");
  assert.equal((await books().findOne({ _id: oid(other._id) })).read, false, "only the book with that _id may change");
  expect404(await call("PUT", `/books/${missingId()}/read`));
  expect404(await call("PUT", `/books/${badId()}/read`));
});

test("C11: no connection string in your code, and no .env file in your Pull Request", () => {
  for (const file of ["app.js", path.join("models", "Book.js")]) {
    assert.ok(!/mongodb(\+srv)?:\/\//i.test(read(file)),
      `${file} contains a MongoDB connection string. Delete it: the address lives only in .env, which is never committed. If it was a real one, change that database password now`);
  }
  if (process.env.CI) {
    assert.ok(!fs.existsSync(path.join(dir, ".env")),
      "your Pull Request contains a .env file. Remove it (git rm --cached .env), commit, push, and change your database password: it is now public");
  }
});

test("given files are unchanged (server.js, practice-server.js, .env.example, .gitignore)", () => {
  const expected = {
    "server.js": "24d77bcc2d8bcfadb85bbf30377fe9cd71656c0c97c7c749a6a6918f7ddb3de8",
    "practice-server.js": "2f1f666f534ca6c732e98be1f7fda4ed3430d01372f8e4f32228d490925e6794",
    ".env.example": "17a4e65d2e81500346876eeb4b7399c767a01ee2db52c650abe5b4ab9ae401e0",
    ".gitignore": "1e18b0c54b0e38de619d95b50bd04b1fc075f26b61045b315b04ac4fb6497d2b",
  };
  for (const [file, want] of Object.entries(expected)) {
    const src = read(file).replace(/\s+/g, " ").trim();
    const hash = crypto.createHash("sha256").update(src).digest("hex");
    assert.equal(hash, want, `${file} was edited — undo your changes to it (git checkout -- ${file}). Put your connection string only in .env, and your code only in app.js and models/Book.js`);
  }
});

// ---------- Part D ----------

test("D: W1–W4 one-word answers are correct", () => {
  const answers = read("answers.md");
  const expected = { W1: "null", W2: "document", W3: "async", W4: "books" };
  for (const [key, want] of Object.entries(expected)) {
    // Greedy ".*:" takes the LAST colon on the line.
    const m = answers.match(new RegExp(`^- ${key}\\b.*:[ \\t]*(.*)$`, "m"));
    assert.ok(m, `the line for ${key} is missing from answers.md — don't delete lines`);
    const got = m[1].trim().replace(/[*_.`"]/g, "").toLowerCase();
    assert.ok(got, `${key}: write one word after the colon`);
    assert.equal(got, want, `${key}: "${m[1].trim()}" is not right — re-read R21 and R22 and try again`);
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
