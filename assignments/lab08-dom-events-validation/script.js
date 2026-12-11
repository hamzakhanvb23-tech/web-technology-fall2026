// author: your-github-username

// Lab 8. Write all your code in THIS file. Do not edit index.html.
// Follow Parts B and C of README.md in this folder, in order.
// Replace "your-github-username" on the first line with your own GitHub
// username, and keep that line.

// ---------- Part B ----------
// B1. Select #title and change its text.

// B2. Add the class "highlight" to the FIRST .tip only.

// B3. Remove the class "hidden" from #welcome.

// B4. The like counter (#likeBtn and #likeCount).

// B5. The show / hide toggle (#rulesBtn and #rules).


// ---------- Part C ----------
// C7. This form code has THREE bugs. Find them and fix them.
// Then add C8 (the "error" class) and C9 (the live preview) below it.
const form = document.querySelector("joinForm");
const username = document.querySelector("#username");
const message = document.querySelector("#message");

form.addEventListener("submit", function (event) {
  if (username.textContent === "") {
    message.textContent = "Please type your name.";
  } else {
    message.textContent = "Welcome, " + username.value + "!";
  }
});
