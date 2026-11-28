# Onboarding Guide: treetracker-web-map-client

_Generated from the Understand-Anything knowledge graph and domain graph. Source commit `f2a9165`. The writer checked each claim in the source._

> Since the last guide (commit `42b3a9a`), the repo got 84 commits and the releases 2.10.4 to 2.10.14. The admin pages now give the 404 page unless the server starts with `ADMIN_PAGES_ENABLED=true` (see Key Concepts). Google Analytics now reads its ID from the runtime settings. The page data now holds only the last initial of a grower. CI now runs a baseline check for ESLint findings and type errors, a dependency review, and a pre-check for PRs from forks (see Guided Tour).

## Project Overview

Treetracker Web Map shows the location and details of the trees that Greenstand tracks (`README.md:44`). The repo is a Next.js app with the pages router in `src/pages/`. The repo has no separate backend (see the query API below).

This guide uses these names:

- **The app shell** is `src/pages/_app.js`, the custom App of Next.js (see Key Concepts).
- **The map component** is `src/components/App.js`. **The web map** is the `Map` object of the `treetracker-web-map-core` package that the map component creates (`src/components/App.js:9`, `src/components/App.js:168`).
- **The query API** (`NEXT_PUBLIC_API`) gives the records of the pages (`src/models/apiPaths.js:3`, `src/models/utils.js:64`). **The tile server** (`NEXT_PUBLIC_TILE_SERVER_URL`) gives the map tiles (`.env.development:2`). **The web map API** (`NEXT_PUBLIC_TILE_SERVER_WEBMAP_API`) is a third host for the web map (`.env.development:4`). The web map API is a server. The web map is the object in the browser.
- **A grower** is the person who plants a tree. The code calls a grower a planter, for example in the route `/planters/[planterid]` and the function `getPlanterById` (`src/models/api.js:69`).
- **A tree** (`/trees/<id>`) and **a capture** (`/v2/captures/<id>`) are two different records of the query API (`src/models/apiPaths.js:10` to line 11). The capture page also reads a **grower account** and a **stakeholder** (`src/models/apiPaths.js:12`, `src/models/apiPaths.js:14`). These are the newer records for the grower and the organization.
- **A transaction** moves a token from a source wallet to a destination wallet (`src/pages/tokens/[tokenid].js:586`, `src/pages/tokens/[tokenid].js:624`). The token page loads the transactions of a token (`src/pages/tokens/[tokenid].js:729` to line 733).
- **The date range** is the start and end date filter of the web map. The code calls it the timeline (`src/components/Timeline.js:116`).
- **A profile page** is the page of a tree, a grower, an organization, a wallet, a token, or a capture.
- **The load-error panel** is the component `PageLoadError`. A profile page shows it when its data did not load (`src/pages/trees/[treeid].js:205` to line 213).

Facts:

- **Package**\
  Name and version: `client` `0.0.0-development` (`package.json:2` to line 3). The Docker job `build-and-push-docker` writes the released version into `package.json` before the image build (`.github/workflows/dev-build-release.yaml:77`, `.github/workflows/dev-build-release.yaml:103` to line 108).\
  Newest version tag: `v2.10.14` (`git tag --sort=-v:refname | head -n 1`). `CHANGELOG.md` ends at 2.10.13 and sends readers to the GitHub releases (`CHANGELOG.md:1` to line 4).
- **Languages and frameworks**\
  Languages of the graph: CSS, Dockerfile, HTML, JavaScript, JSON, Markdown, TypeScript, and YAML (`knowledge-graph.json`, `project.languages`). The only TypeScript file is `types/assets.d.ts` (`git ls-files '*.ts' '*.tsx'`).\
  UI: Next.js 12, React 17, MUI 5 with Emotion, tss-react, Leaflet, and `treetracker-web-map-core` 2.7 (`package.json:43` to line 87)\
  Data: axios against the query API (`src/models/api.js:1`, `package.json:57`)\
  Tests: Jest 27, Cypress 12, msw, and nock (`package.json:106`, `package.json:122`, `package.json:124`, `package.json:126`)\
  Release: GitHub Actions, semantic-release, Docker images, and Kustomize on DigitalOcean Kubernetes (`.github/workflows/dev-build-release.yaml:50` to line 51, `.github/workflows/dev-build-release.yaml:150` to line 159)
- **Node version**\
  `package.json` accepts Node `>=16` (`package.json:134` to line 136). `.npmrc` sets `engine-strict=true` (`.npmrc:1`).\
  `package-lock.json` locks dev packages that need Node 20 or later, for example a copy of `brace-expansion` (`package-lock.json:11385`). So `npm ci` stops on Node 16 and 18 (`CONTRIBUTING.md:40`).\
  `README.md:56` and `CONTRIBUTING.md:40` ask for Node 20 or later. The repo has no `.nvmrc` (`git ls-files .nvmrc` gives 0 files). For the Node version of the Dockerfiles, see Complexity Hotspots.
- **Quick start**\
  Install: `npm i` (`README.md:61`). Run: `npm run dev`, then open http://localhost:3000 (`README.md:67`, `README.md:70`).\
  `npm run dev` runs `next dev` (`package.json:16`). For the `.env.*` file that it loads, see Key Concepts.\
  Mock API: `npm run dev:mock` sets `NEXT_PUBLIC_API_MOCKING=enabled` (`package.json:17`).\
  Checks: `npm run baseline` runs ESLint and the type check against the baselines (`package.json:6`, `CONTRIBUTING.md:36`). `npm test` runs Jest (`package.json:28`).\
  Cypress: `npm run cypress:run:component` runs the component tests (`package.json:14`). `npm run cypress:run:fast` runs the integration tests (`package.json:15`).
- **Graph size**\
  Files: 410 (`knowledge-graph.json`). The graph leaves out 91 of the 501 tracked files (`git ls-files | wc -l`). 86 of them are binary assets: 40 SVG, 23 PNG, 15 JPG, 6 WOFF2, 1 GIF, and 1 ICO. The other 5 are `.eslintrc.js`, `.gitignore`, `.husky/.gitignore`, `LICENSE`, and `package-lock.json`.\
  Nodes and edges: 939 and 2270 (478 function nodes, 28 class nodes, 23 endpoint nodes)\
  File-level nodes: 433, the nodes of the 410 files and the 23 endpoint nodes. Their complexity: 31 complex, 81 moderate, 321 simple\
  Layers: 10. Tour: 15 steps.\
  Domains: 5 domains, 23 flows, 141 steps (`domain-graph.json`)\
  Note: the plugin counts only `*.test.*` and `*.spec.*` files as tests. The 15 `tested_by` edges all point to Jest files. No `tested_by` edge points to a Cypress spec (`*.cy.js`).

How the parts fit:

- The app shell puts each page into providers and a layout (`src/pages/_app.js:160` to line 227).
- A layout with the web map holds the map component (`src/components/Layout.js:101` to line 103). Key Concepts tells how the web map loads and what it reads.
- The pages load their records on the server through `src/models/api.js` and `src/models/utils.js` (`src/models/utils.js:59` to line 77). In the browser, each profile page sets a map filter and moves the web map.
- GitHub Actions workflows build the releases and the deploys (see Guided Tour step 15).

## Architecture Layers

The counts are file-level nodes (see Graph size). The bold names are the layer labels in the graph.

- **Pages and Routing** (20)\
  This layer holds the Next.js pages, the app shell, the admin pages, the route `/api/runtime-env`, and `public/robots.txt`.\
  Key files: `src/pages/_app.js`, `src/pages/_document.js`, `src/pages/trees/[treeid].js`, `src/pages/top.js`, `src/pages/api/runtime-env.js`
- **UI Components** (106)\
  This layer holds the map component, the layouts, the profile cards, the sliders, the share dialog, the admin editors, the design sandbox, `src/style.css`, and `public/images/bg.webp`.\
  Key files: `src/components/App.js`, `src/components/Layout.js`, `src/components/LayoutEmbed.js`, `src/components/LayoutMobile.js`, `src/components/Navbar.js`
- **State, Context and Hooks** (22)\
  This layer holds the React contexts for the web map, the theme, the drawer, the navbar settings, the dashboard settings, and the theme playground. It also holds the custom hooks.\
  Key files: `src/mapContext.js`, `src/context/themeContext.js`, `src/context/configContext.js`, `src/hooks/globalHooks/index.js`
- **Models and Data Access** (16)\
  This layer holds the query API client, the URL helpers, the runtime settings, the admin switch, the log level, and the shared helpers.\
  Key files: `src/models/api.js`, `src/models/apiPaths.js`, `src/models/utils.js`, `src/models/runtimeEnv.js`, `src/models/adminPages.js`
- **API Contract and Sample Data** (48)\
  This layer holds two OpenAPI drafts in `doc/`, their 23 endpoint nodes, and the sample JSON records in `doc/examples/`.\
  Key files: `doc/web-map-api.yaml`, `doc/web-map-router.yaml`, `doc/examples/planters/940.json`, `doc/examples/trees/186734.json`
- **Tests and Mocks** (108)\
  This layer holds the Cypress specs, fixtures, plugins, and support files, the Jest tests, the runner configs, and the msw mocks.\
  Key files: `cypress.config.js`, `cypress/plugins/index.js`, `jest.config.js`, `src/models/test-utils.js`, `src/mocks/handlers.js`
- **Build and Tooling Configuration** (17)\
  This layer holds `package.json`, `next.config.js`, `jsconfig.json`, the type check files, and the three `.env.*` files. It also holds the Prettier and ESLint files, the two baseline files, and three Visual Studio files in `.vs/`.\
  Key files: `package.json`, `next.config.js`, `.env.development`, `.env.production`, `eslint-suppressions.json`
- **CI/CD and Repository Automation** (17)\
  This layer holds the eight GitHub Actions workflows, three scripts in `scripts/`, the Husky hooks, `.lintstagedrc.js`, `commitlint.config.js`, `.releaserc.json`, and `CODEOWNERS`.\
  Key files: `.github/workflows/pull-request-ci.yml`, `.github/workflows/dev-build-release.yaml`, `.github/workflows/deploy.yaml`, `scripts/baseline.js`
- **Deployment Infrastructure** (68)\
  This layer holds the three Dockerfiles, `.dockerignore`, and five Kustomize trees. Each tree has a `base/` and the overlays `development`, `test`, and `prod`.\
  Key files: `Dockerfile`, `Dockerfile-dev`, `deployment/base/kustomization.yaml`, `deployment/overlays/prod/deployment.yaml`
- **Documentation and Community** (11)\
  This layer holds the README, the contributor guide, the security policy, the changelog, the issue and PR templates, and `.github/FUNDING.yml`.\
  Key files: `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`

## Key Concepts

- **The app shell picks one of six layouts.**\
  The app shell tests the route, not the URL. A route under `/admin` gets `src/components/LayoutDashboard.js` (`src/pages/_app.js:156` to line 169).\
  The admin branch has the auth provider and Google Analytics. It has no theme, drawer, or map provider (`src/pages/_app.js:160` to line 168).\
  On a desktop, a public page gets `src/components/Layout.js`. With the embed flag or the full-screen choice, it gets `src/components/LayoutEmbed.js` (`src/pages/_app.js:179` to line 191).\
  On a phone, a page with `isBLayout` gets `src/components/LayoutMobileB.js`. A page with `isCLayout` gets `src/components/LayoutMobileC.js`. The other pages get `src/components/LayoutMobile.js` (`src/pages/_app.js:192` to line 208).\
  The home page sets `isBLayout` (`src/pages/index.js:28`). The search page sets `isCLayout` (`src/pages/search.js:47`). The B and C layouts show no web map (`src/components/LayoutMobileB.js:48` to line 51).\
  `src/components/LayoutMobileB.js` and `src/components/LayoutMobileC.js` are the same, byte for byte (`cmp` gives no difference).\
  The server reads the device type from the user agent. A request without a device type counts as a desktop (`src/pages/_app.js:237`). The browser uses the MUI `sm` breakpoint (`src/pages/_app.js:69`, `src/pages/_app.js:72`).\
  The embed flag and the full-screen choice are two different things. The embed flag is `embed=true` in the URL (`src/hooks/globalHooks/useEmbed.js:6`). The full-screen choice is the stored value `embed` that the expand icon flips (`src/pages/_app.js:68`, `src/components/Layout.js:56` to line 58).\
  Both select the embed layout on a desktop (`src/pages/_app.js:73`). The phone branch ignores both (`src/pages/_app.js:192` to line 208).
- **The web map lives in the browser.**\
  Each layout with the web map loads the map component with `next/dynamic` and `ssr: false` (`src/components/Layout.js:13`, `src/components/LayoutEmbed.js:20`, `src/components/LayoutMobile.js:13`).\
  The map component creates the web map once. It passes the tree click handler, the icon set for the screen width, the three tile settings, and the query API (`src/components/App.js:156` to line 184).\
  The web map starts with the filter `{ unset: true }`. The web map skips a filter change that equals the current filters. So the first filter of a page loads the tiles (`src/components/App.js:42` to line 46).\
  The map component puts the web map into the map context (`src/components/App.js:211` to line 214, `src/mapContext.js:8` to line 24). The pages and the buttons read it with `useMapContext()`.\
  `gotoInitialView` moves the web map to the view of the filtered trees. When the web map finds no such view, the web map keeps its current view (`src/models/mapView.js:15` to line 25).
- **The URL keeps the map view.**\
  After a tree click, the map component posts the tree to the parent window and to a React Native web view (`src/components/App.js:82` to line 89).\
  Then it loads the tree and asks `getPathWhenClickTree` for the next route (`src/components/App.js:91` to line 101). The resolver keeps the embed flag and the date range (`src/models/pathResolver.js:50` to line 53).\
  The map component pushes the route only when the path or the `tree_id` parameter changes (`src/components/App.js:109` to line 132).\
  After each map move, the map component writes `?bounds=` into the URL with `history.replaceState` (`src/components/App.js:188` to line 204). It skips this step on admin routes (`src/components/App.js:186` to line 187).\
  The home page and the top page read `bounds` and move the web map there. Without bounds, they show the global view at zoom level 2 (`src/components/Home.js:69` to line 76, `src/pages/top.js:69` to line 76).\
  `next.config.js` redirects old links with `treeid`, `userid`, or `wallet` in the query string to the profile pages (`next.config.js:45` to line 84).
- **The build fixes the settings, except four runtime settings.**\
  Next.js loads `.env.development` under `next dev` and `.env.production` under `next build`. This is the behavior of Next.js (`next` 12, `package.json:74`), not code of the repo.\
  Jest loads `.env.test` through `loadEnvConfig` (`.jest/globalSetup.js:1` to line 6). The Cypress plugin loads `.env.development` (`cypress/plugins/index.js:8`).\
  Next.js puts each literal `process.env.NEXT_PUBLIC_*` value into the code at build time (`src/models/runtimeEnv.js:10`). A deploy cannot change such a value without a new build.\
  Four runtime settings can change without a new build: `NEXT_PUBLIC_TILE_SERVER_URL`, `NEXT_PUBLIC_TILE_SERVER_SUBDOMAINS`, `NEXT_PUBLIC_TILE_SERVER_WEBMAP_API`, and `NEXT_PUBLIC_GA_ID` (`src/models/runtimeEnv.js:3` to line 8).\
  `src/pages/_document.js` loads `/api/runtime-env` as a blocking script before the app code (`src/pages/_document.js:10` to line 14). The route sets `window.__RUNTIME_ENV__` from the server environment (`src/pages/api/runtime-env.js:20` to line 22).\
  The route sends `no-store` and `nosniff`. It answers 405 to methods other than GET and HEAD (`src/pages/api/runtime-env.js:12` to line 19).\
  In the browser, `getEnv` returns a non-empty runtime value first, then the build-time value. On the server, it returns the build-time value (`src/models/runtimeEnv.js:36` to line 43).\
  `getEnv` throws for a key outside the four (`src/models/runtimeEnv.js:33` to line 35).\
  `ADMIN_PAGES_ENABLED` has no `NEXT_PUBLIC_` prefix. So the server reads it at runtime. The value never goes to the browser (`src/models/adminPages.js:4` to line 5).
- **Pages load on the server and degrade on failure.**\
  `src/models/api.js` wraps axios GET calls with a timeout of 15 seconds (`src/models/api.js:10`, `src/models/utils.js:54`). `src/models/apiPaths.js` builds the URLs from `NEXT_PUBLIC_API` (`src/models/apiPaths.js:3` to line 21).\
  The pages of trees, growers, organizations, wallets, and captures and the top page use incremental static regeneration (ISR). Next.js builds such a page again after `revalidate` seconds.\
  `revalidate` is `NEXT_CACHE_REVALIDATION_OVERRIDE`, else 300 (`src/pages/trees/[treeid].js:768`). `.env.production` sets 43200 (`.env.production:9`). The dynamic pages use `fallback: 'blocking'` (`src/pages/trees/[treeid].js:773` to line 778).\
  `wrapper` turns a 404 answer into the 404 page. Another error gives a `loadError` prop with a revalidate time of 30 seconds (`src/models/utils.js:232`, `src/models/utils.js:248` to line 267).\
  With a `loadError` prop, a profile page shows the load-error panel with a Retry button (`src/components/common/PageLoadError.js:28`, `src/components/common/PageLoadError.js:53` to line 54).\
  `getOrgLinks` loads the featured trees, the associates, and the species with `Promise.allSettled`. A failed part gives a `partialErrors` entry (`src/models/api.js:138` to line 177).\
  The grower page and the organization page then show `SectionUnavailable` for that part (`src/pages/planters/[planterid].js:369` to line 372, `src/pages/organizations/[organizationid].js:306` to line 308).\
  The wallet page uses `Promise.all`, so one failed request fails the whole page (`src/pages/wallets/[walletid].js:418` to line 434).\
  The token page uses `getServerSideProps` without `wrapper`. Any error gives the 404 page (`src/pages/tokens/[tokenid].js:776` to line 788).\
  `maskLastName` cuts the last name of a grower to its first letter (`src/models/api.js:62` to line 67). `getPlanterById`, `getGrowerById`, `getOrgLinks`, and the top page apply it (`src/models/api.js:76`, `src/models/api.js:90`, `src/models/api.js:173`, `src/pages/top.js:304`).
- **The admin pages are off by default.**\
  `/admin`, `/admin/global`, and `/admin/theme` use `withAdminPages` as their `getServerSideProps` (`src/pages/admin/index.js:342`, `src/pages/admin/global.js:144` to line 159, `src/pages/admin/theme.js:532`).\
  `withAdminPages` returns the 404 page unless `ADMIN_PAGES_ENABLED` is the string `true` (`src/models/adminPages.js:8` to line 24).\
  No `.env.*` file, Dockerfile, workflow, or Kustomize file sets `ADMIN_PAGES_ENABLED` (`git grep`, 0 hits). So the admin pages are off in each deploy of the repo.\
  The code comment says that the admin pages have no working login and save nothing (`src/models/adminPages.js:1` to line 3).\
  The navbar settings and the dashboard settings are two different things. The public navbar reads the navbar settings (`config`) from `ConfigProvider` (`src/components/Navbar.js:70`, `src/pages/_app.js:173`).\
  `/admin/global` edits the dashboard settings: the navbar links, the logo URL, and the initial map location. `src/context/dashboardContext.js` keeps them in local storage (`src/context/dashboardContext.js:14` to line 26).\
  The navbar settings start from `defaultConfig` (`src/pages/_app.js:239`). The dashboard settings start from local storage, else from `defaultConfig` (`src/context/dashboardContext.js:15` to line 22).\
  Only `/admin/global` and its editors read the dashboard settings (`git grep -l useDashboardContext`).\
  The app shell wraps each page in the OIDC `AuthProvider` of `react-oidc-context` (`src/pages/_app.js:162`, `src/pages/_app.js:172`). `src/models/oidcConfig.js` reads the `NEXT_PUBLIC_KEYCLOAK_*` values (`src/models/oidcConfig.js:3` to line 7).\
  The navbar keeps its sign-in controls in comments (`src/components/Navbar.js:145` to line 148, `src/components/Navbar.js:178` to line 182). So no user can sign in.\
  `src/components/LayoutDashboard.js` keeps its `SSRKeycloakProvider` in a comment (`src/components/LayoutDashboard.js:23` to line 31).
- **Site settings control the analytics, the log level, the color mode, and the navbar.**\
  `src/components/GoogleAnalytics.js` reads `NEXT_PUBLIC_GA_ID` with `getEnv` after mount. Without a value, it renders nothing (`src/components/GoogleAnalytics.js:10` to line 17).\
  With a value, it loads gtag.js after the page becomes interactive (`src/components/GoogleAnalytics.js:19` to line 37). The app shell renders it in both branches (`src/pages/_app.js:163`, `src/pages/_app.js:174`).\
  The five `prod` overlays set `NEXT_PUBLIC_GA_ID` (`deployment/overlays/prod/deployment.yaml:27`). No `.env.*` file sets it (`git grep`, 0 hits).\
  `reportWebVitals` sends each web vital to gtag only when `NODE_ENV` is `production` and gtag exists (`src/pages/_app.js:47` to line 59).\
  `src/models/logLevel.js` sets the default log level: `error` when `NODE_ENV` is `production`, else `warn` (`src/models/logLevel.js:10`). A level in local storage wins (`src/models/logLevel.js:7` to line 8).\
  The app shell prints the version of `package.json` with `console.info`. So the line shows at each log level (`src/pages/_app.js:28` to line 30).\
  The color mode comes from local storage, else from the color scheme of the operating system (`src/context/themeContext.js:346` to line 356). The navbar button flips it (`src/components/ChangeThemeButton.js:17`).\
  When `NEXT_PUBLIC_CONFIG_API` has a value, the theme provider loads the theme of organization 1 (`src/context/themeContext.js:377` to line 403). `.env.development` and `.env.test` leave it empty (`.env.development:8`, `.env.test:8`). `.env.production` does not set it.\
  When `NEXT_PUBLIC_SERVER_CONFIG_DISABLED` is empty, the app shell fetches the navbar settings from a fixed dev-k8s host (`src/pages/_app.js:240` to line 251).\
  The three `.env.*` files set `NEXT_PUBLIC_SERVER_CONFIG_DISABLED=true` (`.env.development:10`, `.env.production:10`, `.env.test:6`).
- **Each test level has its own mock.**\
  Dev server: with `NEXT_PUBLIC_API_MOCKING=enabled`, the app shell loads `src/mocks/index.js` (`src/pages/_app.js:32` to line 36). It starts msw on the server and the msw worker in the browser (`src/mocks/index.js:4` to line 12).\
  Jest: `.jest/setupFile.js` starts an msw server with the same handlers for each suite (`.jest/setupFile.js:1` to line 8).\
  Cypress integration tests: with `--env nock=true`, `cypress/plugins/index.js` starts a Next.js dev server on port 3000 (`cypress/plugins/index.js:59` to line 83). Its nock tasks fake the server-side requests (`cypress/plugins/index.js:98` to line 113).\
  `npm run cy` sets the nock flag (`package.json:11`). `npm run mock-server` serves `doc/web-map-api.yaml` with Prism (`package.json:23`).\
  Component tests: 46 Cypress specs import `src/models/test-utils.js` (`git grep -l "from '.*test-utils'" -- src cypress`). Its `mountWithTheme` mounts a component with the theme of the app (`src/models/test-utils.js:21`).
- **No page reaches some code.**\
  Check this list before you build on one of these files. The source is `git grep` on the importers, without the test files.\
  Models: only their own tests import `src/models/MapModel.js`, `src/models/entity.js`, and `src/models/tools.js`. No file imports `src/models/mapConfig.js`.\
  Search prototype: no file outside `src/components/search/` imports the six files of that folder.\
  Components that no file outside the tests imports: `src/components/PageWrapper.js`, `src/components/DrawerDeprecated.js`, `src/components/ShareIcon.js`, `src/components/SearchFilterMobile.js`, `src/components/SearchBoxMobile.js`, `src/components/Loader.js`, and `src/components/LoaderB.js`.\
  More such components: `src/components/Logo.js`, `src/components/ImageShower.js`, `src/components/common/BackButton.js`, `src/components/common/DrawerTitle.js`, and `src/components/common/CustomImageWrapper.js`.\
  Only `src/components/PageWrapper.js` imports `src/components/ShareDeprecated.js` and `src/components/BackButton.js`. Only `src/components/common/DrawerTitle.js` imports `src/components/common/DataTag.js`.\
  Four pages import `src/components/ImpactSection.js`, but no page renders it (`git grep -n "<ImpactSection" -- src/pages`, 0 hits).\
  Design sandbox: no file outside `src/DesignSandbox/` imports its six files. Only its test `src/DesignSandbox/DesignSandbox.cy.js` imports `src/DesignSandbox/DesignSandbox.js`.

## Guided Tour

The tour has 15 steps. The bold names are the tour titles in the graph.

1. **Project Overview**\
   Files: `README.md`\
   What to see: the README gives the quick start and the test file rules (`README.md:54` to line 108). A `.cy.js` file is a Cypress component test, and a `.test.js` file is a Jest test (`README.md:102` to line 104). For the stale points of the README, see Complexity Hotspots.
2. **Manifest and Next.js Configuration**\
   Files: `package.json`, `next.config.js`, `jsconfig.json`\
   What to see: `next.config.js` sets `basePath` from `NEXT_PUBLIC_BASE` (`next.config.js:85`). A rewrite serves `/planters/<id>/trees/<id>` with the tree page (`next.config.js:22` to line 25). `next.config.js` turns the ISR memory cache off (`next.config.js:7` to line 9).\
   `jsconfig.json` sets `baseUrl` to `src`. So the code imports `src/models/api.js` as `models/api`, without a relative path (`jsconfig.json:3`, `src/components/App.js:11`).
3. **The App Shell**\
   Files: `src/pages/_app.js`, `src/pages/_document.js`, `src/models/oidcConfig.js`\
   What to see: the app shell imports `src/models/logLevel.js` first, so the log level applies before other modules log (`src/pages/_app.js:1` to line 2). `src/pages/_document.js` links the Montserrat and Lato fonts (`src/pages/_document.js:15` to line 23). Key Concepts describes the layout choice and the runtime settings script.
4. **Shared State with React Context**\
   Files: `src/mapContext.js`, `src/context/themeContext.js`, `src/context/configContext.js`, `src/context/DrawerContext.js`, `src/models/makeStyles.js`\
   What to see: the theme provider builds the light and the dark theme once (`src/context/themeContext.js:343` to line 344). A stored custom theme (`themeObject`) replaces the default theme (`src/context/themeContext.js:426` to line 434). `src/models/makeStyles.js` binds the tss-react helpers to the theme of the app (`src/models/makeStyles.js:4` to line 13).
5. **Layouts for Each Device**\
   Files: `src/components/Layout.js`, `src/components/LayoutMobile.js`, `src/components/LayoutEmbed.js`, `src/components/LayoutDashboard.js`, `src/components/Navbar.js`\
   What to see: `src/components/Layout.js` gives the page the left half and the web map the right half (`src/components/Layout.js:28` to line 49). `src/components/LayoutMobile.js` puts the page into the drawer of `src/components/Drawer.js` (`src/components/LayoutMobile.js:15`, `src/components/LayoutMobile.js:76` to line 78).\
   `src/components/LayoutEmbed.js` puts the page into a drawer of 568 px, unless the page sets `isFloatingDisabled` (`src/components/LayoutEmbed.js:97` to line 104). The home page and the top page set it (`src/pages/index.js:29`, `src/pages/top.js:344`).\
   The navbar renders nothing when the URL has `embed=true` (`src/components/Navbar.js:87` to line 90).
6. **The Map Component**\
   Files: `src/components/App.js`, `src/models/pathResolver.js`, `src/models/mapView.js`, `src/components/Timeline.js`\
   What to see: the web map uses the icon set `ptk-b` on screens wider than 1199 px, else `ptk-s` (`src/components/App.js:174`). The date range control shows only on `/` and `/top` (`src/components/Timeline.js:81` to line 85). Key Concepts describes the map setup and the URL updates.
7. **The Data Access Layer**\
   Files: `src/models/api.js`, `src/models/apiPaths.js`, `src/models/utils.js`\
   What to see: not every call goes through `src/models/api.js`. `src/pages/search.js` and `src/pages/tokens/[tokenid].js` call axios directly (`src/pages/search.js:35`, `src/pages/tokens/[tokenid].js:707`).\
   The top page and the wallet page also call `requestAPI` of `src/models/utils.js` (`src/pages/top.js:302`, `src/pages/wallets/[walletid].js:422`). Key Concepts gives the timeout, `wrapper`, and `maskLastName`.
8. **Build-Time and Runtime Settings**\
   Files: `.env.production`, `.env.development`, `src/models/runtimeEnv.js`, `src/pages/api/runtime-env.js`\
   What to see: `.env.development` points the query API, the tile subdomain, the web map API, and the image API at dev-k8s (`.env.development:1` to line 5).\
   `.env.production` points the query API, the web map API, and the image API at prod-k8s (`.env.production:1`, `.env.production:4` to line 5). Its tiles come from the subdomains `tiles1` to `tiles4` (`.env.production:2` to line 3).\
   Key Concepts describes the four runtime settings.
9. **The API Contract and Sample Data**\
   Files: `doc/web-map-api.yaml`, `doc/examples/planters/940.json`, `doc/web-map-router.yaml`, and the endpoint node `GET /trees/{treeId}.`\
   What to see: `doc/web-map-api.yaml` is an OpenAPI 3.0 draft (`doc/web-map-api.yaml:1`). Its path key `/trees/{treeId}.` ends with a period (`doc/web-map-api.yaml:12`).\
   `src/mocks/handlers.js` uses the sample records of grower 940, organization 1, species 1, and the leaderboard as answers (`src/mocks/handlers.js:3` to line 6). `README.md:284` links the route spec `doc/web-map-router.yaml`.
10. **Pages and ISR Data Loading**\
   Files: `src/pages/index.js`, `src/pages/top.js`, `src/pages/trees/[treeid].js`, `src/pages/organizations/[organizationid].js`, `src/pages/planters/[planterid].js`\
   What to see: the tree page loads the tree, then its grower, then its organization (`src/pages/trees/[treeid].js:741` to line 762). The organization comes from the planting organization of the tree, else from the organization of the grower.\
   The organization page filters the web map by the `map_name` of the organization (`src/pages/organizations/[organizationid].js:77` to line 79).
11. **Admin Pages and Theme Playground**\
   Files: `src/models/adminPages.js`, `src/pages/admin/theme.js`, `src/context/playgroundContext.js`, `src/components/playground/index.js`\
   What to see: the playground shows `/top` in an iframe (`src/pages/admin/theme.js:405` to line 409). A preview sends `playground:theme-update` to the iframe and stores the theme as `themeObject` (`src/pages/admin/theme.js:67` to line 77).\
   The theme provider of the public pages listens for that event (`src/context/themeContext.js:410` to line 418). Key Concepts describes the admin switch.
12. **Mocking the API with msw**\
   Files: `src/mocks/index.js`, `src/mocks/handlers.js`, `src/mocks/server.js`, `src/mocks/browser.js`, `.jest/setupFile.js`\
   What to see: both msw starts let an unhandled request go to the network (`src/mocks/index.js:7`, `src/mocks/index.js:11`). The handlers fake the routes for trees, growers, organizations, species, and the country leaderboard (`src/mocks/handlers.js:12` to line 56).
13. **The Test Suites**\
   Files: `cypress.config.js`, `cypress/plugins/index.js`, `cypress/tests/integration/nockRoutes.js`, `src/models/test-utils.js`, `jest.config.js`\
   What to see: `cypress.config.js` has two `component` keys. The second key wins, so the first block with its `supportFile` and `specPattern` has no effect (`cypress.config.js:21` to line 32).\
   Jest runs in jsdom with `src` as a module path (`jest.config.js:21` to line 22).\
   The tree has 61 Cypress specs: 47 in `src/`, 9 in `cypress/tests/integration/`, 4 in `cypress/tests/e2e/`, and 1 in `cypress/tests/units/` (`git ls-files '*.cy.js'`). It has 14 `*.test.js` files and 1 `*.spec.js` file for Jest (`git ls-files '*.test.js' '*.spec.js'`).\
   The integration job of CI runs only `cypress/tests/integration/**/*.cy.js` (`.github/workflows/pull-request-ci.yml:157`).
14. **CI Checks and the Baseline**\
   Files: `.github/workflows/pull-request-ci.yml`, `scripts/baseline.js`, `eslint-suppressions.json`, `.github/workflows/baseline-guard.yml`, `CONTRIBUTING.md`\
   What to see: the workflow "CI checks" runs on each PR to a base branch whose name has no `/` (`.github/workflows/pull-request-ci.yml:13` to line 15). The GitHub filter `'*'` does not match `/`.\
   It also runs on each push to `main`, each night at 04:23 UTC, and by hand (`.github/workflows/pull-request-ci.yml:24` to line 30).\
   Its jobs are the static checks, the dependency review, the integration tests, the unit tests, and "CI passed" (`.github/workflows/pull-request-ci.yml:47` to line 260).\
   The static checks run `npm run baseline -- eslint` and `npm run baseline -- tsc` (`.github/workflows/pull-request-ci.yml:88` to line 98). `scripts/baseline.js` fails on a new finding and on a fixed finding that the baseline still lists (`scripts/baseline.js:3` to line 6).\
   `eslint-suppressions.json` lists 261 ESLint findings in 86 files. `tsc-suppressions.json` lists 516 type errors in 86 files (the sum of the `count` fields).\
   The workflow "Baseline guard" fails a PR that grows a baseline file without the label `baseline-change` (`.github/workflows/baseline-guard.yml:1` to line 3, `.github/workflows/baseline-guard.yml:43` to line 45).\
   The workflow "PR pre-check" runs `scripts/pr-pre-check.js` on a PR from a fork whose CI run waits for an approval (`.github/workflows/pr-pre-check.yml:1` to line 8). For the result `CLEAN`, it approves the waiting runs. For `REVIEW`, the runs wait for a maintainer.\
   The default token of "CI checks" can only read (`.github/workflows/pull-request-ci.yml:33` to line 34). Each active `uses:` line names its action by a full commit SHA (`git grep -n "uses:" -- .github/workflows`, only lines in comments lack one, `CONTRIBUTING.md:158`).
15. **Release and Deployment**\
   Files: `Dockerfile`, `.releaserc.json`, `.github/workflows/dev-build-release.yaml`, `.github/workflows/deploy.yaml`, `deployment/base/kustomization.yaml`\
   What to see: on a push to a branch whose name has no `/`, the release job runs semantic-release (`.github/workflows/dev-build-release.yaml:3` to line 6, `.github/workflows/dev-build-release.yaml:50` to line 53). semantic-release pushes a version tag but no commit (`.github/workflows/dev-build-release.yaml:19` to line 20, `.releaserc.json:29` to line 34).\
   When the commit has a version tag, a job builds and pushes two images, from `Dockerfile-dev` and from `Dockerfile` (`.github/workflows/dev-build-release.yaml:57` to line 61, `.github/workflows/dev-build-release.yaml:77` to line 115).\
   The deploy job then applies `deployment/overlays/development` to the dev cluster (`.github/workflows/dev-build-release.yaml:150` to line 159).\
   The manual `.github/workflows/deploy.yaml` takes a released version and the input `env`: `dev`, `test`, or `prod` (`.github/workflows/deploy.yaml:3` to line 17).\
   A plain `X.Y.Z` version uses the folder `deployment`. A prerelease of `v2` or `demo` uses `deployment-alpha`. A prerelease of `cwm` or `user-profile` uses `deployment-next` (`.github/workflows/deploy.yaml:59` to line 84, `.releaserc.json:8` to line 27).\
   For the image that `.github/workflows/deploy.yaml` sets, see Complexity Hotspots.

## File Map (by layer)

**Pages and Routing**

- `src/pages/_app.js`: the app shell. Its `getInitialProps` reads the device type and the navbar settings.
- `src/pages/_document.js`: the HTML shell, the runtime settings script, the fonts, and the Emotion cache.
- `src/pages/index.js`: the home page. It renders `src/components/Home.js`.
- `src/pages/top.js`: the top page with the featured trees, growers, organizations, and wallets, and the country leaderboard. Its title is "Tree Spotlight" (`src/pages/top.js:115`).
- `src/pages/trees/[treeid].js`, `src/pages/v2/captures/[captureid].js`: the tree page and the capture page.
- `src/pages/planters/[planterid].js`, `src/pages/organizations/[organizationid].js`, `src/pages/wallets/[walletid].js`: the grower, organization, and wallet pages.
- `src/pages/tokens/[tokenid].js`: the token page with the transaction history.
- `src/pages/search.js`, `src/pages/filter.js`: the keyword result and the date filter stub.
- `src/pages/admin/index.js`, `src/pages/admin/global.js`, `src/pages/admin/theme.js`: the admin landing page, the dashboard for Organization 178, and the theme playground.
- `src/pages/api/runtime-env.js`: the runtime settings script.
- `src/pages/404.js`, `src/pages/500.js`, `src/pages/_error.js`: the error pages.
- `public/robots.txt`: it blocks `/admin/` for crawlers (`public/robots.txt:3`).

**UI Components**

- `src/components/App.js`: the map component.
- `src/components/Layout.js`, `src/components/LayoutEmbed.js`: the desktop layout and the embed layout.
- `src/components/LayoutMobile.js`, `src/components/Drawer.js`: the phone layout with the web map and its touch drawer.
- `src/components/LayoutMobileB.js`, `src/components/LayoutMobileC.js`: the phone layouts without the web map.
- `src/components/LayoutDashboard.js`: the admin layout.
- `src/components/Navbar.js`, `src/components/ChangeThemeButton.js`, `src/components/Link.js`: the top bar, the color mode button, and the shared link.
- `src/components/GoogleAnalytics.js`: the gtag loader.
- `src/components/Timeline.js`, `src/components/ZoomInOutButton.js`: the date range control and the zoom buttons.
- `src/components/Share.js`, `src/components/LikeButton.js`, `src/components/TreeInfoDialog.js`: the share dialog, the Facebook like box, and the tree details dialog.
- `src/components/FeaturedTreesSlider/`, `src/components/FeaturedPlantersSlider/`, `src/components/LeaderBoard.js`, `src/components/TagChips.js`: the sliders, the country leaderboard, and the continent chips.
- `src/components/common/`: cards, tags, crumbs, the date filter form, the error boundary, the load-error panel, and `SectionUnavailable`.
- `src/components/dashboard/`, `src/components/GlobalMapLayout.js`: the editors for the dashboard settings.
- `src/components/playground/`: the editors of the theme playground.
- `src/DesignSandbox/`: the theme reference sheet (see Key Concepts).
- `src/style.css`, `public/images/bg.webp`: the global stylesheet and the hero image of the home page.

**State, Context and Hooks**

- `src/mapContext.js`: the map context.
- `src/context/themeContext.js`: the MUI themes and the color mode.
- `src/context/configContext.js`: the navbar settings and `defaultConfig`.
- `src/context/dashboardContext.js`: the dashboard settings.
- `src/context/playgroundContext.js`: the theme draft of the playground.
- `src/context/DrawerContext.js`: the title data of the drawer.
- `src/hooks/globalHooks/`: `useEmbed`, `useFullscreen`, `useLocalStorage`, `useMobile`, and `useClipboard`. `useLocalStorage` puts the prefix `greenstand-web-map-client-` on each key (`src/hooks/globalHooks/useLocalStorage.js:3`).
- `src/hooks/contextHooks/`, `src/hooks/cwmHooks/`, `src/hooks/usePageLoading.js`, `src/hooks/useDisclosure.js`: small context readers and state hooks.

**Models and Data Access**

- `src/models/api.js`, `src/models/apiPaths.js`: the calls and the URLs of the query API.
- `src/models/utils.js`: `requestAPI`, `wrapper`, and the helpers for dates, names, fonts, the base path, and numbers.
- `src/models/pathResolver.js`: the route after a tree click, the URL after a map move, and the page context.
- `src/models/mapView.js`: `gotoInitialView`.
- `src/models/runtimeEnv.js`: the four runtime settings and `getEnv`.
- `src/models/adminPages.js`: the admin switch.
- `src/models/logLevel.js`: the default log level.
- `src/models/oidcConfig.js`: the OIDC settings.
- `src/models/config.reducer.js`: the actions on the dashboard settings.
- `src/models/makeStyles.js`, `src/models/themePlaygroundOptions.js`: the style helpers and the playground options.
- `src/models/MapModel.js`, `src/models/entity.js`, `src/models/mapConfig.js`, `src/models/tools.js`: code that no page reaches (see Key Concepts).

**API Contract and Sample Data**

- `doc/web-map-api.yaml`: the API draft. Its `/mock/` paths return the files in `doc/examples/` when `npm run mock-server` runs.
- `doc/web-map-router.yaml`: the page routes in OpenAPI form.
- `doc/examples/`: sample records for trees, growers, organizations, countries, species, tokens, transactions, and wallets.

**Tests and Mocks**

- `src/**/*.cy.js`: Cypress component tests next to their components.
- `cypress/tests/integration/`: page specs with the nock routes of `cypress/tests/integration/nockRoutes.js`.
- `cypress/tests/e2e/`: the e2e specs. `cypress/tests/e2e/case1.cy.js` visits `http://dev.treetracker.org`.
- `cypress/tests/units/admin/theme.cy.js`: a mount test of the playground page.
- `src/**/*.test.js`, `src/models/api.spec.js`, `scripts/*.test.js`: the Jest tests.
- `cypress/fixtures/`: tile, API, and font fixtures.
- `src/mocks/`, `public/mockServiceWorker.js`: the msw handlers and the generated worker.
- `cypress.config.js`, `cypress/plugins/`, `cypress/support/`, `jest.config.js`, `.jest/`: the test setup.

**Build and Tooling Configuration**

- `package.json`: the scripts, the dependencies, and the Node range.
- `next.config.js`: the image domains, the rewrites, the redirects, `basePath`, and the image loaders.
- `jsconfig.json`, `tsconfig.typecheck.json`, `types/assets.d.ts`: the import root `src` and the type check of the JavaScript code.
- `.env.development`, `.env.production`, `.env.test`: the build values for `next dev`, `next build`, and Jest.
- `eslint-suppressions.json`, `tsc-suppressions.json`: the two baselines.
- `.prettierrc.json`, `.prettierignore`, `.eslintignore`, `.npmrc`: the format, lint, and npm settings.
- `.vs/`: Visual Studio state files. They are not source.

**CI/CD and Repository Automation**

- `.github/workflows/pull-request-ci.yml`: the workflow "CI checks".
- `.github/workflows/baseline-guard.yml`: the workflow "Baseline guard".
- `.github/workflows/pr-pre-check.yml`, `scripts/pr-pre-check.js`: the workflow "PR pre-check" and its script.
- `.github/workflows/dev-build-release.yaml`: the release, the images, and the dev deploy on a push.
- `.github/workflows/deploy.yaml`: the manual deploy of a released version.
- `.github/workflows/deploy-main-channel-to-dev.yaml`, `.github/workflows/deploy-main-channel-to-test.yaml`, `.github/workflows/deploy-main-channel-to-prod.yaml`: three manual deploys of `deployment/` (see Complexity Hotspots).
- `scripts/baseline.js`: the baseline check.
- `.husky/`, `.lintstagedrc.js`, `scripts/codeshift.js`, `commitlint.config.js`: the commit hooks. `scripts/codeshift.js` rewrites relative imports into the form that starts at `src`.
- `.releaserc.json`: the release branches and the prerelease channels.
- `CODEOWNERS`: one rule for all paths.

**Deployment Infrastructure**

- `Dockerfile`, `Dockerfile-dev`, `Dockerfile-test`: the image builds with `npm ci`, `npm run build`, and `npm run start`. `Dockerfile-dev` and `Dockerfile-test` first copy `.env.development` or `.env.test` over `.env.production` (`Dockerfile-dev:8`, `Dockerfile-test:8`).
- `deployment/`, `deployment-alpha/`, `deployment-next/`: the Kustomize trees that the workflows use (see Guided Tour step 15). The `prod` overlay of `deployment/` sets the host `map.treetracker.org` (`deployment/overlays/prod/mapping.yaml:7`).
- `deployment-beta/`, `deployment-main/`: no workflow uses them (`git grep -n "deployment-beta\|deployment-main" -- .github`, 0 hits).

**Documentation and Community**

- `README.md`: the setup, the test rules, the component rules, the mocks, and the release rules.
- `CONTRIBUTING.md`: the checks of a PR and the baseline.
- `SECURITY.md`: the private report channel.
- `CHANGELOG.md`: the release notes up to 2.10.13.
- `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`: the issue and PR templates.
- `.github/FUNDING.yml`: the Sponsor button.

## Complexity Hotspots

The graph rates 31 file-level nodes as complex. The line counts come from `wc -l`.

- **Profile pages**\
  Files: `src/pages/tokens/[tokenid].js` (790 lines), `src/pages/v2/captures/[captureid].js` (782), `src/pages/trees/[treeid].js` (780), `src/pages/planters/[planterid].js` (589), `src/pages/organizations/[organizationid].js` (573), `src/pages/wallets/[walletid].js` (461), `src/pages/top.js` (345)\
  Why: each file holds its data loader, its map logic, and its full UI.\
  Note: the capture page always calls `getStakeHolderById` (`src/pages/v2/captures/[captureid].js:746`). The stakeholder URL uses `NEXT_PUBLIC_API_V2` (`src/models/apiPaths.js:4`, `src/models/apiPaths.js:14`). No `.env.*` file, Dockerfile, or Kustomize file sets it (`git grep`, 0 hits). So with the files of the repo, the stakeholder URL has no host.\
  Note: the capture page links its cards to `/stakeholder/stakeholders/<id>` and `/grower-accounts/<id>` (`src/pages/v2/captures/[captureid].js:595`, `src/pages/v2/captures/[captureid].js:613`). The site has no page for these routes (`git ls-files src/pages`).
- **App shell and map component**\
  Files: `src/pages/_app.js` (260), `src/components/App.js` (285)\
  Why: the app shell holds the providers, the layout choice, the error logs, and the fetch of the navbar settings. The map component mounts the web map, routes the clicks, and keeps the URL in sync.
- **Admin pages and editors**\
  Files: `src/pages/admin/theme.js` (532), `src/pages/admin/index.js` (342), `src/components/playground/TypographyInput.js` (290), `src/components/GlobalMapLayout.js` (226)\
  Why: both admin pages call `useKeycloak` of `@react-keycloak/ssr` (`src/pages/admin/theme.js:37`, `src/pages/admin/index.js:18`). Its provider stays in a comment (see Key Concepts).\
  Both pages hold an inlined `jwt-decode` bundle (`src/pages/admin/theme.js:294` to line 315, `src/pages/admin/index.js:184` to line 201). Both load a Keycloak script from a fixed dev-k8s host (`src/pages/admin/theme.js:364`, `src/pages/admin/index.js:220`).
- **Theme**\
  File: `src/context/themeContext.js` (472)\
  Why: it builds the light and dark themes, applies a stored custom theme, loads a server theme, and listens for preview events (`src/context/themeContext.js:343` to line 424).
- **Shared helpers**\
  File: `src/models/utils.js` (363)\
  Why: the graph lists 22 functions in it, the most for a file under `src/` (`knowledge-graph.json`). Seven page files call `wrapper` or `requestAPI` (`git grep -l "wrapper(\|requestAPI(" -- src/pages`, without a comment in the token page).
- **Layout and touch UI**\
  Files: `src/components/TreeInfoDialog.js` (380), `src/components/Drawer.js` (321), `src/components/LayoutEmbed.js` (310), `src/components/Timeline.js` (240)\
  Why: `src/components/Drawer.js` handles the touch events by hand (`src/components/Drawer.js:163` to line 169). It computes the swipe speed from the touch moves (`src/components/Drawer.js:54`). `src/components/LayoutEmbed.js` turns off two blocks with `false &&` (`src/components/LayoutEmbed.js:162`, `src/components/LayoutEmbed.js:176`).
- **Widgets**\
  Files: `src/components/LeaderBoard.js` (277), `src/components/Share.js` (251)\
  Why: each file mixes UI with local logic.
- **Complex code that no page reaches**\
  Files: `src/models/MapModel.js` (261), `src/components/ShareDeprecated.js` (242)\
  Why: see Key Concepts. Read them only if you plan to delete or revive them.
- **CI scripts**\
  Files: `scripts/pr-pre-check.js` (1353), `scripts/baseline.js` (772), `scripts/pr-pre-check.test.js` (1739), `scripts/baseline.test.js` (833)\
  Why: the graph lists 43 functions in `scripts/pr-pre-check.js` and 39 in `scripts/baseline.js` (`knowledge-graph.json`).
- **CI workflows**\
  Files: `.github/workflows/pr-pre-check.yml` (401), `.github/workflows/pull-request-ci.yml` (260)\
  Why: the CI logic lives in long shell steps (`.github/workflows/pr-pre-check.yml:82` to line 331, `.github/workflows/pull-request-ci.yml:235` to line 260).\
  Note: `.github/workflows/pr-pre-check.yml` lists rules for each change of the file (`.github/workflows/pr-pre-check.yml:11` to line 19).
- **Release workflow**\
  File: `.github/workflows/dev-build-release.yaml` (160)\
  Why: the release logic lives in shell steps and an inline Node script (`.github/workflows/dev-build-release.yaml:40`, `.github/workflows/dev-build-release.yaml:57` to line 61).\
  Note: the step "Quit if version is not changed" runs `exit 0` (`.github/workflows/dev-build-release.yaml:44` to line 46). `exit 0` ends only that step. So the job goes on to semantic-release and `npm run build`.
- **Version deploy workflow**\
  File: `.github/workflows/deploy.yaml` (115)\
  Why: inline Node scripts pick the channel, the secrets, and the overlay (`.github/workflows/deploy.yaml:59` to line 111).\
  Note: the workflow sets the image `greenstand/<repo>:<version>` for each input `env` (`.github/workflows/deploy.yaml:84`). The release builds that image from `Dockerfile` (`.github/workflows/dev-build-release.yaml:88` to line 89).\
  That image has the build values of `.env.production` (`Dockerfile:7` to line 8). So a `dev` or `test` deploy of `.github/workflows/deploy.yaml` also has them. The runtime settings come from the Kustomize files.
- **Main-channel deploy workflows**\
  Files: `.github/workflows/deploy-main-channel-to-dev.yaml` (141), `.github/workflows/deploy-main-channel-to-test.yaml` (105), `.github/workflows/deploy-main-channel-to-prod.yaml` (84)\
  Why: the `if:` block of each deploy job is always true.\
  Note: the three workflows start only by hand (`workflow_dispatch`, `.github/workflows/deploy-main-channel-to-prod.yaml:3` to line 4).\
  Each deploy job has an `if: |` block that mixes plain text with a `${{ }}` part (`.github/workflows/deploy-main-channel-to-prod.yaml:21` to line 24, `.github/workflows/deploy-main-channel-to-test.yaml:21` to line 24, `.github/workflows/deploy-main-channel-to-dev.yaml:90` to line 93).\
  GitHub then reads the block as a string. A non-empty string is true. So the `skip-ci`, `push`, and repository tests do not stop the job. The job runs on each manual start.\
  The run list of the prod workflow shows manual runs that went through the step "Update kubernetes resources" ([run list](https://github.com/Greenstand/treetracker-web-map-client/actions/workflows/deploy-main-channel-to-prod.yaml)).\
  The prod job sets the image tag in `deployment/base` and applies `deployment/overlays/prod`. It builds no image (`.github/workflows/deploy-main-channel-to-prod.yaml:46` to line 57).\
  The test job builds the `-test` image from `Dockerfile-test` and applies `deployment/overlays/test` (`.github/workflows/deploy-main-channel-to-test.yaml:55` to line 61, `.github/workflows/deploy-main-channel-to-test.yaml:77` to line 78).\
  The release job of the dev workflow builds the `-dev` image (`.github/workflows/deploy-main-channel-to-dev.yaml:71` to line 77). Its deploy job applies `deployment/overlays/development` (`.github/workflows/deploy-main-channel-to-dev.yaml:113` to line 114).
- **Large reference or generated files**\
  Files: `CHANGELOG.md` (4643), `doc/web-map-api.yaml` (1105), `README.md` (470), `public/mockServiceWorker.js` (338)\
  Why: the worker file says "Please do NOT modify this file" (`public/mockServiceWorker.js:7`). semantic-release no longer writes `CHANGELOG.md`, because `.releaserc.json` has no changelog plugin (`.releaserc.json:29` to line 34).
- **Stale docs and config**\
  The three Dockerfiles use `node:16-alpine` (`Dockerfile:1`, `Dockerfile-dev:1`, `Dockerfile-test:1`). The README asks for Node 20 or later (see Project Overview).\
  The Dockerfiles run `npm ci` before `COPY . ./`, so `.npmrc` and its engine gate are not in the image yet (`Dockerfile:4` to line 7).\
  `README.md:117` names `npm run cypress:open`. `README.md:237` names `npm run cy:nock`. `README.md:144` and `README.md:299` name `npm run cyu`. `package.json` has none of these scripts (`package.json:5` to line 30).\
  The script `cy:nockless` also calls the missing script `cypress:open` (`package.json:12`).\
  `README.md:316` names the file `.prettierrc`. The repo has `.prettierrc.json` (`git ls-files .prettierrc.json`).\
  The script `eject` runs `react-scripts` (`package.json:18`). `react-scripts` is not a dependency (`package.json:43` to line 133).\
  `jest.config.js` maps style and image imports to files in `__mocks__/` (`jest.config.js:14`, `jest.config.js:18`). The repo has no `__mocks__` folder (`git ls-files __mocks__`, 0 files).\
  The three `.env.*` files set `NEXT_PUBLIC_API_NEW` (`.env.development:6`, `.env.production:6`, `.env.test:4`). No code reads it (`git grep -n NEXT_PUBLIC_API_NEW -- src cypress`, 0 hits).\
  `.env.test` sets `NEXT_PUBLIC_BASE` and `NEXT_PUBLIC_SERVER_CONFIG_DISABLED` two times (`.env.test:5` to line 7, `.env.test:10`).\
  `.env.production` sets `NEXT_PUBLIC_COUNTRY_LEADER_BOARD_DISABLED=true` (`.env.production:8`). The top page then skips the leaderboard requests (`src/pages/top.js:83`, `src/pages/top.js:298`).\
  The five `prod` overlays set the flag to `'false'` (`deployment/overlays/prod/deployment.yaml:25` to line 26). The flag is not a runtime setting, so the overlays do not change it (see Key Concepts).\
  `jsconfig.json` maps `@/*` to `src/*` (`jsconfig.json:4` to line 6). No code uses that alias (`git grep -n "from '@/" -- src`, 0 hits).\
  `scripts/baseline.js:1` points to a GLOSSARY. The repo has no glossary file (`git ls-files | grep -i glossary`, 0 hits).\
  The release workflow names a step "Use Node.js 18.x", but the step sets Node 20 (`.github/workflows/dev-build-release.yaml:35` to line 38).

## Business Domains

`domain-graph.json` has 5 domains, 23 flows, 141 steps, and 7 cross-domain links. The bold names are the flow labels in the graph.

**Map Exploration**: this domain covers the app shell and the web map. The layouts mount the web map, and the web map writes its bounds into the URL.

- **Open the Web Map** (entry: a request for any page route)\
  The flow covers four steps of the app shell: the log level, the version line, the device type, and the layout (see Key Concepts). The navbar toolbar shows each link of the navbar settings as a button that opens a new tab (`src/components/Navbar.js:134` to line 143).
- **Load Map** (entry: the map component mounts in the browser)\
  Key Concepts describes the map setup. A map error shows as a warning snackbar (`src/components/App.js:76` to line 78, `src/components/App.js:273` to line 281).
- **Open Tree From Map** (entry: a click on a tree marker)\
  Under a grower path or an organization path, the next route keeps that path. Under a wallet path, the next route is the token list of the wallet with `tree_id`.\
  Under a token path, the next route is the token of the tree. Otherwise, the next route is `/trees/<id>` (`src/models/pathResolver.js:4` to line 5, `src/models/pathResolver.js:56` to line 83).\
  Next.js serves `/wallets/<id>/tokens` with the token page under the ID `idfromquery` (`next.config.js:39` to line 42). That page then finds the token from the tree (`src/pages/tokens/[tokenid].js:703` to line 724).
- **Keep Map View in the URL** (entry: the end of a map move)\
  Key Concepts describes the bounds URL. Without bounds, a grower, organization, or wallet page calls `gotoInitialView` (`src/pages/organizations/[organizationid].js:80` to line 86). The wallet page does not zoom out past level 2 (`src/pages/wallets/[walletid].js:93`).
- **Expand Map to Full Screen** (entry: the expand icon on the web map of the desktop layout)\
  The expand icon flips the full-screen choice (see Key Concepts). Without the embed flag, the embed layout shows a shrink icon that flips the choice back (`src/components/LayoutEmbed.js:190` to line 208).

**Entity Profiles**: this domain covers the profile pages. Key Concepts describes their data loading and their failure rules.

- **View Tree Detail** (entry: `GET /trees/<treeid>`)\
  The tree page filters the web map by the grower or the organization of the path. Without such a path, it clears the filter (`src/pages/trees/[treeid].js:129` to line 160).\
  Then it zooms to level 16 when the web map is farther out. It then selects the tree (`src/pages/trees/[treeid].js:113` to line 126, `src/pages/trees/[treeid].js:142`).\
  The badges show Verified or Waiting for verification, and Token issued or Token not issued (`src/pages/trees/[treeid].js:188` to line 203).
- **View Grower or Organization Profile** (entry: `GET /planters/<planterid>` or `GET /organizations/<organizationid>`)\
  Both pages load their linked parts with `getOrgLinks` (see Key Concepts). The grower page filters the web map by the grower ID (`src/pages/planters/[planterid].js:116` to line 138). For the organization page, see Guided Tour step 10.
- **View Wallet Profile** (entry: `GET /wallets/<walletid>`)\
  The page loads the wallet, then its species, tokens, token counts per region, and trees (`src/pages/wallets/[walletid].js:415` to line 443). It filters the web map by the wallet name (`src/pages/wallets/[walletid].js:85` to line 87).
- **View Token** (entry: `GET /tokens/<tokenid>`)\
  The page loads the token, its wallet, its transactions, its tree, and the grower of the tree on each request (`src/pages/tokens/[tokenid].js:725` to line 755).\
  The badge shows Claimed or Unclaimed (`src/pages/tokens/[tokenid].js:154` to line 162). The history starts with the grower, then lists the transactions, oldest first (`src/pages/tokens/[tokenid].js:536` to line 560).
- **View Capture** (entry: `GET /v2/captures/<captureid>`)\
  The page loads the capture, the grower account, the country at the capture point, and the stakeholder (`src/pages/v2/captures/[captureid].js:740` to line 764). Without all four, it shows the load-error panel (`src/pages/v2/captures/[captureid].js:218` to line 226).\
  A third badge shows Tree matched or Waiting for tree match (`src/pages/v2/captures/[captureid].js:208` to line 212). No page of the site links to the capture page (`git grep -n "v2/captures" -- src`). For the stakeholder URL, see Complexity Hotspots.

**Search and Discovery**: this domain covers the keyword search, the date range control, the top page, and the country leaderboard.

- **Search by Keyword** (entry: `GET /search?keyword=<tree id>`)\
  Only `/search` and `/filter` render the search bar `SearchFilter` (`src/pages/search.js:14`, `src/pages/filter.js:23`). The layouts keep it in a comment or in `false &&` blocks (`src/components/LayoutMobile.js:111` to line 124, `src/components/LayoutEmbed.js:162` to line 187).\
  So a visitor opens the search only by URL. `src/pages/search.js` loads `/trees/<keyword>` with no error check and lists one link to the tree page (`src/pages/search.js:7` to line 45).
- **Filter by Date Range** (entry: the clock button on the web map)\
  The date range control accepts no date after today (`src/components/Timeline.js:54`, `src/components/Timeline.js:65`). The date range control rejects a start date after the end date (`src/components/Timeline.js:96` to line 99).\
  Each valid change sets the map filter `timeline` to `<start>_<end>` (`src/components/Timeline.js:111` to line 117). The date range control does not write the date range into the URL (`git grep -n "router\.\|history\." -- src/components/Timeline.js`, 1 hit that reads the path).\
  `src/pages/filter.js` prints the start date two times and a fixed "Found trees: 1,000,000" (`src/pages/filter.js:28` to line 34).
- **Browse Tree Spotlight** (entry: `GET /top`)\
  The page loads the featured trees, growers, organizations, and wallets and the leaderboard in parallel (`src/pages/top.js:294` to line 324). For the map reset, see Key Concepts.\
  The home page button "Let's Find a Tree" links to `/top` (`src/components/Home.js:146` to line 161).
- **Browse Country Leaderboard** (entry: the leaderboard section of `/top`)\
  A continent chip loads the leaderboard of that continent in the browser (`src/pages/top.js:82` to line 92). A click on a country moves the web map to its centroid at zoom level 6 (`src/pages/top.js:94` to line 102).\
  The first three countries get gold, silver, and bronze ribbons (`src/components/LeaderBoard.js:217` to line 219). For the leaderboard flag of `.env.production`, see Complexity Hotspots.

**Sharing and Embedding**: this domain covers the share dialog, the Facebook like box, the embed flag, and the query-string links.

- **Share Page** (entry: the share icon of a tree page)\
  The share URL is the current URL of the page, as it is (`src/pages/trees/[treeid].js:448` to line 451). `src/components/Share.js` offers Twitter, Facebook, email, a link to copy, and an iframe embed code of 560 by 315 px (`src/components/Share.js:67` to line 99).\
  The copy button shows "Copied!" for 1.5 seconds (`src/components/Share.js:200`, `src/hooks/globalHooks/useClipboard.js:8`).
- **Like a Tree on Facebook** (entry: a tree page renders the Facebook like box)\
  The Facebook like box points at the fixed URL `https://map.treetracker.org/trees/<id>` (`src/pages/trees/[treeid].js:438` to line 440). `src/components/LikeButton.js` loads the Facebook SDK (`src/components/LikeButton.js:4` to line 19). The SDK then renders the Facebook like box (`src/components/LikeButton.js:21` to line 27).
- **View Embedded Map** (entry: any page with `?embed=true`)\
  On a desktop, the embed flag selects the embed layout (see Key Concepts). On a phone, the normal layouts stay, and only the navbar hides (see Guided Tour step 5). A tree click posts the tree to the parent window (see Key Concepts).
- **Open a Query-String Link** (entry: `/?treeid=<id>`, `/?userid=<id>`, or `/?wallet=<id>`)\
  Key Concepts names the redirects. Each redirect is permanent (`next.config.js:57`, `next.config.js:69`, `next.config.js:81`).

**Admin and Site Settings**: this domain covers the runtime settings, Google Analytics, the color mode, and the admin pages. No user can sign in (see Key Concepts).

- **Serve Runtime Settings** (entry: `GET /api/runtime-env`)\
  Key Concepts describes the route. The route escapes `<`, U+2028, and U+2029 in the values (`src/pages/api/runtime-env.js:3` to line 9).
- **Track Visits with Google Analytics** (entry: a request for any page route)\
  Key Concepts describes the analytics component and the web vitals.
- **Switch Light and Dark Mode** (entry: the color mode button of the navbar)\
  Key Concepts gives the color mode rule. The navbar shows the dark logo in light mode and the white logo in dark mode (`src/components/Navbar.js:110` to line 115).
- **Open Admin Pages** (entry: `GET /admin`, `GET /admin/global`, or `GET /admin/theme`)\
  Key Concepts describes the admin switch and the admin layout.
- **Configure Global Map** (entry: `GET /admin/global`)\
  The page loads Organization 178, a fixed ID (`src/pages/admin/global.js:147` to line 148). It puts the logo of the organization into the logo URL (`src/pages/admin/global.js:27` to line 29).\
  The Save button of the logo editor has no click handler (`src/components/dashboard/CustomLogo.js:50`). The map tab accepts a latitude from -90 to 90, a longitude from -180 to 180, and a zoom level from 2 to 20 (`src/components/GlobalMapLayout.js:62`, `src/components/GlobalMapLayout.js:76`, `src/components/GlobalMapLayout.js:90`).\
  The page filters the web map by the `map_name` of the organization (`src/pages/admin/global.js:40` to line 42).
