# Lab 10 — Node.js, npm and Your First HTTP Server

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lecture 18 · read Student Reader R18 first |
| **Released** | Week 9 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab10-node-http-server` |
| **Files you edit** | `server.js`, `answers.md`, and a new `package.json` that you create |
| **Tests** | `tests/test.js` (Node's built-in test runner — nothing to install) |

This is a take-home lab. Read every line of this sheet before you start.
Do the parts in order.

This lab uses **no npm packages**: only `node:http`, which comes with Node.
Never run `npm install` in this lab.

---

## Before you start (required)

1. Read **R18 — Client vs Server: Node.js and npm**.
2. Optional reading: **Introduction to Node.js**,
   https://nodejs.org/en/learn/getting-started/introduction-to-nodejs
3. Check Node: in Git Bash, `node -v` must show `v22` or newer.

---

## Part A — Follow along (not marked, but do it)

Open Git Bash in the repository folder, then go into this lab's folder:

```bash
cd assignments/lab10-node-http-server
ls
```

`ls` lists `hello.js`, `server.js`, `answers.md`, `README.md` and `tests`.

1. Run `node hello.js`. It prints `Hello from Node, Ayesha!` and `2 + 3 = 5`.
   Change `Ayesha` to `Sara`, save, and run it again. `console.log` in Node
   prints in the **terminal**, not in the browser.
2. Run `npm init -y`. A new file appears: `package.json`, the project's ID
   card. Open it in VS Code. Find `"name"` and `"scripts"`. You edit it in B1.
3. Run `node server.js`. It prints `Server running at http://localhost:3000`
   and keeps running. Open `http://localhost:3000` in the browser. You see
   `Hello from the kitchen!`
4. Open `http://localhost:3000/abc`. You see `Not found`. Now open a
   **second** Git Bash window and run `curl -i http://localhost:3000/abc`. The
   first line says `200 OK`, but a page that does not exist should say
   `404 Not Found`. That is the bug you fix in B4.
5. In `server.js`, change `Hello from the kitchen!` to any other text, save,
   and reload the browser. **Nothing changes.** The running server still has
   the old code. Stop it with `Ctrl + C` in the first window, start it again
   with `node server.js`, and reload. Now you see the new text.

Remember: after **every** change to `server.js`, stop the server and start it
again.

---

## Part B — Build the server (tested)

1. **B1. `package.json`.** You made it in Part A with `npm init -y`. Change it:
   - `"type"` must be `"module"`, so `server.js` can use `import`. If there is
     a line `"type": "commonjs"`, change it. If there is no `"type"` line, add
     one.
   - Inside `"scripts"`, replace the `"test"` line with
     `"start": "node server.js"`.
   - It must have no `"dependencies"`.

   The important lines look like this (keep the other lines `npm init` made):
   ```json
   "scripts": {
     "start": "node server.js"
   },
   "type": "module"
   ```
   Check it: `npm start` now starts your server. Stop it with `Ctrl + C`.
2. **B2.** `GET /` answers with status `200`, `"Content-Type": "text/plain"`,
   and exactly `Welcome to the Lab 10 kitchen!`
3. **B3.** Add a **fourth** item of your own to the `menu` array, for example
   `{ name: "Lassi", price: 90 }`. The price is a number, so no quotes. Then
   add a branch `else if (req.url === "/menu")` that answers with status
   `200`, `"Content-Type": "application/json"`, and
   `res.end(JSON.stringify(menu))`. Open `http://localhost:3000/menu` to see
   the JSON.
4. **B4.** Fix the last `else` branch: any other path must answer with status
   **`404`** (not 200), `"Content-Type": "text/plain"`, and `Not found`.
   Check it with `curl -i http://localhost:3000/abc`.
5. **B5.** Keep the first line `// author: your-github-username`, with the
   placeholder replaced by **your own** GitHub username.

## Part C — Remember and choose (tested)

6. **C6. A visit counter.** Above `createServer`, write `let visits = 0;`.
   Add a branch for `/visits`: add 1 to `visits`, then answer with status
   `200`, `"Content-Type": "application/json"` and
   `res.end(JSON.stringify({ visits: visits }))`. The first request to
   `/visits` gets `{"visits":1}`, the second `{"visits":2}`, and so on. Only
   requests to `/visits` are counted. (It works like the L16 click counter:
   the variable lives **outside** the function.)
7. **C7. Cheap items.** Add a branch for `/cheap`. Make a new empty array,
   `const cheap = [];`. Use a `for` loop over `menu`. If an item's price is
   less than `100`, add it to `cheap` with `cheap.push(...)`. Answer with
   status `200`, `"Content-Type": "application/json"` and
   `JSON.stringify(cheap)`. Keep at least one item that costs 100 or more
   (like Biryani) in your menu.

## Part D — `answers.md` (W1–W4 tested; Q1–Q2 marked by the instructor)

- **W1–W4:** one word or number each. Checked automatically.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

Stop your own server first (`Ctrl + C`). Then, from the repository root (the
folder that contains `assignments/`):

```bash
node --test assignments/lab10-node-http-server/tests/test.js
```

Every test must say `ok`. The tests start **your** `server.js` themselves, on
a free port, and send it real requests. If a test says the server "stopped
as soon as it started", run `node server.js` yourself and read the error.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab10-node-http-server` → edit → test → commit → push → open a Pull
Request. Both checks must be green. Commit your new `package.json` too:
`git add assignments/lab10-node-http-server/` adds it. There must be no
`node_modules` folder.

## Marking (10 marks)

| Part | What is checked | Marks |
|---|---|---|
| B + C + W1–W4 | Automatic tests on your Pull Request | 6 |
| B + C | Instructor review: clean, readable JavaScript that is your own work | 2 |
| Q1–Q2 | Correct, clear, in your own words | 2 |

**Viva check.** Students are picked at random each week to explain their lab
and change one thing live (about 3 minutes). If you cannot explain your own
code, **this lab gets 0**, even if every test is green.

## Academic integrity

The author line must match the GitHub account that opened the Pull
Request. After the deadline every submission is compared with every other
one. Helping a classmate find a bug is fine. Sending them your file is not.
