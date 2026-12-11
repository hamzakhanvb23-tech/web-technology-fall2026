# Lab 6 — JavaScript Basics and Functions

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lectures 12–13 · read Student Reader R12 and R13 first |
| **Released** | Week 7 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab06-js-basics-functions` |
| **Files you edit** | `script.js`, `answers.md` (`index.html` is only there so you can run your code in the browser — you don't need to change it) |
| **Tests** | `tests/test.js` (Node's built-in test runner — nothing to install) |

This is a take-home lab. Read every line of this sheet before you start.
Do the parts in order.

---

## Before you start (required)

1. Read **R12 — JavaScript Basics** and **R13 — Functions**.
2. Optional video: CS50 Web, Lecture 5 (JavaScript) — watch the first part,
   up to the DOM — https://cs50.harvard.edu/web/notes/5/

**How to run your code.** Open `index.html` in Chrome or Edge, press **F12**,
and click the **Console** tab. Every time you save `script.js`, refresh the
page. Anything you `console.log` shows up in the Console. Red text in the
Console is an error: read it, it names the line.

---

## Part A — Follow along (not marked, but do it)

Open `index.html`, press **F12**, click **Console**. Type each line below
into the Console and press **Enter**. Read what comes back.

1. `let age = 20;` then `age = age + 1;` then `age`. You see `21`. The line
   `age = age + 1` is not maths: it means "take age, add 1, store it back".
2. `const city = "Lahore";` then `city = "Karachi";`. Read the red error. A
   `const` can never change.
3. `5 + 3`, then `"5" + 3`. One gives `8`, the other gives `"53"`. Why?
4. `7 % 2`, then `8 % 2`. `%` gives the remainder.
5. `function twice(n) { return n * 2; }` then `twice(4)`. You get `8`. Now
   `function oops(n) { n * 2; }` then `oops(4)`. You get `undefined`. The
   only difference is `return`.

---

## Part B — Write the functions, in `script.js` (tested)

Write your code in `script.js`, in the place marked for each item. Keep the
function names exactly as they are. Each function must **`return`** its
answer. `console.log` alone does not count.

1. At the top, under `B1`, declare three variables:
   - `shopName` with `const`, holding any shop name as a **string**, for
     example `"Campus Chai Corner"`;
   - `cupsSold` with `let`, holding a **number**, for example `0`;
   - `isOpen` with `const`, holding a **boolean**, `true` or `false`.
2. `welcome(name)` returns `"Welcome, "` + the name + `"!"`.
   `welcome("Sara")` returns `"Welcome, Sara!"` (note the comma and the space).
3. `totalPrice(price, quantity)` returns the price times the quantity.
   `totalPrice(50, 3)` returns `150`.
4. `slicesLeft(slices, people)` returns how many slices are left over when
   the slices are shared equally. Use `%`. `slicesLeft(8, 3)` returns `2`.
5. `ticketPrice(age)` uses `if / else`: it returns `50` when `age` is under
   12, and `100` otherwise. `ticketPrice(11)` returns `50`, `ticketPrice(12)`
   returns `100`.
6. `canVote(age, hasId)` returns `true` only when `age` is 18 or more **and**
   `hasId` is `true`. Otherwise it returns `false`. Use `&&`.
7. Keep the first line `// author: your-github-username`, with the
   placeholder replaced by **your own** GitHub username.

Try each one: at the bottom of `script.js`, add a line like
`console.log(ticketPrice(11));`, save, refresh, and read the Console.

## Part C — Fix three bugs (tested)

`script.js` already has three functions under **Part C**. Each one has
**exactly one bug**. Each bug is one of the traps from R12 and R13. Fix the
bug. Don't rewrite the whole function.

8. `withTax(price)` shows the right number in the Console, but the caller
   gets `undefined`. Make it **give the answer back**.
9. `addPoints(score, points)` crashes as soon as you call it. Read the error
   in the Console (`console.log(addPoints(40, 5));`). Keep the variable
   `total`, but declare it the right way.
10. `isFree(price)` says `false` even for `isFree(0)`. Look closely at the
    condition inside `if ( )`. Is it **storing** a value or **asking** a
    question?

## Part D — `answers.md` (W1–W5 tested; Q1–Q2 marked by the instructor)

- **W1–W5:** one word or number each. Checked automatically. W5 uses the
  number of characters in **your own** GitHub username, so your answer is
  different from your classmates'. Example: `sara-dev` has 8 characters
  (the `-` counts), so `n * 2 + 1` is `17`.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

```bash
node --test assignments/lab06-js-basics-functions/tests/test.js
```

Every test must say `ok`. If one says `not ok`, read its message: it says
which call gave the wrong answer, and what it should have given. Some tests
use random numbers, so a function that only works for the examples will
fail. Also open `index.html` and check that the Console shows **no red
errors**.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab06-js-basics-functions` → edit → test → commit → push → open a Pull
Request. Both checks must be green.

## Marking (10 marks)

| Part | What is checked | Marks |
|---|---|---|
| B + C + W1–W5 | Automatic tests on your Pull Request | 6 |
| B + C | Instructor review: clean, indented, readable JavaScript that is your own work | 2 |
| Q1–Q2 | Correct, clear, in your own words | 2 |

**Viva check.** Students are picked at random each week to explain their lab
and change one thing live (about 3 minutes). If you cannot explain your own
code, **this lab gets 0**, even if every test is green.

## Academic integrity

The author line must match the GitHub account that opened the Pull Request,
and W5 depends on that username. After the deadline every submission is
compared with every other one. Helping a classmate find a bug is fine.
Sending them your file is not.
