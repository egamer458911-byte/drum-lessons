const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

const PARTS = {
  kick: { name: "Kick drum", sounds: [["kick", "Kick"]],
    about: "The lowest sound in the set, also called the bass drum. You play it with your foot: a pedal swings a beater into the drum.",
    tip: "It's the thump you feel in your chest at a concert." },
  snare: { name: "Snare", sounds: [["snare", "Hit the drum"], ["rim", "Tap the rim"]],
    about: "The sharp crack in the beat. Metal wires stretched under the drum rattle every time you hit it.",
    tip: "In most rock and pop songs it lands on beats 2 and 4, right where people clap." },
  hat: { name: "Hi-hat", sounds: [["hat", "Closed"], ["hatOpen", "Open"]],
    about: "Two cymbals facing each other on a stand. A foot pedal squeezes them together or lets them apart.",
    tip: "Closed, it ticks like a clock. Open, it sizzles." },
  high: { name: "High tom", sounds: [["high", "High tom"]],
    about: "The smallest tom, so it has the highest pitch. Smaller drums sound higher and bigger drums sound lower.",
    tip: "Drum fills often start here and roll down to the floor tom." },
  mid: { name: "Mid tom", sounds: [["mid", "Mid tom"]],
    about: "A little bigger and deeper than the high tom. Some drum sets skip this one.",
    tip: "Tap high, mid, then floor to hear a simple fill." },
  floor: { name: "Floor tom", sounds: [["floor", "Floor tom"]],
    about: "The biggest and deepest tom. It stands on its own legs beside the drummer.",
    tip: "Hit it over and over for a big, dramatic build." },
  crash: { name: "Crash", sounds: [["crash", "Crash"]],
    about: "The loud, splashy cymbal. It rings out fast and then fades away.",
    tip: "Listen for it at the start of a chorus, usually with the kick drum." },
  ride: { name: "Ride", sounds: [["ride", "Hit the cymbal"], ["bell", "Hit the bell"]],
    about: "Usually the biggest cymbal. Drummers play steady patterns on it instead of the hi-hat to make a song feel bigger.",
    tip: "The raised bump in the middle is called the bell, and it rings like one." },
};

const kit = $("kit"), pieces = {}, heard = new Set();
kit.querySelectorAll(".part").forEach((el) => { pieces[el.dataset.part] = el; });

function move(id, power = 1) {
  if (calm) return;
  const el = pieces[id], body = el.querySelector(".body");
  const { x, y, r } = el.dataset;
  const cymbal = ["hat", "crash", "ride"].includes(id);
  body.getAnimations().forEach((a) => a.cancel());
  body.animate(cymbal
    ? [{ transform: "none" }, { transform: `rotate(${3 * power}deg) scale(1,${1 - 0.1 * power})`, offset: 0.12 }, { transform: `rotate(${-2 * power}deg) scale(${1 - 0.06 * power},1)`, offset: 0.35 }, { transform: `rotate(${power}deg) scale(1,${1 - 0.03 * power})`, offset: 0.6 }, { transform: "none" }]
    : [{ transform: "none" }, { transform: `scale(${1 - 0.07 * power})`, offset: 0.15 }, { transform: `scale(${1 + 0.02 * power})`, offset: 0.5 }, { transform: "none" }],
  { duration: cymbal ? (id === "hat" ? 350 : 1100) : 300, easing: "ease-out" });
  for (let i = 0; i < 2; i++) {
    const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    ring.setAttribute("class", "ring");
    ring.setAttribute("cx", x);
    ring.setAttribute("cy", y);
    ring.setAttribute("r", r);
    ring.style.cssText = "transform-box:fill-box;transform-origin:center;opacity:0";
    if (cymbal) ring.style.stroke = "#ffb861";
    kit.append(ring);
    ring.animate([{ transform: "scale(.9)", opacity: 0.9 * power, strokeWidth: "9px" }, { transform: `scale(${1.35 + 0.35 * power})`, opacity: 0, strokeWidth: "1px" }],
      { duration: 700, delay: i * 110, easing: "cubic-bezier(.16,1,.3,1)" }).onfinish = () => ring.remove();
  }
}

function show(id) {
  const part = PARTS[id];
  Object.entries(pieces).forEach(([key, el]) => el.classList.toggle("picked", key === id));
  $("part-name").textContent = part.name;
  $("part-about").textContent = part.about;
  $("part-tip").textContent = part.tip;
  $("part-sounds").replaceChildren(...(part.sounds.length < 2 ? [] : part.sounds).map(([sound, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "listen";
    button.textContent = label;
    onHit(button, () => { Drums.play(sound); move(id); });
    return button;
  }));
  heard.add(id);
  $("heard").textContent = heard.size === 8 ? "You've heard the whole set. Now play the beat below." : `${heard.size} of 8 heard`;
}

function onHit(el, action) {
  el.addEventListener("pointerdown", (e) => { if (e.button === 0) action(); });
  el.addEventListener("click", (e) => { if (e.detail === 0) action(); });
}
Object.entries(pieces).forEach(([id, el]) => {
  const hit = () => { Drums.play(PARTS[id].sounds[0][0]); move(id); show(id); };
  onHit(el, hit);
  el.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); hit(); }
  });
});

/* The beat: eight counts in a loop */
const ROWS = [["Hi-hat", "hat", [0, 1, 2, 3, 4, 5, 6, 7]], ["Snare", "snare", [2, 6]], ["Kick", "kick", [0, 4]]];
const grid = $("grid"), columns = Array.from({ length: 8 }, () => []);
ROWS.forEach(([label, , on]) => {
  const name = document.createElement("b");
  name.textContent = label;
  grid.append(name);
  columns.forEach((column, i) => {
    const cell = document.createElement("span");
    if (on.includes(i)) cell.className = "hit";
    grid.append(cell);
    column.push(cell);
  });
});
grid.append(document.createElement("b"));
["1", "&", "2", "&", "3", "&", "4", "&"].forEach((count, i) => {
  const cell = document.createElement("i");
  cell.textContent = count;
  grid.append(cell);
  columns[i].push(cell);
});

let timer, count = 0;
const playButton = $("beat-play");
function light(now) { columns.forEach((column, i) => column.forEach((cell) => cell.classList.toggle("now", i === now))); }
function tick() {
  light(count);
  ROWS.forEach(([, sound, on]) => {
    if (!on.includes(count)) return;
    Drums.play(sound, sound === "hat" ? (count % 2 ? 0.4 : 0.6) : 0.85);
    move(sound, sound === "hat" ? 0.4 : 0.8);
  });
  count = (count + 1) % 8;
}
function stopBeat() {
  clearInterval(timer);
  timer = null;
  count = 0;
  light(-1);
  playButton.textContent = "Play the beat";
}
playButton.addEventListener("click", () => {
  if (timer) return stopBeat();
  playButton.textContent = "Stop";
  tick();
  timer = setInterval(tick, 330);
});
document.addEventListener("visibilitychange", () => { if (document.hidden && timer) stopBeat(); });
