// author: your-github-username
// Lab 11: the books API. The books live in an ARRAY in memory, so they are lost when the server stops.
// This file BUILDS the app and exports it. server.js starts it. Never call app.listen in this file.

import express from "express";

export const app = express();

// ---------- Middleware: every request walks through these, top to bottom ----------

// TODO C8: write the logger guard here, ABOVE express.json(), and switch it on with app.use(logger).

app.use(express.json());   // reads a JSON body and puts it in req.body

// TODO C9 + C10: write the validateBook guard here.

// ---------- Data ----------
const books = [
  { id: 1, title: "Clean Code", author: "Robert Martin" },
  { id: 2, title: "Eloquent JavaScript", author: "Marijn Haverbeke" },
];
let nextId = 3;

// ---------- Routes ----------

// GET /books -> list every book.
// TODO B1: also handle GET /books?q=word (only books whose title contains the word).
app.get("/books", (req, res) => {
  res.json(books);
});

// GET /books/2 -> one book. This route has a BUG (Part C7): it always answers 404.
app.get("/books/:id", (req, res) => {
  const book = books.find((b) => b.id === req.params.id);
  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }
  res.json(book);
});

// TODO B2 + B3: POST /books

// TODO B4: PUT /books/:id

// TODO B5: DELETE /books/:id

// A route that fails on purpose, so you can see the error handler work. Keep it.
app.get("/boom", (req, res) => {
  throw new Error("something broke inside the kitchen");
});

// TODO C12: the error handler goes here, LAST, with four parameters.
