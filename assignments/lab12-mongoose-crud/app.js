// author: your-github-username
// Lab 12: the books API from Lab 11, with the array replaced by MongoDB through Mongoose.
// This file BUILDS the app and exports it. It never connects and never listens:
// server.js (npm start) and practice-server.js (npm run practice) do that, and so do the tests.
// Never write a connection string in this file. It lives only in .env.

import express from "express";
import mongoose from "mongoose";
import { Book } from "./models/Book.js";

export const app = express();

// ---------- Middleware (the same guards as Lab 11) ----------
function logger(req, res, next) {
  console.log(req.method + " " + req.url);
  next();
}

function validateBook(req, res, next) {
  const { title, author } = req.body ?? {};
  if (typeof title !== "string" || title.trim() === "") {
    return res.status(400).json({ error: "title is required" });
  }
  if (typeof author !== "string" || author.trim() === "") {
    return res.status(400).json({ error: "author is required" });
  }
  next();
}

// TODO B2: write the checkId guard here (R22, section 3).

app.use(logger);
app.use(express.json());

// ---------- Routes: every database call is awaited, inside try / catch ----------

// GET /books -> every book. This route has a BUG (Part C7): it never answers the list.
// TODO C9: also handle GET /books?author=Name
app.get("/books", async (req, res) => {
  try {
    const books = Book.find();
    res.json(books);
  } catch (err) {
    console.error("Error:", err.message);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// TODO B2: GET /books/:id

// TODO B3: POST /books

// TODO B4: PUT /books/:id

// TODO B5: DELETE /books/:id

// TODO C10: PUT /books/:id/read

// ---------- Error handler: four parameters, and LAST ----------
app.use((err, req, res, next) => {
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  console.error("Error:", err.message);
  res.status(status).json({ error: status === 500 ? "Something went wrong" : "Bad request" });
});
