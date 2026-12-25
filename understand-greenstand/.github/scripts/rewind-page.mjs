// The 2026 rewind: the text copy for GitHub (docs/rewind-2026.md) and the page of the Pages site
// (rewind-2026.html), both from rewind-2026.json. No CLI: build-rewind.mjs checks the data and
// writes both. The page keeps the font and the text rules of the site look (site-html.mjs), and it
// has its own festive world (DESIGN.md, 2026 rewind page): a New Year night, the same in light and in
// dark mode. Its opening is 2 trees of lights, one for each year, at one scale: each light is one
// merged pull request in the color of its area. The table below has the same numbers in words.
import { MONTHS, noBreakDate } from "./estate.mjs";
import { BULB, HORIZON, SPARK, firework, garland, stars, treeOfLights, treeWidth } from "./rewind-art.mjs";
import { FESTIVE } from "./site-colors.mjs";
import { CHIP_STYLE, PAGE_END_STYLE, TEXT_STYLE, WIDE, areaStyle, esc, siteHead, siteStyle } from "./site-html.mjs";

const dayMonth = (d) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
const count = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
const signed = (n) => (n > 0 ? `+${count(n)}` : n < 0 ? `\u2212${count(-n)}` : "0");

// The numbers of the table, in page order (the keys of numbers.<year> in the data file).
export const MEASURES = [
  { key: "merged", label: "Merged pull requests" },
  { key: "activeRepos", label: "Repos with a merged pull request" },
  { key: "people", label: "People with a merged pull request" },
  { key: "newPeople", label: "People with their first merged pull request" },
  { key: "issuesOpened", label: "Issues opened" },
  { key: "issuesClosed", label: "Issues closed" },
  { key: "releases", label: "Releases published on GitHub" },
  { key: "releaseRepos", label: "Repos with a release" },
];

// The words of each state of a release, before its date.
export const STATES = { production: "In production since", live: "Live since", beta: "In beta since" };

const OTHER = "Other repos";
const COLUMNS = (v) => ["", v.before, v.year, "Change"];

const viewOf = (data) => {
  const [before, year] = [String(data.year - 1), String(data.year)];
  const [was, now] = [data.numbers[before], data.numbers[year]];
  const times = (now.merged / was.merged).toFixed(1).replace(/\.0$/, "");
  const full = data.to.endsWith("-12-31");
  const top = now.months.indexOf(Math.max(...now.months));
  return {
    before, year, was, now, full,
    title: `The Greenstand ${year} rewind`,
    lede: `Greenstand merged ${count(now.merged)} pull requests in ${year}. That is ${times} times the ${count(was.merged)} of ${before}. Thank you to each person who made one.`,
    period: full ? `Both years are complete.` : `Both years count from 1 January to ${dayMonth(data.to)}, so the comparison is equal.`,
    months: `The busiest month of ${year} was ${MONTHS[top]}, with ${now.months[top]} merged pull requests.`,
    how: [
      ["Merged pull requests", "Pull requests that were merged in the public repos of Greenstand, into any branch. Pull requests by bots do not count."],
      ["First merged pull request", "The person had no merged pull request in a public Greenstand repo before that year."],
      ["Releases", "Releases on the GitHub pages of the public repos. Pre-releases count too. Some repos make a release after each merge, so a high number does not mean large changes. A repo that makes no releases on GitHub, for example the Android app, is not in this number."],
      ["What is not here", "Private repos do not count. The page gives no names. To see who contributed this quarter, open the contributors page."],
    ],
  };
};

const HEAD = {
  numbers: "The year in numbers",
  months: "Month by month",
  releases: "New in the year",
  how: "How we count",
};
const RELEASES = "The significant releases of the year, in the order of the dates. A beta is for testers.";

// ---------- the text copy ----------

export function copyText(data, { siteUrl }) {
  const w = viewOf(data);
  const proofs = (r) => r.links.map((l) => `[${l.text}](${l.url})`).join(", ");
  return `${[
    "<!-- Built by .github/scripts/build-rewind.mjs from rewind-2026.json. Do not edit. -->",
    `# ${w.title}`,
    `This is the text copy of the page for GitHub. The page with the drawings is on the [Pages site](${siteUrl}rewind-${w.year}.html).`,
    w.lede,
    w.period,
    `## ${HEAD.numbers}`,
    [`| ${COLUMNS(w).join(" | ")} |`, "|---|--:|--:|--:|", ...MEASURES.map(({ key, label }) => `| ${label} | ${count(w.was[key])} | ${count(w.now[key])} | ${signed(w.now[key] - w.was[key])} |`)].join("\n"),
    `## ${HEAD.months}`,
    w.months,
    [`| Merged pull requests | ${w.before} | ${w.year} |`, "|---|--:|--:|", ...MONTHS.map((m, i) => `| ${m} | ${w.was.months[i]} | ${w.now.months[i]} |`)].join("\n"),
    `## ${HEAD.releases}`,
    RELEASES,
    ...data.releases.flatMap((r) => [`### ${r.title}`, `${r.area ? `${r.area}. ` : ""}${STATES[r.state]} ${noBreakDate(r.date)}.`, r.text, `Proof: ${proofs(r)}.`]),
    `## ${HEAD.how}`,
    w.how.map(([t, d]) => `- **${t}:** ${d}`).join("\n"),
  ].join("\n\n")}\n`;
}

// ---------- the page ----------

// The festive colors as custom properties, over the colors of siteStyle: the page has one scheme.
const properties = (colors, prefix = "") => Object.entries(colors).map(([name, color]) => `--${prefix}${name}: ${color};`).join(" ");
const PAGE_STYLE = `${CHIP_STYLE}
  :root, :root:root { color-scheme: dark;
    ${properties(FESTIVE.backgrounds)}
    ${properties(FESTIVE.texts)}
    ${properties(FESTIVE.paint)}
    ${properties(FESTIVE.areas, "c-")}
    --edge: transparent; }
  /* The page has no legend rail: the scene fills the first screen. */
  body::before, body::after { display: none; }
  ::selection { color: var(--night); background: var(--gold); }
  .nb { white-space: nowrap; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* The scene: the sky, the garland, the title, and the 2 trees on the hill. --foot is the height of the ground
     under the trees: the captions (--caption), the hint (--hint), and a padding. */
  .scene { --caption: 5.6rem; --hint: 3.4rem; --foot: calc(var(--caption) + var(--hint) + 1.6rem); --glow: clamp(8rem, 27vw, 22rem);
    position: relative; isolation: isolate; overflow: hidden; background: var(--stars) center top, var(--night); }
  .scene::before { content: ""; display: block; height: clamp(2.6rem, 6vw, 5.25rem); background: var(--garland) center top / auto 100% repeat-x; }
  .scene::after { content: ""; position: absolute; z-index: -1; inset: auto 0 0; height: var(--foot); background: var(--ground); }
  .scene .back { box-sizing: border-box; max-width: 76rem; margin-inline: auto; padding: .9rem 1.25rem 0; font: 500 .98rem/1.3 var(--display); font-stretch: 87.5%; }
  /* A star behind a letter looks like an accent, so the text of the sky has a plain ground. */
  .scene .back a, .scene .words, .sky > :is(h2, p), .months .is b { background: var(--night); }
  .scene .back a { display: inline-block; padding-block: .15rem; color: var(--ink); text-decoration-color: transparent; }
  .scene .back a:hover { text-decoration-color: currentColor; }
  .scene .stage { display: grid; grid-template-columns: minmax(0, var(--before)) minmax(0, var(--now)); align-items: end; max-width: 76rem; margin-inline: auto;
    padding: 0 1.25rem 1.6rem; box-sizing: border-box; }
  .scene .words { grid-column: 1 / -1; justify-self: start; margin-bottom: 5.5rem; }
  .scene h1 { max-width: 10em; margin: 1.4rem 0 1rem; font-size: clamp(1.8rem, 9.2vw, 4.2rem); font-weight: 820; font-stretch: 112%; line-height: .98;
    letter-spacing: -.03em; }
  .scene h1 b { color: var(--gold); font-weight: inherit; }
  .lede { max-width: 34rem; margin: 0; font-size: 1.15rem; line-height: 1.55; }
  .year { display: flex; flex-direction: column; margin: 0; text-align: center; }
  .year figcaption { box-sizing: border-box; height: var(--caption); padding-top: .9rem; font: 600 1rem/1.2 var(--display); font-stretch: 87.5%; }
  .year .total { display: block; font: 700 clamp(1.7rem, 1.2rem + 1.8vw, 2.8rem)/1.1 var(--display); font-stretch: 75%; font-variant-numeric: tabular-nums; }
  .year.now .total { color: var(--gold); font-size: clamp(2.5rem, 2rem + 2vw, 3.6rem); font-weight: 780; line-height: 1; letter-spacing: -.02em; }
  .horizon { position: absolute; z-index: -1; left: 0; bottom: calc(var(--foot) - .08 * var(--glow)); width: 100%; height: var(--glow); }
  .dusk-1 { fill: var(--dusk-1); } .dusk-2 { fill: var(--dusk-2); } .dusk-3 { fill: var(--dusk-3); } .dusk-4 { fill: var(--dusk-4); }
  .hill { fill: var(--hill); } .land { fill: var(--ground); }
  .tree { display: block; width: 100%; height: auto; overflow: visible; }
  .tier { fill: var(--crown); } .tier.far { fill: var(--crown-far); }
  .trunk { fill: var(--bark); }
  .limbs { fill: none; stroke: var(--bark); stroke-width: .05; stroke-linecap: round; }
  .lights path { fill: none; stroke: var(--area); stroke-width: .72; stroke-linecap: round; }
  .lights .glow { stroke-width: 1.3; stroke-opacity: .26; }
  .burst { fill: none; stroke: var(--spark); stroke-linecap: round; }
  .hint { grid-column: 1 / -1; height: var(--hint); margin: 0; color: var(--muted); text-align: center; }
  @media ${WIDE} {
    .scene { --caption: 6rem; --hint: 1.8rem; }
    .scene .words { margin-bottom: 1.5rem; }
    .scene h1 { font-size: clamp(3.4rem, 1.2rem + 4vw, 4.7rem); }
    .lede { max-width: 26rem; }
    /* The tree of this year rises beside the lede. */
    .scene .year.now { margin-top: -7rem; }
  }

  /* One authored moment: the lights go on, area by area, and then the fireworks open. The page
     without motion is the end of it. */
  @media (prefers-reduced-motion: no-preference) {
    .lights { animation: light-up .9s cubic-bezier(.16, 1, .3, 1) calc(.15s + var(--i) * .14s) backwards; }
    .burst { animation: open 1.3s cubic-bezier(.16, 1, .3, 1) calc(1.1s + var(--i) * .35s) backwards; }
  }
  @keyframes light-up { from { opacity: .12; } }
  @keyframes open { from { opacity: 0; transform: scale(.15); } }

  /* The text below the scene, in one column in the middle. */
  main { max-width: none; padding: 0 1.25rem; }
  main > * { margin-inline: auto; }
  h2 { margin-block: 4.5rem 1rem; padding-top: 0; border-top: 0; font-size: clamp(1.8rem, 1.5rem + 1.2vw, 2.4rem); font-weight: 780;
    font-stretch: 108%; letter-spacing: -.015em; }

  /* A table fills the column. A table that is too wide scrolls in its own box. */
  .scroll { overflow-x: auto; margin-block: 0 1rem; }
  .scroll table { display: table; margin: 0; }
  thead th { background: none; color: var(--muted); }
  th:not(:first-child), td:not(:first-child) { text-align: right; white-space: nowrap; }
  tbody th { font: inherit; background: none; }
  td { font: 500 1.2rem/1.35 var(--display); font-stretch: 75%; font-variant-numeric: tabular-nums; }
  td.this { color: var(--gold); font-weight: 720; }
  .scroll.areas { margin-top: 1rem; }
  /* The chip is a light: the same color and the same round form as on the trees. */
  .areas .area { display: inline-flex; align-items: baseline; }
  .chip { flex: none; border-radius: 50%; }
  .areas th, .areas td { padding-block: .42rem; }
  @media (max-width: 30rem) { th, td { padding-inline: .4rem; } tbody th { font-size: .94rem; } th:first-child { padding-left: 0; } th:last-child, td:last-child { padding-right: 0; } }

  /* The months: 12 rockets. The height of the burst is the count of this year; the dim line with a
     round end is the year before. */
  .sky { padding: .1px 1.25rem 0;
    background: linear-gradient(var(--ground) 0 0) center bottom / 100% 1.8rem no-repeat, var(--stars) center top, var(--night); }
  main > .sky { max-width: none; margin: 5rem -1.25rem 0; }
  .sky > * { max-width: 60rem; margin-inline: auto; }
  .sky > h2 { margin-top: 3rem; }
  .months { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); margin: 1.5rem auto 0; padding: 0; list-style: none; }
  .months li { margin: 0; }
  .months .pair { position: relative; height: 17rem; }
  .months .pair > span { position: absolute; bottom: 0; height: calc(var(--v) * 13.8rem); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .months .was { left: 18%; border-left: 2px solid var(--muted); opacity: .75; }
  .months .was::after { content: ""; position: absolute; left: -5px; top: -4px; width: 8px; height: 8px; border-radius: 50%; background: var(--muted); }
  .months .is { left: 59%; border-left: 3px solid var(--rocket); }
  .months .top { --rocket: var(--coral); }
  .months, .key { --rocket: var(--gold); }
  .spark { display: block; overflow: visible; fill: none; stroke: var(--rocket); stroke-width: 1.7; stroke-linecap: round; }
  .spark .heart { stroke-width: 5; }
  .months .spark { position: absolute; left: -1.5px; top: 0; width: clamp(1.35rem, 3vw, 2.2rem); translate: -50% -50%; }
  .months .is b { position: absolute; left: -1.5px; bottom: calc(100% + clamp(.8rem, 1.7vw, 1.25rem)); translate: -50% 0; font: 700 clamp(.88rem, .8rem + .4vw, 1.1rem)/1 var(--display);
    font-stretch: 75%; font-variant-numeric: tabular-nums; }
  .months .m { display: block; height: 1.8rem; box-sizing: border-box; padding-top: .55rem; text-align: center; color: var(--muted); font: 500 .8rem/1 var(--display); font-stretch: 87.5%; }
  .key { display: flex; gap: 1.4rem; font: 500 .95rem/1.3 var(--display); font-stretch: 87.5%; }
  main > .key { max-width: 60rem; margin-top: .6rem; }
  .key span { display: inline-flex; align-items: center; gap: .45em; }
  .key .spark { width: 1.3em; }
  .key .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--muted); -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  /* The releases: a string of bulbs, one bulb for each release, in the color of its area. */
  .releases { --area: var(--ink); padding: 0; list-style: none; }
  .releases > li { position: relative; margin: 0; padding: 0 0 2.6rem 3.4rem; }
  .releases > li::before { content: ""; position: absolute; left: .9rem; top: 0; bottom: 0; width: 2px; background: var(--line); }
  .releases > li:last-child::before { bottom: auto; height: 1rem; }
  .bulb { position: absolute; left: 0; top: -.1rem; width: 1.85rem; overflow: visible; }
  .bulb .cap { fill: var(--muted); } .bulb .glass { fill: var(--area); }
  .bulb .shine { fill: none; stroke: var(--ground); stroke-width: 1.6; stroke-linecap: round; opacity: .55; }
  .releases h3 { margin: 0 0 .35rem; font-size: 1.4rem; font-weight: 700; }
  .releases p { margin-bottom: .5rem; }
  .releases .state { color: var(--gold); font: 600 .98rem/1.4 var(--display); font-stretch: 87.5%; font-variant-numeric: tabular-nums; }
  .proof { color: var(--muted); font-size: .94rem; }
  .how dt { margin-top: .9rem; font: 600 1.02rem/1.3 var(--display); font-stretch: 87.5%; }
  .how dd { margin: .2rem 0 0; }
${PAGE_END_STYLE}
  /* The page ends as it starts: the garland. */
  .last { height: clamp(2.6rem, 6vw, 5.25rem); margin-top: 3rem; background: var(--garland) center top / auto 100% repeat-x; }

  @media (forced-colors: active) {
    .tree, .bulb, .spark, .chip, .months .pair > span, .key .dot { forced-color-adjust: none; }
    .scene, .sky, .last, .scene .back a, .scene .words, .sky > :is(h2, p), .months .is b { background: none; } .scene::before, .scene::after, .horizon { display: none; } }
  /* Paper: dark text on white, with the trees, the rockets, and the bulbs in their colors. */
  @media print {
    :root:root { color-scheme: light; --ground: #fff; --night: #fff; --ink: #1b2420; --muted: #56625a; --link: #2c5d84; --gold: #7a5a12; --coral: #9e3f4b; --line: #c5cec3; --edge: #56625a; }
    .scene, .sky { background: none; } .scene::before, .scene::after, .horizon, .burst, .last { display: none; }
    .tree, .bulb, .spark, .chip { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .releases > li, .months, tr { break-inside: avoid; } }`;

// The fireworks above the tree of this year, in the units of its box (k is the root of the count).
const skyOf = (n) => {
  const k = Math.sqrt(n);
  return [
    { x: 0.72, y: -2.02, r: 0.36, color: "gold", seed: 11 },
    { x: -0.12, y: -2.2, r: 0.25, color: "coral", seed: 23 },
    { x: 1.3, y: -1.52, r: 0.2, color: "link", seed: 37 },
  ].map((f, i) => firework({ ...f, x: f.x * k, y: f.y * k, r: f.r * k, i })).join("");
};

export function pageHtml(data, { areas, copyUrl, org }) {
  const w = viewOf(data);
  // The merged pull requests of a year by area, in the order of estate.json, then the other repos.
  const groups = areas.filter((x) => x.repos.length).map((x) => ({ title: x.title, style: areaStyle(x), names: x.repos.map((r) => r.name) }));
  const known = new Set(groups.flatMap((g) => g.names));
  const inArea = (n, names) => names.reduce((s, name) => s + (n.repos[name] ?? 0), 0);
  const other = (n) => Object.entries(n.repos).reduce((s, [name, c]) => s + (known.has(name) ? 0 : c), 0);
  const rows = [...groups.map((g) => ({ ...g, a: inArea(w.was, g.names), b: inArea(w.now, g.names) })), { title: OTHER, style: "--area: var(--c-other)", a: other(w.was), b: other(w.now) }].filter((r) => r.a || r.b);
  const tree = (year, n, key, name) => `<figure class="year ${name}">
${treeOfLights(rows.filter((r) => r[key]).map((r) => ({ style: r.style, n: r[key] })), { seed: Number(year), sky: name === "now" ? skyOf(n.merged) : "" })}
<figcaption><span class="total">${count(n.merged)}</span> merged in ${year}</figcaption>
</figure>`;
  const table = (name, caption, first, list) => `<div class="scroll ${name}"><table>
<caption class="hidden">${caption}</caption>
<thead><tr><th scope="col">${first}</th><th scope="col">${w.before}</th><th scope="col">${w.year}</th><th scope="col">Change</th></tr></thead>
<tbody>
${list.map((r) => `<tr><th scope="row">${r.label}</th><td>${count(r.a)}</td><td class="this">${count(r.b)}</td><td>${signed(r.b - r.a)}</td></tr>`).join("\n")}
</tbody>
</table></div>`;
  const peak = Math.max(...w.was.months, ...w.now.months);
  const last = Number(data.to.slice(5, 7));
  const month = (m, i) => {
    const [a, b] = [w.was.months[i], w.now.months[i]];
    const rocket = i < last ? `<span class="is" style="--v: ${(b / peak).toFixed(4)}">${SPARK}<b>${b}</b></span>` : "";
    return `<li${b === Math.max(...w.now.months) ? ' class="top"' : ""}><span class="hidden">${m}: ${a} in ${w.before}, ${b} in ${w.year}</span><div aria-hidden="true"><div class="pair"><span class="was" style="--v: ${(a / peak).toFixed(4)}"></span>${rocket}</div><span class="m">${m.slice(0, 3)}</span></div></li>`;
  };
  const proofs = (r) => r.links.map((l) => `<a href="${esc(l.url)}">${esc(l.text)}</a>`).join(", ");
  const release = (r) => {
    const area = areas.find((a) => a.title === r.area);
    return `<li${area ? ` style="${areaStyle(area)}"` : ""}>${BULB}
<h3>${esc(r.title)}</h3>
<p class="state">${area ? `${esc(area.title)}. ` : ""}${STATES[r.state]} <span class="nb">${dayMonth(r.date)}</span></p>
<p>${esc(r.text)}</p>
<p class="proof">Proof: ${proofs(r)}</p>
</li>`;
  };
  const { ink, evergreen, other: orchid, ...flags } = FESTIVE.areas;
  const paper = garland([flags.cropland, flags.shrub, evergreen, FESTIVE.texts.coral, flags.wetland, FESTIVE.texts.gold, orchid, flags.deciduous], FESTIVE.texts.ink);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${w.title}</title>
<meta name="description" content="Greenstand in ${w.year}: ${w.now.merged} merged pull requests after ${w.was.merged} in ${w.before}, and the significant releases of the year.">
${siteHead(".").replace(/(name="theme-color" content=")[^"]*/g, `$1${FESTIVE.backgrounds.night}`)}
<style>
${siteStyle(".")}
${TEXT_STYLE}
${PAGE_STYLE}
  :root { --garland: ${paper}; --stars: ${stars(FESTIVE.texts.ink)}; }
</style>
</head>
<body>
<header class="scene">
${HORIZON}
<nav class="back"><a href="./">&larr; All viewers</a></nav>
<div class="stage" style="--before: ${treeWidth(w.was.merged)}fr; --now: ${treeWidth(w.now.merged)}fr">
<div class="words">
<h1>${w.title.replace(w.year, `<b>${w.year}</b>`)}</h1>
<p class="lede">${esc(w.lede)}</p>
</div>
${tree(w.before, w.was, "a", "before")}
${tree(w.year, w.now, "b", "now")}
<p class="hint">Each light is one merged pull request, in the color of its area.</p>
</div>
</header>
<main>
${table("areas", "Merged pull requests by area", "Merged pull requests by area", rows.map((r) => ({ ...r, label: `<span class="area"><i class="chip" aria-hidden="true" style="${r.style}"></i>${esc(r.title)}</span>` })))}
<p class="period">${w.period.replace(dayMonth(data.to), `<span class="nb">${dayMonth(data.to)}</span>`)} The areas are those of the <a href="./">repo index</a>.</p>
<h2 id="numbers">${HEAD.numbers}</h2>
${table("numbers", HEAD.numbers, "In the public repos", MEASURES.map(({ key, label }) => ({ label, a: w.was[key], b: w.now[key] })))}
<section class="sky">
<h2 id="months">${HEAD.months}</h2>
<p>${w.months}</p>
<ol class="months">
${MONTHS.map(month).join("\n")}
</ol>
</section>
<p class="key" aria-hidden="true"><span><i class="dot"></i>${w.before}</span><span>${SPARK}${w.year}</span></p>
<h2 id="releases">${HEAD.releases}</h2>
<p>${RELEASES}</p>
<ol class="releases">
${data.releases.map(release).join("\n")}
</ol>
<h2 id="how-we-count">${HEAD.how}</h2>
<dl class="how">
${w.how.map(([t, d]) => `<dt>${t}</dt><dd>${esc(d).replace("the contributors page", '<a href="./contributors.html">the contributors page</a>')}</dd>`).join("\n")}
</dl>
<footer class="page-end"><p>The numbers come from <a href="https://github.com/${org}">the public repos of Greenstand on GitHub</a>.${copyUrl ? ` <a href="${esc(copyUrl)}">Read the text copy of this page on GitHub</a>.` : ""}</p></footer>
</main>
<div class="last" aria-hidden="true"></div>
</body>
</html>
`;
}
