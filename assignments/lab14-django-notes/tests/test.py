"""Lab 14 tests: they start YOUR Django project with a fresh, empty test database
(in memory, so your db.sqlite3 is never touched), build it from YOUR migration
files, then visit your pages with Django's test Client, like a browser would.

Run from the repository root, with your virtual environment active:
    python assignments/lab14-django-notes/tests/test.py
"""
import hashlib
import os
import random
import re
import sys
import traceback
from pathlib import Path

try:  # print the messages' dashes correctly in a Windows terminal too
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

LAB = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(LAB))
os.environ["DJANGO_SETTINGS_MODULE"] = "mysite.settings"

results = []  # (passed, name, message)


def stop(message):
    print("not ok - setup: " + message)
    print("\n0 passed, 1 failed")
    sys.exit(1)


try:
    import django
except ImportError:
    stop("Django is not installed in this Python. Activate your virtual environment "
         "(source .venv/Scripts/activate) and run: pip install -r requirements.txt")

try:
    django.setup()
except Exception as exc:  # a mistake in models.py, forms.py, views.py, urls.py ...
    stop("your Django project does not start. Read the error below; it names the file and the line.\n\n"
         + traceback.format_exc(limit=3))

from django.core.management import call_command  # noqa: E402
from django.db import OperationalError, connection  # noqa: E402
from django.db.migrations.loader import MigrationLoader  # noqa: E402
from django.test import Client  # noqa: E402
from django.test.utils import setup_test_environment  # noqa: E402

setup_test_environment()
try:
    connection.creation.create_test_db(verbosity=0, autoclobber=True, serialize=False)
except Exception:
    stop("Django could not build the database from your migration files in notes/migrations/. "
         "Did you edit or delete one by hand? The error was:\n\n" + traceback.format_exc(limit=2))

from notes.models import Note  # noqa: E402

rng = random.SystemRandom()  # new random data on every run, so hard-coded answers fail
WORDS = ["Buy", "milk", "Call", "Sara", "rice", "Read", "R26", "Fix", "bike", "Pay", "bill",
         "Visit", "Ali", "Bake", "bread", "Plan", "trip"]


used_titles = set()


def rand_title():
    while True:  # never the same title twice in one run
        title = "%s %s %d" % (rng.choice(WORDS), rng.choice(WORDS), rng.randint(10, 99))
        if title not in used_titles:
            used_titles.add(title)
            return title


def rand_text():
    return "%s %d %s" % (rng.choice(WORDS).lower(), rng.randint(100, 999), rng.choice(WORDS).lower())


def make_notes(lo, hi):
    return [Note.objects.create(title=rand_title(), text=rand_text()) for _ in range(rng.randint(lo, hi))]


def read(name):
    return (LAB / name).read_text(encoding="utf-8")


def clean(html):
    """The visible text of a piece of HTML, with spaces tidied up."""
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).strip()


def list_items(html):
    return re.findall(r"<li\b[^>]*>(.*?)</li>", html, re.S)


def item_for(html, note):
    """The <li> of the list page that shows this note."""
    for li in list_items(html):
        if (note.title + ": " + note.text) in clean(li).replace(" :", ":"):
            return li
    raise AssertionError('the list page has no <li> showing "%s: %s" — keep {{ n.title }}: {{ n.text }} in each <li>'
                         % (note.title, note.text))


def get_page(client, url="/"):
    res = client.get(url)
    assert res.status_code == 200, "GET %s answered %d instead of 200" % (url, res.status_code)
    return res.content.decode()


def check(name):
    def wrap(func):
        try:
            Note.objects.all().delete()  # every test starts with an empty table
            func()
            results.append((True, name, ""))
        except AssertionError as exc:
            results.append((False, name, str(exc)))
        except OperationalError as exc:
            msg = str(exc)
            if "no such column" in msg or "no such table" in msg:
                msg = ("the database has no place for a field in your model (%s). Run "
                       "python manage.py makemigrations notes and commit the new file in notes/migrations/." % msg)
            results.append((False, name, msg))
        except Exception:
            results.append((False, name, "your code crashed:\n" + traceback.format_exc(limit=4)))
        return func
    return wrap


# ---------- Part B ----------

@check("B1: Note has a field done = models.BooleanField(default=False)")
def _():
    from django.db import models
    try:
        field = Note._meta.get_field("done")
    except Exception:
        raise AssertionError("Note has no field called done — add done = models.BooleanField(default=False) in notes/models.py")
    assert isinstance(field, models.BooleanField), "done must be a models.BooleanField"
    assert field.default is False, "done must have default=False, so old notes and new notes start as not done"


@check("B2: the migration for done is in notes/migrations/ (makemigrations was run)")
def _():
    state = MigrationLoader(connection).project_state()
    note_state = state.models.get(("notes", "note"))
    assert note_state is not None, "the migrations no longer create the Note table — don't delete notes/migrations/0001_initial.py"
    assert "done" in note_state.fields, ("no migration file adds the done field. Run python manage.py makemigrations notes "
                                         "and commit the new file it creates in notes/migrations/")
    try:
        call_command("makemigrations", "notes", "--check", "--dry-run", verbosity=0)
    except SystemExit:
        raise AssertionError("notes/models.py has changes that are not in a migration file yet. "
                             "Run python manage.py makemigrations notes and commit the new file.")


@check('B3: the Add form has a "done" checkbox and saves it')
def _():
    client = Client()
    html = get_page(client)
    boxes = [t for t in re.findall(r"<input\b[^>]*>", html) if 'type="checkbox"' in t and 'name="done"' in t]
    assert boxes, 'the Add form has no checkbox called done — add "done" to fields in notes/forms.py'
    t1, x1, t2, x2 = rand_title(), rand_text(), rand_title(), rand_text()
    res = client.post("/", {"title": t1, "text": x1, "done": "on"})
    assert res.status_code == 302, "adding a valid note must redirect back to the list (got status %d)" % res.status_code
    res = client.post("/", {"title": t2, "text": x2})
    assert res.status_code == 302, "adding a valid note must redirect back to the list (got status %d)" % res.status_code
    n1 = Note.objects.filter(title=t1).first()
    n2 = Note.objects.filter(title=t2).first()
    assert n1 and n2, "the notes sent by the Add form were not saved"
    assert n1.done is True, "a note added with the box ticked must be saved with done = True"
    assert n2.done is False, "a note added with the box NOT ticked must be saved with done = False"


@check('B4: every note in the list shows "Done: True" or "Done: False"')
def _():
    notes = make_notes(3, 6)
    for n in notes:
        n.done = rng.choice([True, False])
        n.save()
    if all(n.done for n in notes) or not any(n.done for n in notes):
        notes[0].done = not notes[0].done
        notes[0].save()
    html = get_page(Client())
    for n in notes:
        text = clean(item_for(html, n))
        want = "Done: %s" % n.done
        assert want in text, 'the note "%s" must show "%s" — its <li> shows "%s". Use {{ n.done }}, not a fixed word.' % (n.title, want, text)


@check("B5: the first line of notes/models.py names your own GitHub username")
def _():
    m = re.search(r"#\s*author:\s*(\S+)", read("notes/models.py"), re.I)
    assert m, "keep the line # author: your-github-username at the top of notes/models.py"
    name = m.group(1)
    assert name.lower() != "your-github-username", "replace the placeholder with your real GitHub username"
    pr_author = os.environ.get("PR_AUTHOR")
    if pr_author:
        assert name.lower() == pr_author.lower(), (
            'author line says "%s" but this Pull Request was opened by GitHub user "%s"' % (name, pr_author))
    else:
        print("  (running locally: the username match is checked automatically on your Pull Request)")


@check("B: the files you must not edit are unchanged")
def _():
    protected = {
        "manage.py": "5d79a4e3749b8f19a105de1f08ddfb5e9132b546c286465874633bf75e1629ad",
        "mysite/settings.py": "9d526efb2fa35846e7db864fed8079b75c360fb32fa53a0b4c9c2b5bf6bf2127",
        "mysite/urls.py": "41a4d0bca492bd6bae5a8ce63ce5537b8c85423bd6e3daf8d86c694b979cf735",
    }
    for name, want in protected.items():
        got = hashlib.sha256(" ".join(read(name).split()).encode()).hexdigest()
        assert got == want, "%s was edited — undo it with git checkout -- %s" % (name, name)
    assert "csrf_exempt" not in read("notes/views.py"), \
        "don't switch off the CSRF check with csrf_exempt — add {% csrf_token %} to the form instead (Part C6)"


# ---------- Part C ----------

@check("C6: the Delete button works with Django's CSRF check on")
def _():
    note = make_notes(1, 1)[0]
    client = Client(enforce_csrf_checks=True)  # like a real browser: a POST needs the CSRF token
    html = get_page(client)
    li = item_for(html, note)
    form = re.search(r'<form\b[^>]*action="/delete/%d/"[^>]*>(.*?)</form>' % note.pk, li, re.S)
    assert form, 'the Delete form for a note must post to /delete/<its pk>/ — keep action="{% url \'delete_note\' n.pk %}"'
    token = re.search(r'name="csrfmiddlewaretoken" value="([^"]+)"', form.group(1))
    assert token, "the Delete form has no CSRF token, so Django refuses it with 403 Forbidden. Add {% csrf_token %} inside that <form>."
    res = client.post("/delete/%d/" % note.pk, {"csrfmiddlewaretoken": token.group(1)})
    assert res.status_code == 302, "pressing Delete answered %d instead of redirecting back to the list" % res.status_code
    assert not Note.objects.filter(pk=note.pk).exists(), "pressing Delete did not delete the note"


@check("C7: /note/<pk>/ shows one note, and answers 404 for a note that does not exist")
def _():
    notes = make_notes(2, 4)
    note = rng.choice(notes)
    note.done = rng.choice([True, False])
    note.save()
    client = Client()
    res = client.get("/note/%d/" % note.pk)
    assert res.status_code == 200, ("GET /note/%d/ answered %d. Add path(\"note/<int:pk>/\", views.note_detail, "
                                    "name=\"note_detail\") to notes/urls.py and write the note_detail view." % (note.pk, res.status_code))
    html = res.content.decode()
    h1 = re.search(r"<h1\b[^>]*>(.*?)</h1>", html, re.S)
    assert h1 and clean(h1.group(1)) == note.title, \
        'the note\'s page must show its title in the <h1> ("%s")' % note.title
    assert note.text in clean(html), 'the note\'s page must show its text ("%s")' % note.text
    assert ("Done: %s" % note.done) in clean(html), 'the note\'s page must show "Done: %s"' % note.done
    for other in notes:
        if other.pk != note.pk:
            assert other.title not in html, "the page for one note must show only that note, not %s" % other.title
    assert re.search(r'<a\b[^>]*href="/"', html), 'the note\'s page needs a link back to the list: <a href="/">Back to all notes</a>'
    missing = max(n.pk for n in notes) + rng.randint(5, 50)
    try:
        res = client.get("/note/%d/" % missing)
    except Note.DoesNotExist:
        raise AssertionError("GET /note/%d/ (no such note) crashed with Note.DoesNotExist. It must answer 404: "
                             "use get_object_or_404(Note, pk=pk), like delete_note does." % missing)
    assert res.status_code == 404, ("GET /note/%d/ (no such note) must answer 404, not %d. "
                                    "Use get_object_or_404, like delete_note does." % (missing, res.status_code))


@check("C8: in the list, each note's title links to its own page")
def _():
    notes = make_notes(2, 5)
    html = get_page(Client())
    for n in notes:
        li = item_for(html, n)
        link = re.search(r'<a\b[^>]*href="/note/%d/"[^>]*>(.*?)</a>' % n.pk, li, re.S)
        assert link, 'the <li> of "%s" needs a link to /note/%d/ — use href="/note/{{ n.pk }}/"' % (n.title, n.pk)
        assert clean(link.group(1)) == n.title, 'the link text must be the note\'s title ("%s")' % n.title


# ---------- Part D ----------

@check("D: W1–W4 one-word answers are correct")
def _():
    answers = read("answers.md")
    expected = {"W1": "makemigrations", "W2": "migrate", "W3": "view", "W4": "all"}
    for key, want in expected.items():
        m = re.search(r"^- %s\b.*:[ \t]*(.*)$" % key, answers, re.M)  # greedy ".*:" takes the LAST colon
        assert m, "the line for %s is missing from answers.md — don't delete lines" % key
        got = re.sub(r"[*_.`()]", "", m.group(1).strip()).lower()
        assert got, "%s: write one word after the colon" % key
        assert got == want, '%s: "%s" is not right — re-read R25 and R26 and try again' % (key, m.group(1).strip())


@check("D: Q1 and Q2 each have an answer of at least 15 words")
def _():
    answers = read("answers.md")
    for q in ["Q1", "Q2"]:
        m = re.search(r"## %s\.[^\n]*\n([\s\S]*?)(?=\n## Q|$)" % q, answers)
        assert m, "the heading for %s is missing from answers.md — don't delete question lines" % q
        words = len(re.sub(r"Your answer:", "", m.group(1), flags=re.I).split())
        assert words >= 15, "%s: write at least 2 full sentences (found %d words)" % (q, words)


# ---------- report ----------

for passed, name, message in results:
    print(("ok - " if passed else "not ok - ") + name)
    if message:
        print("    " + message.replace("\n", "\n    "))
failed = sum(1 for r in results if not r[0])
print("\n%d passed, %d failed" % (len(results) - failed, failed))
sys.exit(1 if failed else 0)
