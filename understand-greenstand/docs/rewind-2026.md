<!-- Built by .github/scripts/build-rewind.mjs from rewind-2026.json. Do not edit. -->

# The Greenstand 2026 rewind

This is the text copy of the page for GitHub. The page with the seedlings is on the [Pages site](https://greenstand.github.io/greenstand-documentation/rewind-2026.html).

![Young trees in the dark soil of a field. Behind them, two people walk between old trees, and the sun is low.](./rewind-2026/young-trees-low-sun.webp)

This is the year of Greenstand, in the field and in the code. Thank you to each person who took part.

## The year in the field

The numbers count from 1 January to 24 December 2026.

- **526,010** trees captured
- **688** planters with new trees
- **38** organizations with new trees
- **4,157** wallets created
- **2,389,669** tokens created

## The year in code

Greenstand merged 510 pull requests in 2026. That is 2.3 times the 220 of 2025.

Both years count from 1 January to 24 December, so the comparison is equal.

## The year in numbers

|  | 2025 | 2026 | Change |
|---|--:|--:|--:|
| Merged pull requests | 220 | 510 | +290 |
| Repos with a merged pull request | 11 | 27 | +16 |
| People with a merged pull request | 48 | 39 | −9 |
| People with their first merged pull request | 32 | 25 | −7 |
| Issues opened | 297 | 454 | +157 |
| Issues closed | 198 | 245 | +47 |
| Releases published on GitHub | 38 | 144 | +106 |
| Repos with a release | 4 | 11 | +7 |

## Month by month

The busiest month of 2026 was November, with 115 merged pull requests.

| Merged pull requests | 2025 | 2026 |
|---|--:|--:|
| January | 7 | 12 |
| February | 16 | 10 |
| March | 14 | 33 |
| April | 19 | 40 |
| May | 21 | 21 |
| June | 16 | 42 |
| July | 32 | 17 |
| August | 12 | 18 |
| September | 11 | 68 |
| October | 29 | 60 |
| November | 22 | 115 |
| December | 21 | 74 |

## New in the year

The significant releases of the year, in the order of the dates. A beta is for testers.

### Send tokens with a link or a QR code

Wallet. In production since 2026‑10‑06.

A person can now send tokens to someone who has no wallet yet. The sender shares a link, or shows its QR code. The receiver opens the link, creates a wallet, and gets the tokens.

Proof: [share link and QR code](https://github.com/Greenstand/treetracker-wallet-app/pull/803).

### Edit a tree in the Treetracker Android app

Mobile. In beta since 2026‑10‑26.

In the beta, a grower can open the trees on the phone and correct a note before the upload. The Portuguese texts that were missing are there too.

Proof: [edit a tree](https://github.com/Greenstand/treetracker-android/pull/1264), [Portuguese](https://github.com/Greenstand/treetracker-android/pull/1275).

### One place to learn how the code works

Live since 2026‑11‑12.

These docs moved into the documentation repo of Greenstand. They give each documented repo an interactive map, an onboarding guide, and a glossary. Illustrated pages follow one tree photo through the whole system.

Proof: [the move](https://github.com/Greenstand/greenstand-documentation/pull/86).

### A view for organizations in the admin panel

Admin. In beta since 2026‑11‑14.

In the beta, an organization can open the admin panel and see its own growers. A page to ask to join an organization is there too.

Proof: [own growers](https://github.com/Greenstand/treetracker-admin-client/pull/1306), [ask to join](https://github.com/Greenstand/treetracker-admin-client/pull/1292).

### Tokens for contributors

Wallet. Live since 2026‑11‑22.

Some issues of the wallet app now have a token label. When a contributor closes such an issue with a merged pull request, a bot asks for a wallet name and offers the tokens to that wallet. The contributor then accepts them.

Proof: [how to claim a token](https://github.com/Greenstand/treetracker-wallet-app/pull/936).

### Faster organization pages on the web map

Web map. In production since 2026‑12‑11.

The pages and maps of organizations with many trees were slow, and some did not load. For one organization with about 188,000 trees, the close-up map tiles did not load before the change. After it, each took 5 to 7 seconds on the first request.

Proof: [map tiles](https://github.com/Greenstand/treetracker-tile-server/pull/145), [tile server v4.38.3](https://github.com/Greenstand/treetracker-tile-server/releases/tag/v4.38.3), [query API v1.75.15](https://github.com/Greenstand/treetracker-query-api/releases/tag/v1.75.15).

## How we count

- **Trees, planters, and organizations:** The trees that people captured with the Treetracker app in the year. A tree that is not active in the database does not count. Each planter and each organization has at least one of these trees.
- **Wallets and tokens:** The wallets and the tokens that were created in the year. Most of these tokens stand for trees of earlier years, so there are more tokens than trees.
- **Merged pull requests:** Pull requests that were merged in the public repos of Greenstand, into any branch. Pull requests by bots do not count.
- **First merged pull request:** The person had no merged pull request in a public Greenstand repo before that year.
- **Releases:** Releases on the GitHub pages of the public repos. Pre-releases count too. Some repos make a release after each merge, so a high number does not mean large changes. A repo that makes no releases on GitHub, for example the Android app, is not in this number.
- **What is not here:** Private repos do not count. The page gives no names. To see who contributed this quarter, open the contributors page.

The photo is from [greenstand.org](https://greenstand.org/blog/detail/how-much-does-it-cost-to-grow-a-tree).
