import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
import { draw } from "../src/lottery.js";
import { risk } from "../src/river.js";

test("each ticket belongs to the right boat", () => {
  // With 30, 20 and 10 tickets: 0 to 29, 30 to 49, 50 to 59.
  const owners = Array.from({ length: 60 }, (_, ticket) => draw([30, 20, 10], () => (ticket + 0.5) / 60));
  assert.deepEqual([0, 1, 2].map((boat) => owners.filter((o) => o === boat).length), [30, 20, 10]);
  assert.deepEqual([owners[0], owners[29], owners[30], owners[49], owners[50], owners[59]], [0, 0, 1, 1, 2, 2]);
});

test("a boat without tickets never wins", () => {
  for (let i = 0; i < 1000; i++) assert.equal(draw([0, 5, 0]), 1);
  assert.equal(draw([0, 0, 0]), -1);
});

test("shares come close to the tickets", () => {
  const won = [0, 0, 0];
  for (let i = 0; i < 200_000; i++) won[draw([30, 20, 10])]++;
  [0.5, 1 / 3, 1 / 6].forEach((due, i) => assert.ok(Math.abs(won[i] / 200_000 - due) < 0.01));
});

test("the river model agrees with the report", () => {
  // Worked out by hand from the report's numbers, for a dry week.
  const dry = (place) => 1 / (1 + Math.exp(-(-1.676537 + place - 0.572226 * 0.118796 / 0.238613 - 0.382905 * 0.237993 / 0.323132 - 0.227947 * 0.628272 / 0.455671)));
  assert.ok(Math.abs(risk("umass_dock", [0, 0, 0]) - dry(-1.63956)) < 1e-9);
  assert.ok(risk("umass_dock", [2, 0, 0]) > risk("umass_dock", [0, 0, 0]));
});

test("every file the page uses is there", () => {
  const page = readFileSync("index.html", "utf8");
  for (const [, path] of page.matchAll(/(?:src|href)="(?!https?:|mailto:|#)([^"]+)"/g)) assert.ok(existsSync(path), path);
  const ids = new Set([...page.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), id);
});
