// The 2026 rewind: the text copy for GitHub (docs/rewind-2026.md) and the page of the Pages site
// (rewind-2026.html), both from rewind-2026.json. No CLI: build-rewind.mjs checks the data and
// writes both. The page is a Read page in the site look (site-html.mjs, DESIGN.md).
// Its opening is the change map: a land-cover map shows change by 2 scenes of the same ground. Here
// the scenes are the 2 years, one bar for each, at one scale: the length is the count of merged pull
// requests, and the area colors split it. The table below has the same numbers in words.
import { MONTHS, noBreakDate } from "./estate.mjs";
import { CHIP_STYLE, PAGE_END_STYLE, READING_COLUMN, TEXT_STYLE, WIDE, areaStyle, esc, masthead, mastheadStyle, siteHead, siteStyle } from "./site-html.mjs";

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
  const people = { "-1": "Fewer people did this work", 0: "As many people did this work", 1: "More people did this work" }[Math.sign(now.people - was.people)];
  const top = now.months.indexOf(Math.max(...now.months));
  return {
    before, year, was, now, full,
    title: `The Greenstand ${year} rewind`,
    lede: `Greenstand merged ${count(now.merged)} pull requests in ${year}. That is ${times} times the ${count(was.merged)} of ${before}. ${people}: ${now.people}, after ${was.people} in ${before}. Thank you to each of them.`,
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

const PAGE_STYLE = `${CHIP_STYLE}
  /* The other repos are not an area, so they get an empty place of the chip. */
  .chip.none { background: none; box-shadow: none; }
  .lede { font-size: 1.15rem; }
  .period { color: var(--muted); }
  .nb { white-space: nowrap; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* The change map: 2 scenes at one scale. The bar of the busier year fills the column. */
  .change { margin-block: 2rem 0; }
  .scene + .scene { margin-top: 1.4rem; }
  .scene .year { display: flex; align-items: baseline; gap: .6rem; margin: 0 0 .4rem; font: 600 1rem/1.2 var(--display);
    font-stretch: 87.5%; }
  .scene .total { font: 680 1.7rem/1 var(--display); font-stretch: 75%; font-variant-numeric: tabular-nums; }
  .scene.now .total { font-size: clamp(2.6rem, 1.9rem + 3vw, 4.2rem); font-weight: 720; letter-spacing: -.02em; }
  .bar { display: flex; width: calc(var(--share) * 100%); height: clamp(2.6rem, 2rem + 2.4vw, 4.4rem); }
  .bar i { flex: var(--n) 1 0; min-width: 0; background: var(--area, var(--surface)); box-shadow: inset 0 0 0 1px var(--edge);
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @media (forced-colors: active) { .bar i { forced-color-adjust: none; } }

  /* A table fills the reading column. A table that is too wide scrolls in its own box. */
  .scroll { overflow-x: auto; margin-block: 0 1rem; }
  .scroll table { display: table; margin: 0; }
  th:not(:first-child), td:not(:first-child) { text-align: right; white-space: nowrap; }
  td.this { font-weight: 650; }
  tbody th { font: inherit; background: none; }
  .scroll.areas { margin-top: 1.6rem; }
  /* The chip stays beside its area name, as in the At a glance table of the roadmap page. */
  .areas .area { display: inline-flex; align-items: baseline; }
  .areas .chip { flex: none; }
  .areas th, .areas td { padding-block: .4rem; }
  .numbers td { font: 500 1.12rem/1.4 var(--display); font-stretch: 75%; font-variant-numeric: tabular-nums; }
  .numbers td.this { font-weight: 680; }
  @media (max-width: 30rem) { th, td { padding-inline: .4rem; } tbody th, .areas td { font-size: .92rem; } th:first-child { padding-left: 0; } th:last-child, td:last-child { padding-right: 0; } }

  /* The months: 2 bars for each month, the year before in outline and this year in ink. */
  .months { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: clamp(.2rem, 1vw, .7rem); margin: 1.5rem 0 .6rem;
    padding: 0; list-style: none; }
  .months li { margin: 0; }
  .months .pair { display: flex; align-items: end; gap: 2px; height: 11rem; border-bottom: 1px solid var(--ink); }
  .months .pair span { position: relative; flex: 1; height: calc(var(--v) * 9.6rem); min-height: 1px; box-sizing: border-box;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .was { border: 1px solid var(--muted); border-bottom: 0; }
  .is { background: var(--ink); }
  .months .is b { position: absolute; bottom: calc(100% + .2rem); right: 0; font: 600 .75rem/1 var(--display); font-stretch: 75%;
    font-variant-numeric: tabular-nums; }
  .months .m { display: block; padding-top: .35rem; text-align: center; color: var(--muted); font: 500 .75rem/1 var(--display); font-stretch: 87.5%; }
  .key { display: flex; gap: 1.4rem; font: 500 .9rem/1.3 var(--display); font-stretch: 87.5%; }
  .key i { display: inline-block; box-sizing: border-box; width: .8em; height: .8em; margin-right: .45em; vertical-align: -.02em;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .key .was { border-bottom: 1px solid var(--muted); }
  @media (forced-colors: active) { .is { forced-color-adjust: none; background: CanvasText; } }

  /* The releases: each entry has the 3px rule of its area. An entry with no area has the 2px ink rule of a group
     that is not an area, as on the roadmap page. */
  .releases { padding: 0; list-style: none; }
  .releases > li { margin: 0; padding: .9rem 0 1.6rem; border-top: 3px solid var(--area); }
  .releases > .plain { border-top: 2px solid var(--ink); }
  .releases h3 { margin: 0 0 .35rem; font-size: 1.3rem; font-weight: 660; }
  .releases p { margin-bottom: .5rem; }
  .releases .state { font: 600 .92rem/1.4 var(--display); font-stretch: 87.5%; font-variant-numeric: tabular-nums; }
  .proof { color: var(--muted); font-size: .92rem; }
  .how dt { margin-top: .9rem; font: 600 .98rem/1.3 var(--display); font-stretch: 87.5%; }
  .how dd { margin: .2rem 0 0; }
  @media ${WIDE} { .releases > li { padding-bottom: 2rem; } }
${PAGE_END_STYLE}`;

export function pageHtml(data, { areas, copyUrl, org }) {
  const w = viewOf(data);
  const most = Math.max(w.was.merged, w.now.merged);
  // The merged pull requests of a year by area, in the order of estate.json, then the other repos.
  const groups = areas.filter((x) => x.repos.length).map((x) => ({ title: x.title, style: areaStyle(x), names: x.repos.map((r) => r.name) }));
  const known = new Set(groups.flatMap((g) => g.names));
  const inArea = (n, names) => names.reduce((s, name) => s + (n.repos[name] ?? 0), 0);
  const other = (n) => Object.entries(n.repos).reduce((s, [name, c]) => s + (known.has(name) ? 0 : c), 0);
  const rows = [...groups.map((g) => ({ ...g, a: inArea(w.was, g.names), b: inArea(w.now, g.names) })), { title: OTHER, style: "", a: other(w.was), b: other(w.now) }].filter((r) => r.a || r.b);
  const style = (...parts) => ` style="${parts.filter(Boolean).join("; ")}"`;
  const scene = (year, n, key, now) => `<div class="scene${now ? " now" : ""}">
<p class="year"><span class="total">${count(n.merged)}</span> merged in ${year}</p>
<div class="bar" aria-hidden="true"${style(`--share: ${(n.merged / most).toFixed(4)}`)}>${rows.filter((r) => r[key]).map((r) => `<i${style(r.style, `--n: ${r[key]}`)}></i>`).join("")}</div>
</div>`;
  const chip = (r) => `<i class="chip${r.style ? "" : " none"}" aria-hidden="true"${r.style ? style(r.style) : ""}></i>`;
  const table = (name, caption, first, list) => `<div class="scroll ${name}"><table>
<caption class="hidden">${caption}</caption>
<thead><tr><th scope="col">${first}</th><th scope="col">${w.before}</th><th scope="col">${w.year}</th><th scope="col">Change</th></tr></thead>
<tbody>
${list.map((r) => `<tr><th scope="row">${r.label}</th><td>${count(r.a)}</td><td class="this">${count(r.b)}</td><td>${signed(r.b - r.a)}</td></tr>`).join("\n")}
</tbody>
</table></div>`;
  const peak = Math.max(...w.was.months, ...w.now.months);
  const last = Number(data.to.slice(5, 7));
  const month = (m, i) => `<li><span class="hidden">${m}: ${w.was.months[i]} in ${w.before}, ${w.now.months[i]} in ${w.year}</span><div aria-hidden="true"><div class="pair"><span class="was" style="--v: ${(w.was.months[i] / peak).toFixed(4)}"></span><span class="is" style="--v: ${(w.now.months[i] / peak).toFixed(4)}">${i < last ? `<b>${w.now.months[i]}</b>` : ""}</span></div><span class="m">${m.slice(0, 3)}</span></div></li>`;
  const proofs = (r) => r.links.map((l) => `<a href="${esc(l.url)}">${esc(l.text)}</a>`).join(", ");
  const release = (r) => {
    const area = areas.find((a) => a.title === r.area);
    return `<li${area ? style(areaStyle(area)) : ' class="plain"'}>
<h3>${esc(r.title)}</h3>
<p class="state">${area ? `<i class="chip" aria-hidden="true"></i>${esc(area.title)}. ` : ""}${STATES[r.state]} <span class="nb">${dayMonth(r.date)}</span></p>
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
<meta name="description" content="Greenstand in ${w.year}: ${w.now.merged} merged pull requests after ${w.was.merged} in ${w.before}, and the significant releases of the year.">
${siteHead(".")}
<style>
${siteStyle(".")}
${mastheadStyle(READING_COLUMN)}
${TEXT_STYLE}
${PAGE_STYLE}
</style>
</head>
<body>
${masthead(areas, '<nav><a href="./">&larr; All viewers</a></nav>')}
<main>
<h1>${w.title}</h1>
<p class="lede">${esc(w.lede)}</p>
<div class="change">
${scene(w.before, w.was, "a", false)}
${scene(w.year, w.now, "b", true)}
</div>
${table("areas", "Merged pull requests by area", "Merged pull requests by area", rows.map((r) => ({ ...r, label: `<span class="area">${chip(r)}${esc(r.title)}</span>` })))}
<p class="period">${w.period.replace(dayMonth(data.to), `<span class="nb">${dayMonth(data.to)}</span>`)} The colors are the areas of the <a href="./">repo index</a>. The part with no color is the other repos.</p>
<h2 id="numbers">${HEAD.numbers}</h2>
${table("numbers", HEAD.numbers, "In the public repos", MEASURES.map(({ key, label }) => ({ label, a: w.was[key], b: w.now[key] })))}
<h2 id="months">${HEAD.months}</h2>
<p>${w.months}</p>
<ol class="months">
${MONTHS.map(month).join("\n")}
</ol>
<p class="key" aria-hidden="true"><span><i class="was"></i>${w.before}</span><span><i class="is"></i>${w.year}</span></p>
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
</body>
</html>
`;
}
