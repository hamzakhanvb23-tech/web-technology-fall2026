// Lab 9. Run everything with:  node app.mjs
// This is an ES module (the file ends in .mjs), so it uses import.
// B5. Write your two import lines below this comment, at the top of the file.


const { openKitchen } = kitchen;

// Open the pretend kitchen: a tiny server on this computer.
const { url, close } = await openKitchen();
console.log("Kitchen open at " + url);

// Part B: load the menu and print it as a numbered list.
const items = await loadMenu(url + "/menu");
console.log(renderMenu(items));

// Part C: today's special, then the menu loaded safely, then a closed kitchen.
const special = await loadSpecial(url + "/special");
console.log("Today's special: " + special);
console.log(await showMenu(url + "/menu"));
console.log(await showMenu(url + "/closed"));

close();
