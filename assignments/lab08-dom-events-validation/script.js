// author: hamzakhanvb23-tech

// Lab 8. Write all your code in THIS file. Do not edit index.html.
// Follow Parts B and C of README.md in this folder, in order.
// Replace "your-github-username" on the first line with your own GitHub
// username, and keep that line.

// ---------- Part B ----------
// B1. Select #title and change its text.
const titleEl = document.querySelector("#title");
titleEl.textContent = "Study Circle - Week 8";

// B2. Add the class "highlight" to the FIRST .tip only.
const firstTip = document.querySelector(".tip");
firstTip.classList.add("highlight");

// B3. Remove the class "hidden" from #welcome.
const welcomeEl = document.querySelector("#welcome");
welcomeEl.classList.remove("hidden");

// B4. The like counter (#likeBtn and #likeCount).
let count = 0;
const likeBtn = document.querySelector("#likeBtn");
const likeCount = document.querySelector("#likeCount");
likeBtn.addEventListener("click", function () {
  count = count + 1;
  likeCount.textContent = count;
});

// B5. The show / hide toggle (#rulesBtn and #rules).
const rulesBtn = document.querySelector("#rulesBtn");
const rulesEl = document.querySelector("#rules");
rulesBtn.addEventListener("click", function () {
  if (rulesEl.style.display === "none") {
    rulesEl.style.display = "block";
  } else {
    rulesEl.style.display = "none";
  }
});

// ---------- Part C ----------
// C7. This form code has THREE bugs. Find them and fix them.
// Then add C8 (the "error" class) and C9 (the live preview) below it.
const form = document.querySelector("#joinForm");
const username = document.querySelector("#username");
const message = document.querySelector("#message");
const preview = document.querySelector("#preview");

form.addEventListener("submit", function (event) {
  event.preventDefault();
  if (username.value === "") {
    message.textContent = "Please type your name.";
    message.classList.add("error");
  } else {
    message.textContent = "Welcome, " + username.value + "!";
    message.classList.remove("error");
  }
});

// C9. Live preview on #username input.
username.addEventListener("input", function () {
  preview.textContent = "Your badge: " + username.value;
});
