const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

const snare = (volume) => Drums.play("snare", volume);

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

// A quick burst of waves on load, then a soft pulse while the hero is on screen
if (!calm) {
  [600, 850, 975, 1100, 1225, 1350].forEach((t, i) => setTimeout(() => wave(i % 5 ? 0.4 : 0.9), t));
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  setInterval(() => { if (visible && !document.hidden) wave(0.45); }, 4200);
}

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
