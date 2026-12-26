# Lab 14 — Part D answers

## One-word answers

Write ONE word after each colon, from the choices in brackets. Don't change anything else on the line.

- W1 Which command WRITES a new migration file (makemigrations / migrate): makemigrations
- W2 Which command APPLIES the migrations to the database (makemigrations / migrate): migrate
- W3 In MVT, which part is the function that handles the request (model / view / template): view
- W4 `Note.objects.____()` gives every note, like `Note.find()` in Mongoose. Which word fills the gap (all / get / create): all

## Explain it

Write at least 2 full sentences under each "Your answer:" line, in your own
words. Don't delete or change the question lines.

## Q1. You committed the new file in `notes/migrations/` but not `db.sqlite3`. What does a migration file record, and why does the migration file belong in Git when the database file does not?

Your answer:
A migration file records schema changes such as adding or modifying models and fields in a reproducible way. It belongs in Git so other developers and automated tests can rebuild the same database structure, while `db.sqlite3` holds local runtime data and stays ignored.

## Q2. Before your fix in Part C, the Delete button gave "403 Forbidden". Why did Django refuse it, and what does the CSRF token protect against?

Your answer:
Django's CSRF middleware blocks `POST` requests that do not include a valid CSRF token. Adding `{% csrf_token %}` protects against cross-site request forgery, where another site tricks a logged-in browser into submitting an unwanted state-changing request.
