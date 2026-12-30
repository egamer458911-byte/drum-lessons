const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

/* Snare sound, made in the browser. Only ever plays after a tap or key press. */
let audio, noise;
function snare(volume = 0.7) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audio) {
    audio = new Ctx();
    noise = audio.createBuffer(1, audio.sampleRate * 0.25, audio.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (audio.state === "suspended") audio.resume();
  const t = audio.currentTime;
  const env = (peak, length) => {
    const g = audio.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    g.connect(audio.destination);
    return g;
  };
  const wires = audio.createBufferSource();
  wires.buffer = noise;
  const high = audio.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 1400;
  wires.connect(high).connect(env(volume * 0.55, 0.17));
  wires.start(t);
  const head = audio.createOscillator();
  head.type = "triangle";
  head.frequency.setValueAtTime(260, t);
  head.frequency.exponentialRampToValueAtTime(165, t + 0.07);
  head.connect(env(volume * 0.6, 0.12));
  head.start(t);
  head.stop(t + 0.15);
}

/* Waves that spread from the snare in the photo */
const hero = $("top"), photo = $("stage-photo"), canvas = $("waves"), ctx = canvas.getContext("2d");
const HEAD = { x: 0.758, y: 0.578, width: 0.3 }; // drumhead, as a share of the photo
let origin = { x: 0, y: 0, r: 60 }, rings = [], drawing = false;

function place() {
  const box = photo.parentElement, w = box.clientWidth, h = box.clientHeight;
  const scale = Math.max(w / 1100, h / 1650);
  const [px, py] = getComputedStyle(photo).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
  origin = {
    x: box.offsetLeft + (w - 1100 * scale) * px + 1100 * scale * HEAD.x,
    y: box.offsetTop + (h - 1650 * scale) * py + 1650 * scale * HEAD.y,
    r: (1100 * scale * HEAD.width) / 2,
  };
  const button = $("snare").style;
  button.setProperty("--x", origin.x + "px");
  button.setProperty("--y", origin.y + "px");
  button.setProperty("--w", origin.r * 2 + "px");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = hero.clientWidth * dpr;
  canvas.height = hero.clientHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function draw(now) {
  ctx.clearRect(0, 0, hero.clientWidth, hero.clientHeight);
  const reach = Math.hypot(hero.clientWidth, hero.clientHeight);
  rings = rings.filter((ring) => now - ring.born < 2600);
  for (const ring of rings) {
    const age = Math.max(0, (now - ring.born) / 2600);
    for (let n = 0; n < 3; n++) {
      const a = age - n * 0.045;
      if (a <= 0) continue;
      const spread = 1 - Math.pow(1 - a, 2.2);
      const rx = origin.r + spread * reach;
      ctx.beginPath();
      // starts flat like the drumhead, opens into a circle as it travels
      ctx.ellipse(origin.x, origin.y, rx, rx * (0.16 + 0.6 * spread), 0, 0, Math.PI * 2);
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = Math.pow(1 - a, 2) * ring.power * 0.8 * (1 - n * 0.28);
      ctx.lineWidth = (1 - a) * 5 * ring.power + 0.75;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  if (rings.length) requestAnimationFrame(draw);
  else drawing = false;
}

function wave(power = 1, color = "#fff") {
  if (calm) return;
  if (rings.length > 8) rings.shift();
  rings.push({ born: performance.now(), power, color });
  if (!drawing) { drawing = true; requestAnimationFrame(draw); }
}

let hand = 0;
function punch() {
  if (calm) return;
  const word = $(hand++ % 2 ? "word-l" : "word-r");
  word.animate(
    [{ fontStretch: "75%" }, { fontStretch: "104%", offset: 0.18 }, { fontStretch: "75%" }],
    { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
}

place();
new ResizeObserver(place).observe(hero);

function onHit(button, action) {
  button.addEventListener("pointerdown", (e) => { if (e.button === 0) action(); });
  button.addEventListener("click", (e) => { if (e.detail === 0) action(); }); // keyboard and screen readers
}
onHit($("snare"), () => { snare(0.8); wave(1, "#ffb861"); punch(); });

// The intro lands on the rhythm of a six stroke roll, then a soft pulse while the hero is on screen
if (!calm) {
  [600, 850, 975, 1100, 1225, 1350].forEach((t, i) => setTimeout(() => wave(i % 5 ? 0.4 : 0.9), t));
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  setInterval(() => { if (visible && !document.hidden) wave(0.45); }, 4200);
}

/* Six stroke roll: the wide strokes last twice as long as the narrow ones */
const HANDS = ["R", "L", "L", "R", "R", "L"], LENGTH = [2, 1, 1, 1, 1, 2];
const cells = [...$("roll").children], says = $("play-status");
let step = 0, count = 0, timers = [];
const accent = (i) => i === 0 || i === 5;

function mark() {
  cells.forEach((cell, i) => {
    cell.classList.toggle("on", i < step);
    cell.classList.toggle("next", i === step);
  });
}
function press(side) {
  const pad = document.querySelector(`.pad[data-hand="${side}"]`);
  pad.classList.add("down");
  setTimeout(() => pad.classList.remove("down"), 90);
}
function stopDemo() { timers.forEach(clearTimeout); timers = []; }

function strike(side) {
  if (timers.length) { stopDemo(); step = 0; }
  if (step === 6) step = 0;
  press(side);
  if (HANDS[step] === side) {
    snare(accent(step) ? 0.95 : 0.4);
    step++;
    if (step === 6) {
      count++;
      says.textContent = count === 1 ? "That's a six stroke roll. Now do it again, faster." : `${count} in the books. Keep going.`;
    } else if (step === 1) says.textContent = "Now left, left.";
    else if (step === 3) says.textContent = "Right, right.";
    else if (step === 5) says.textContent = "Finish with a hard left.";
  } else {
    snare(0.25);
    step = side === "R" ? 1 : 0;
    says.textContent = step ? "Wrong hand, so that counts as your first right. Now left, left." : "Wrong hand. Start again with your right.";
  }
  mark();
}
document.querySelectorAll(".pad").forEach((pad) => onHit(pad, () => strike(pad.dataset.hand)));

let playInView = false;
new IntersectionObserver(([e]) => { playInView = e.isIntersecting; }, { threshold: 0.3 }).observe($("play"));
addEventListener("keydown", (e) => {
  if (!playInView || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input,select,textarea")) return;
  const side = { f: "L", j: "R" }[e.key.toLowerCase()];
  if (side) strike(side);
});

document.querySelectorAll(".listen").forEach((button) => button.addEventListener("click", () => {
  stopDemo();
  step = 0;
  mark();
  says.textContent = "Listen, then try it.";
  const unit = Number(button.dataset.unit);
  let at = 0;
  HANDS.forEach((side, i) => {
    timers.push(setTimeout(() => {
      snare(accent(i) ? 0.95 : 0.4);
      press(side);
      step = i + 1;
      mark();
    }, at));
    at += LENGTH[i] * unit;
  });
  timers.push(setTimeout(() => {
    timers = [];
    step = 0;
    mark();
    says.textContent = "Your turn. Start with your right hand.";
  }, at + 500));
}));
mark();

/* Watch videos without leaving the page */
const player = $("player"), screenBox = player.querySelector("div");
document.querySelectorAll("[data-video]").forEach((link) => link.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || !player.showModal) return;
  e.preventDefault();
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&playsinline=1&rel=0`;
  frame.title = link.textContent.trim();
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  screenBox.replaceChildren(frame);
  player.showModal();
}));
player.querySelector("button").addEventListener("click", () => player.close());
player.addEventListener("click", (e) => { if (e.target === player) player.close(); });
player.addEventListener("close", () => screenBox.replaceChildren());
