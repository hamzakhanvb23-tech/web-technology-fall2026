# Lab 8 — Part D answers

## One-word answers

Write ONE word or number after each colon. Don't change anything else on the line.

- W1 The page has two `.tip` paragraphs. How many elements does `document.querySelector(".tip")` give back (a number): 1
- W2 What does `querySelector` give back when nothing matches (one word): null
- W3 A counter starts at 0 and each click runs `count = count + 2`. What does the page show after 4 clicks (a number): 8
- W4 Which property holds what the user typed into an input box (value / textContent): value

## Explain it

Write at least 2 full sentences under each "Your answer:" line, in your own
words. Don't delete or change the question lines.

## Q1. Why does the `<script>` tag go at the end of `<body>`? If it were moved into `<head>`, what would `document.querySelector("#title")` give back, and what would happen next?

Your answer:
Placing `<script>` at the end of `<body>` ensures the HTML elements are parsed and present in the DOM before the script runs. If it were moved into `<head>`, `document.querySelector("#title")` would run too early and return `null`, so trying to set `.textContent` on it next would throw a runtime error.

## Q2. What does `event.preventDefault()` do in your form code, and what went wrong when it was missing? Why must the server check the name again later?

Your answer:
`event.preventDefault()` stops the browser's default form submission reload so JavaScript can validate the input and update the page messages directly. Without it, submitting the form reloads the page and clears the feedback immediately. The server must still validate the name later because client-side JavaScript can be bypassed or disabled in the browser.

