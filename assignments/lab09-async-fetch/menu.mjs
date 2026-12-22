// author: hamzakhanvb23-tech

// Lab 9. Fill in each function below. Follow Parts B and C of README.md.
// Replace "your-github-username" on the first line with your own GitHub
// username, and keep that line.
// Do not rename the functions and do not remove the word "export":
// app.mjs and the tests import them from this file.

// B1. An arrow function. formatPrice(50) gives back "Rs 50".
//     Use a template literal (backticks with ${...} inside).
export const formatPrice = (price) => `Rs ${price}`;

// B2. formatItem({ name: "Chai", price: 50 }) gives back "Chai - Rs 50".
//     Use destructuring to take name and price out of item.
//     Use formatPrice for the price part.
export const formatItem = (item) => {
  const { name, price } = item;
  return `${name} - ${formatPrice(price)}`;
};

// B3. loadMenu(url) asks the kitchen at url for the menu, and gives back
//     the array of items. Two waits: one for fetch, one for response.json().
export async function loadMenu(url) {
  const response = await fetch(url);
  return await response.json();
}

// B4. renderMenu(items) gives back ONE piece of text with one numbered line
//     per item, like this:
//       1. Chai - Rs 50
//       2. Samosa - Rs 40
//     Use a for loop and formatItem. End each line with "\n".
export function renderMenu(items) {
  let text = "";
  for (let i = 0; i < items.length; i++) {
    text += `${i + 1}. ${formatItem(items[i])}\n`;
  }
  return text;
}

// C7. This function has a bug: it never waits. Fix it.
export async function loadSpecial(url) {
  const response = await fetch(url);
  const special = await response.json();
  return special.name;
}

// C8. showMenu(url) loads the menu and gives back renderMenu's text.
//     If anything fails, it gives back "Sorry, the menu could not be loaded."
export async function showMenu(url) {
  try {
    const items = await loadMenu(url);
    return renderMenu(items);
  } catch {
    return "Sorry, the menu could not be loaded.";
  }
}
