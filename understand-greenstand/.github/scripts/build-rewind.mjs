#!/usr/bin/env node
// Build the 2026 rewind from rewind-2026.json: the numbers of the year beside the same days of the
// year before, and the significant releases. It writes the text copy for GitHub
// (docs/rewind-2026.md, built text) and, with --site, the page of the Pages site (rewind-2026.html,
// rewind-page.mjs).
// The numbers of the code come from public repos only. --collect reads them from GitHub and writes
// them to the data file. A person writes the releases there, and the numbers of the field (field),
// which come from the Greenstand database. The data file holds no login. The page shows no
// security fix: leave each one out of the releases.
// Usage: node build-rewind.mjs               write docs/rewind-2026.md
//        node build-rewind.mjs --check       exit 1 if docs/rewind-2026.md is stale or the data file
//          has an error (CI; offline, no package)
//        node build-rewind.mjs --evidence    exit 1 if GitHub does not hold a proof link: a pull
//          request that is not merged, or a release that is not published, in the year and on or
//          before the date of its entry (GITHUB_TOKEN, if set). CI runs it only when the data file or this script changes.
//        node build-rewind.mjs --collect <YYYY-MM-DD>  count from 1 January to this last day (a day
//          that is over in UTC), and to the same day of the year before, and write the numbers (GITHUB_TOKEN; about 1 minute)
//        node build-rewind.mjs --site <dir>  write <dir>/rewind-2026.html, and copy the files that it needs
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { EM_DASH, REWIND_COPY as COPY, REWIND_DATA as DATA, answerStatus, docsBlobUrl, githubApi, isObject, isText, loadEstate, parseJson, plural, readDocsFile, root } from "./estate.mjs";
import { SEEDLING_LICENSE } from "./rewind-art.mjs";
import { FIELD, MEASURES, STATES, copyText, pageHtml, photoPath } from "./rewind-page.mjs";
import { SITE_LOOK_FILES, undefinedProperties } from "./site-html.mjs";

const SCRIPT = ".github/scripts/build-rewind.mjs";
const PAGE = "rewind-2026.html";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (v) => typeof v === "string" && DAY.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

const args = process.argv.slice(2);
let mode = "write";
let value = null;
if (args.length === 1 && ["--check", "--evidence"].includes(args[0])) mode = args[0].slice(2);
else if (args.length === 2 && ["--site", "--collect"].includes(args[0])) [mode, value] = [args[0].slice(2), args[1]];
else if (args.length) {
  console.error(`error: use: node ${SCRIPT} [--check | --evidence | --collect <YYYY-MM-DD> | --site <dir>]`);
  process.exit(2);
}

const { estate, areas, errors } = loadEstate();
function exitOnErrors() {
  if (!errors.length) return;
  for (const e of errors) console.error(`error: ${e}`);
  process.exit(1);
}
if (mode === "site" && !(existsSync(value) && statSync(value).isDirectory())) errors.push(`${value} is not a directory`);
else if (mode === "site") {
  for (const f of SITE_LOOK_FILES) if (!existsSync(join(value, f))) errors.push(`${PAGE} needs ${join(value, f)}, but it is missing`);
}

const sum = (list) => list.reduce((a, b) => a + b, 0);
const isCount = (v) => Number.isInteger(v) && v >= 0;
// A proof link: a pull request or a release of a public repo of the source org.
const proof = (url) => new RegExp(`^https://github\\.com/${estate.sourceOrg}/([\\w.-]+)/(?:pull/(\\d+)|releases/tag/([^/\\s]+))$`).exec(url);

// Check the numbers: the 2 years, each count, and each split of the merged pull requests.
function checkNumbers(data) {
  const year = data.year;
  if (!Number.isInteger(year)) return errors.push(`${DATA}: year must be a whole number`);
  if (!isDay(data.to) || !data.to.startsWith(`${year}-`)) errors.push(`${DATA}: to must be a day (YYYY-MM-DD) of ${year}`);
  const years = [String(year - 1), String(year)];
  for (const y of years) {
    const n = data.numbers?.[y];
    if (!isObject(n)) {
      errors.push(`${DATA}: numbers must have the year ${y}`);
      continue;
    }
    for (const { key } of MEASURES) if (!isCount(n[key])) errors.push(`${DATA}: numbers.${y}.${key} must be a count`);
    if (!isObject(n.repos) || !Object.values(n.repos).every((c) => isCount(c) && c > 0)) errors.push(`${DATA}: numbers.${y}.repos must give each repo a count above 0`);
    else {
      if (sum(Object.values(n.repos)) !== n.merged) errors.push(`${DATA}: the repos of ${y} have ${sum(Object.values(n.repos))} merged pull requests, but merged is ${n.merged}`);
      if (Object.keys(n.repos).length !== n.activeRepos) errors.push(`${DATA}: numbers.${y}.repos has ${Object.keys(n.repos).length} repos, but activeRepos is ${n.activeRepos}`);
    }
    if (!Array.isArray(n.months) || n.months.length !== 12 || !n.months.every(isCount)) errors.push(`${DATA}: numbers.${y}.months must be 12 counts`);
    else if (sum(n.months) !== n.merged) errors.push(`${DATA}: the months of ${y} have ${sum(n.months)} merged pull requests, but merged is ${n.merged}`);
  }
}

// Check the numbers of the field: each count, and the last day, which is the last day of the code.
function checkField({ field, to }) {
  if (!isObject(field)) return errors.push(`${DATA}: field must be an object`);
  for (const { key } of FIELD) if (!isCount(field[key]) || !field[key]) errors.push(`${DATA}: field.${key} must be a count above 0`);
  if (field.to !== to) errors.push(`${DATA}: field.to is ${field.to}, but the numbers of the code go to ${to}. Count the numbers of the field again, up to the same day`);
}

// Check the releases: the words, the area, the state, the date, and the form of each proof link.
function checkReleases(data) {
  const titles = areas.filter((a) => a.repos.length).map((a) => a.title);
  const links = (list, name) => {
    if (!Array.isArray(list) || !list.length) return errors.push(`${DATA}: ${name} must have at least 1 link`);
    for (const l of list) if (!isText(l?.text) || !proof(l?.url)) errors.push(`${DATA}: ${name} has a link that is not a pull request or a release of ${estate.sourceOrg}: ${JSON.stringify(l?.url)}`);
  };
  const date = (d, name) => {
    if (!isDay(d) || !d.startsWith(`${data.year}-`) || d > data.to) errors.push(`${DATA}: the date of ${name} must be a day of ${data.year}, not after ${data.to}`);
  };
  const list = data.releases;
  if (!Array.isArray(list) || !list.length) return errors.push(`${DATA}: releases must be a list`);
  list.forEach((r, i) => {
    const name = `releases[${i}]`;
    if (!isObject(r)) return errors.push(`${DATA}: ${name} must be an object`);
    if (!isText(r.text)) errors.push(`${DATA}: ${name}.text must be a text`);
    date(r.date, name);
    links(r.links, name);
    if (i && r.date < list[i - 1]?.date) errors.push(`${DATA}: ${name} is before the entry above it: the list is in the order of the dates`);
    if (!isText(r.title)) errors.push(`${DATA}: ${name}.title must be a text`);
    if (r.area !== null && !titles.includes(r.area)) errors.push(`${DATA}: ${name}.area must be null or an area of estate.json with repos`);
    if (!Object.hasOwn(STATES, r.state)) errors.push(`${DATA}: ${name}.state must be one of ${Object.keys(STATES).join(", ")}`);
  });
}

// Check the photo of the banner: a file in docs/ (the site has its own copy), its size, its words for
// screen readers, and the page of greenstand.org that shows it.
function checkPhoto({ photo }) {
  if (!isObject(photo)) return errors.push(`${DATA}: photo must be an object`);
  if (typeof photo.file !== "string" || !/^docs\/[\w-]+\/[\w-]+\.(webp|jpg|png)$/.test(photo.file)) errors.push(`${DATA}: photo.file must be an image in a folder of docs/`);
  else if (!existsSync(join(root, photo.file))) errors.push(`${DATA}: ${photo.file} is missing`);
  for (const side of ["width", "height"]) if (!isCount(photo[side]) || !photo[side]) errors.push(`${DATA}: photo.${side} must be a count of pixels`);
  if (!isText(photo.alt)) errors.push(`${DATA}: photo.alt must be a text`);
  if (typeof photo.source !== "string" || !/^https:\/\/greenstand\.org\/[\w/-]*$/.test(photo.source)) errors.push(`${DATA}: photo.source must be a page of greenstand.org`);
}

const data = readDocsFile(DATA, errors, (text) => {
  if (text.includes(EM_DASH)) throw new Error("has an em dash");
  return parseJson(text);
});
if (data !== null && !isObject(data)) errors.push(`${DATA} must be a JSON object`);
exitOnErrors();

// ---------- --collect ----------

// One GraphQL request, with 3 attempts. An error names only the status or the type of the error.
async function graphql(query, variables) {
  for (let attempt = 1; ; attempt++) {
    let why;
    let wait = 2 * attempt;
    try {
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json" },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(30_000),
      });
      const answer = res.ok ? await res.json() : null;
      if (answer && !answer.errors?.length) return answer.data;
      wait = Number(res.headers.get("retry-after")) || wait;
      why = answer ? `gave the error ${answer.errors[0].type ?? "unknown"}` : `answered HTTP ${res.status}`;
    } catch (e) {
      why = `gave no answer (${e.name})`;
    }
    if (attempt === 3) throw new Error(`the GitHub GraphQL API ${why}`);
    await new Promise((r) => setTimeout(r, 1000 * wait));
  }
}

// Run fn on each item, 4 at a time.
async function pool(items, fn) {
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }));
  return out;
}

const lastOf = (y, m) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);

// The merged pull requests of public repos in a range of days. A search gives 1,000 results at most.
async function merged([from, to]) {
  const nodes = [];
  for (let after = null; ; ) {
    const { search } = await graphql(
      `query($q: String!, $after: String) { search(query: $q, type: ISSUE, first: 100, after: $after) { issueCount pageInfo { hasNextPage endCursor }
        nodes { ... on PullRequest { mergedAt author { __typename login } repository { name isPrivate } } } } }`,
      { q: `org:${estate.sourceOrg} is:pr is:public merged:${from}..${to}`, after },
    );
    nodes.push(...search.nodes);
    if (!search.pageInfo.hasNextPage) {
      if (nodes.length !== search.issueCount) throw new Error(`GitHub counts ${search.issueCount} pull requests from ${from} to ${to}, but gave ${nodes.length}`);
      return nodes.filter((p) => !p.repository.isPrivate && p.author?.__typename !== "Bot");
    }
    after = search.pageInfo.endCursor;
  }
}

async function issues(years) {
  const field = (y, name, what) => `${name}${y}: search(type: ISSUE, first: 1, query: "org:${estate.sourceOrg} is:issue is:public ${what}:${y}-01-01..${y}${data.to.slice(4)}") { issueCount }`;
  return graphql(`{ ${years.flatMap((y) => [field(y, "opened", "created"), field(y, "closed", "closed")]).join(" ")} }`, {});
}

// The day of each published release, and its repo, back to the first day.
async function releases(from) {
  const found = [];
  const repos = [];
  for (let after = null; ; ) {
    const { organization } = await graphql(
      `query($org: String!, $after: String) { organization(login: $org) { repositories(first: 50, after: $after, privacy: PUBLIC) { pageInfo { hasNextPage endCursor } nodes { name releases { totalCount } } } } }`,
      { org: estate.sourceOrg, after },
    );
    repos.push(...organization.repositories.nodes.filter((r) => r.releases.totalCount));
    if (!organization.repositories.pageInfo.hasNextPage) break;
    after = organization.repositories.pageInfo.endCursor;
  }
  await pool(repos, async ({ name }) => {
    for (let after = null; ; ) {
      const { repository } = await graphql(
        `query($org: String!, $name: String!, $after: String) { repository(owner: $org, name: $name) { releases(first: 100, after: $after, orderBy: { field: CREATED_AT, direction: DESC }) {
          pageInfo { hasNextPage endCursor } nodes { createdAt publishedAt isDraft } } } }`,
        { org: estate.sourceOrg, name, after },
      );
      const { nodes, pageInfo } = repository.releases;
      for (const r of nodes) if (!r.isDraft && r.publishedAt) found.push({ repo: name, day: r.publishedAt.slice(0, 10) });
      if (!pageInfo.hasNextPage || nodes.at(-1).createdAt.slice(0, 10) < from) break;
      after = pageInfo.endCursor;
    }
  });
  return found;
}

async function collect() {
  data.to = value;
  const years = [data.year - 1, data.year];
  const end = (y) => `${y}${value.slice(4)}`;
  const allMonths = years.flatMap((y) => Array.from({ length: 12 }, (_, m) => [`${y}-${String(m + 1).padStart(2, "0")}-01`, lastOf(y, m + 1)]));
  const months = allMonths
    .map(([from, to]) => [from, to < end(from.slice(0, 4)) ? to : end(from.slice(0, 4))])
    .filter(([from, to]) => from <= to);
  // The authors before the first of the 2 years: a first merged pull request is after all of them.
  const before = Array.from({ length: 2 * (years[0] - 2016) }, (_, i) => 2016 + i / 2).map((h) => {
    const y = Math.floor(h);
    return h === y ? [`${y}-01-01`, `${y}-06-30`] : [`${y}-07-01`, `${y}-12-31`];
  });
  const [lists, counts, published] = await Promise.all([pool([...before, ...allMonths.slice(0, 12), ...months], merged), issues(years), releases(`${years[0]}-01-01`)]);
  const seen = new Set(lists.slice(0, before.length).flat().map((p) => p.author?.login));
  const yearBefore = lists.slice(before.length, before.length + 12).flat();
  const inYears = lists.slice(before.length + 12);
  data.numbers = {};
  for (const y of years) {
    const list = inYears.flat().filter((p) => p.mergedAt.startsWith(`${y}-`));
    const people = new Set(list.map((p) => p.author?.login).filter(Boolean));
    const repos = {};
    for (const p of list) repos[p.repository.name] = (repos[p.repository.name] ?? 0) + 1;
    const out = published.filter((r) => r.day >= `${y}-01-01` && r.day <= end(y));
    data.numbers[y] = {
      merged: list.length,
      people: people.size,
      newPeople: [...people].filter((l) => !seen.has(l)).length,
      activeRepos: Object.keys(repos).length,
      issuesOpened: counts[`opened${y}`].issueCount,
      issuesClosed: counts[`closed${y}`].issueCount,
      releases: out.length,
      releaseRepos: new Set(out.map((r) => r.repo)).size,
      months: Array.from({ length: 12 }, (_, m) => list.filter((p) => Number(p.mergedAt.slice(5, 7)) === m + 1).length),
      repos: Object.fromEntries(Object.entries(repos).sort(([a, n], [b, m]) => m - n || (a < b ? -1 : 1))),
    };
    // For the next year, all of this year is before it: also the days after the period.
    for (const p of yearBefore) seen.add(p.author?.login);
  }
}

if (mode === "collect") {
  if (!isDay(value) || !value.startsWith(`${data.year}-`)) errors.push(`--collect needs a day (YYYY-MM-DD) of ${data.year}`);
  // A day that is not over has a part of its counts only, and the year before has all of them.
  else if (value >= new Date().toISOString().slice(0, 10)) errors.push(`--collect needs a day that is over (UTC): ${value} is not over yet`);
  if (!process.env.GITHUB_TOKEN) errors.push("GITHUB_TOKEN is not set: --collect reads GitHub (read only)");
  exitOnErrors();
  await collect().catch((e) => errors.push(e.message));
  exitOnErrors();
  writeFileSync(join(root, DATA), `${JSON.stringify(data, null, 2)}\n`);
  console.log(`wrote the numbers of the code in ${DATA} up to ${value}. Count the numbers of the field (field) up to the same day. Then run: node ${SCRIPT}`);
  process.exit(0);
}

checkNumbers(data);
checkField(data);
exitOnErrors();
checkReleases(data);
checkPhoto(data);
exitOnErrors();

// ---------- the page, the text copy, and the checks ----------

const summary = `${data.numbers[data.year].merged} merged pull requests, ${plural(data.releases.length, "release")}`;

if (mode === "evidence") {
  const api = githubApi(estate.sourceOrg, process.env.GITHUB_TOKEN);
  const proofs = data.releases.flatMap((r) => r.links.map((l) => ({ url: l.url, date: r.date })));
  await pool(proofs, async ({ url, date }) => {
    const [, repo, pull, tag] = proof(url);
    const a = await api.get(pull ? `${repo}/pulls/${pull}` : `${repo}/releases/tags/${tag}`);
    const day = (pull ? a.body?.merged_at : a.body?.published_at)?.slice(0, 10);
    if (a.body === undefined) errors.push(`${url} is not found (${answerStatus(a)})`);
    else if (!day?.startsWith(`${data.year}-`) || day > date) errors.push(`${url} is not ${pull ? "merged" : "published"} in ${data.year}, on or before the date of its entry (${date})`);
  });
  exitOnErrors();
  console.log(`GitHub holds each of the ${proofs.length} proof links`);
} else if (mode === "site") {
  const { GITHUB_SHA: sha } = process.env;
  const html = pageHtml(data, { areas, copyUrl: sha ? docsBlobUrl(estate, sha, COPY) : null, org: estate.sourceOrg });
  for (const n of undefinedProperties(html)) errors.push(`${PAGE}: the page uses var(--${n}), but nothing defines --${n}`);
  exitOnErrors();
  for (const path of [photoPath(data.photo), SEEDLING_LICENSE]) {
    mkdirSync(dirname(join(value, path)), { recursive: true });
    copyFileSync(join(root, "docs", path), join(value, path));
  }
  writeFileSync(join(value, PAGE), html);
  console.log(`wrote ${join(value, PAGE)} (${summary})`);
} else {
  const text = copyText(data, { siteUrl: estate.siteUrl });
  if (mode === "check") {
    if (text !== readDocsFile(COPY, [])) errors.push(`${COPY} is stale. Run: node ${SCRIPT}`);
    exitOnErrors();
    console.log(`${COPY} is current (${summary})`);
  } else {
    writeFileSync(join(root, COPY), text);
    console.log(`wrote ${COPY} (${summary})`);
  }
}
