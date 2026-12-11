// Sends one request to each route and prints the status code and the answer.
// Start the server first (npm start). Then, in a SECOND terminal in this folder:  node client.js
// The browser's address bar can only send GET. This file can also send POST, PUT and DELETE.
// You may change this file to try your own requests. The tests do not read it.

const BASE = "http://localhost:3000";

async function call(method, path, body) {
  const options = { method };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(BASE + path, options);
  const text = await response.text();
  const shown = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();   // HTML error pages: keep only the words
  console.log(method, path, "->", response.status, shown.slice(0, 120));
}

await call("GET", "/books");
await call("GET", "/books?q=code");
await call("GET", "/books/1");
await call("POST", "/books", { title: "Atomic Habits", author: "James Clear" });
await call("PUT", "/books/3", { title: "Atomic Habits", author: "J. Clear" });
await call("DELETE", "/books/3");
await call("POST", "/books", { author: "No Title" });
await call("GET", "/boom");
