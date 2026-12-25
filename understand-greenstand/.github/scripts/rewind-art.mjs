// The drawings of the 2026 rewind page (rewind-page.mjs): a New Year night. No image file: each
// drawing is SVG in the page, in the festive colors of site-colors.mjs.
// - The trees of lights: one tree for each year, one light for each merged pull request, in the
//   color of its area. The lights have one density, so the size of a crown follows its count.
// - The fireworks, the garland, and the horizon are decoration. They show no number.

const round = (n) => Number(n.toFixed(3));
// A small seeded random source: each build draws the same page.
const random = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// The crown of a savanna tree: flat tiers, each with a dome above and a shallow belly below.
// x, y: the middle of the flat edge; w: half of the width; h: the height of the dome. One unit is
// the height of the trunk to the first tier.
const TIERS = [
  { x: -1.0, y: -0.74, w: 0.42, h: 0.2 },
  { x: 1.04, y: -0.8, w: 0.4, h: 0.19 },
  { x: 0.18, y: -0.86, w: 0.5, h: 0.2 },
  { x: -0.58, y: -1.02, w: 0.6, h: 0.27 },
  { x: 0.7, y: -1.1, w: 0.56, h: 0.26 },
  { x: 0.04, y: -1.32, w: 0.66, h: 0.33 },
];
const BELLY = 0.22; // the depth of the belly, as a part of h
const tierPath = ({ x, y, w, h }) => `M${round(x - w)} ${y}C${round(x - w * 0.98)} ${round(y - h * 0.75)} ${round(x - w * 0.5)} ${round(y - h)} ${x} ${round(y - h)}S${round(x + w * 0.98)} ${round(y - h * 0.75)} ${round(x + w)} ${y}Q${x} ${round(y + h * 2 * BELLY)} ${round(x - w)} ${y}Z`;
// True for a point inside a tier, with a margin (a part of the tier) so a light is not cut.
const inTier = (px, py, { x, y, w, h }, keep = 0.93) => {
  const u = (px - x) / (w * keep);
  if (Math.abs(u) >= 1) return false;
  const v = (y - py) / (h * keep);
  return v >= 0 ? v < (1 - Math.abs(u) ** 2.4) ** 0.62 : -v < BELLY * (1 - u * u);
};
const TRUNK = "M-.075 0C-.05-.3-.06-.42-.12-.56L-.09-.6-.02-.5.03-.62.09-.6C.05-.42.05-.25.085 0Z";
const LIMBS = "M-.08-.5Q-.3-.72-.95-.75M-.06-.52Q-.3-.85-.56-1.02M0-.55Q.02-.9.05-1.3M.04-.52Q.3-.8.66-1.1M.05-.5Q.4-.72 1-.8";

// The places of n lights in the crown, spread evenly: each new light takes the best of some random
// places, the one farthest from the lights that are there.
function places(n, next) {
  const [left, right, top, bottom] = [-1.45, 1.47, -1.68, -0.68];
  const list = [];
  while (list.length < n) {
    let best = null;
    for (let i = 0; i < 24; ) {
      const p = [left + next() * (right - left), top + next() * (bottom - top)];
      if (!TIERS.some((t) => inTier(...p, t))) continue;
      i++;
      const d = list.reduce((m, q) => Math.min(m, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2), Infinity);
      if (!best || d > best.d) best = { d, p };
    }
    list.push(best.p);
  }
  return list;
}

// The width of the box of a tree, for its count. The page gives each tree a width with this ratio,
// so the two trees have one scale.
const HALF = 1.52;
export const treeWidth = (n) => round(2 * HALF * Math.sqrt(n));

// A tree of lights. groups: [{ style, n }], in the order of the areas. A light is a line of no
// length with a round end, so one path holds all the lights of a group. sky: the fireworks above.
export function treeOfLights(groups, { seed, sky = "" }) {
  const n = groups.reduce((s, g) => s + g.n, 0);
  const k = Math.sqrt(n);
  const next = random(seed);
  const free = places(n, next);
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  let at = 0;
  const lights = groups.map((g, i) => {
    const d = free.slice(at, (at += g.n)).map(([x, y]) => `M${round(x * k)} ${round(y * k)}h0`).join("");
    return `<g class="lights" style="${g.style}; --i: ${i}"><path class="glow" d="${d}"/><path d="${d}"/></g>`;
  });
  const top = 1.7 * k;
  return `<svg class="tree" viewBox="${round(-HALF * k)} ${round(-top)} ${treeWidth(n)} ${round(top + 0.06 * k)}" aria-hidden="true">${sky}
<g transform="scale(${round(k)})"><path class="limbs" d="${LIMBS}"/><path class="trunk" d="${TRUNK}"/>${TIERS.map((t, i) => `<path class="tier${i % 2 ? " far" : ""}" d="${tierPath(t)}"/>`).join("")}</g>
${lights.join("\n")}
</svg>`;
}

// A firework: rings of sparks that fall a little. Each spark is a short curved tail with a round
// head. The tails do not reach the middle, and no two rings have the same angles.
export function firework({ x, y, r, color, seed, i = 0 }) {
  const next = random(seed);
  const tails = [];
  const heads = [];
  for (const [share, count] of [[1, 18], [0.66, 12], [0.36, 7]]) {
    const turn = next() * Math.PI;
    for (let s = 0; s < count; s++) {
      const a = turn + (s / count) * 2 * Math.PI + (next() - 0.5) * 0.12;
      const len = r * share * (0.88 + next() * 0.2);
      const fall = r * 0.16 * share;
      const [ex, ey] = [x + Math.cos(a) * len, y + Math.sin(a) * len + fall];
      const from = 0.55 + next() * 0.12;
      const [sx, sy] = [x + Math.cos(a) * len * from, y + Math.sin(a) * len * from + fall * 0.2];
      const [cx, cy] = [x + Math.cos(a) * len * 0.84, y + Math.sin(a) * len * 0.84 + fall * 0.35];
      tails.push(`M${round(sx)} ${round(sy)}Q${round(cx)} ${round(cy)} ${round(ex)} ${round(ey)}`);
      heads.push(`M${round(ex)} ${round(ey)}h0`);
    }
  }
  return `<g class="burst" style="--spark: var(--${color}); --i: ${i}; transform-origin: ${x}px ${y}px"><path d="${tails.join("")}" stroke-width="${round(r * 0.022)}"/><path d="${heads.join("")}" stroke-width="${round(r * 0.075)}"/></g>`;
}

// The garland: paper flags on a string that hangs. One tile repeats along the top of the page. An
// image cannot read the custom properties of the page, so it gets the colors as they are.
export function garland(colors, string) {
  const [w, sag] = [60 * colors.length, 30];
  const y = (x) => 6 + sag * 4 * (x / w) * (1 - x / w);
  const flags = colors.map((c, i) => {
    const [a, b] = [60 * i + 9, 60 * i + 51];
    const m = (a + b) / 2;
    return `<path fill="${c}" d="M${a} ${round(y(a))}L${b} ${round(y(b))}L${round(b - 1)} ${round(y(b) + 42)}L${m} ${round(y(m) + 30)}L${round(a + 1)} ${round(y(a) + 42)}Z"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 84" width="${w}" height="84">${flags.join("")}<path fill="none" stroke="${string}" stroke-width="2.5" d="M0 6Q${w / 2} ${6 + sag * 2} ${w} 6"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// The stars: a tile of small dots that repeats over the sky.
export function stars(color) {
  const next = random(41);
  const dots = Array.from({ length: 34 }, () => `<circle cx="${round(next() * 520)}" cy="${round(next() * 520)}" r="${round(0.6 + next() * 1.1)}"/>`);
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" width="520" height="520"><g fill="${color}">${dots.join("")}</g></svg>`)}")`;
}

// The horizon: the last light in flat bands, and 2 lines of hills. The front hill has the color of
// the ground, so the scene runs into the page.
export const HORIZON = `<svg class="horizon" viewBox="0 0 1200 320" preserveAspectRatio="none" aria-hidden="true">
<path class="dusk-1" d="M0 74Q600 -34 1200 58V320H0Z"/><path class="dusk-2" d="M0 128Q640 26 1200 112V320H0Z"/><path class="dusk-3" d="M0 176Q660 88 1200 162V320H0Z"/><path class="dusk-4" d="M0 218Q680 146 1200 206V320H0Z"/>
<path class="hill" d="M0 226C130 190 230 214 360 232S600 196 760 214 1010 252 1200 206V320H0Z"/><path class="land" d="M0 276C200 250 380 262 600 268S1000 246 1200 270V320H0Z"/>
</svg>`;

// A bulb on the string of the releases, and the burst at the top of a month.
export const BULB = `<svg class="bulb" viewBox="0 0 24 36" aria-hidden="true"><path class="cap" d="M8 1h8v8H8z"/><path class="glass" d="M8 9h8c1 4 5 6.5 5 13 0 6-4 11.5-9 13-5-1.5-9-7-9-13 0-6.5 4-9 5-13Z"/><path class="shine" d="M7.5 21c0-3 1.200-5 2.600-6.800"/></svg>`;
export const SPARK = `<svg class="spark" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * 2 * Math.PI + 0.16;
  const [r1, r2] = i % 2 ? [4.6, 8] : [5, 11];
  return `M${round(Math.cos(a) * r1)} ${round(Math.sin(a) * r1)}L${round(Math.cos(a) * r2)} ${round(Math.sin(a) * r2)}`;
}).join("")}"/><path class="heart" d="M0 0h0"/></svg>`;
