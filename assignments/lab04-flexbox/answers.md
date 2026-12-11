# Lab 4 — Part D answers

## One-word answers

Write ONE word after each colon, from the choices in brackets. Don't change anything else on the line.

- W1 By default, `justify-content` works along which axis (main / cross): main
- W2 By default, `align-items` works along which axis (main / cross): cross
- W3 With `flex-direction: column`, `justify-content` moves items in which direction (horizontal / vertical): vertical
- W4 By default, is an `<a>` element block or inline (block / inline): inline

## Explain it

Write at least 2 full sentences under each "Your answer:" line, in your own
words. Don't delete or change the question lines.

## Q1. Setting `width` on the menu links did nothing until you added `display: inline-block`. Why?

Your answer:
An `<a>` tag is an inline element by default, so it only takes up the space of its text and ignores custom `width` values. When we change it to `display: inline-block`, the link stays on the same line while allowing us to set a specific width.

## Q2. Does `display: flex` go on the parent or on the children? What happens to the children when you add it?

Your answer:
We put `display: flex` on the parent container, not on the individual children. Once it is added, the direct children become flex items and automatically line up side by side in a row instead of stacking vertically.
