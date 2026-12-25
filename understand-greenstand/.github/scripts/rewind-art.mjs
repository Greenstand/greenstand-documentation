// The drawings of the 2026 rewind page (rewind-page.mjs), all SVG in the page, in the festive colors of
// site-colors.mjs: the seedlings of the 2 years, of the area table, and of the releases, the stars of
// the night sky, and the bursts of the months. The banner of the page is a photo, not a drawing.

const round = (n) => Number(n.toFixed(3));
// A small seeded random source: each build draws the same page.
const random = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// The seedling is the icon "seedling" (filled) of Tabler Icons 3.62.0, MIT License: its license is
// SEEDLING_LICENSE in docs/, and the site has a copy. The page holds the shape one time
// (SEEDLING_SHAPE), and each seedling is a <use> of it, in the color of its parent (fill).
export const SEEDLING_LICENSE = "rewind-2026/tabler-icons-LICENSE.txt";
export const SEEDLING_SHAPE = `<svg class="shapes" width="0" height="0" aria-hidden="true"><!-- Tabler Icons, MIT License: ./${SEEDLING_LICENSE} --><symbol id="seedling" viewBox="2 2 20 20"><path d="M6 3a7 7 0 0 1 6.95 6.155a6.97 6.97 0 0 1 5.05-2.155h3a1 1 0 0 1 1 1v1a7 7 0 0 1-7 7h-2v4a1 1 0 0 1-2 0v-7h-2a7 7 0 0 1-7-7v-2a1 1 0 0 1 1-1z"/></symbol></svg>`;
export const SEEDLING = `<svg class="seedling" viewBox="0 0 1 1" aria-hidden="true"><use href="#seedling" width="1" height="1"/></svg>`;

// The rows of seedlings of a year: one seedling for each merged pull request, in the color of its
// area. groups: [{ style, n }], in the order of the areas. The seedlings fill columns of ROWS, area
// by area, so the length of the field follows its count.
const ROWS = 10;
const SIZE = 0.84;
export const seedlingColumns = (n) => Math.ceil(n / ROWS);
export function fieldOfSeedlings(groups) {
  const gap = (1 - SIZE) / 2;
  let at = 0;
  const seedlings = groups.map((g, i) => {
    const uses = Array.from({ length: g.n }, () => `<use href="#seedling" x="${round(Math.floor(at / ROWS) + gap)}" y="${round((at++ % ROWS) + gap)}" width="${SIZE}" height="${SIZE}"/>`);
    return `<g class="seedlings" style="${g.style}; --i: ${i}">${uses.join("")}</g>`;
  });
  return `<svg class="field" viewBox="0 0 ${seedlingColumns(at)} ${ROWS}" aria-hidden="true">${seedlings.join("")}</svg>`;
}

// The stars: a tile of small dots that repeats over the sky. An image cannot read the custom
// properties of the page, so it gets the color as it is.
export function stars(color) {
  const next = random(41);
  const dots = Array.from({ length: 34 }, () => `<circle cx="${round(next() * 520)}" cy="${round(next() * 520)}" r="${round(0.6 + next() * 1.1)}"/>`);
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" width="520" height="520"><g fill="${color}">${dots.join("")}</g></svg>`)}")`;
}

// The burst at the top of a month.
export const SPARK = `<svg class="spark" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * 2 * Math.PI + 0.16;
  const [r1, r2] = i % 2 ? [4.6, 8] : [5, 11];
  return `M${round(Math.cos(a) * r1)} ${round(Math.sin(a) * r1)}L${round(Math.cos(a) * r2)} ${round(Math.sin(a) * r2)}`;
}).join("")}"/><path class="heart" d="M0 0h0"/></svg>`;
