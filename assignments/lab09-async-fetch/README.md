# Lab 9 — Arrow Functions, Modules, async / await and fetch

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lecture 17 · read Student Reader R17 first |
| **Released** | Week 9 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab09-async-fetch` |
| **Files you edit** | `menu.mjs`, `app.mjs`, `answers.md` — **do not edit `kitchen.cjs`** (a test checks it) |
| **Tests** | `tests/test.js` (Node's built-in test runner — nothing to install) |

This is a take-home lab. Read every line of this sheet before you start.
Do the parts in order.

This lab runs in **Node**, in the terminal, not in the browser. `kitchen.cjs`
is a pretend kitchen: a tiny server that runs on your own computer, so
nothing needs the internet. Your code asks it for the menu with `fetch`,
exactly like a page will ask our own server from Lecture 19.

---

## Before you start (required)

1. Read **R17 — Modern JavaScript for the Backend**.
2. Optional video: CS50 Web, Lecture 5 (JavaScript) — the parts on arrow
   functions and `fetch`. https://cs50.harvard.edu/web/notes/5/
3. Check Node: in Git Bash, `node -v` must show `v22` or newer.

---

## Part A — Follow along (not marked, but do it)

Open Git Bash in the repository folder, then go into this lab's folder:

```bash
cd assignments/lab09-async-fetch
```

1. Run `node app.mjs`. It stops with `ReferenceError: kitchen is not defined`.
   `app.mjs` uses `kitchen`, but never imports it. You fix that in B5.
2. Make a new file `try.mjs` in this folder with these lines, and run
   `node try.mjs`:
   ```javascript
   const twice = (n) => n * 2;
   console.log(twice(4));
   const name = "Sara";
   console.log(`Hello, ${name}!`);
   ```
   It prints `8` and `Hello, Sara!`. `twice` is an **arrow function**. The
   text in backticks is a **template literal**. Change `4` to `10` and run it
   again.
3. Add this line to `try.mjs` and run it again:
   ```javascript
   const { item, price } = { item: "Tea", price: 3 };
   console.log(`${item} costs ${price}`);
   ```
   It prints `Tea costs 3`. That is **destructuring**.
4. Delete `try.mjs` (it is not marked). Then do Part B.

---

## Part B — Build the menu functions (tested)

Fill in the functions in `menu.mjs`. Don't rename them, and don't remove the
word `export`: `app.mjs` and the tests import them.

1. **B1.** `formatPrice` is an **arrow function**. `formatPrice(50)` gives back
   `"Rs 50"`. Use a template literal: `` `Rs ${price}` ``.
2. **B2.** `formatItem(item)` gives back the item as text:
   `formatItem({ name: "Chai", price: 50 })` gives back `"Chai - Rs 50"`.
   Use destructuring (`const { name, price } = item;`) and call `formatPrice`.
3. **B3.** `loadMenu(url)` is an `async` function. It calls `fetch(url)`,
   waits for the response, waits for `response.json()`, and **returns** the
   array. Two `await`s, like `loadMenu` in R17 section 4.
4. **B4.** `renderMenu(items)` **returns** one piece of text with one numbered
   line per item. Use a `for` loop and `formatItem`. Add `"\n"` (a new line)
   at the end of each line. For the kitchen's menu it gives back:
   ```
   1. Chai - Rs 50
   2. Samosa - Rs 40
   3. Paratha - Rs 80
   ```
5. **B5.** At the top of `app.mjs`, write the two import lines. The first one
   imports from an **ES module**, the second from a **CommonJS** file (the
   L17 starter's `app.mjs` does the same with `orders.cjs`):
   ```javascript
   import { loadMenu, renderMenu, loadSpecial, showMenu } from "./menu.mjs";
   import kitchen from "./kitchen.cjs";
   ```
   Now `node app.mjs` prints `Kitchen open at ...` and the three menu lines.
   It then stops with an error in `loadSpecial`. That is Part C.
6. **B6.** Keep the first line of `menu.mjs`, `// author: your-github-username`,
   with the placeholder replaced by **your own** GitHub username.

## Part C — Fix the wait, then catch the failure (tested)

7. **C7.** `loadSpecial(url)` crashes with `response.json is not a function`.
   It forgets to **wait**: `fetch` gives back a Promise (a receipt), not the
   response. Add the missing `await`s. Then `node app.mjs` prints
   `Today's special: Gajar Halwa`.
8. **C8.** `showMenu(url)` loads the menu with `loadMenu` and **returns**
   `renderMenu`'s text. Put that inside `try`. In `catch`, **return**
   exactly `Sorry, the menu could not be loaded.` The last line of
   `node app.mjs` asks a closed kitchen (`/closed`, which sends text that is
   not JSON), so it must print that sorry message.

When everything works, `node app.mjs` prints (the port number will differ):

```
Kitchen open at http://127.0.0.1:53817
1. Chai - Rs 50
2. Samosa - Rs 40
3. Paratha - Rs 80

Today's special: Gajar Halwa
1. Chai - Rs 50
2. Samosa - Rs 40
3. Paratha - Rs 80

Sorry, the menu could not be loaded.
```

## Part D — `answers.md` (W1–W4 tested; Q1–Q2 marked by the instructor)

- **W1–W4:** one word, letter or number each. Checked automatically.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

From the repository root (the folder that contains `assignments/`):

```bash
node --test assignments/lab09-async-fetch/tests/test.js
```

Every test must say `ok`. The tests use their own kitchen with a **random**
menu, so your code must really fetch: a hard-coded menu will fail.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab09-async-fetch` → edit → test → commit → push → open a Pull Request.
Both checks must be green.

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
