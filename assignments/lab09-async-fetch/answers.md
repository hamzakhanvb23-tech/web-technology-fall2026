# Lab 9 — Part D answers

## One-word answers

Write ONE word, letter or number after each colon. Don't change anything else on the line.

W1 is about this code. `orderFood` is the pretend kitchen from R17: it gives back a Promise.

```javascript
async function main() {
  console.log("A");
  const food = await orderFood("Tea");
  console.log("B");
}
main();
console.log("C");
```

- W1 Which letter is printed LAST (A / B / C): B
- W2 How many `await`s does it take to get an object from `fetch` (a number): 2
- W3 The kitchen sends text that is not JSON, so `response.json()` fails. Which block runs next (try / catch): catch
- W4 Which file ending tells Node that a file is CommonJS (cjs / mjs): cjs

## Explain it

Write at least 2 full sentences under each "Your answer:" line, in your own
words. Don't delete or change the question lines.

## Q1. Use the restaurant story to explain what a Promise is and what `await` does. In the W1 code, why is "C" printed before "B"?

Your answer:
A Promise works like a receipt from the kitchen showing that the final result will arrive later, and `await` pauses the `async` function until that result is ready. In W1, `"C"` prints before `"B"` because `await orderFood("Tea")` hands control back to the outer code, so `console.log("C")` executes before `"B"` resumes.

## Q2. Before your fix, `loadSpecial` had no `await`. What went wrong, and why? Why does getting data with `fetch` take two waits?

Your answer:
Without `await`, `fetch(url)` returned a Promise instead of a `Response`, which caused `response.json()` to fail because a Promise does not have a `.json()` method. Getting JSON from `fetch` takes two waits because the first `await` receives the HTTP response object, and the second `await` reads and parses its body.
