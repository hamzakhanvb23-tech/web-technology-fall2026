# Lab 13 — React: Change a Given Notes App

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lectures 23–24 · read Student Reader R23 and R24 first |
| **Released** | Week 12 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab13-react-notes` |
| **Files you edit** | `index.html` (**only** the code inside `<script type="text/babel">`) and `answers.md`. **Do not edit `mock_api.js`, or anything in `index.html` outside that script** (a test checks it). |
| **Tests** | `tests/test.js` (Node's built-in test runner, plus 4 test packages you install once — see *Test your work*) |
| **You need** | A laptop or a university PC with Git, Node.js 22, VS Code (or any editor), a browser, and internet (React loads from a CDN) |

This is a take-home lab. There is no lab session, so **nobody will walk you
through it**. Read every line of this sheet before you start. Do the parts in
order.

You get a **working** notes app: the same app as Lecture 24. You will change
it: split it into components, finish one function, fix one bug and add one
feature. You do not write an app from zero.

---

## Before you start (required)

1. Read **R23 — React I: Components and Props** and **R24 — React II: State
   and Fetch** from the Student Reader.
2. Optional video: CS50 Web, Lecture 6 (User Interfaces), the React part
   only — https://cs50.harvard.edu/web/notes/6/ . It loads React from a CDN
   with Babel in the page, like this lab. It uses the older React 17, so its
   last line is `ReactDOM.render(...)` where ours is `ReactDOM.createRoot(...)`.

### How to open the app

Double-click `index.html`, or right-click it → *Open with* → your browser.
No server and no build step: the page loads React and Babel from a CDN (the
browser needs **internet** the first time), and `mock_api.js` is the fake
notes API from Lecture 24, so no Express server is needed.

After every change: **save** the file, then **reload** the page (F5).

**If the page is blank:** press **F12** and click **Console**. A red message
means your code has a mistake; it usually names the line. Fix it and reload.

---

## Part A — Follow along (not marked, but do it)

Open `index.html` in VS Code **and** in the browser.

1. Reload the page. The list is empty for half a second, then two notes
   appear. Why is it empty at first? (R24, "The order of events".)
2. Press **F12** → **Console**. You will see `Fetching notes...` printed
   again and again. That is a bug. Leave it for now; you fix it in Part C.
3. In `Counter`, change `useState(0)` to `useState(10)` and `count + 1` to
   `count - 1`. Save, reload, click the button twice. What does it say? Put
   both back.
4. In the `<li>`, change `{n.title}: {n.text}` to `{n.text} ({n.title})`.
   Reload. Put it back.
5. Type a title and a text and press **Add**. Then press **Add** with both
   boxes empty and read the red message. Which status code is in it?

---

## Part B — Components, props and state (tested)

Work only inside `<script type="text/babel">`. Read the comments in the code:
each part has a comment that shows where it goes.

1. **A `Note` component.** Where the `Part B1` comment is, write a component
   `function Note(props)` that returns **one** `<li>` showing the note's
   title, a colon and a space, then its text, for example `Buy milk: 2 litres`.
   Use `props.title` and `props.text`. (This is the `Note` from R23,
   section 3.)
2. **Use it.** In `NotesApp`, inside `notes.map(...)`, replace the whole
   `<li ...>...</li>` with your component:
   `<Note key={n._id} title={n.title} text={n.text} />`. Keep the `key`.
3. **Count the notes.** Under `<h2>My notes</h2>`, add a `<p>` with
   `className="count"` that shows `Number of notes: ` followed by how many
   notes are in the `notes` state. Hints: the number of items in an array is
   `notes.length`, and JavaScript goes inside `{ }`. Before the fetch ends it
   must say `Number of notes: 0`. Write `className`, not `class`.
4. **Finish `addNote`.** Right now a new note is saved by the API but never
   appears in the list. Where the `Part B4` comment is, call `setNotes` with a
   **new** list: all the old notes, then `created` (R24, section 3). Do not
   use `notes.push(...)`: React needs a new list, not the old one changed.
5. Keep the first line of the script, `// author: your-github-username`, with
   the placeholder replaced by **your own** GitHub username.

## Part C — Fix one bug, add one feature (tested)

6. **Fix the endless fetch.** In Part A the Console printed
   `Fetching notes...` again and again. Look at the `useEffect` in
   `NotesApp`: it has no `[]` at the end, so it runs after **every** draw.
   `setNotes` causes a draw, the draw runs the effect, the effect fetches and
   calls `setNotes` again... forever. Add `[]` as the second argument of
   `useEffect`, so it runs **once**. Reload: `Fetching notes...` must now
   print only once.
7. **A Like button on every note.** Inside your `Note` component:
   - add a state value `likes` that starts at `0` (use `useState`, like
     `Counter` does);
   - inside the `<li>`, **after** the title and text, add a `<button>` that
     shows `Likes: ` followed by `likes`, for example `Likes: 0`;
   - clicking the button adds 1 to that note's likes.

   Click Like on one note three times. Only **that** note must say
   `Likes: 3`; the others stay at `Likes: 0`.

## Part D — `answers.md` (W1–W4 tested; Q1–Q2 marked by the instructor)

- **W1–W4:** one word or number each, from the choices given. Checked automatically.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

The tests run your React code in Node, in a simulated browser, so they need
four packages: React and Babel (the same versions the page loads from the
CDN) and jsdom (the simulated browser). Install them **once**, from the
repository root (the folder that contains `assignments/`):

```bash
cd assignments/lab13-react-notes
npm ci --ignore-scripts
cd ../..
```

This takes about a minute and creates a `node_modules` folder inside the lab
folder. Git ignores it: **never commit `node_modules`**, and don't run
`npm install <something>` or edit `package.json` (your Pull Request is tested
with the course's copy anyway). On a fresh clone, run `npm ci` again.

Then run the tests, from the repository root:

```bash
node --test assignments/lab13-react-notes/tests/test.js
```

Every test must say `ok` (or show a ✔). If one fails, read its message — it
says what is wrong. Some tests use random notes, so a fixed answer like
`Number of notes: 2` will fail.

Also check the page in the browser: the count, Add, the Like buttons, and
`Fetching notes...` printed only once in the Console.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab13-react-notes` → edit → test → commit → push → open a Pull Request into
the course repository's `main`. Before you commit, run `git status`: it must
**not** list `node_modules`. Both checks (**Autograde** and **Submission
guard**) must be green.

## Marking (10 marks)

| Part | What is checked | Marks |
|---|---|---|
| B + C + W1–W4 | Automatic tests on your Pull Request | 6 |
| B + C | Instructor review: clean, indented, readable JSX that is your own work | 2 |
| Q1–Q2 | Correct, clear, in your own words | 2 |

**Viva check.** Every week some students are picked at random to explain
their lab and change one thing live in front of the instructor (about
3 minutes). If you cannot explain your own code, **this lab gets 0**, even if
every test is green.

## Academic integrity

- The author line must match the GitHub account that opened the Pull
  Request. A copied file still has the original username, so the test fails.
- After the deadline every submission is compared with every other one.
  Close matches are reviewed.
- Helping a classmate find a bug is fine. Sending them your file is not.
