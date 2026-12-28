// Runs the race. Each stroke goes to whoever owns the ticket that was drawn.
import { draw } from "./lottery.js";
import { buildScene, FINISH, START } from "./scene.js";

const DRAW_EVERY = 0.33, STROKES_TO_WIN = 58, PAUSE_AFTER = 4;
const hero = document.querySelector(".river"), canvas = hero.querySelector("canvas"), labels = [...hero.querySelectorAll(".label")];
const lanes = [...document.querySelectorAll(".lane")], toggle = document.querySelector("#toggle"), same = document.querySelector("#same"), says = document.querySelector("#says");
const colors = lanes.map((lane) => lane.dataset.color);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const usual = [30, 20, 10];
let tickets = [...usual], won = [0, 0, 0], strokes = [0, 0, 0], sinceDraw = 0, rest = 0, running = !calm, visible = true, last = 0, view = null;

const total = (list) => list.reduce((sum, n) => sum + n, 0);
const percent = (part, whole) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "–");

function showNumbers() {
  const all = total(tickets), draws = total(won);
  lanes.forEach((lane, i) => {
    lane.querySelector(".count").textContent = tickets[i];
    lane.querySelector(".due").textContent = percent(tickets[i], all);
    lane.querySelector(".got").textContent = percent(won[i], draws);
    lane.querySelector(".bar i").style.width = draws ? `${(won[i] / draws) * 100}%` : 0;
    lane.querySelector(".bar b").style.left = all ? `${(tickets[i] / all) * 100}%` : 0;
    lane.querySelector(".fewer").disabled = tickets[i] === 0;
    lane.querySelector(".more").disabled = tickets[i] === 90;
    labels[i].textContent = `${tickets[i]} tickets`;
  });
  document.querySelector("#draws").textContent = draws === 1 ? "1 draw" : `${draws} draws`;
}

function lineUp() {
  strokes = [0, 0, 0];
  view?.boats.forEach((boat) => { boat.goal = START; boat.waiting = 0; });
}

function setTickets(next) {
  tickets = next;
  won = [0, 0, 0]; // the shares so far belong to the old tickets
  rest = 0;
  lineUp();
  showNumbers();
}

function drawOne() {
  const winner = draw(tickets);
  if (winner < 0) return;
  won[winner]++;
  strokes[winner]++;
  if (view) {
    const boat = view.boats[winner];
    boat.waiting = Math.min(2, boat.waiting + 1);
    boat.goal = START + (Math.min(strokes[winner], STROKES_TO_WIN) / STROKES_TO_WIN) * (FINISH - START - 2);
  }
  if (strokes[winner] === STROKES_TO_WIN) rest = PAUSE_AFTER;
  showNumbers();
}

function frame(now) {
  const seconds = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (running && visible) {
    if (rest > 0) {
      rest -= seconds;
      if (rest <= 0) lineUp();
    } else {
      sinceDraw += seconds;
      while (sinceDraw > DRAW_EVERY) { sinceDraw -= DRAW_EVERY; drawOne(); }
    }
    paint(seconds, now / 1000);
  }
  if (running) requestAnimationFrame(frame);
}

function paint(seconds, time) {
  if (!view) return;
  view.step(seconds, time);
  const { clientWidth: width, clientHeight: height } = canvas;
  labels.forEach((label, i) => {
    const { x, y } = view.place(i, width, height);
    label.style.transform = `translate(${Math.round(Math.min(width - 60, Math.max(60, x)))}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  });
}

function setRunning(on) {
  running = on;
  toggle.textContent = on ? "Pause the race" : "Start the race";
  last = performance.now();
  if (on) requestAnimationFrame(frame);
}

lanes.forEach((lane, i) => {
  const change = (by) => { const next = [...tickets]; next[i] = Math.max(0, Math.min(90, next[i] + by)); setTickets(next); };
  lane.querySelector(".fewer").addEventListener("click", () => change(-10));
  lane.querySelector(".more").addEventListener("click", () => change(10));
});
toggle.addEventListener("click", () => setRunning(!running));
same.addEventListener("click", () => {
  const even = tickets.every((n) => n === tickets[0]);
  setTickets(even ? [...usual] : [20, 20, 20]);
  same.textContent = even ? "Give everyone the same" : "Back to 30, 20, 10";
});

try {
  view = buildScene(canvas, colors);
  view.boats.forEach((boat) => { boat.goal = START; });
  const fit = () => { view.size(canvas.clientWidth, canvas.clientHeight); paint(0, last / 1000); };
  new ResizeObserver(fit).observe(canvas);
  fit();
  hero.classList.add("ready");
} catch {
  hero.classList.add("flat"); // no 3D here. The numbers below still work
}
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { rootMargin: "100px" }).observe(hero);
showNumbers();
setRunning(running);
