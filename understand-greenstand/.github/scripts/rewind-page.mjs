// The 2026 rewind: the text copy for GitHub (docs/rewind-2026.md) and the page of the Pages site
// (rewind-2026.html), both from rewind-2026.json. No CLI: build-rewind.mjs checks the data and
// writes both. The page keeps the font and the text rules of the site look (site-html.mjs), and it
// has its own festive world (DESIGN.md, 2026 rewind page): a New Year night, the same in light and in
// dark mode. It opens with a photo from greenstand.org (photo in the data file) and the numbers of the field
// (trees, planters, organizations, wallets, tokens; this year only). Then rows of seedlings show the 2 years at one scale: each seedling is one merged pull request in the color of its area. The
// table below has the same numbers in words.
import { MONTHS, noBreakDate } from "./estate.mjs";
import { SEEDLING, SEEDLING_SHAPE, SPARK, fieldOfSeedlings, seedlingColumns, stars } from "./rewind-art.mjs";
import { FESTIVE } from "./site-colors.mjs";
import { PAGE_END_STYLE, TEXT_STYLE, WIDE, areaStyle, esc, siteHead, siteStyle } from "./site-html.mjs";

const dayMonth = (d) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
// The day stays on one line of the page.
const keepDay = (text, day) => text.replace(dayMonth(day), `<span class="nb">${dayMonth(day)}</span>`);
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

// The numbers of the field, in page order (the keys of field in the data file). The page does not
// compare them with the year before.
export const FIELD = [
  { key: "trees", label: "trees captured" },
  { key: "planters", label: "planters with new trees" },
  { key: "organizations", label: "organizations with new trees" },
  { key: "wallets", label: "wallets created" },
  { key: "tokens", label: "tokens created" },
];

// The words of each state of a release, before its date.
export const STATES = { production: "In production since", live: "Live since", beta: "In beta since" };

// The path of the photo on the site: its path in the repo without "docs/".
export const photoPath = (photo) => photo.file.replace(/^docs\//, "");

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
    lede: `This is the year of Greenstand, in the field and in the code. Thank you to each person who took part.`,
    field: `The numbers count from 1 January to ${dayMonth(data.field.to)} ${year}.`,
    code: `Greenstand merged ${count(now.merged)} pull requests in ${year}. That is ${times} times the ${count(was.merged)} of ${before}.`,
    period: full ? `Both years are complete.` : `Both years count from 1 January to ${dayMonth(data.to)}, so the comparison is equal.`,
    months: `The busiest month of ${year} was ${MONTHS[top]}, with ${now.months[top]} merged pull requests.`,
    how: [
      ["Trees, planters, and organizations", "The trees that people captured with the Treetracker app in the year. A tree that is not active in the database does not count. Each planter and each organization has at least one of these trees."],
      ["Wallets and tokens", "The wallets and the tokens that were created in the year. Most of these tokens stand for trees of earlier years, so there are more tokens than trees."],
      ["Merged pull requests", "Pull requests that were merged in the public repos of Greenstand, into any branch. Pull requests by bots do not count."],
      ["First merged pull request", "The person had no merged pull request in a public Greenstand repo before that year."],
      ["Releases", "Releases on the GitHub pages of the public repos. Pre-releases count too. Some repos make a release after each merge, so a high number does not mean large changes. A repo that makes no releases on GitHub, for example the Android app, is not in this number."],
      ["What is not here", "Private repos do not count. The page gives no names. To see who contributed this quarter, open the contributors page."],
    ],
  };
};

const HEAD = {
  field: "The year in the field",
  code: "The year in code",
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
    `This is the text copy of the page for GitHub. The page with the seedlings is on the [Pages site](${siteUrl}rewind-${w.year}.html).`,
    `![${data.photo.alt}](./${photoPath(data.photo)})`,
    w.lede,
    `## ${HEAD.field}`,
    w.field,
    FIELD.map(({ key, label }) => `- **${count(data.field[key])}** ${label}`).join("\n"),
    `## ${HEAD.code}`,
    w.code,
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
    `The photo is from [greenstand.org](${data.photo.source}).`,
  ].join("\n\n")}\n`;
}

// ---------- the page ----------

// The festive colors as custom properties, over the colors of siteStyle: the page has one scheme.
const properties = (colors, prefix = "") => Object.entries(colors).map(([name, color]) => `--${prefix}${name}: ${color};`).join(" ");
const PAGE_STYLE = `
  :root, :root:root { color-scheme: dark;
    ${properties(FESTIVE.backgrounds)}
    ${properties(FESTIVE.texts)}
    ${properties(FESTIVE.lines)}
    ${properties(FESTIVE.areas, "c-")}
    --edge: transparent; }
  /* The page has no legend rail: the photo fills the width. */
  body::before, body::after { display: none; }
  ::selection { color: var(--night); background: var(--gold); }
  .nb { white-space: nowrap; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* The banner: the photo on the full width. Its lower part goes into the ground, and the title lies there.
     --title is the size of the title: the shade follows it, so the title keeps its contrast at each width. */
  :root { --title: min(9.2vw, 1.2rem + 4.2vw, 4.2rem); }
  .banner { position: relative; isolation: isolate; }
  .banner .photo { position: relative; z-index: -1; height: clamp(27rem, 49.7vw, 46rem); overflow: hidden; background: var(--surface); }
  .banner img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 69% 50%; }
  .banner .photo::after { content: ""; position: absolute; inset: auto 0 0; height: calc(var(--title) * 5.2);
    background: linear-gradient(transparent, color-mix(in srgb, var(--ground) 76%, transparent) 46%, var(--ground)); }
  .banner .back { position: absolute; top: 1rem; left: max(1.25rem, calc((100% - 60rem) / 2)); font: 500 .98rem/1.3 var(--display); font-stretch: 87.5%; }
  .banner .back a { display: inline-block; padding: .45rem .8rem; color: var(--ink); background: var(--ground); text-decoration-color: transparent; }
  .banner .back a:hover { text-decoration-color: currentColor; }
  .words, .field-year, .years { box-sizing: border-box; max-width: 62.5rem; margin-inline: auto; padding-inline: 1.25rem; }
  .words { position: relative; z-index: 1; }
  .words h1 { max-width: 10em; margin: -2.55em 0 .35em; font-size: var(--title); font-weight: 820; font-stretch: 112%; line-height: .98;
    letter-spacing: -.03em; }
  .words h1 b { color: var(--gold); font-weight: inherit; }
  .lede { max-width: 38rem; margin: 0; font-size: 1.15rem; line-height: 1.55; }

  /* The seedlings: one shape (SEEDLING_SHAPE), in the color of the area. */
  .shapes { position: absolute; }
  .seedling, .seedlings { fill: var(--area); }

  /* The numbers of the field: one row on a wide screen, one line for each number on a narrow one. */
  .tally { display: grid; grid: auto auto / auto-flow; justify-content: space-between; column-gap: 1.5rem; margin: 0 0 1.2rem; padding: 0; list-style: none; }
  .tally li { display: grid; grid-row: span 2; grid-template-rows: subgrid; align-items: baseline; margin: 0; }
  .tally b { font: 700 clamp(2.1rem, 1rem + 2.6vw, 3rem)/1.05 var(--display); font-stretch: 75%; font-variant-numeric: tabular-nums; }
  .tally span { font: 600 1.05rem/1.3 var(--display); font-stretch: 87.5%; }
  .tally li:first-child b { color: var(--gold); font-size: clamp(2.8rem, 1rem + 4vw, 4.2rem); font-weight: 780; letter-spacing: -.02em; }
  @media (max-width: 48rem) {
    .tally { grid: auto-flow / auto 1fr; gap: .5rem .8rem; }
    .tally li { grid-area: auto / 1 / auto / -1; grid-template: auto / subgrid; }
    .tally b { text-align: right; }
    .tally li:first-child b { font-size: 2.8rem; }
  }

  /* The 2 years: rows of seedlings at one scale. The busier year fills the width. */
  .field-year h2, .years h2 { margin-top: 3.5rem; }
  .code-lede { max-width: 44rem; margin: 0 0 1.8rem; }
  .year { margin: 0 0 1.5rem; }
  .year figcaption { display: flex; align-items: baseline; gap: .6rem; margin-bottom: .6rem; font: 600 1.05rem/1.2 var(--display); font-stretch: 87.5%; }
  .year .total { font: 700 clamp(1.7rem, 1.2rem + 1.8vw, 2.8rem)/1 var(--display); font-stretch: 75%; font-variant-numeric: tabular-nums; }
  .year.now .total { color: var(--gold); font-size: clamp(2.5rem, 2rem + 2vw, 3.6rem); font-weight: 780; letter-spacing: -.02em; }
  .field { display: block; width: calc(var(--share) * 100%); height: auto; overflow: visible; }
  .hint { margin: 0; color: var(--muted); }

  /* One authored moment: the seedlings come up, area by area. The page without motion is the end of it. */
  @media (prefers-reduced-motion: no-preference) {
    .seedlings { animation: come-up .9s cubic-bezier(.16, 1, .3, 1) calc(.15s + var(--i) * .14s) backwards; }
  }
  @keyframes come-up { from { opacity: .12; } }

  /* The text below the seedlings, in one column in the middle. */
  main { max-width: none; padding: 0 1.25rem 2.5rem; }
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
  .scroll.areas { margin-top: 2.5rem; }
  .areas .area { display: inline-flex; align-items: baseline; gap: .5em; }
  .areas .seedling { flex: none; align-self: center; width: 1.15em; }
  .areas th, .areas td { padding-block: .42rem; }
  @media (max-width: 30rem) { th, td { padding-inline: .4rem; } tbody th { font-size: .94rem; } th:first-child { padding-left: 0; } th:last-child, td:last-child { padding-right: 0; } }

  /* The months: 12 rockets. The height of the burst is the count of this year; the dim line with a
     round end is the year before. */
  .sky { padding: .1px 1.25rem 0;
    background: linear-gradient(var(--ground) 0 0) center bottom / 100% 1.8rem no-repeat, var(--stars) center top, var(--night); }
  main > .sky { max-width: none; margin: 5rem -1.25rem 0; }
  .sky > * { max-width: 60rem; margin-inline: auto; }
  .sky > h2 { margin-top: 3rem; }
  /* A star behind a letter looks like an accent, so the text of the sky has a plain ground. */
  .sky > :is(h2, p), .months .is b { background: var(--night); }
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

  /* The releases: one seedling for each release, in the color of its area. Its stem goes down to the next one. */
  .releases { --area: var(--ink); padding: 0; list-style: none; }
  .releases > li { position: relative; margin: 0; padding: 0 0 2.6rem 3.4rem; }
  .releases > li::before { content: ""; position: absolute; left: calc(1rem - 1px); top: 1.75rem; bottom: .35rem; width: 2px; background: var(--line); }
  .releases > li:last-child::before { display: none; }
  .releases .seedling { position: absolute; left: 0; top: -.15rem; width: 2rem; }
  .releases h3 { margin: 0 0 .35rem; font-size: 1.4rem; font-weight: 700; }
  .releases p { margin-bottom: .5rem; }
  .releases .state { color: var(--gold); font: 600 .98rem/1.4 var(--display); font-stretch: 87.5%; font-variant-numeric: tabular-nums; }
  .proof { color: var(--muted); font-size: .94rem; }
  .how dt { margin-top: .9rem; font: 600 1.02rem/1.3 var(--display); font-stretch: 87.5%; }
  .how dd { margin: .2rem 0 0; }
${PAGE_END_STYLE}
  @media (forced-colors: active) {
    .field, .seedling, .spark, .months .pair > span, .key .dot { forced-color-adjust: none; }
    .sky, .sky > :is(h2, p), .months .is b { background: none; } .banner .photo::after { display: none; } .words h1 { margin-top: .6em; } }
  /* Paper: dark text on white, with the photo, the seedlings, and the rockets in their colors. */
  @media print {
    :root:root { color-scheme: light; --ground: #fff; --night: #fff; --ink: #1b2420; --muted: #56625a; --link: #2c5d84; --gold: #7a5a12; --coral: #9e3f4b; --line: #c5cec3; --edge: #56625a; }
    .sky { background: none; } .banner .photo { height: auto; } .banner .photo::after, .banner .back { display: none; } .words h1 { margin-top: .6em; }
    .seedling, .seedlings { stroke: var(--muted); stroke-width: .9; }
    .field, .seedling, .spark { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .releases > li, .months, tr { break-inside: avoid; } }`;

export function pageHtml(data, { areas, copyUrl, org }) {
  const w = viewOf(data);
  // The merged pull requests of a year by area, in the order of estate.json, then the other repos.
  const groups = areas.filter((x) => x.repos.length).map((x) => ({ title: x.title, style: areaStyle(x), names: x.repos.map((r) => r.name) }));
  const known = new Set(groups.flatMap((g) => g.names));
  const inArea = (n, names) => names.reduce((s, name) => s + (n.repos[name] ?? 0), 0);
  const other = (n) => Object.entries(n.repos).reduce((s, [name, c]) => s + (known.has(name) ? 0 : c), 0);
  const rows = [...groups.map((g) => ({ ...g, a: inArea(w.was, g.names), b: inArea(w.now, g.names) })), { title: OTHER, style: "--area: var(--c-other)", a: other(w.was), b: other(w.now) }].filter((r) => r.a || r.b);
  const columns = Math.max(seedlingColumns(w.was.merged), seedlingColumns(w.now.merged));
  const yearField = (year, n, key, name) => `<figure class="year ${name}" style="--share: ${(seedlingColumns(n.merged) / columns).toFixed(4)}">
<figcaption><span class="total">${count(n.merged)}</span> merged in ${year}</figcaption>
${fieldOfSeedlings(rows.filter((r) => r[key]).map((r) => ({ style: r.style, n: r[key] })))}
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
    return `<li${area ? ` style="${areaStyle(area)}"` : ""}>${SEEDLING}
<h3>${esc(r.title)}</h3>
<p class="state">${area ? `${esc(area.title)}. ` : ""}${STATES[r.state]} <span class="nb">${dayMonth(r.date)}</span></p>
<p>${esc(r.text)}</p>
<p class="proof">Proof: ${proofs(r)}</p>
</li>`;
  };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${w.title}</title>
<meta name="description" content="Greenstand in ${w.year}: ${count(data.field.trees)} trees captured by ${count(data.field.planters)} planters, ${w.now.merged} merged pull requests after ${w.was.merged} in ${w.before}, and the significant releases of the year.">
${siteHead(".").replace(/(name="theme-color" content=")[^"]*/g, `$1${FESTIVE.backgrounds.ground}`)}
<style>
${siteStyle(".")}
${TEXT_STYLE}
${PAGE_STYLE}
  :root { --stars: ${stars(FESTIVE.texts.ink)}; }
</style>
</head>
<body>
${SEEDLING_SHAPE}
<header>
<div class="banner">
<div class="photo"><img src="./${photoPath(data.photo)}" width="${data.photo.width}" height="${data.photo.height}" alt="${esc(data.photo.alt)}" fetchpriority="high"></div>
<nav class="back"><a href="./">&larr; All viewers</a></nav>
</div>
<div class="words">
<h1>${w.title.replace(w.year, `<b>${w.year}</b>`)}</h1>
<p class="lede">${esc(w.lede)}</p>
</div>
<section class="field-year">
<h2 id="field">${HEAD.field}</h2>
<ul class="tally">
${FIELD.map(({ key, label }) => `<li><b>${count(data.field[key])}</b> <span>${label}</span></li>`).join("\n")}
</ul>
<p class="hint">${keepDay(w.field, data.field.to)}</p>
</section>
<section class="years">
<h2 id="code">${HEAD.code}</h2>
<p class="code-lede">${esc(w.code)}</p>
${yearField(w.before, w.was, "a", "before")}
${yearField(w.year, w.now, "b", "now")}
<p class="hint">Each seedling is one merged pull request, in the color of its area.</p>
</section>
</header>
<main>
${table("areas", "Merged pull requests by area", "Merged pull requests by area", rows.map((r) => ({ ...r, label: `<span class="area" style="${r.style}">${SEEDLING}${esc(r.title)}</span>` })))}
<p class="period">${keepDay(w.period, data.to)} The areas are those of the <a href="./">repo index</a>.</p>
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
<footer class="page-end"><p>The numbers of the field come from the Greenstand database. The numbers of the code come from <a href="https://github.com/${org}">the public repos of Greenstand on GitHub</a>. The photo is from <a href="${esc(data.photo.source)}">greenstand.org</a>.${copyUrl ? ` <a href="${esc(copyUrl)}">Read the text copy of this page on GitHub</a>.` : ""}</p></footer>
</main>
</body>
</html>
`;
}
