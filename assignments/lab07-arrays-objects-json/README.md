# Lab 7 — Loops, Arrays, Objects and JSON

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lecture 14 · read Student Reader R14 first |
| **Released** | Week 8 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab07-arrays-objects-json` |
| **Files you edit** | `script.js`, `answers.md` (`index.html` is only there so you can run your code in the browser — you don't need to change it) |
| **Tests** | `tests/test.js` (Node's built-in test runner — nothing to install) |

This is a take-home lab. Read every line of this sheet before you start.
Do the parts in order.

---

## Before you start (required)

1. Read **R14 — Loops, Arrays, Objects and JSON**. Do its trace tables on
   paper: this lab is the same loops, written by you.
2. Optional video: CS50 Web, Lecture 5 (JavaScript) — the parts on arrays,
   objects and JSON — https://cs50.harvard.edu/web/notes/5/

**How to run your code.** Open `index.html` in Chrome or Edge, press **F12**,
and click the **Console** tab. Every time you save `script.js`, refresh the
page. `script.js` already has some example data at the top (`marks`,
`students`, `order`, `menuText`), so you can try your functions on it.

**One rule for this whole lab.** Every loop is a `for` loop like the ones in
R14:

```javascript
for (let i = 0; i < list.length; i++) {
  // use list[i] here
}
```

Shortcuts you may find online (`reduce`, `map`, `filter`, `forEach`,
`for ... of`) are not taught yet, so the tests do not accept them.

---

## Part A — Follow along (not marked, but do it)

Open `index.html`, press **F12**, click **Console**. The example data from
`script.js` is already loaded. Type each line and press **Enter**.

1. `marks`, then `marks[0]`, then `marks.length`. The first item is at
   index **0**. What is the index of the last item?
2. `for (let i = 0; i < marks.length; i++) { console.log(i, marks[i]); }`
   Four lines print. Now change `<` to `<=` and run it again. What is the
   extra line?
3. `students[1]`, then `students[1].name`. An array of objects: an index
   picks the student, a dot picks the value.
4. `JSON.stringify(students[0])`. The object turns into text. Then
   `JSON.parse(menuText)`. The text turns back into an array.

---

## Part B — Write the functions, in `script.js` (tested)

Write the body of each function under **Part B**. Keep the names exactly as
they are. Each function must **`return`** its answer.

1. `lastItem(list)` returns the last item of the array. Use `length`.
   `lastItem([12, 7, 20, 15])` returns `15`.
2. `totalOf(numbers)` returns the sum of all the numbers. Start with
   `let total = 0;` **before** the loop. `totalOf([12, 7, 20, 15])` returns
   `54`. `totalOf([])` returns `0`.
3. `countAbove(numbers, limit)` returns **how many** numbers are bigger than
   `limit` (a number equal to `limit` does not count). Use a counter that
   starts at `0`, a loop, and an `if`. `countAbove([12, 7, 20, 15], 10)`
   returns `3`.
4. `makeStudent(name, age)` returns a new object with exactly two keys,
   `name` and `age`. `makeStudent("Sara", 20)` returns
   `{ name: "Sara", age: 20 }`.
5. `namesOf(list)` gets an array of student objects (like `students`) and
   returns a new array with only their names, in the same order. Start with
   an empty array `[]`, loop, and `push` each name.
   `namesOf(students)` returns `["Ayesha", "Bilal", "Sara"]`.
6. `totalOf`, `countAbove` and `namesOf` each use a `for` loop like the one
   above.
7. Keep the first line `// author: your-github-username`, with the
   placeholder replaced by **your own** GitHub username.

## Part C — A fix, a till and a JSON menu (tested)

8. **Fix.** `averageOf(numbers)` gives back `NaN` ("not a number") instead of
   the average. It has **one** bug, the loop trap from R14. Fix it.
   `averageOf([12, 7, 20, 15])` returns `13.5`.
9. `orderTotal(items)` gets an array of order lines (like `order`). Each line
   is an object with `item`, `price` and `qty`. Return the total bill: add up
   `price * qty` for every line, with a `for` loop.
   `orderTotal(order)` returns `12` (Tea 3 × 2 = 6, Samosa 2 × 3 = 6).
10. `priceFromJson(text, index)` gets a menu as **JSON text** (like
    `menuText`) and a position. Turn the text into an array with
    `JSON.parse(text)`, then return the `price` of the item at that index.
    `priceFromJson(menuText, 1)` returns `4` (Coffee).

## Part D — `answers.md` (W1–W6 tested; Q1–Q2 marked by the instructor)

- **W1–W6:** one word or number each. Checked automatically. W6 uses the
  number of characters in **your own** GitHub username, so your answer is
  different from your classmates'. Trace the loop with a table, as in R14.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

```bash
node --test assignments/lab07-arrays-objects-json/tests/test.js
```

Every test must say `ok`. If one says `not ok`, read its message: it shows
the array it tried, and what your function should have given back. Some
tests use random arrays, so a function that only works for the examples will
fail. Also open `index.html` and check that the Console shows **no red
errors**.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab07-arrays-objects-json` → edit → test → commit → push → open a Pull
Request. Both checks must be green.

## Marking (10 marks)

| Part | What is checked | Marks |
|---|---|---|
| B + C + W1–W6 | Automatic tests on your Pull Request | 6 |
| B + C | Instructor review: clean, indented, readable JavaScript that is your own work | 2 |
| Q1–Q2 | Correct, clear, in your own words | 2 |

**Viva check.** Students are picked at random each week to explain their lab
and change one thing live (about 3 minutes). If you cannot explain your own
code, **this lab gets 0**, even if every test is green.

## Academic integrity

The author line must match the GitHub account that opened the Pull Request,
and W6 depends on that username. After the deadline every submission is
compared with every other one. Helping a classmate find a bug is fine.
Sending them your file is not.
