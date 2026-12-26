# Lab 13 — Part D answers

## One-word answers

Write ONE word or number after each colon, from the choices in brackets. Don't change anything else on the line.

- W1 In `const [count, setCount] = useState(0);` which name is the function that changes the value (count / setCount): setCount
- W2 In JSX, which do you write to give an element a CSS class (class / className): className
- W3 With the empty `[]` at the end, how often does `useEffect` run (once / always): once
- W4 Which HTTP status code does the notes API send back when a note is added successfully (a number): 201

## Explain it

Write at least 2 full sentences under each "Your answer:" line, in your own
words. Don't delete or change the question lines.

## Q1. You clicked Like on one note and only that note's number went up. Why didn't the other notes change too?

Your answer:
Each rendered `Note` component keeps its own independent `likes` state via `useState(0)`. Clicking the Like button only updates that specific component instance, so the other notes stay at their own counts.

## Q2. Before your fix in Part C, "Fetching notes..." printed again and again. Why did that happen, and what did adding `[]` change?

Your answer:
Without a dependency array, `useEffect` ran after every render, and calling `setNotes` triggered another render, creating an infinite fetch loop. Adding `[]` tells React to run the effect only once after the initial render.
