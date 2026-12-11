# Lab 12 — MongoDB and a Mongoose CRUD API

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lectures 21–22 · read Student Reader R21 and R22 first |
| **Released** | Week 11 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab12-mongoose-crud` |
| **Files you edit** | `app.js`, `models/Book.js`, `answers.md` — **do not edit `server.js`, `practice-server.js`, `.env.example` or `.gitignore`** (a test checks them), `package.json` or `package-lock.json` |
| **Tests** | `tests/test.js` (Node's built-in test runner, plus the packages in `package.json` — install them once with `npm ci`, see below) |
| **You need** | A laptop or a university PC with Git, Node.js 22, VS Code (or any editor), a browser, and a good internet connection for the first run (see *Before you start*). **No MongoDB account is needed.** |

This is a take-home lab. There is no lab session, so **nobody will walk you
through it**. Read every line of this sheet before you start. Do the parts in
order.

In Lab 11 the books lived in an array and were lost on every restart. Now
they live in **MongoDB**, and **Mongoose** connects the two, exactly like the
notes API in L22. A book has an `_id` (MongoDB makes it), a `title`, an
`author` and, after Part C, a `read` flag.

---

## Before you start (required)

1. Read **R21 — Databases and MongoDB** and **R22 — Mongoose and a Full CRUD
   API**.
2. Optional reading: Mongoose **Getting Started**,
   https://mongoosejs.com/docs/index.html
3. Install the packages **once**. In Git Bash, from the repository root:
   ```bash
   cd assignments/lab12-mongoose-crud
   npm ci
   ```
   `npm ci` installs exactly the versions in `package-lock.json` into a
   `node_modules/` folder. Git ignores that folder, so it is never committed.
   Use `npm ci`, **not** `npm install`: `npm install` can change
   `package-lock.json`. Never run `npm install <some-package>` in this lab.
4. Download the practice database **once**, still inside the lab folder:
   ```bash
   npm run practice
   ```
   The first time, this downloads MongoDB to your computer: about **130 MB**
   on Mac and Linux, about **800 MB on Windows**. Do it on a good connection
   and wait. You see lines like `Downloading MongoDB "8.2.6": 40%`. Do **not**
   press `Ctrl + C` while it downloads. When you see
   `Books API (practice database) running at http://localhost:3000`, it is
   done: press `Ctrl + C`. It is saved in a `.cache` folder in your home
   folder, so later runs and the tests start in seconds.

   *If your internet cannot manage the download:* you can still do the lab.
   Push your branch and open the Pull Request early: the **Autograde** check
   runs every test for you on GitHub. Push again after each fix.

## Never commit a secret

The tests and `npm run practice` use a **practice** database that runs on
your own computer. You do **not** need MongoDB Atlas or a connection string
to pass this lab.

If you also try a real database (*Optional* step in Part A):

- Your connection string contains your password. It goes **only** in a file
  named `.env` in this folder. `.gitignore` keeps `.env` out of Git.
- **Never** put it in `app.js`, `models/Book.js`, `.env.example`, a commit, a
  Pull Request, a comment, a chat or a screenshot. A test fails if a
  connection string appears in your code, or if `.env` is in your Pull
  Request.
- If it was ever pushed, deleting it is not enough: **change that database
  password at once**, then remove the file.

## How the files fit together

| File | What it does |
|---|---|
| `models/Book.js` | The **schema** (what a book looks like) and the **model** `Book`. **You edit this.** |
| `app.js` | **Builds** the app (guards, routes, error handler) and exports it with `export const app = express();`. It never connects and never listens. **You edit this.** |
| `practice-server.js` | `npm run practice`: starts a practice MongoDB in memory, connects, then starts the app. Given. |
| `server.js` | `npm start`: connects to **your own** MongoDB using `MONGODB_URI` from `.env`, then starts the app. Given. Optional. |
| `client.js` | Sends one request to each route. You may change it. |
| `.env.example` | A **fake** connection string that shows the shape. Given. |

The tests start their own practice MongoDB, put its address in
`process.env.MONGODB_URI`, connect, load `app.js`, and send real requests.
So **never call `app.listen` or `mongoose.connect` inside `app.js`**.

---

## Part A — Follow along (not marked, but do it)

Stay in the `assignments/lab12-mongoose-crud` folder in Git Bash.

1. Run `npm run practice`. Wait for
   `Books API (practice database) running at http://localhost:3000`. Leave
   this window open.
2. Open `http://localhost:3000/books` in the browser. You get
   `{"error":"Something went wrong"}` instead of a list, and the server window
   prints an `Error:` line. That is a bug. You fix it in Part C.
3. Open a **second** Git Bash window in the same folder and run
   `node client.js`. Most lines fail for now: the routes do not exist yet.
   Run it again after each part.
4. Press `Ctrl + C` in the first window and run `npm run practice` again. The
   practice database starts **empty** every time, because it lives in memory.
   A real database keeps the books after a restart: that is the point of L21.
5. *Optional — a real database.* Only if you already have your own MongoDB
   Atlas free cluster: run `cp .env.example .env`, open `.env`, put **your
   own** connection string in it, then run `npm start`. (Without a `.env`
   file, `npm start` stops with `node: .env: not found`. That is expected:
   use `npm run practice` instead.) Run `git status`:
   `.env` must **not** appear in the list. If it does, stop and ask your
   instructor before you commit anything.

After every change to `app.js` or `models/Book.js`: stop the server
(`Ctrl + C`) and start it again.

---

## Part B — The model and the CRUD routes (tested)

1. **The schema**, in `models/Book.js`. `title` and `author` are each
   `{ type: String, required: true, trim: true, maxlength: 100 }`. Keep the
   model name `"Book"` (Mongoose then uses the collection `books`).
2. **`GET /books/:id`** answers that one book (status 200), found with
   `await Book.findById(req.params.id)`. Before it, write the **`checkId`**
   guard from R22: if `mongoose.isValidObjectId(req.params.id)` is false, it
   answers **404**. If the id has the right shape but no book has it
   (`findById` gives `null`), also answer **404**. Both 404s are exactly
   `{ "error": "Book not found" }`.
3. **`POST /books`** uses the given `validateBook` guard, saves the book with
   `await Book.create(...)`, and answers it with status **201** (it now has an
   `_id`). Copy **only** `title` and `author` from `req.body`.
4. **`PUT /books/:id`** uses `checkId` and `validateBook`, then
   `await Book.findByIdAndUpdate(...)` with
   `{ returnDocument: "after", runValidators: true }`, and answers the
   **updated** book. No such book: 404 as above. A bad body: 400 from
   `validateBook`, and the book does not change.
5. **`DELETE /books/:id`** uses `checkId`, then
   `await Book.findByIdAndDelete(...)`, and answers the deleted book. No such
   book: 404.
6. Keep the first line `// author: your-github-username` in `app.js`, with
   the placeholder replaced by **your own** GitHub username.

Every route is `async`, every database call has `await`, and every route has
`try / catch` that answers `500` with `{ "error": "Something went wrong" }`,
like the given `GET /books` route.

## Part C — Fix, extend, protect (tested)

7. **Fix the bug.** `GET /books` never answers the list. Compare it with the
   routes in R22 and find what is missing (R22 has a *Trap* box about it).
   After the fix it answers every book in the collection, or `[]` when there
   are none.
8. **A new field.** Add `read` to the schema: `{ type: Boolean, default: false }`.
   A new book answers `"read": false`, even if the POST body says
   `"read": true` (you copy only `title` and `author`).
9. **Filter by author.** `GET /books?author=Name` answers only the books whose
   `author` is exactly `Name`, using `Book.find({ author: req.query.author })`.
   No such author: `[]`. Without `?author=`, it still answers every book.
10. **Mark as read.** A new route `PUT /books/:id/read` (no body needed) sets
    `read` to `true` for that one book and answers the **updated** book. Use
    `checkId`, and answer 404 as above when there is no such book.
11. **No secrets.** No connection string anywhere in `app.js` or
    `models/Book.js`, and no `.env` file in your Pull Request (see *Never
    commit a secret*).

## Part D — `answers.md` (W1–W4 tested; Q1–Q2 marked by the instructor)

- **W1–W4:** one word each, from the choices given. Checked automatically.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

From the repository root (the folder that contains `assignments/`), after you
ran `npm ci` and `npm run practice` once (see *Before you start*):

```bash
node --test assignments/lab12-mongoose-crud/tests/test.js
```

The tests start their own practice database first (a few seconds). Every
test must say `ok`. If one says `not ok`, read its message: it names the
request that went wrong and what was expected. If you see
`is not installed`, you skipped `npm ci`.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab12-mongoose-crud` → edit → test → commit → push → open a Pull Request
into the course repository's `main`. Both checks (**Autograde** and
**Submission guard**) must be green.

Before you commit, run `git status`. It must list only `app.js`,
`models/Book.js` and `answers.md`. It must **never** list `.env` or
`node_modules/`. If it lists `package.json` or `package-lock.json` as
changed, undo that with `git checkout -- package.json package-lock.json`.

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
