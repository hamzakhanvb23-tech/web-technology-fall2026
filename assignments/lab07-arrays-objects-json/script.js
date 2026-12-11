// author: hamzakhanvb23-tech
// ^ Replace the placeholder above with your own GitHub username. Keep that line.

// Lab 7 — follow README.md in this folder. Keep every function name exactly
// as it is. Each function must RETURN its answer (not console.log it).
// Every loop in this lab is a for loop like the ones in R14:
//   for (let i = 0; i < list.length; i++) { ... }

// Example data you can use to try your functions in the Console.
const marks = [12, 7, 20, 15];
const students = [
  { name: "Ayesha", age: 19 },
  { name: "Bilal", age: 21 },
  { name: "Sara", age: 20 },
];
const order = [
  { item: "Tea", price: 3, qty: 2 },
  { item: "Samosa", price: 2, qty: 3 },
];
const menuText = '[{"item":"Tea","price":3},{"item":"Coffee","price":4},{"item":"Cake","price":6}]';

// ===================== Part B =====================

// B1. lastItem(list)
function lastItem(list) {
  return list[list.length - 1];
}

// B2. totalOf(numbers)
function totalOf(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total = total + numbers[i];
  }
  return total;
}

// B3. countAbove(numbers, limit)
function countAbove(numbers, limit) {
  let count = 0;
  for (let i = 0; i < numbers.length; i++) {
    if (numbers[i] > limit) {
      count = count + 1;
    }
  }
  return count;
}

// B4. makeStudent(name, age)
function makeStudent(name, age) {
  return {
    name: name,
    age: age,
  };
}

// B5. namesOf(list)
function namesOf(list) {
  const names = [];
  for (let i = 0; i < list.length; i++) {
    names.push(list[i].name);
  }
  return names;
}

// ===================== Part C =====================

// C8. averageOf(numbers) should give back the average of the numbers.
//     averageOf([12, 7, 20, 15]) should give back 13.5.
//     It has exactly ONE bug. Find it and fix it.
function averageOf(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total = total + numbers[i];
  }
  return total / numbers.length;
}

// C9. orderTotal(items)
function orderTotal(items) {
  let sum = 0;
  for (let i = 0; i < items.length; i++) {
    sum = sum + items[i].price * items[i].qty;
  }
  return sum;
}

// C10. priceFromJson(text, index)
function priceFromJson(text, index) {
  const items = JSON.parse(text);
  return items[index].price;
}

// ===================== Try it =====================
// Put console.log(...) lines below to try your functions in the browser,
// for example:  console.log(totalOf(marks));
