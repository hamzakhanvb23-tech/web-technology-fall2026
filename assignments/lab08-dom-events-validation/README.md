# Lab 8 — The DOM, Events and Form Validation

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lectures 15–16 · read Student Reader R15 and R16 first |
| **Released** | Week 8 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab08-dom-events-validation` |
| **Files you edit** | `script.js`, `answers.md` — **do not edit `index.html`** (a test checks it) |
| **Tests** | `tests/test.js` (Node's built-in test runner — nothing to install) |

This is a take-home lab. Read every line of this sheet before you start.
Do the parts in order.

---

## Before you start (required)

1. Read **R15 — The DOM** and **R16 — Events and Form Validation**.
2. Optional video: CS50 Web, Lecture 5 (JavaScript) — the parts on
   `querySelector`, events and forms. https://cs50.harvard.edu/web/notes/5/

---

## Part A — Follow along (not marked, but do it)

Open `index.html` in the browser **and** `script.js` in VS Code. After every
change: save `script.js`, then reload the browser.

1. Press **F12** and choose **Console**. You see a red error that says
   something about `null`. That is one of the bugs you fix in Part C. Leave it
   for now. The code **above** the error still runs.
2. Under the `B1` comment, type `console.log(document.querySelector("#title"));`
   Save and reload. The Console shows the `<h1>` element. Now change `#title`
   to `#nothing`. Reload. The Console shows `null`: nothing was found.
3. Type `document.querySelector("#title").style.color = "green";` Reload.
   The heading turns green. You changed the page from JavaScript.
4. In the Console itself (not in the file), type
   `document.querySelector(".tip").textContent = "Hi"` and press Enter. Which
   paragraph changed? Reload the page. The change is gone, because it was
   never saved in a file.
5. Delete the lines you typed, then do Part B properly.

---

## Part B — Change the page and react to clicks, in `script.js` (tested)

Write each part under its comment in `script.js`. Select every element with
`document.querySelector(...)` (or `getElementById`).

1. **B1.** Select `#title` and change its text to exactly
   `Study Circle - Week 8` (use `.textContent`).
2. **B2.** Add the class `highlight` to the **first** `.tip` only. The first
   tip turns yellow. The second tip must stay white.
3. **B3.** Remove the class `hidden` from `#welcome`. The welcome line appears.
4. **B4.** A like counter. Make a variable `count` that starts at `0`. Add a
   `"click"` listener to `#likeBtn`. Each click adds 1 to `count` and shows it
   in `#likeCount`. Use `addEventListener`, like the counter in R16.
5. **B5.** A show / hide toggle. Add a `"click"` listener to `#rulesBtn`.
   Inside it, use `if / else` on `rules.style.display`: if it is `"none"`, set
   it to `"block"`, otherwise set it to `"none"`. The rules start visible, so
   the 1st click hides them, the 2nd shows them, the 3rd hides them.
6. **B6.** Keep the first line `// author: your-github-username`, with the
   placeholder replaced by **your own** GitHub username.

## Part C — Fix the form, then add to it (tested)

7. **C7.** The form code at the bottom of `script.js` has **three bugs**. Each
   one is a trap from R15 or R16:
   - one selector is missing a symbol, so it gives back `null`;
   - the box is read with the wrong property (`.textContent` instead of the
     one for form fields);
   - one line is missing, so the page reloads when the form is submitted.

   When it is fixed: Join with the box empty shows `Please type your name.`
   Join with `Sara` typed shows `Welcome, Sara!` The page does not reload,
   and the red error in the Console is gone.
8. **C8.** When the name is empty, also **add** the class `error` to
   `#message` (the text turns red). When the name is not empty, **remove** the
   class `error`.
9. **C9.** A live preview. Select `#preview`. Add an `"input"` listener to
   `#username`. Every time the text in the box changes, `#preview` shows
   `Your badge: ` followed by what is typed. Typing `Sara` shows
   `Your badge: Sara`.

## Part D — `answers.md` (W1–W4 tested; Q1–Q2 marked by the instructor)

- **W1–W4:** one word or number each. Checked automatically.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

```bash
node --test assignments/lab08-dom-events-validation/tests/test.js
```

Every test must say `ok`. Also use the page in the browser: click Like a few
times, click Show / hide three times, and Join with the box empty and with a
name. The Console (F12) must show no red errors.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab08-dom-events-validation` → edit → test → commit → push → open a Pull
Request. Both checks must be green.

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
