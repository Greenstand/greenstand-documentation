// The drawings of the 2026 rewind page (rewind-page.mjs), all SVG in the page, in the festive colors of
// site-colors.mjs: the rows of lights of the 2 years, the stars of the night sky, the bursts of the
// months, and the bulbs of the releases. The banner of the page is a photo, not a drawing.

const round = (n) => Number(n.toFixed(3));
// A small seeded random source: each build draws the same page.
const random = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// The rows of lights of a year: one light for each merged pull request, in the color of its area.
// groups: [{ style, n }], in the order of the areas. The lights fill columns of ROWS lights, area by
// area, so the length of the field follows its count. A light is a line of no length with a round
// end, so one path holds all the lights of a group.
const ROWS = 10;
export const lightColumns = (n) => Math.ceil(n / ROWS);
export function fieldOfLights(groups) {
  let at = 0;
  const lights = groups.map((g, i) => {
    const d = Array.from({ length: g.n }, () => `M${Math.floor(at / ROWS) + 0.5} ${(at++ % ROWS) + 0.5}h0`).join("");
    return `<g class="lights" style="${g.style}; --i: ${i}"><path class="glow" d="${d}"/><path d="${d}"/></g>`;
  });
  return `<svg class="field" viewBox="0 0 ${lightColumns(at)} ${ROWS}" aria-hidden="true">${lights.join("")}</svg>`;
}

// The stars: a tile of small dots that repeats over the sky. An image cannot read the custom
// properties of the page, so it gets the color as it is.
export function stars(color) {
  const next = random(41);
  const dots = Array.from({ length: 34 }, () => `<circle cx="${round(next() * 520)}" cy="${round(next() * 520)}" r="${round(0.6 + next() * 1.1)}"/>`);
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" width="520" height="520"><g fill="${color}">${dots.join("")}</g></svg>`)}")`;
}

// A bulb on the string of the releases, and the burst at the top of a month.
export const BULB = `<svg class="bulb" viewBox="0 0 24 36" aria-hidden="true"><path class="cap" d="M8 1h8v8H8z"/><path class="glass" d="M8 9h8c1 4 5 6.5 5 13 0 6-4 11.5-9 13-5-1.5-9-7-9-13 0-6.5 4-9 5-13Z"/><path class="shine" d="M7.5 21c0-3 1.200-5 2.600-6.800"/></svg>`;
export const SPARK = `<svg class="spark" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * 2 * Math.PI + 0.16;
  const [r1, r2] = i % 2 ? [4.6, 8] : [5, 11];
  return `M${round(Math.cos(a) * r1)} ${round(Math.sin(a) * r1)}L${round(Math.cos(a) * r2)} ${round(Math.sin(a) * r2)}`;
}).join("")}"/><path class="heart" d="M0 0h0"/></svg>`;
