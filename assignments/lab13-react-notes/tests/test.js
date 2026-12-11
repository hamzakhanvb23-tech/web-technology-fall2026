// Lab 13 tests — they run YOUR React code from index.html inside Node, in a
// simulated browser (jsdom), then click and type like a user would.
//
// They need four packages (listed in package.json). Install them ONCE, from
// the repository root:
//   cd assignments/lab13-react-notes && npm ci --ignore-scripts && cd ../..
// Then run, from the repository root:
//   node --test assignments/lab13-react-notes/tests/test.js
//
// Why each package is here (none of them is used by the page in the browser):
//   react, react-dom    the same React 18.3.1 the page loads from the CDN
//   @babel/standalone   the same Babel 7.26.4 the page uses to turn JSX into JavaScript
//   jsdom               a simulated browser page, so React can draw and we can click
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const util = require("node:util");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const html = read("index.html");
const API_URL = "http://localhost:3000/notes";
const SCRIPT_RE = /<script type="text\/babel">([\s\S]*?)<\/script>/i;

// ---------- the simulated browser ----------

let pkgError = null;
let JSDOM, Babel;
try {
  ({ JSDOM } = require("jsdom"));
  Babel = require("@babel/standalone");
} catch (e) {
  pkgError = e.message.split("\n")[0];
}

let React, ReactDOMClient, act;
const reactErrors = []; // every console.error React prints (warnings about keys, class, ...)
function setupBrowser() {
  if (React) return;
  if (pkgError) {
    assert.fail(`the test packages are not installed (${pkgError}).\n` +
      "Run this once from the repository root, then run the tests again:\n" +
      "  cd assignments/lab13-react-notes && npm ci --ignore-scripts && cd ../..");
  }
  const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { url: "http://localhost/" });
  global.window = dom.window;
  global.document = dom.window.document;
  global.IS_REACT_ACT_ENVIRONMENT = true; // tells React that a test is driving it
  React = require("react");
  ReactDOMClient = require("react-dom/client");
  act = React.act;
  console.error = (...args) => reactErrors.push(util.format(...args));
}

// A fake copy of the notes API (like mock_api.js), with new random notes for every test.
// Only the FIRST GET is answered, so a fetch that repeats cannot hide a bug.
function makeServer(notes) {
  let release;
  const firstGet = new Promise((resolve) => (release = resolve));
  const reply = (status, body) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => JSON.parse(JSON.stringify(body)),
    text: async () => JSON.stringify(body),
  });
  const server = { gets: 0, posts: [], release: () => release() };
  server.fetch = (url, options = {}) => {
    if (String(url) !== API_URL) {
      return Promise.reject(new TypeError(`fetch was called with "${url}" — keep using API_URL`));
    }
    const method = String(options.method || "GET").toUpperCase();
    if (method === "GET") {
      server.gets++;
      if (server.gets > 1) return new Promise(() => {}); // never answered
      // The list is frozen: notes.push(...) on it fails, as the lecture says
      // React needs a NEW list, not the old one changed.
      return firstGet.then(() => ({ ...reply(200, notes), json: async () => Object.freeze(JSON.parse(JSON.stringify(notes))) }));
    }
    if (method === "POST") {
      let body = {};
      try { body = JSON.parse(options.body || "{}"); } catch { /* bad JSON gets a 400 below */ }
      server.posts.push({ options, body });
      const ok = (v) => typeof v === "string" && v.trim() !== "";
      if (!ok(body.title) || !ok(body.text)) return Promise.resolve(reply(400, { error: "title and text are required" }));
      return Promise.resolve(reply(201, { _id: randomId(), title: body.title.trim(), text: body.text.trim() }));
    }
    return Promise.resolve(reply(404, { error: "Not found" }));
  };
  return server;
}

// Turns the JSX inside <script type="text/babel"> into JavaScript (as the browser
// does) and runs it. Returns your components. ReactDOM is replaced with a dummy so
// the last line of your script draws nothing; each test draws what it needs itself.
function loadStudentCode(fetchImpl) {
  setupBrowser();
  const m = html.match(SCRIPT_RE);
  assert.ok(m, 'index.html no longer has its <script type="text/babel"> ... </script> block. ' +
    "Undo your changes outside it (git checkout -- index.html) and redo your work inside it.");
  // Pad with empty lines so error messages give the line number in index.html.
  const start = m.index + m[0].indexOf(">") + 1;
  const pad = "\n".repeat((html.slice(0, start).match(/\n/g) || []).length);
  let code;
  try {
    code = Babel.transform(pad + m[1], { presets: ["react"], filename: "index.html" }).code;
  } catch (e) {
    assert.fail(`your JSX has a mistake, so the page cannot run at all. Babel says:\n${e.message}`);
  }
  const names = ["Note", "NotesApp", "App"];
  const exportsLine = "\n;return {" + names.map((n) => `${n}: typeof ${n} === "function" ? ${n} : undefined`).join(", ") + "};";
  const fakeReactDOM = { createRoot: () => ({ render() {}, unmount() {} }) };
  const quietConsole = Object.assign(Object.create(console), { log() {}, info() {} });
  try {
    return new Function("React", "ReactDOM", "fetch", "console", code + exportsLine)(React, fakeReactDOM, fetchImpl, quietConsole);
  } catch (e) {
    assert.fail(`your code crashed before anything was drawn: ${e.message}`);
  }
}

// Let every pending fetch / state change finish, the way time passes in a browser.
async function settle() {
  await act(async () => {
    for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
  });
}

async function mount(element, name) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = ReactDOMClient.createRoot(container);
  try {
    await act(async () => root.render(element));
  } catch (e) {
    assert.fail(`${name} crashed while drawing: ${e.message}`);
  }
  return { container, root, unmount: async () => { await act(async () => root.unmount()); container.remove(); } };
}

async function mountNotesApp(notes, { release = true } = {}) {
  const server = makeServer(notes);
  const app = loadStudentCode(server.fetch);
  assert.ok(app.NotesApp, "the NotesApp component is missing — don't rename or delete function NotesApp()");
  const view = await mount(React.createElement(app.NotesApp), "NotesApp");
  if (release) {
    server.release();
    try { await settle(); } catch (e) { assert.fail(`NotesApp crashed after the notes arrived: ${e.message}`); }
  }
  return { ...view, server, app };
}

async function typeInto(input, value) {
  const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  await act(async () => {
    setValue.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

async function click(el) {
  await act(async () => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
  await settle();
}

const clean = (s) => String(s).replace(/\s+/g, " ").trim();
const items = (container) => [...container.querySelectorAll("li")];
const buttonNamed = (container, name) => [...container.querySelectorAll("button")].find((b) => clean(b.textContent) === name);

// ---------- random data, so hard-coded answers fail ----------

const WORDS = ["Buy", "milk", "Call", "Sara", "rice", "Read", "R24", "Fix", "bike", "Pay", "bill", "Visit", "Ali", "Bake", "bread", "Plan", "trip"];
const pick = (list) => list[crypto.randomInt(list.length)];
const randomId = () => crypto.randomBytes(6).toString("hex");
const randomTitle = () => `${pick(WORDS)} ${pick(WORDS)} ${crypto.randomInt(10, 99)}`;
const randomText = () => `${pick(WORDS).toLowerCase()} ${crypto.randomInt(100, 999)} ${pick(WORDS).toLowerCase()}`;
const randomNotes = (min, max) => Array.from({ length: crypto.randomInt(min, max + 1) }, () => ({ _id: randomId(), title: randomTitle(), text: randomText() }));

function checkListShows(container, notes) {
  const lis = items(container);
  assert.equal(lis.length, notes.length,
    `the API sent ${notes.length} notes, so the list must have ${notes.length} <li> items — found ${lis.length}`);
  notes.forEach((n, i) => {
    assert.ok(clean(lis[i].textContent).startsWith(`${n.title}: ${n.text}`),
      `note ${i + 1} must start with "${n.title}: ${n.text}" — found "${clean(lis[i].textContent)}"`);
  });
}

// ---------- Part B ----------

test("B1: a Note component shows its title and text props in one <li>", async () => {
  const app = loadStudentCode(makeServer([]).fetch);
  assert.ok(app.Note, "there is no Note component — write function Note(props) { ... } where the Part B1 comment is (capital N)");
  const title = randomTitle();
  const text = randomText();
  const view = await mount(React.createElement("ul", null, React.createElement(app.Note, { title, text })), "Note");
  const lis = items(view.container);
  assert.equal(lis.length, 1, `<Note title="${title}" text="${text}" /> must draw exactly one <li> — it drew ${lis.length}`);
  assert.ok(clean(lis[0].textContent).startsWith(`${title}: ${text}`),
    `<Note title="${title}" text="${text}" /> must show "${title}: ${text}" — it showed "${clean(lis[0].textContent)}". Use props.title and props.text, not fixed words.`);
  await view.unmount();
});

test("B2: NotesApp draws every fetched note with <Note key=... />", async () => {
  const m = html.match(SCRIPT_RE);
  assert.ok(m && /<Note\b/.test(m[1]), "NotesApp must use your component: inside notes.map(...) draw <Note key={n._id} title={n.title} text={n.text} />");
  const notes = randomNotes(2, 5);
  const view = await mountNotesApp(notes);
  checkListShows(view.container, notes);
  const keyWarning = reactErrors.find((e) => /unique "key" prop/.test(e)); // printed once per run
  assert.ok(!keyWarning, 'React warns that a list item has no key — give each <Note /> key={n._id}');
  await view.unmount();
});

test('B3: a <p className="count"> shows "Number of notes: N" and redraws when the notes arrive', async () => {
  const notes = randomNotes(2, 6);
  const view = await mountNotesApp(notes, { release: false });
  const count = view.container.querySelector(".count");
  assert.ok(count, 'there is no element with className="count" — add <p className="count">...</p> under the <h2>');
  // React prints this warning only once per run, so look at every warning so far.
  assert.ok(!reactErrors.some((e) => /Invalid DOM property `class`/.test(e)), "in JSX write className, not class");
  assert.equal(clean(count.textContent), "Number of notes: 0",
    `on the first draw (before the fetch ends) it must say "Number of notes: 0" — found "${clean(count.textContent)}"`);
  view.server.release();
  await settle();
  assert.equal(clean(view.container.querySelector(".count").textContent), `Number of notes: ${notes.length}`,
    `the API sent ${notes.length} notes, so it must say "Number of notes: ${notes.length}". Use {notes.length}, not a fixed number.`);
  await view.unmount();
});

test("B4: Add sends a POST and the saved note appears at the end of the list", async () => {
  const notes = randomNotes(1, 4);
  const view = await mountNotesApp(notes);
  const titleBox = view.container.querySelector('input[placeholder="Title"]');
  const textBox = view.container.querySelector('input[placeholder="Text"]');
  const add = buttonNamed(view.container, "Add");
  assert.ok(titleBox && textBox && add, 'keep the two boxes (placeholder "Title" and "Text") and the Add button');
  const title = randomTitle();
  const text = randomText();
  await typeInto(titleBox, title);
  await typeInto(textBox, text);
  await click(add);
  assert.equal(view.server.posts.length, 1, "clicking Add must send one POST to API_URL");
  assert.deepEqual({ title: view.server.posts[0].body.title, text: view.server.posts[0].body.text }, { title, text },
    "the POST body must be the title and text that were typed in");
  const shown = clean((view.container.querySelector(".error") || {}).textContent || "");
  assert.ok(!/extensible|read only|frozen/i.test(shown),
    `the page says "${shown}". Don't change the old list with push: make a NEW list, [...notes, created], and pass it to setNotes.`);
  const lis = items(view.container);
  assert.equal(lis.length, notes.length + 1,
    `after Add the list must have ${notes.length + 1} items, but it has ${lis.length}. ` +
    "Where the Part B4 comment is, call setNotes with a NEW list: all the old notes, then created.");
  assert.ok(clean(lis[lis.length - 1].textContent).startsWith(`${title}: ${text}`),
    `the new note must be LAST and show "${title}: ${text}" — found "${clean(lis[lis.length - 1].textContent)}"`);
  assert.equal(titleBox.value + textBox.value, "", "after a successful Add both boxes must be empty again");
  await view.unmount();
});

test("B5: the first line of your script names your own GitHub username", () => {
  const m = html.match(SCRIPT_RE);
  const tag = m && m[1].match(/\/\/\s*author:\s*(\S+)/i);
  assert.ok(tag, "keep the line // author: your-github-username at the top of the <script type=\"text/babel\"> block");
  const name = tag[1];
  assert.notEqual(name.toLowerCase(), "your-github-username", "replace the placeholder with your real GitHub username");
  // PR_AUTHOR is the GitHub account that opened the Pull Request (set by Autograde).
  if (process.env.PR_AUTHOR) {
    assert.equal(name.toLowerCase(), process.env.PR_AUTHOR.toLowerCase(),
      `author line says "${name}" but this Pull Request was opened by GitHub user "${process.env.PR_AUTHOR}"`);
  } else {
    console.log("  (running locally: the username match is checked automatically on your Pull Request)");
  }
});

test('B: only the code inside <script type="text/babel"> was changed', () => {
  const outside = html.replace(SCRIPT_RE, '<script type="text/babel"></script>').replace(/\s+/g, " ").trim();
  const pageHash = crypto.createHash("sha256").update(outside).digest("hex");
  assert.equal(pageHash, "bbc79afafb3b84fd9f38ec5d0d54debf2e17a283079c452c60f5dfb921c3c6f2",
    'index.html was changed OUTSIDE the <script type="text/babel"> block. Copy your script code somewhere safe, ' +
    "run git checkout -- index.html, then paste your code back inside the block.");
  const mock = read("mock_api.js").replace(/\s+/g, " ").trim();
  const mockHash = crypto.createHash("sha256").update(mock).digest("hex");
  assert.equal(mockHash, "ec8f8c6bf3913a3c0b5934516b3141edc5e7e80408bcc5458ac9e2c8e3b7154c", "mock_api.js was edited — undo it with git checkout -- mock_api.js");
});

// ---------- Part C ----------

test("C6: the notes are fetched only ONCE (useEffect has [])", async () => {
  const notes = randomNotes(2, 4);
  const view = await mountNotesApp(notes);
  const titleBox = view.container.querySelector('input[placeholder="Title"]');
  if (titleBox) await typeInto(titleBox, randomTitle()); // typing redraws NotesApp
  await settle();
  assert.equal(view.server.gets, 1,
    `the notes were fetched ${view.server.gets} times, but must be fetched once. ` +
    "A useEffect with no [] runs after EVERY draw. Add [] as the second argument of useEffect.");
  await view.unmount();
});

test('C7: each note has its own "Likes: N" button that counts its own clicks', async () => {
  const notes = randomNotes(2, 4);
  const view = await mountNotesApp(notes);
  const likeButton = (li) => [...li.querySelectorAll("button")].find((b) => /^Likes:/.test(clean(b.textContent)));
  const lis = items(view.container);
  assert.equal(lis.length, notes.length, "finish Part B2 first: the list must show every fetched note");
  lis.forEach((li, i) => {
    const b = likeButton(li);
    assert.ok(b, `note ${i + 1} has no button showing "Likes: 0" inside its <li> — add it in your Note component`);
    assert.equal(clean(b.textContent), "Likes: 0", `before any click the button must say "Likes: 0" — found "${clean(b.textContent)}"`);
  });
  const which = crypto.randomInt(notes.length);
  const clicks = crypto.randomInt(1, 5);
  for (let i = 0; i < clicks; i++) await click(likeButton(items(view.container)[which]));
  items(view.container).forEach((li, i) => {
    const want = i === which ? clicks : 0;
    assert.equal(clean(likeButton(li).textContent), `Likes: ${want}`,
      i === which
        ? `note ${i + 1} was clicked ${clicks} times, so it must say "Likes: ${clicks}". Use useState inside Note and call its setter in onClick.`
        : `only note ${which + 1} was clicked, but note ${i + 1} changed too. Each Note must keep its OWN likes with useState inside the Note component.`);
  });
  await view.unmount();
});

// ---------- Part D ----------

test("D: W1–W4 one-word answers are correct", () => {
  const answers = read("answers.md");
  const expected = { W1: "setcount", W2: "classname", W3: "once", W4: "201" };
  for (const [key, want] of Object.entries(expected)) {
    // Greedy ".*:" takes the LAST colon on the line.
    const m = answers.match(new RegExp(`^- ${key}\\b.*:[ \\t]*(.*)$`, "m"));
    assert.ok(m, `the line for ${key} is missing from answers.md — don't delete lines`);
    const got = m[1].trim().replace(/[*_.`]/g, "").toLowerCase();
    assert.ok(got, `${key}: write one word or number after the colon`);
    assert.equal(got, want, `${key}: "${m[1].trim()}" is not right — re-read R24 (and R23) and try again`);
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
