// author: hamzakhanvb23-tech
// Lab 11: the books API. The books live in an ARRAY in memory, so they are lost when the server stops.
// This file BUILDS the app and exports it. server.js starts it. Never call app.listen in this file.

import express from "express";

export const app = express();

// ---------- Middleware: every request walks through these, top to bottom ----------

function logger(req, res, next) {
  console.log(req.method + " " + req.url);
  next();
}

app.use(logger);
app.use(express.json()); // reads a JSON body and puts it in req.body

function validateBook(req, res, next) {
  const body = req.body ?? {};

  if (typeof body.title !== "string" || body.title.trim() === "") {
    return res.status(400).json({ error: "title is required" });
  }

  const trimmedTitle = body.title.trim();
  if (trimmedTitle.length > 100) {
    return res.status(400).json({ error: "title is too long" });
  }

  if (typeof body.author !== "string" || body.author.trim() === "") {
    return res.status(400).json({ error: "author is required" });
  }

  req.validatedBook = {
    title: trimmedTitle,
    author: body.author.trim(),
  };
  next();
}

// ---------- Data ----------
const books = [
  { id: 1, title: "Clean Code", author: "Robert Martin" },
  { id: 2, title: "Eloquent JavaScript", author: "Marijn Haverbeke" },
];
let nextId = 3;

// ---------- Routes ----------

// GET /books -> list every book, or filter by ?q=word (case-insensitive).
app.get("/books", (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  if (!q) {
    return res.json(books);
  }
  const matches = books.filter((b) => b.title.toLowerCase().includes(q));
  res.json(matches);
});

// GET /books/:id -> one book (convert req.params.id to Number).
app.get("/books/:id", (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((b) => b.id === id);
  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }
  res.json(book);
});

// POST /books -> create book with only title and author.
app.post("/books", validateBook, (req, res) => {
  const newBook = {
    id: nextId++,
    title: req.validatedBook.title,
    author: req.validatedBook.author,
  };
  books.push(newBook);
  res.status(201).json(newBook);
});

// PUT /books/:id -> replace title and author.
app.put("/books/:id", validateBook, (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((b) => b.id === id);
  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }
  book.title = req.validatedBook.title;
  book.author = req.validatedBook.author;
  res.json(book);
});

// DELETE /books/:id -> remove book using splice.
app.delete("/books/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = books.findIndex((b) => b.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Book not found" });
  }
  const [removed] = books.splice(index, 1);
  res.json(removed);
});

// A route that fails on purpose, so you can see the error handler work. Keep it.
app.get("/boom", (req, res) => {
  throw new Error("something broke inside the kitchen");
});

// Error handler: must be LAST and have 4 parameters.
app.use((err, req, res, next) => {
  console.error(err.message);
  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ error: "Bad request" });
  }
  res.status(500).json({ error: "Something went wrong" });
});
