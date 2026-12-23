# Lab 10 — Part D answers

## One-word answers

Write ONE word or number after each colon. Don't change anything else on the line.

- W1 In `http://localhost:3000/menu`, which part is the port (a number): 3000
- W2 Which status code means "OK" (a number): 200
- W3 Which status code does your server send for `/abc` (a number): 404
- W4 Which folder holds the downloaded packages and never goes to GitHub (one word): node_modules

## Explain it

Write at least 2 full sentences under each "Your answer:" line, in your own
words. Don't delete or change the question lines.

## Q1. What is the difference between the client and the server? In this lab, which program is the client, which is the server, and where does `server.js` run?

Your answer:
The client sends requests and displays responses, while the server listens for requests, processes logic, and sends back data. In this lab, the browser or `curl` acts as the client, `server.js` is the server, and it runs locally in Node.js on this machine.

## Q2. Why does `visits` keep counting up from one request to the next? What happens to the count when you stop the server and start it again, and why?

Your answer:
`visits` keeps incrementing across requests because it is declared outside the request callback in the server process's memory. Stopping and restarting the server resets the count to `0` because in-memory variables are wiped when the Node process exits.
