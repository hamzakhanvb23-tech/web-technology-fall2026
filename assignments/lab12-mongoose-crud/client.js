// Sends one request to each route and prints the status code and the answer.
// Start the server first (npm run practice). Then, in a SECOND terminal in this folder:  node client.js
// MongoDB makes the ids, so this file reads the new _id from the POST answer and reuses it.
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
  console.log(method, path, "->", response.status, shown.slice(0, 160));
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

const created = await call("POST", "/books", { title: "Atomic Habits", author: "James Clear" });
await call("GET", "/books");
await call("GET", "/books/" + created._id);
await call("PUT", "/books/" + created._id, { title: "Atomic Habits", author: "J. Clear" });
await call("GET", "/books?author=J.%20Clear");
await call("PUT", "/books/" + created._id + "/read");
await call("POST", "/books", { author: "No Title" });     // 400
await call("GET", "/books/abc");                          // 404 (not a valid id)
await call("DELETE", "/books/" + created._id);
await call("GET", "/books/" + created._id);               // 404 (already deleted)
