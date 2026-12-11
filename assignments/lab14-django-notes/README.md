# Lab 14 — Django: Change a Given Notes App

| | |
|---|---|
| **Type** | Graded take-home lab — 10 marks, counts toward the **lab grade** (the 1 credit hour) |
| **Covers** | Lectures 25–26 · read Student Reader R25 and R26 first |
| **Released** | Week 13 |
| **Due** | 7 days after release — the exact date and time are in the announcement. Late = 0. |
| **Branch name** | `lab14-django-notes` |
| **Files you edit** | `notes/models.py`, `notes/forms.py`, `notes/views.py`, `notes/urls.py`, `notes/templates/notes/notes.html`, a new `notes/templates/notes/note_detail.html`, the new migration file that Django writes for you, and `answers.md`. **Do not edit `manage.py` or anything in `mysite/`** (a test checks them). |
| **Tests** | `tests/test.py` (Python — run it inside your virtual environment, see *Set up Python*) |
| **You need** | A laptop or a university PC with Git, **Python 3.12** (3.10 or newer works), VS Code (or any editor), a browser, and internet (once, to install Django) |

This is a take-home lab. There is no lab session, so **nobody will walk you
through it**. Read every line of this sheet before you start. Do the parts in
order.

You get a **working** notes app: the same Django app as Lecture 26. You will
change it: add a field to the model, show it, fix one bug and add one page.
You do not write an app from zero.

---

## Before you start (required)

1. Read **R25 — Django I: MVT** and **R26 — Django II: ORM and Forms** from
   the Student Reader.
2. Optional videos: CS50 Web, Lecture 3 (Django) —
   https://cs50.harvard.edu/web/notes/3/ — and Lecture 4 (SQL, Models and
   Migrations) — https://cs50.harvard.edu/web/notes/4/ . If you have never
   seen Python, CS50 Web Lecture 2 (Python) helps too.

---

## Set up Python (once)

Every command on this sheet is for **Git Bash**, like
`docs/submission-workflow.md`.

1. **Install Python** if you don't have it. Check first: `py --version`. If
   that fails, download Python 3.12 from https://www.python.org/downloads/
   and run the installer. On its first screen **tick "Add python.exe to
   PATH"**. Close Git Bash and open it again.
2. **Make a virtual environment** (a private folder of Python packages for
   this lab only), from the repository root:
   ```bash
   cd assignments/lab14-django-notes
   py -m venv .venv
   source .venv/Scripts/activate
   pip install -r requirements.txt
   ```
   On macOS or Linux use `python3 -m venv .venv` and
   `source .venv/bin/activate` instead.
3. Your prompt now starts with `(.venv)`. That means it is **active**. Every
   time you open a new Git Bash window, go to the lab folder and run
   `source .venv/Scripts/activate` again before any `python` command.

Git ignores `.venv`, `db.sqlite3` and `__pycache__`. **Never commit them.**

### How to run the site

Inside `assignments/lab14-django-notes`, with `(.venv)` showing:

```bash
export DJANGO_DEBUG=1
python manage.py migrate
python manage.py runserver
```

Open http://127.0.0.1:8000/ in the browser. To stop the server, click in
Git Bash and press **Ctrl+C**.

`DJANGO_DEBUG=1` turns on Django's detailed error pages. It is a
**development setting for your own machine only** — a real website never
runs with it, and the secret key in `mysite/settings.py` is a public
development key, not a real one.

---

## Part A — Follow along (not marked, but do it)

1. Start the site. You see `My notes`, `No notes yet.` and an Add form.
2. Add two notes. Then press **Add** with both boxes empty. Read the message
   Django shows. Which part of Django checked your input? (R26, the
   `ModelForm`.)
3. Press **Delete** on a note. You get **Forbidden (403) — CSRF verification
   failed**. That is a bug. Go back; you fix it in Part C.
4. Open `notes/migrations/0001_initial.py`. Find `title`, `text` and
   `created`. Django wrote this file when someone ran `makemigrations`; you
   never write it by hand.
5. In `notes/templates/notes/notes.html`, change `{{ n.title }}: {{ n.text }}`
   to `<b>{{ n.title }}</b>: {{ n.text }}`. Save and reload the page (no
   restart needed for templates). Put it back.

Lines like `{# ... #}` in the template are Django comments: they mark where
each part goes and are never sent to the browser.

---

## Part B — A "done" field, from model to page (tested)

1. **Model.** In `notes/models.py`, where the `Part B1` comment is, add the
   field from the L26 *Try it*:
   `done = models.BooleanField(default=False)`. Indent it with 4 spaces, like
   the other fields.
2. **Migration.** Stop the server (Ctrl+C). Run these two, in this order:
   ```bash
   python manage.py makemigrations notes
   python manage.py migrate
   ```
   The first one **writes** a new file, `notes/migrations/0002_note_done.py`.
   The second one **applies** it to your `db.sqlite3`. You must **commit the
   new migration file** (the tests build their database only from the files
   in `notes/migrations/`). Don't edit migration files by hand.
3. **Form.** In `notes/forms.py`, add `"done"` to the `fields` list. Start
   the site again: the Add form now has a **Done** tick box.
4. **Show it.** In `notes.html`, inside each `<li>`, after the text, show
   `Done: ` followed by the note's `done` value. Use `{{ }}` (R25,
   section 4). The page then shows `Done: True` or `Done: False` for each
   note.
5. Keep the first line of `notes/models.py`, `# author: your-github-username`,
   with the placeholder replaced by **your own** GitHub username.

## Part C — Fix one bug, add one page (tested)

6. **Fix Delete.** Django refuses every POST form that has no CSRF token
   (R26, section 3). The Add form has `{% csrf_token %}`; the Delete
   form in `notes.html` does not. Add it inside the Delete `<form>`. Delete
   must now work. (Don't switch the CSRF check off — a test checks that.)
7. **A page for one note**, at `/note/<pk>/` (for example `/note/3/`). Three
   small pieces, the same MVT steps as Lecture 25:
   - **URL** — in `notes/urls.py`, where the `Part C7` comment is, add:
     `path("note/<int:pk>/", views.note_detail, name="note_detail"),`
   - **View** — in `notes/views.py`, below the `Part C7` comment, add the
     function `note_detail`. It gets **one** note by its `pk`, or answers 404
     if there is no such note — copy the `get_object_or_404` line from
     `delete_note`. Then it renders the template:
     ```python
     def note_detail(request, pk):
         note = ...   # one note by its pk, or 404: copy the line from delete_note
         return render(request, "notes/note_detail.html", {"note": note})
     ```
   - **Template** — create `notes/templates/notes/note_detail.html`: a full
     HTML page (copy the top and bottom of `notes.html`) whose body has the
     note's title in an `<h1>`, its text in a `<p>`, `Done: ` and its done
     value in a `<p>`, and a link back to the list:
     `<a href="/">Back to all notes</a>`. Inside this template the note is
     called `note`, so write `{{ note.title }}`, not `{{ n.title }}`.

   Open `/note/1/` in the browser. Then open `/note/999/`: you must get a
   404 page.
8. **Link to it.** In `notes.html`, make each note's title a link to its own
    page: put `{{ n.title }}` inside an `<a>` whose `href` is `/note/`, then
    the note's `pk`, then `/`. The pk is `{{ n.pk }}`.

## Part D — `answers.md` (W1–W4 tested; Q1–Q2 marked by the instructor)

- **W1–W4:** one word each, from the choices given. Checked automatically.
- **Q1–Q2:** at least 2 full sentences each, in your own words. Copied or
  AI-written answers get 0.

---

## Test your work before you submit

From the **repository root** (the folder that contains `assignments/`), with
`(.venv)` active:

```bash
python assignments/lab14-django-notes/tests/test.py
```

(If you are still inside the lab folder, `cd ../..` first.) Each line says
`ok` or `not ok`; under every `not ok` is the reason. The last line counts
them. The tests make their **own** empty database in memory and build it
from your migration files, so your `db.sqlite3` and your notes are never
touched. Some tests use random notes, so a fixed answer like
`Done: False` will fail.

Also click through the site: add a ticked and an unticked note, delete one,
open a note's page, open `/note/999/`.

## Submission

Follow `docs/submission-workflow.md`: `git pull upstream main` → branch
`lab14-django-notes` → edit → test → commit → push → open a Pull Request into
the course repository's `main`. Before you commit, run `git status`: it must
list your new `notes/migrations/0002_...py` and `note_detail.html`, and must
**not** list `.venv`, `db.sqlite3` or `__pycache__`. Both checks
(**Autograde** and **Submission guard**) must be green.

## Marking (10 marks)

| Part | What is checked | Marks |
|---|---|---|
| B + C + W1–W4 | Automatic tests on your Pull Request | 6 |
| B + C | Instructor review: clean, readable code and templates that are your own work | 2 |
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
