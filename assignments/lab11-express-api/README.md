# Lab 11 — Express Routes, Middleware and Validation

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lectures 19–20 · read Student Reader R19 and R20 first |
| **Released** | Week 10 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab11-express-api` |
| **Files you edit** | `app.js`, `answers.md` — **do not edit `server.js`** (a test checks it), `package.json` or `package-lock.json` |
| **Tests** | `tests/test.js` (Node's built-in test runner, plus the `express` package — install it once with `npm ci`, see below) |
| **You need** | A laptop or a university PC with Git, Node.js 22, VS Code (or any editor) and a browser |

This is a take-home lab. There is no lab session, so **nobody will walk you
through it**. Read every line of this sheet before you start. Do the parts in
order.

You build a small **books API**, the same shape as the notes API from the
lectures. A book has an `id`, a `title` and an `author`. The books live in an
**array in memory**, so they are lost every time the server stops. That is
fine for this lab; Lab 12 fixes it with a database.

---

## Before you start (required)

1. Read **R19 — Express: Routes and REST** and **R20 — Express: Middleware,
   JSON Body, Validation, Status Codes**.
2. Optional reading: the Express guides **Hello world** and **Basic routing**,
   https://expressjs.com/en/starter/hello-world.html and
   https://expressjs.com/en/starter/basic-routing.html
3. Install the packages **once**. In Git Bash, from the repository root:
   ```bash
   cd assignments/lab11-express-api
   npm ci
   ```
   `npm ci` installs exactly the versions in `package-lock.json` into a
   `node_modules/` folder. Git ignores that folder, so it is never committed.
   Use `npm ci`, **not** `npm install`: `npm install` can change
   `package-lock.json`. Never run `npm install <some-package>` in this lab.

## How the files fit together

| File | What it does |
|---|---|
| `app.js` | **Builds** the app (middleware, routes, error handler) and exports it with `export const app = express();`. **You edit this.** |
| `server.js` | **Starts** the app with `app.listen(...)`. Given. Do not edit it. |
| `client.js` | Sends POST, PUT and DELETE requests for you (the address bar can only send GET). You may change it. |

The tests load `app.js` and start it themselves on a free port. So **never
call `app.listen` inside `app.js`**. If you do, every test fails with a message
that says so.

---

## Part A — Follow along (not marked, but do it)

Stay in the `assignments/lab11-express-api` folder in Git Bash.

1. Run `npm start`. You should see `Books API running at http://localhost:3000`.
   The terminal is now busy running the server. Leave it open.
2. In the browser open `http://localhost:3000/books`. You see the two books as
   JSON.
3. Open `http://localhost:3000/books/1`. You get `{"error":"Book not found"}`,
   but book 1 exists! That is a bug. You fix it in Part C.
4. Open a **second** Git Bash window in the same folder and run
   `node client.js`. Each line shows a request, its status code and the answer.
   Many say `404` and `Cannot POST`: those routes do not exist yet.
5. In `app.js`, above the `/boom` route, paste
   `app.get("/hello", (req, res) => { res.send("Hi"); });`. Save. Refresh
   `http://localhost:3000/hello`. It still fails: the server runs the **old**
   code. In the first window press `Ctrl + C`, run `npm start` again, and
   refresh. Now you see `Hi`. **After every change: stop and start again.**
6. Delete the `/hello` line. Do Part B.

---

## Part B — Routes, in `app.js` (tested)

Use the starter's `books` array and `nextId`. Every answer is JSON
(`res.json(...)`).

1. `GET /books` already answers every book. Add the **query**:
   `GET /books?q=word` answers only the books whose title contains the word,
   ignoring upper and lower case (`?q=CODE` finds `Clean Code`). If no title
   contains it, answer an empty array `[]`. Without `?q=`, answer every book.
2. `POST /books` creates a book from the JSON body. It gets the next id
   (`nextId++`, so the first new book is `3`), is pushed into the array, and
   is sent back with status **201**:
   `{ "id": 3, "title": "...", "author": "..." }`.
3. `POST /books` copies **only** `title` and `author` from `req.body`. Extra
   fields in the body (for example `"admin": true`) are dropped.
4. `PUT /books/:id` replaces the title and author of that book and answers the
   changed book (status 200). If there is no book with that id, answer status
   **404** with exactly `{ "error": "Book not found" }`.
5. `DELETE /books/:id` removes that book from the array (use `splice`) and
   answers the removed book. No such id: **404** with
   `{ "error": "Book not found" }`.
6. Keep the first line `// author: your-github-username`, with the placeholder
   replaced by **your own** GitHub username.

## Part C — Fix, guard and protect (tested)

7. **Fix the bug.** `GET /books/1` answers 404 even though book 1 exists.
   Find out why (R19 has a *Trap* box about it) and fix it. A missing id must
   still answer 404 with `{ "error": "Book not found" }`.
8. **Logger.** Write a middleware `logger(req, res, next)` that prints
   `req.method + " " + req.url` with `console.log`, then calls `next()`. Switch
   it on with `app.use(logger)` **above** `express.json()` and the routes. It
   must **never** print the body (a body can hold private data).
   Restart and watch the server terminal: one line per request.
9. **Validation.** Write a middleware `validateBook(req, res, next)` and put it
   on the `POST /books` route, like `validateNote` in R20. Read the body with
   `req.body ?? {}`. It answers status **400** and stops the request when:
   - `title` is not text, or is empty after `.trim()` →
     `{ "error": "title is required" }`
   - `author` is not text, or is empty after `.trim()` →
     `{ "error": "author is required" }`

   Check the title first, then the author. A rejected book is **not** stored.
   A good book is stored with `.trim()` applied to its title and author.
10. Put `validateBook` on the `PUT /books/:id` route too. A rejected PUT changes
    nothing.
11. **The twist.** A title longer than **100** characters (after `.trim()`) is
    rejected with status 400 and `{ "error": "title is too long" }`. A title of
    exactly 100 characters is fine.
12. **Error handler.** Add it as the **last** `app.use` in `app.js`, with
    **four** parameters `(err, req, res, next)`, like R20 section 4:
    - `GET /boom` (keep that route) answers **500** with exactly
      `{ "error": "Something went wrong" }`.
    - A POST whose body is broken JSON answers **400** with exactly
      `{ "error": "Bad request" }`.
    - The client never sees the error message or any code details. Log
      `err.message` with `console.error` for yourself.

Run `node client.js` again after each step and check the status codes make
sense.

## Part D — `answers.md` (W1–W4 tested; Q1–Q2 marked by the instructor)

- **W1–W4:** one word or number each, from the choices given. Checked
  automatically.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

From the repository root (the folder that contains `assignments/`), after you
ran `npm ci` once in the lab folder (see *Before you start*):

```bash
node --test assignments/lab11-express-api/tests/test.js
```

Every test must say `ok`. If one says `not ok`, read its message: it names
the request that went wrong and what was expected. Fix it and run the tests
again. If you see `express is not installed`, you skipped `npm ci`.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab11-express-api` → edit → test → commit → push → open a Pull Request into
the course repository's `main`. Both checks (**Autograde** and
**Submission guard**) must be green.

Commit only `app.js` and `answers.md`. `git status` must not list
`node_modules/` (Git ignores it). If it lists `package.json` or
`package-lock.json` as changed, undo that with
`git checkout -- package.json package-lock.json`.

## Marking (10 marks)

| Part | What is checked | Marks |
|---|---|---|
| B + C + W1–W4 | Automatic tests on your Pull Request | 6 |
| B + C | Instructor review: clean, readable code that is your own work | 2 |
| Q1–Q2 | Correct, clear, in your own words | 2 |

**Viva check.** Every week some students are picked at random to explain
their lab and change one thing live in front of the instructor (about
3 minutes). If you cannot explain your own code, **this lab gets 0**, even if
every test is green.

## Academic integrity

The author comment must match the GitHub account that opened the Pull
Request. After the deadline every submission is compared with every other
one. Helping a classmate find a bug is fine. Sending them your file is not.
