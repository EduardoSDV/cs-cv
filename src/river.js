// The river model, with the numbers it learned from 2012 to 2024. The same as in the report.
const model = { start: -1.676537,
  rain: [{ weight: 0.572226, mean: 0.118796, scale: 0.238613 }, { weight: 0.382905, mean: 0.237993, scale: 0.323132 }, { weight: 0.227947, mean: 0.628272, scale: 0.455671 }],
  place: { barton_cove: 0.941988, sunderland: -0.734922, northampton_beach: -0.905731, umass_dock: -1.63956, oxbow: 0.487354, riverfront_club: 1.321677 } };
const WARN_FROM = 0.15;

// `rain` is in inches: the last day, the day before, and the five days before that.
export function risk(place, rain) {
  const totals = [rain[0], rain[0] + rain[1], rain[0] + rain[1] + rain[2]];
  let points = model.start + model.place[place];
  model.rain.forEach((part, i) => { points += (part.weight * (Math.log1p(totals[i]) - part.mean)) / part.scale; });
  return 1 / (1 + Math.exp(-points));
}

const form = typeof document === "undefined" ? null : document.querySelector("#swim");
if (form) {
  const show = () => {
    const inches = Number(form.rain.value), chance = risk(form.place.value, [inches, 0, 0]);
    form.querySelector("output").value = `${inches.toFixed(1)} inches`;
    form.querySelector("#chance").textContent = `${Math.round(chance * 100)}%`;
    form.querySelector("#advice").textContent = chance >= WARN_FROM ? "The model would warn swimmers." : "No warning. That doesn’t mean the water is safe.";
    form.classList.toggle("warn", chance >= WARN_FROM);
  };
  form.addEventListener("input", show);
  form.addEventListener("submit", (event) => event.preventDefault());
  show();
}
