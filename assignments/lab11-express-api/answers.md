# Lab 11 — Part D answers

## One-word answers

Write ONE word or number after each colon, from the choices in brackets. Don't change anything else on the line.

- W1 Which status code means "it worked and made something new" (number): 201
- W2 For `GET /books/7`, what is `req.params.id` (number / text): text
- W3 Which verb updates a book that already exists (GET / POST / PUT / DELETE): PUT
- W4 A client sends a book with no title. Which status code does your API send (number): 400

## Explain it

Write at least 2 full sentences under each "Your answer:" line, in your own
words. Don't delete or change the question lines.

## Q1. The given `GET /books/:id` route always answered 404, even for a book that exists. What was wrong, and how did you fix it?

Your answer:
Route parameters in Express arrive as strings, so `req.params.id` was `"1"` while book IDs in the array are numbers like `1`, causing strict equality (`===`) to fail every time. I fixed it by converting `req.params.id` with `Number(req.params.id)` before searching the `books` array.

## Q2. A web page with a form can already check that the title is not empty. Why must `validateBook` check it again on the server?

Your answer:
Client-side form checks can be bypassed by calling the API directly with `curl`, `fetch`, or scripts that send missing or malformed JSON. Checking on the server protects data integrity, enforces length limits, and prevents invalid records from entering memory.
