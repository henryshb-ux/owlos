// OwlOS Smart Rate animation. Everything on screen is worked out from one clock, `time`,
// in seconds of the simulated story, so any moment can be shown by calling render().

const END = 44;
const SPEED = 1.4; // Simulated seconds per real second.
const READY = 4; // Both limits are known and measuring starts.
const SATURATED = 13; // 3 s after WAN 1 passes 80% at 10 s.
const RECOVERED = 36; // 10 s after WAN 1 falls below 60% at 26 s.
const STEPS = [
  { start: 0, still: 5 },
  { start: 6, still: 12.8 },
  { start: 13, still: 20 },
  { start: 24, still: 43.9 },
];

// Load in percent of the line's limit, as [time, load]. These cross 80% at 10 s and 60% at 26 s.
const WANS = [
  { limit: 100, found: 0.8, load: [[4, 45], [7, 45], [10, 80], [12, 90], [21, 90], [26, 60], [29, 44], [38, 43], [41, 53], [44, 53]] },
  { limit: 50, found: 2.2, load: [[4, 26], [15, 26], [17, 38], [18, 38], [20, 50], [44, 50]] },
];
const CONNECTIONS = {
  game: [0, END],
  download: [7, 22],
  video: [0, END],
  "new-1": [14.5, END],
  "new-2": [17.5, END],
  "new-3": [38, END],
};
const FADE = 0.7;

const root = document.querySelector("#smart-rate");
const stage = root.querySelector(".rate-stage");
const steps = [...root.querySelectorAll(".rate-steps button")];
const toggle = root.querySelector(".rate-toggle");
const one = (selector) => root.querySelector(selector);

const clamp = (value) => Math.min(1, Math.max(0, value));
const x = (seconds) => 44 + seconds * 8.75;
const y = (percent) => 252 - percent * 2;

// Smooth curve through the points that never overshoots them.
function loadAt(points, time) {
  if (time <= points[0][0]) return points[0][1];
  const next = points.findIndex(([t]) => t >= time);
  if (next < 0) return points.at(-1)[1];
  const slope = (i) => (points[i + 1] ? (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]) : 0);
  const tangent = (i) => {
    if (i === 0) return 0;
    const [before, after] = [slope(i - 1), slope(i)];
    return before * after > 0 ? (2 * before * after) / (before + after) : 0;
  };
  const [t0, v0] = points[next - 1];
  const [t1, v1] = points[next];
  const width = t1 - t0;
  const p = (time - t0) / width;
  return (
    v0 * (1 + 2 * p) * (1 - p) ** 2 + tangent(next - 1) * width * p * (1 - p) ** 2 +
    v1 * p * p * (3 - 2 * p) + tangent(next) * width * p * p * (p - 1)
  );
}

function curve(points) {
  let path = "";
  for (let t = READY; t <= END; t += 0.25) path += `${path ? "L" : "M"}${x(t).toFixed(1)} ${y(loadAt(points, t)).toFixed(1)}`;
  return path;
}

// The chart is drawn once in full, and a clip reveals it as time passes.
one('[data-line="1"]').setAttribute("d", curve(WANS[0].load));
one('[data-line="2"]').setAttribute("d", curve(WANS[1].load));
const jitter = [3, -5, 4, -3, 5, 4, -4, 3, -5, 4];
let samples = "";
for (let t = READY, i = 0; t <= END; t += 2, i++) {
  samples += `M${x(t)} ${(y(loadAt(WANS[0].load, t) + jitter[i % jitter.length])).toFixed(1)}h0`;
}
one(".rate-samples").setAttribute("d", samples);

const connections = Object.entries(CONNECTIONS).map(([name, [from, to]]) => ({
  from,
  to,
  group: one(`[data-connection="${name}"]`),
  device: one(`[data-device="${name}"]`),
  route: one(`[data-connection="${name}"] .rate-route`),
  flow: one(`[data-connection="${name}"] .rate-flow`),
}));
const cards = WANS.map((wan, i) => {
  const card = one(`[data-wan="${i + 1}"]`);
  return {
    ...wan,
    card,
    state: card.querySelector(".rate-state"),
    amount: card.querySelector(".rate-amount"),
    bar: card.querySelector(".rate-bar"),
  };
});
const messages = [...root.querySelectorAll(".rate-message")];

function render(time) {
  const saturated = time >= SATURATED && time < RECOVERED;
  const step = STEPS.findLastIndex(({ start }) => time >= start);

  cards.forEach(({ limit, found, load, card, state, amount, bar }, i) => {
    const known = clamp((time - found) / 1);
    const percent = loadAt(load, time) * clamp((time - READY + 0.5) / 0.5);
    const full = i === 0 && saturated;
    card.classList.toggle("is-saturated", full);
    state.textContent = known < 1 ? "" : full ? stage.dataset.saturated : stage.dataset.normal;
    amount.textContent = known === 0 ? "…" : `${Math.round((percent * limit) / 100)} / ${Math.round(limit * known)} Mbps`;
    bar.setAttribute("width", (1.72 * percent).toFixed(1));
  });

  for (const { from, to, group, device, route, flow } of connections) {
    const entering = from === 0 ? 1 : clamp((time - from) / FADE);
    const leaving = to === END ? 1 : clamp((to - time) / FADE);
    const visible = time >= from && time < to;
    group.style.opacity = visible ? leaving : 0;
    device.style.opacity = visible ? Math.min(entering, leaving) : 0;
    route.style.strokeDashoffset = 1 - entering;
    flow.style.opacity = entering === 1 ? 1 : 0;
    flow.style.strokeDashoffset = time * Number(flow.dataset.speed);
  }

  one("#rate-reveal rect").setAttribute("width", x(time));
  one(".rate-hold").style.opacity = time >= 10 ? 1 : 0;
  one(".rate-hold rect").setAttribute("width", x(Math.min(13, Math.max(10, time))) - x(10));
  one(".rate-clear").style.opacity = time >= 26 ? 1 : 0;
  one(".rate-clear rect").setAttribute("width", x(Math.min(36, Math.max(26, time))) - x(26));
  one(".rate-dwell").style.opacity = time >= SATURATED ? 1 : 0;
  one(".rate-dwell path").style.strokeDashoffset = 1 - clamp((time - SATURATED) / 15);
  const head = one(".rate-head");
  head.style.opacity = time >= READY ? 1 : 0;
  head.setAttribute("cx", x(time));
  head.setAttribute("cy", y(loadAt(WANS[0].load, time)));
  head.classList.toggle("is-saturated", saturated);

  // The last message replaces the one for step 4 once WAN 1 is normal again.
  const current = time >= RECOVERED ? messages.length - 1 : step;
  messages.forEach((message, i) => message.classList.toggle("is-shown", i === current));
  one(".rate-pulse").style.opacity = time >= SATURATED ? 1 - clamp((time - SATURATED) / 2) : 0;
  steps.forEach((button, i) => {
    if (i === step) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
    const until = STEPS[i + 1]?.start ?? END;
    button.style.setProperty("--progress", clamp((time - STEPS[i].start) / (until - STEPS[i].start)));
  });
}

let time = 0;
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let inView = false;
let frame = 0;
let last = 0;

function tick(now) {
  time = (time + (Math.min(100, now - last) / 1000) * SPEED) % END;
  last = now;
  render(time);
  frame = requestAnimationFrame(tick);
}

function update() {
  toggle.textContent = playing ? toggle.dataset.pause : toggle.dataset.play;
  cancelAnimationFrame(frame);
  if (playing && inView) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

toggle.addEventListener("click", () => {
  playing = !playing;
  update();
});
steps.forEach((button, i) => {
  button.addEventListener("click", () => {
    time = playing ? STEPS[i].start : STEPS[i].still;
    render(time);
  });
});
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  update();
}, { threshold: 0.2 }).observe(stage);

root.classList.add("is-ready");
if (!playing) time = STEPS[2].still;
render(time);
update();
