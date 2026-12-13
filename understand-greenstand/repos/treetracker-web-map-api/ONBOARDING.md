# Onboarding Guide: treetracker-web-map-api

_Generated from the Understand-Anything knowledge graph and domain graph. Source commit `22add6a`. The writer checked each claim in the source._

## Project Overview

treetracker-web-map-api is a Node.js service with Express. It gives the web map its data from PostgreSQL with PostGIS (`src/app.js:39` to line 62, `src/models/sqls/SQLCase3.js:129`). It answers the tree points, the clusters, and the zoom targets of one map view. It also answers the details of one tree, the entities, and the nearest map feature to a point. The routes only read the database (`git grep -n -i -E "\b(insert|update|delete)\b" -- src ':!src/cron' ':!*.test.js' ':!*.spec.js'`, 1 hit, an answer header in `src/app.js:28`).

This guide uses these names:

- **The web map** is the Treetracker map app that this service gives its data to. The `description` of `package.json` names it (`package.json:5`).
- **A tree** is a row of the `trees` table. It has the point `estimated_geometric_location`, the `lat` and `lon` values, and the `active` flag (`e2e/seed.sql:88` to line 111). The tree points, the region clusters, the on-the-fly clusters, and the details of one tree use only active trees (`src/models/sqls/SQLCase2.js:136`, `e2e/seed.sql:147`, `src/models/sqls/SQLCase3.js:132`, `src/models/sqls/SQLTree.js:61`). The precomputed clusters come from the `clusters` table, which the cluster job fills (see Business Domains).
- **A tree point** is one active tree on the map: its `id`, `lat`, and `lon` (`src/models/sqls/SQLCase2.js:130` to line 136).
- **A cluster** is a group of trees at a low zoom level, with a centroid and a count. The code has three kinds of cluster:\
  **A region cluster** counts the active trees of one region at one zoom level (`src/models/sqls/SQLCase1.js:107` to line 121).\
  **A precomputed cluster** is a row of the `clusters` table with a count, a zoom level, and a point (`e2e/seed.sql:150` to line 155).\
  **An on-the-fly cluster** is a group that the PostGIS function `ST_ClusterWithin` makes for each request (`src/models/sqls/SQLCase3.js:119` to line 136).\
  **A Kubernetes cluster** is a different thing: the machines that run the service (see Guided Tour step 14).
- **A region** is an area with a multipolygon `geom` and a `centroid` point (`e2e/seed.sql:120` to line 126). The `tree_region` table places a tree in a region at a zoom level (`e2e/seed.sql:128` to line 133). The materialized view `active_tree_region` keeps only the rows of active trees (`e2e/seed.sql:135` to line 148).
- **A zoom level** is the `zoom_level` request value. **A zoom band** is a range of zoom levels that the query planner treats the same way (see Key Concepts).
- **A zoom target** names, for one region at the requested zoom level, its subregion with the most trees two zoom levels deeper (`src/models/sqls/SQLZoomTargetCase1.js:39` to line 76).
- **The map bounds** are the `bounds` request value: 4 numbers, separated by commas, for the visible area (`src/requestChecks.js:55` to line 61).
- **The cluster radius** is the `clusterRadius` request value. The on-the-fly clusters use it as the `ST_ClusterWithin` distance (`src/models/sqls/SQLCase3.js:119` to line 129).
- **The query planner** is the class `Map` of `src/models/Map.js`. It picks the SQL builders of GET /trees (`src/models/Map.js:13` to line 212). **An SQL builder** is a class of `src/models/sqls/` that builds one statement. The layer label of the knowledge graph calls it a "statement builder".
- **A map mode** is the branch of `Map.init` that a request takes. The code comments use this word (`src/models/Map.js:34`, `src/models/Map.js:43`). The map modes are the default, single tree, grower, wallet, flavor, certificate token, organization, and timeline map modes (`src/models/Map.js:32` to line 210).
- **A grower** is the person who plants a tree. The `planter` table holds the growers, and `planter` is the code name of a grower. `trees.planter_id` names the grower of a tree (`e2e/seed.sql:67` to line 75, `src/models/sqls/SQLCase2.js:84`). The `userid` request value of GET /trees is a grower id (`src/models/Map.js:46` to line 48).
- **A wallet** is a row of `wallet.wallet`. The `wallet` request value is its `name` (`src/models/Map.js:79` to line 87). **A token** is a row of `wallet.token`. Its `wallet_id` names the wallet that holds it (`src/models/sqls/SQLCase2.js:117` to line 120).
- **A capture** is the record that the `capture_id` of a token names. The statements match the `capture_id` of a token with the `uuid` of a tree (`src/models/sqls/SQLCase2.js:118`, `src/models/sqls/SQLTree.js:21` to line 24). So a token links to its tree through its capture.
- **A certificate token** is the `token` column of the `certificates` table. A tree names its certificate in `certificate_id` (`src/models/sqls/SQLCase3.js:93` to line 95). A certificate token and a token are two different things. The `token` value of GET /trees is a certificate token. The `token` value of GET /tree is the id of a token (`src/requestChecks.js:123` to line 131, `src/models/sqls/SQLTree.js:77` to line 79).
- **A flavor** is the value of the tree attribute with the key `app_flavor` in the `tree_attributes` table. The `flavor` request value of GET /trees is a flavor (`src/models/sqls/SQLCase3.js:99` to line 104).
- **A timeline** is the `timeline` request value of GET /trees: 2 dates in the form `YYYY-MM-DD_YYYY-MM-DD` (`src/requestChecks.js:64` to line 70).
- **An entity** is a row of the `entity` table: an organization or a person (`src/publicFields.js:10`). **An organization** is the entity that a `map_name` request value names. **A map name** is the `map_name` of an entity (`src/models/sqls/SQLCase2.js:63`).\
  **A child organization** is an organization under another organization in the table `entity_relationship`. The function `getEntityRelationshipChildren` walks these links (`e2e/seed.sql:38` to line 65). **The planting organization** of a tree is the entity in `trees.planting_organization_id` (`src/models/sqls/SQLCase1.js:70` to line 72).
- **A species** is a row of the `tree_species` table (`src/models/sqls/SQLTree.js:54` to line 55).
- **A public field** is a field that an answer can hold. `src/publicFields.js` lists them (see Key Concepts).
- **A Kustomize overlay** is a folder `deployment/overlays/<name>` that builds on `deployment/base`. The overlays are `development`, `test`, and `production` (`deployment/overlays/test/kustomization.yaml:1` to line 2).\
  **The Ambassador `Mapping`** is the Kubernetes object that sends the requests under `/webmap/` to the service (`deployment/base/treetracker-webmap-api-mapping.yml:3` to line 10).\
  **A sealed secret** is a Bitnami `SealedSecret`: the encrypted form of a Kubernetes secret (`deployment/overlays/development/dbconnection-sealed-secret.yaml:1` to line 7).\
  **A semantic-release version** is the version that semantic-release gives a release in `package.json`. The Docker image tag is this version (`.github/workflows/treetracker-api-build-deploy-dev.yml:55` to line 82).\
  **A git tag** is the `git-tag` input of a manual deploy workflow (`.github/workflows/treetracker-webmap-server-deploy-prod.yml:5` to line 10).

Facts:

- **Package**\
  Name and version: `treetracker-web` 1.17.2, private, license `AGPL` (`package.json:2` to line 4, `package.json:37`). `package.json` has no `main` field. The Docker image starts `src/server.js` (`Dockerfile:8`).\
  Newest version tag: `v1.17.2` (`git tag --sort=-v:refname | head -n 1`).
- **Languages and frameworks**\
  Languages of the graph: Dockerfile, JavaScript, JSON, Markdown, shell, SQL, and YAML. Frameworks of the graph: Express, Jest, Docker, and GitHub Actions (the knowledge graph, `project`).\
  API: Express `^4.16.2`, body-parser `^1.18.2`, express-lru `^1.0.0` for the answer cache, and `@sentry/node` `^5.4.3` (`package.json:27` to line 28, `package.json:31` to line 32)\
  Data: `pg` `^7.4.0` (node-postgres) over PostgreSQL with PostGIS (`package.json:35`)\
  Other runtime packages: dotenv, loglevel, and chai. `src/api/nearest.js` checks its request values with chai. `package.json` also lists `morgan` (`package.json:29` to line 30, `package.json:33` to line 34, `src/api/nearest.js:7`). Complexity Hotspots describes `morgan`.\
  Tests and lint: Jest `^26.0.1`, supertest `^4.0.2`, and ESLint `^7.11.0` (`package.json:39`, `package.json:42` to line 43)\
  Release: GitHub Actions, semantic-release, Docker images, and Kustomize. A push to `master` applies `deployment/overlays/development` on DigitalOcean Kubernetes (`.github/workflows/treetracker-api-build-deploy-dev.yml:3` to line 6, `.github/workflows/treetracker-api-build-deploy-dev.yml:106` to line 113)
- **Quick start**\
  Install: `npm ci` (`CONTRIBUTING.md:46` to line 50). The service needs a PostgreSQL database with PostGIS. `.env.example` holds only `DATABASE_URL` (`.env.example:1`).\
  Settings: `src/server.js` loads `.env` with dotenv (`src/server.js:1`).\
  Run: `npm run dev` starts `src/server.js` with nodemon, `NODE_PORT=3001`, and `NODE_ENV=dev` (`package.json:23`). Without `NODE_PORT`, the port is 3000 (`src/server.js:3`).\
  Checks: `npm run lint` runs ESLint. `npm run test:ci` runs the unit tests one time. `npm test` runs Jest in watch mode (`package.json:16`, `package.json:20` to line 21).\
  End-to-end tests: `docker build --tag web-map-api:ci .`, then `bash e2e/run.sh web-map-api:ci` (`CONTRIBUTING.md:22` to line 27).
- **Graph size**\
  Files: 67 (the knowledge graph). The graph leaves out 5 of the 72 tracked files: `.eslintrc.json`, `.gitignore`, `LICENSE`, `package-lock.json`, and `src/cron/.gitignore` (`git ls-files | wc -l`).\
  Nodes and edges: 208 and 438 (110 function nodes, 14 class nodes, 13 table nodes, 5 endpoint nodes)\
  File-level nodes: 84. These are the nodes of the 67 files, the 12 table nodes of the seed tables, and the 5 endpoint nodes. The graph gives the node of `e2e/seed.sql` the type `table`.\
  Their complexity: 3 complex, 29 moderate, 52 simple\
  Layers: 9. Tour: 15 steps.\
  Domains: 5 domains, 16 flows, 85 steps (the domain graph)\
  Tests: the 28 `tested_by` edges point to 12 test files. These are the 11 Jest files in `src/` and `e2e/routes.e2e.js` (`git ls-files '*.test.js' '*.spec.js' '*.e2e.js'`).

How the parts fit:

- The service has 5 routes: GET /trees, GET /tree, GET /entities, GET /entities/:id, and GET /nearest (see Guided Tour steps 3 and 11).
- For GET /trees, the query planner picks the SQL builders by map mode and zoom level (see Key Concepts).
- The models `Map` and `Tree` and the entity and nearest routers read PostgreSQL through `pg` with `DATABASE_URL` (`src/models/Map.js:15`, `src/models/Tree.js:6`, `src/api/entity.js:13`, `src/api/nearest.js:9`).
- The cluster job in `src/cron` refreshes the region clusters and the precomputed clusters (see Business Domains, Refresh Map Clusters).
- GitHub Actions workflows check, release, and deploy the service (see Guided Tour step 15 and Business Domains, Deliver the Map API).

## Architecture Layers

The counts are file-level nodes (see Graph size). The bold names are the layer labels in the graph.

- **Express App and Routes** (9)\
  This layer holds the process start, the Express app, the entity and nearest routers, and the 5 endpoint nodes.\
  Key files: `src/server.js`, `src/app.js`, `src/api/entity.js`, `src/api/nearest.js`
- **Request Checks and Route Helpers** (4)\
  This layer holds the checks of the request values, the error class, the route helpers, and the lists of public fields.\
  Key files: `src/requestChecks.js`, `src/HttpError.js`, `src/routeUtils.js`, `src/publicFields.js`
- **Models and Statement Builders** (13)\
  This layer holds the query planner, its 9 SQL builders, and the helper class `SqlValues`. It also holds the model `Tree` and its SQL builder `SQLTree` for GET /tree.\
  Key files: `src/models/Map.js`, `src/models/sqls/SQLCase1.js`, `src/models/sqls/SQLCase2.js`, `src/models/sqls/SQLCase3.js`, `src/models/sqls/SQLCase4.js`, `src/models/sqls/SQLZoomTargetCase1.js`, `src/models/Tree.js`, `src/models/sqls/SQLTree.js`
- **Cluster Cron Job** (6)\
  This layer holds the cluster job, its own npm manifest, two shell wrappers, and the two files of `src/config`: the sample settings file and `.gitkeep`.\
  Key files: `src/cron/assign-new-trees-to-clusters.js`, `src/cron/assign-new-trees-to-clusters.sh`, `src/cron/package.json`, `src/config/config.example.js`
- **Seed Database Tables** (13)\
  This layer holds the node of `e2e/seed.sql` and the 12 table nodes of its tables.\
  Key files: `e2e/seed.sql`
- **Unit and End-to-End Tests** (13)\
  This layer holds the 11 Jest files next to the source, the end-to-end suite, and its driver.\
  Key files: `src/models/Map.spec.js`, `src/models/bindings.test.js`, `src/routeChecks.test.js`, `src/tree.test.js`, `e2e/run.sh`, `e2e/routes.e2e.js`
- **Project Setup and Documentation** (5)\
  This layer holds `package.json`, `.env.example`, the README, the contributor guide, and the changelog.\
  Key files: `package.json`, `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`
- **Container and Kubernetes Deployment** (14)\
  This layer holds the `Dockerfile`, `.dockerignore`, the Kustomize base, and the Kustomize overlays `development`, `test`, and `production`.\
  Key files: `Dockerfile`, `deployment/base/kustomization.yaml`, `deployment/base/treetracker-webmap-api-deployment.yml`, `deployment/base/treetracker-webmap-api-service.yml`, `deployment/base/treetracker-webmap-api-mapping.yml`
- **CI/CD Workflows and Release** (7)\
  This layer holds the six GitHub Actions workflows and `.releaserc`.\
  Key files: `.github/workflows/pull-request-ci.yml`, `.github/workflows/treetracker-api-build-deploy-dev.yml`, `.github/workflows/treetracker-webmap-server-deploy-prod.yml`, `.releaserc`

## Key Concepts

- **The query planner picks the SQL builders of each map request.**\
  `src/app.js` runs the query planner `Map` for GET /trees. It calls `init`, `getPoints`, and `getZoomTargets` (`src/app.js:41` to line 46).\
  `init` uses only the first value present, in this order: `treeid`, `tree_name`, `userid`, `wallet`, `flavor`, `token`, `map_name`, `timeline`. It ignores the other map mode values (`src/models/Map.js:32` to line 190).\
  Each map mode except the single tree map mode picks its SQL builders by zoom band (`src/models/Map.js:32` to line 40). Business Domains gives these zoom bands.\
  Zoom targets come only at zoom level 9 or less. Only the default, grower, flavor, certificate token, and organization map modes add them (`src/models/Map.js:69` to line 73, `src/models/Map.js:122` to line 126, `src/models/Map.js:142` to line 146, `src/models/Map.js:167` to line 172, `src/models/Map.js:205` to line 209).
- **Four SQL builders make the four kinds of map row.**\
  `SQLCase1` makes the region clusters from `active_tree_region` at the requested zoom level (`src/models/sqls/SQLCase1.js:107` to line 125).\
  `SQLCase2` makes the tree points from the active rows of `trees` (`src/models/sqls/SQLCase2.js:127` to line 149).\
  `SQLCase3` makes the on-the-fly clusters at the cluster radius (`src/models/sqls/SQLCase3.js:119` to line 140).\
  `SQLCase4` makes the precomputed clusters. It reads only the rows of zoom level 14 in `clusters` (`src/models/sqls/SQLCase4.js:23` to line 37).\
  The timeline map mode uses three subclasses of `SQLCase1`, `SQLCase2`, and `SQLCase3` (see Guided Tour step 9). In the other map modes, the zoom targets come from `SQLZoomTargetCase1V2` (see Guided Tour step 7).\
  Each statement starts with a comment tag, for example `/* sql case1 */` or `/* case4 */`. The unit tests match these tags (`src/models/sqls/SQLCase1.js:111`, `src/models/sqls/SQLCase4.js:27`, `src/models/Map.spec.js:18` to line 35).
- **The map bounds limit the rows of a statement.**\
  The map bounds limit a statement to the rows inside the envelope `ST_MakeEnvelope` of the 4 numbers, with SRID 4326 (`src/models/sqls/SQLCase1.js:95` to line 101, `src/models/sqls/SQLCase2.js:96` to line 102).\
  The region clusters and the zoom targets test the region centroid. The tree points and the on-the-fly clusters test the tree point. The precomputed clusters test their `location` (`src/models/sqls/SQLCase1.js:98`, `src/models/sqls/SQLZoomTargetCase1.js:34`, `src/models/sqls/SQLCase3.js:114`, `src/models/sqls/SQLCase4.js:18`).
- **GET /trees and GET /tree check their request values.**\
  `src/requestChecks.js` gives each value a type: id, zoom level, cluster radius, map bounds, timeline, uuid, or text (`src/requestChecks.js:109` to line 132).\
  The `token` of GET /tree must be a uuid (`src/requestChecks.js:130`).
- **One error handler builds most error answers.**\
  `handlerWrapper` passes a rejected promise of a route handler to `next()` (`src/routeUtils.js:22` to line 29).\
  `errorHandler` answers an `HttpError` with its code and a `{code, message}` body. Any other error gives HTTP 500 with the message `Unknown error` (`src/routeUtils.js:33` to line 48).\
  It uses `res.json()`, because the cache of GET /trees replaces `send()` (`src/routeUtils.js:31` to line 32).\
  GET /tree and GET /nearest catch their own errors (see Business Domains).\
  `HttpError` sets its rollback flag to `toRollback || true`, so the flag is always true. No code calls `shouldRollback()` (`src/HttpError.js:14`, `git grep -n shouldRollback`, 1 hit, the definition).
- **The tree and entity answers hold the public fields.**\
  `ENTITY_FIELDS` lists 6 columns of the `entity` table. `TREE_COLUMNS` lists 17 columns of the `trees` table (`src/publicFields.js:11` to line 32).\
  `TREE_FIELDS` adds 6 joined fields: `species_name`, `first_name`, `last_name`, `user_image_url`, `token_uuid`, and `wallet` (`src/publicFields.js:36` to line 44).\
  `publicEntity` and `publicTree` copy the keys of these lists into an answer. `publicTree` keeps the first letter of the family name of the grower (`src/publicFields.js:65` to line 88).\
  `SQLTree` selects `TREE_COLUMNS`, the other 5 joined fields, and the first letter of the family name (`src/models/sqls/SQLTree.js:6` to line 14).\
  So a new column of a table stays out of an answer until a developer adds it to `src/publicFields.js` (`src/publicFields.js:4` to line 7).
- **A cache keeps the answers of GET /trees.**\
  `src/app.js` puts express-lru only on GET /trees. It keeps at most 1000 answers, with a `ttl` of `60000 * 240` milliseconds, 4 hours (`src/app.js:13` to line 20, `src/app.js:39`).\
  The cache skips each request with map bounds (`src/app.js:16` to line 19).
- **The app mounts its parts in a fixed order.**\
  `src/app.js` mounts the Sentry request handler and the two body parsers (`src/app.js:21` to line 23).\
  Then it mounts GET /trees, the Sentry error handler, `/entities`, `/nearest`, GET /tree, and `errorHandler`, in this order (`src/app.js:39` to line 113).\
  `src/app.js` calls `Sentry.init` with `dsn: null` (`src/app.js:12`). The version route at `src/app.js:107` to line 110 is in a comment, so it does not run.
- **The settings come from environment variables.**\
  The code reads `DATABASE_URL`, `NODE_PORT`, and `NODE_ENV` (`git grep -n "process.env" -- src ':!*.test.js'`). The cluster job reads a settings file instead (see Business Domains, Refresh Map Clusters).\
  The base deployment manifest sets only `DATABASE_URL`, from the key `database` of the secret `dbconnection` (`deployment/base/treetracker-webmap-api-deployment.yml:30` to line 35).\
  So the pods listen on port 3000 and run without `NODE_ENV` (`git grep -n "NODE_ENV\|NODE_PORT" -- deployment .github Dockerfile`, 0 hits).
- **The repo has no schema migrations.**\
  Only `e2e/seed.sql` creates tables, for the end-to-end tests (`git grep -n -i "create table"`, 12 hits, all in `e2e/seed.sql`).\
  The seed creates the tables and the columns that the statements read, with the column types of production. It also holds the definition of the view `active_tree_region` and a copy of the function `getEntityRelationshipChildren` (`e2e/seed.sql:1` to line 4, `e2e/seed.sql:45` to line 65, `e2e/seed.sql:135` to line 148).

## Guided Tour

The tour has 15 steps. The bold names are the tour titles in the graph.

1. **Project Overview**\
   Files: `README.md`\
   What to see: the README gives the setup steps, an optional local database, and the test commands (`README.md:15` to line 122). For its stale points, see Complexity Hotspots.
2. **Start File and Settings**\
   Files: `src/server.js`, `.env.example`, `package.json`\
   What to see: `src/server.js` loads `.env`, imports the app, and listens (`src/server.js:1` to line 7).\
   The main scripts are `lint`, `test`, `test:ci`, `test:e2e`, `dev`, and `update-db`. The scripts `eslint`, `eslint:fix`, and `lint:fix` also exist (`package.json:15` to line 25).\
   `lint:fix` calls a script `prettier:fix`, which `package.json` does not define (`package.json:17`). `update-db` starts the cluster job (see step 12).
3. **The Express App**\
   Files: `src/app.js`, and the endpoint nodes `GET /trees` and `GET /tree`\
   What to see: Key Concepts gives the mount order. The answer of GET /trees is `{data, zoomTargets}` with HTTP 200 (`src/app.js:44` to line 48).\
   `getZoomTargets` returns `undefined` when the map mode adds no zoom target builder (`src/models/Map.js:237` to line 248). Then the JSON answer has no `zoomTargets` key. For GET /tree, see Business Domains.
4. **Request Checks and Errors**\
   Files: `src/requestChecks.js`, `src/HttpError.js`, `src/routeUtils.js`\
   What to see: a route throws an `HttpError` with a status code. The one `errorHandler` at the end of `src/app.js` shapes each such error answer (`src/app.js:113`). Key Concepts describes the checks and the error handler.
5. **Seed Database Tables**\
   Files: `e2e/seed.sql`, and the table nodes `trees`, `tree_region`, `clusters`, and `entity_relationship`\
   What to see: `trees` holds the links to the grower, the species, the certificate, the planting organization, and the token (`e2e/seed.sql:88` to line 111).\
   `active_tree_region` joins `tree_region` to `trees` and `region` and keeps only the active trees (`e2e/seed.sql:135` to line 148). The seed refreshes the view after it fills `tree_region` (`e2e/seed.sql:306`).
6. **The Map Query Planner**\
   Files: `src/models/Map.js`, `src/models/sqls/SqlValues.js`\
   What to see: Key Concepts describes `init`. The grower and wallet map modes run a count before they pick a SQL builder (see Business Domains).\
   Eight SQL builder files require the helper class `SqlValues` (`git grep -n 'require("./SqlValues")'`, 8 files).
7. **Region Clusters and Zoom Targets**\
   Files: `src/models/sqls/SQLCase1.js`, `src/models/sqls/SQLZoomTargetCase1.js`, `src/models/sqls/SQLZoomTargetCase1V2.js`\
   What to see: `SQLCase1` adds a join to `trees` for a grower filter. It adds joins to `wallet.token` and `wallet.wallet` for a wallet filter (`src/models/sqls/SQLCase1.js:22` to line 32).\
   The zoom target statement groups `active_tree_region` at the zoom level and at the zoom level plus 2. It keeps the subregion with the most trees whose centroid lies in the region (`src/models/sqls/SQLZoomTargetCase1.js:39` to line 76).\
   The query planner uses only the subclass `SQLZoomTargetCase1V2`, which adds the organization filter (`src/models/Map.js:10`, `src/models/sqls/SQLZoomTargetCase1V2.js:13` to line 50).
8. **Tree Points and Other Clusters**\
   Files: `src/models/sqls/SQLCase2.js`, `src/models/sqls/SQLCase3.js`, `src/models/sqls/SQLCase4.js`\
   What to see: `SQLCase2` filters the active trees by tree id, tree name, grower, wallet, organization, flavor, certificate token, and map bounds (`src/models/sqls/SQLCase2.js:45` to line 125).\
   `SQLCase3` has the same filters, except tree id and tree name (`src/models/sqls/SQLCase3.js:43` to line 117).\
   The file comment of `SQLCase3` says that the statement is slow on a large data set (`src/models/sqls/SQLCase3.js:2`).\
   `SQLCase2.addTreesFilter` only throws an error, and no code calls it (`src/models/sqls/SQLCase2.js:21` to line 23, `git grep -n addTreesFilter`, 1 hit).
9. **Timeline Builders**\
   Files: `src/models/sqls/SQLCase1Timeline.js`, `src/models/sqls/SQLCase2Timeline.js`, `src/models/sqls/SQLCase3Timeline.js`\
   What to see: each timeline builder extends one base SQL builder. It drops the joins and the other filters of the base SQL builder, keeps the map bounds, and filters by `trees.time_created` (`src/models/sqls/SQLCase2Timeline.js:13` to line 39, `src/models/sqls/SQLCase3Timeline.js:23` to line 44, `src/models/Map.js:176` to line 187).\
   `SQLCase1Timeline` keeps only a join to `trees` (`src/models/sqls/SQLCase1Timeline.js:21` to line 40).\
   `SQLCase1Timeline` and `SQLCase3Timeline` each have their own copy of the timeline check. `SQLCase2Timeline` uses the check of `SQLCase1Timeline` (`src/models/sqls/SQLCase1Timeline.js:10` to line 14, `src/models/sqls/SQLCase3Timeline.js:11` to line 15, `src/models/sqls/SQLCase2Timeline.js:8` to line 11).
10. **One Tree and Its Fields**\
   Files: `src/models/Tree.js`, `src/models/sqls/SQLTree.js`, `src/publicFields.js`\
   What to see: each method of `Tree` builds one `SQLTree` statement and returns the first row, else `undefined` (`src/models/Tree.js:9` to line 59).\
   `SQLTree` joins `planter` with an inner join. It joins `tree_species`, `wallet.token`, and `wallet.wallet` with left joins (`src/models/sqls/SQLTree.js:52` to line 57).\
   It finds the token of a tree through the capture of the token (`src/models/sqls/SQLTree.js:21` to line 24). Key Concepts describes the public fields.
11. **Entity and Nearest Routers**\
   Files: `src/api/entity.js`, `src/api/nearest.js`, and their 3 endpoint nodes\
   What to see: `src/app.js` mounts the entity router at `/entities` and the nearest router at `/nearest` (`src/app.js:56`, `src/app.js:60`). For their rules, see Business Domains.\
   An old GET /:id route of the nearest router is in a comment, so it does not run (`src/api/nearest.js:11` to line 24).
12. **The Cluster Cron Job**\
   Files: `src/cron/assign-new-trees-to-clusters.js`, `src/cron/assign-new-trees-to-clusters.sh`, `src/cron/package.json`, `src/config/config.example.js`\
   What to see: Business Domains describes the job (Refresh Map Clusters).\
   `src/cron/package.json` lists `pg` `^8.0.3`, `request`, and `request-promise-native` (`src/cron/package.json:11` to line 15). No workflow and no `Dockerfile` step installs this manifest (`git grep -n cron -- .github deployment Dockerfile`, 0 hits).\
   The wrapper `src/cron/assign-new-trees-to-clusters.sh` lets one copy run at a time with a PID file (`src/cron/assign-new-trees-to-clusters.sh:1` to line 13). For its target file, see Complexity Hotspots.
13. **Unit and End-to-End Tests**\
   Files: `src/models/Map.spec.js`, `src/routeChecks.test.js`, `e2e/run.sh`, `e2e/routes.e2e.js`, `CONTRIBUTING.md`\
   What to see: the unit tests need no database. 8 of the 11 Jest files replace `pg` or the query planner with a Jest mock (`git grep -l jest.mock -- src`).\
   `src/routeChecks.test.js` sends bad and good request values to GET /trees and GET /tree (`src/routeChecks.test.js:1` to line 5).\
   `src/models/Map.spec.js` calls `init` for each map mode except the timeline map mode. It checks the comment tag of each statement (`src/models/Map.spec.js:14` to line 458).\
   `e2e/run.sh` takes the Docker image of the API as its one argument (`e2e/run.sh:16` to line 20). It starts PostgreSQL 17 with PostGIS 3.5 on a new Docker network (`e2e/run.sh:6` to line 7, `e2e/run.sh:23`, `e2e/run.sh:37`).\
   It waits for the database, loads `e2e/seed.sql`, and runs `npm run test:e2e` in the API image with `DATABASE_URL` (`e2e/run.sh:47` to line 67). At the end, it removes the container and the network (`e2e/run.sh:30` to line 34).\
   The seed holds made-up organizations, growers, trees, wallets, tokens, regions, and precomputed clusters at 4 places far apart. One grower and one wallet have more than 2000 trees (`e2e/seed.sql:6` to line 18).\
   `e2e/routes.e2e.js` requests each route and each map mode and expects the exact answers of the seed (`e2e/routes.e2e.js:1` to line 8, `e2e/routes.e2e.js:145` to line 458).\
   `npm run test:ci` does not run it (`e2e/routes.e2e.js:6` to line 7). Only `test:e2e` sets a `--testMatch` for it (`package.json:21` to line 22).
14. **Container and Kubernetes Deployment**\
   Files: `Dockerfile`, `deployment/base/kustomization.yaml`, `deployment/base/treetracker-webmap-api-deployment.yml`, `deployment/base/treetracker-webmap-api-mapping.yml`, `deployment/overlays/development/kustomization.yaml`\
   What to see: the `Dockerfile` builds the image in one stage. It runs `npm ci --silent` in `/usr/app/server`, copies the source, and starts `node src/server.js` (`Dockerfile:3` to line 8).\
   The base runs 2 replicas of the Docker image `greenstand/treetracker-web-map-api:TAG` in the namespace `webmap`. Node affinity keeps them on one node pool of a DigitalOcean Kubernetes cluster (`deployment/base/treetracker-webmap-api-deployment.yml:5` to line 29).\
   The Kubernetes service sends port 80 to port 3000 (`deployment/base/treetracker-webmap-api-service.yml:11` to line 15).\
   The Ambassador `Mapping` sends the paths under `/webmap/` to that Kubernetes service without the prefix (`deployment/base/treetracker-webmap-api-mapping.yml:8` to line 10).\
   Each Kustomize overlay patches the `Mapping`. The `development` overlay also adds the sealed secret `dbconnection` (`deployment/overlays/development/kustomization.yaml:1` to line 6, `deployment/overlays/test/kustomization.yaml:1` to line 4, `deployment/overlays/production/kustomization.yaml:1` to line 4).
15. **CI/CD Workflows and Release**\
   Files: `.github/workflows/pull-request-ci.yml`, `.github/workflows/treetracker-api-build-deploy-dev.yml`, `.github/workflows/treetracker-webmap-server-deploy-prod.yml`, `.releaserc`, `CHANGELOG.md`\
   What to see: the workflow "CI checks" runs on each pull request to `master`, on each push to `master`, and by hand (`.github/workflows/pull-request-ci.yml:4` to line 18).\
   Its job `image-checks` builds the Docker image. It runs `npm run lint` and `npm run test:ci` in it with no network, and then it runs `e2e/run.sh` (`.github/workflows/pull-request-ci.yml:34` to line 59).\
   Its job `ci-passed` fails when a needed job does not succeed, so that a branch rule can require one check (`.github/workflows/pull-request-ci.yml:61` to line 82).\
   A new run stops the older run of the same pull request (`.github/workflows/pull-request-ci.yml:27` to line 29).\
   `CONTRIBUTING.md` explains each check (`CONTRIBUTING.md:3` to line 56).\
   For the release and the deploys, see Business Domains, Deliver the Map API.

## File Map (by layer)

**Express App and Routes**

- `src/server.js`: the process entry. It loads `.env` and listens on `NODE_PORT`, else 3000.
- `src/app.js`: the Express app with the cache, GET /trees, GET /tree, the two routers, and the error handler.
- `src/api/entity.js`: GET /entities and GET /entities/:id.
- `src/api/nearest.js`: GET /nearest.

**Request Checks and Route Helpers**

- `src/requestChecks.js`: the checks of the request values of GET /trees and GET /tree.
- `src/routeUtils.js`: `handlerWrapper` and `errorHandler`.
- `src/HttpError.js`: the error class with an HTTP code.
- `src/publicFields.js`: the public fields of entities and trees.

**Models and Statement Builders**

- `src/models/Map.js`: the query planner of GET /trees.
- `src/models/sqls/SQLCase1.js`, `src/models/sqls/SQLCase2.js`, `src/models/sqls/SQLCase3.js`, `src/models/sqls/SQLCase4.js`: the region clusters, the tree points, the on-the-fly clusters, and the precomputed clusters.
- `src/models/sqls/SQLCase1Timeline.js`, `src/models/sqls/SQLCase2Timeline.js`, `src/models/sqls/SQLCase3Timeline.js`: the timeline builders.
- `src/models/sqls/SQLZoomTargetCase1.js`, `src/models/sqls/SQLZoomTargetCase1V2.js`: the zoom target statement.
- `src/models/sqls/SqlValues.js`: the helper class of the SQL builders.
- `src/models/Tree.js`, `src/models/sqls/SQLTree.js`: the read of one tree for GET /tree.

**Cluster Cron Job**

- `src/cron/assign-new-trees-to-clusters.js`: the cluster job (see Business Domains).
- `src/cron/assign-new-trees-to-clusters.sh`, `src/cron/update-clusters-for-deactivated-trees.sh`: two shell wrappers with a PID file guard (see Complexity Hotspots).
- `src/cron/package.json`: the own manifest of the job (see Guided Tour step 12).
- `src/config/config.example.js`, `src/config/.gitkeep`: the sample of the settings file of the job, and the file that keeps the folder in git.

**Seed Database Tables**

- `e2e/seed.sql`: the tables, the view, the function, and the made-up rows of the end-to-end tests. Its 12 tables are `entity`, `entity_relationship`, `planter`, `tree_species`, `certificates`, `trees`, `tree_attributes`, `region`, `tree_region`, `clusters`, `wallet.wallet`, and `wallet.token`.

**Unit and End-to-End Tests**

- `src/models/Map.spec.js`: the statements of each map mode except the timeline map mode.
- `src/models/bindings.test.js`: the statements of GET /trees and GET /tree, and the timeline check of the 3 timeline builders (`src/models/bindings.test.js:27` to line 116).
- `src/routeChecks.test.js`: the request checks of GET /trees and GET /tree.
- `src/tree.test.js`: the public fields of GET /tree, the family name initial, the 404 answer, and the 500 answer (`src/tree.test.js:96` to line 194).
- `src/api/entity.test.js`: the public fields of the entity routes, the id check, and the filters.
- `src/api/nearest.test.js`: the table of each zoom band of GET /nearest. Two older tests of `/entities` are in comments (`src/api/nearest.test.js:77` to line 107).
- `src/models/Tree.test.js`, `src/models/sqls/SQLTree.test.js`: the model `Tree` and the columns of `SQLTree`.
- `src/app.spec.js`: one request to GET /trees with a mock of the query planner.
- `src/models/sqls/SQLCase1Timeline.test.js`: one call of the timeline check with a good value.
- `src/server.test.js`: a stub. Its one test has an empty body (`src/server.test.js:3` to line 7).
- `e2e/run.sh`: the driver of the end-to-end tests.
- `e2e/routes.e2e.js`: the end-to-end suite.

**Project Setup and Documentation**

- `package.json`: the scripts and the dependencies.
- `.env.example`: the sample of `DATABASE_URL`.
- `README.md`: the setup and the test commands.
- `CONTRIBUTING.md`: the checks of each pull request.
- `CHANGELOG.md`: the release notes. semantic-release writes them. Each release lists its features and its bug fixes (`.releaserc:6`, `grep -n "^### " CHANGELOG.md`).

**Container and Kubernetes Deployment**

- `Dockerfile`: the Docker image (see Guided Tour step 14).
- `.dockerignore`: it leaves out `node_modules`, `.git`, the `.env` files except `.env.example`, and two local `config.js` files (`.dockerignore:1` to line 12).
- `deployment/base/`: the namespace, the deployment manifest, the Kubernetes service, and the Ambassador `Mapping` (`deployment/base/kustomization.yaml:1` to line 5).
- `deployment/overlays/development/`: the sealed secret `dbconnection` and a patch of the `Mapping` (`deployment/overlays/development/kustomization.yaml:1` to line 6).
- `deployment/overlays/test/`, `deployment/overlays/production/`: a patch of the `Mapping` only (`deployment/overlays/test/kustomization.yaml:1` to line 4, `deployment/overlays/production/kustomization.yaml:1` to line 4).

**CI/CD Workflows and Release**

- `.github/workflows/pull-request-ci.yml`: the workflow "CI checks" (see Guided Tour step 15).
- `.github/workflows/treetracker-api-build-deploy-dev.yml`: the workflow "API CI/CD Pipeline" (see Business Domains).
- `.github/workflows/treetracker-webmap-server-deploy-dev.yml`, `.github/workflows/treetracker-webmap-server-deploy-test.yml`, `.github/workflows/treetracker-webmap-server-deploy-prod.yml`: the manual workflows "Deploy to Dev Env", "Deploy to Test Env", and "Deploy to Prod Env" (see Business Domains).
- `.github/workflows/treetracker-server-unstable-build.yaml`: the workflow "Webmap Server CI/CD Unstable Branch". It starts on a push to `unstable`. Its job `build` has steps that push a Docker image with the short commit SHA as its tag (`.github/workflows/treetracker-server-unstable-build.yaml:3` to line 9, line 62 to line 69). The job does not run in this repo (see Complexity Hotspots).
- `.releaserc`: semantic-release on `master`. It commits `docs`, `package.json`, and `CHANGELOG.md` with `[skip ci]` and makes a GitHub release (`.releaserc:2` to line 13).

## Complexity Hotspots

The graph rates 3 file-level nodes as complex and 29 as moderate. The 3 complex nodes are `src/models/Map.js`, `e2e/routes.e2e.js`, and `e2e/seed.sql`. The line counts come from `wc -l`.

- **Query planner**\
  Files: `src/models/Map.js` (252 lines), `src/models/Map.spec.js` (458)\
  Why: one method, `init`, holds the 8 map modes and their zoom bands (`src/models/Map.js:18` to line 212).\
  Note: the grower and wallet map modes run a count first. Each count calls `parseInt`, but the code discards its result (`src/models/Map.js:50` to line 51, `src/models/Map.js:88` to line 89).
- **SQL builders**\
  Files: `src/models/sqls/SQLCase2.js` (153), `src/models/sqls/SQLCase3.js` (143), `src/models/sqls/SQLCase1.js` (128)\
  Why: four SQL builders hold their own copy of the organization filter. Each copy joins the same grower subquery two times with `union all` (`src/models/sqls/SQLCase1.js:42` to line 75, `src/models/sqls/SQLCase2.js:53` to line 82, `src/models/sqls/SQLCase3.js:51` to line 80, `src/models/sqls/SQLZoomTargetCase1V2.js:18` to line 50).\
  Note: in `SQLCase2`, the certificate token join comes after the `WHERE` filters (`src/models/sqls/SQLCase2.js:104` to line 113, `src/models/sqls/SQLCase2.js:136` to line 139). `CONTRIBUTING.md` records that the database rejects this statement (`CONTRIBUTING.md:18`).\
  So the certificate token map mode above zoom level 15 answers HTTP 500 through `errorHandler` (`src/models/Map.js:132` to line 135, `src/routeUtils.js:40` to line 46). The end-to-end suite does not test this case (`e2e/routes.e2e.js:281` to line 283).
- **End-to-end suite and seed**\
  Files: `e2e/routes.e2e.js` (458), `e2e/seed.sql` (332)\
  Why: the tests know each row of the seed. A change of the seed needs the same change in the tests (`e2e/seed.sql:3` to line 4).\
  `CONTRIBUTING.md` asks for a new seed row and a new test for each changed statement, table, column, or map mode (`CONTRIBUTING.md:31`).
- **Cluster job**\
  Files: `src/cron/assign-new-trees-to-clusters.js` (148)\
  Why: the job repeats batches in a loop until no new active tree in a region is left (`src/cron/assign-new-trees-to-clusters.js:38` to line 90).\
  Note: a batch takes up to 1000 new active trees before the region join. This subquery has a `LIMIT 1000` and no `ORDER BY` (`src/cron/assign-new-trees-to-clusters.js:46` to line 52).\
  A tree outside every region gets no `tree_region` row, so its flag stays false (`src/cron/assign-new-trees-to-clusters.js:63` to line 68). The end test counts only the new trees inside a region (`src/cron/assign-new-trees-to-clusters.js:76` to line 89).\
  So a batch of trees outside every region adds no row, and the next batch can take the same trees again.\
  Note: the `catch` handler uses `client`, but `client` is a `const` inside the async function (`src/cron/assign-new-trees-to-clusters.js:14`, `src/cron/assign-new-trees-to-clusters.js:142` to line 147). So the handler throws a `ReferenceError` before its `ROLLBACK`.\
  Note: `.gitignore` and `.dockerignore` leave out `src/config/config.js`. So the Docker image has no settings file for the job (`.gitignore:3`, `.dockerignore:12`).
- **Shell wrappers of the job**\
  Files: `src/cron/assign-new-trees-to-clusters.sh` (15), `src/cron/update-clusters-for-deactivated-trees.sh` (15)\
  Why: each wrapper runs a copy of a job at a fixed absolute path under `/root`, not the file in `src/cron` (`src/cron/assign-new-trees-to-clusters.sh:15`, `src/cron/update-clusters-for-deactivated-trees.sh:15`).\
  Note: the repo has no file `update-clusters-for-deactivated-trees.js` (`git ls-files src/cron`). Nothing in the repo starts either wrapper (`git grep -n "assign-new-trees-to-clusters.sh\|update-clusters-for"`, 3 hits, all in `src/cron/update-clusters-for-deactivated-trees.sh`).
- **Workflows**\
  Files: `.github/workflows/treetracker-api-build-deploy-dev.yml` (113), `.github/workflows/treetracker-server-unstable-build.yaml` (76), `.github/workflows/treetracker-webmap-server-deploy-dev.yml` (45)\
  Why: the `test` job of "API CI/CD Pipeline" runs only `npm ci` and ESLint. Its step for the API tests is in a comment (`.github/workflows/treetracker-api-build-deploy-dev.yml:22` to line 30).\
  Note: the `if: |` blocks of its `release` and `deploy` jobs mix plain text with a `${{ }}` part (`.github/workflows/treetracker-api-build-deploy-dev.yml:37` to line 40, `.github/workflows/treetracker-api-build-deploy-dev.yml:96` to line 99).\
  Note: in "Webmap Server CI/CD Unstable Branch", the `if` block of the job `build` tests `github.repository` against another Greenstand repo. So the job does not run in this repo (`.github/workflows/treetracker-server-unstable-build.yaml:28` to line 31).\
  Note: "Deploy to Dev Env" copies `deployment/kustomize/kustomization.yaml` (`.github/workflows/treetracker-webmap-server-deploy-dev.yml:31` to line 32). No commit of the repo has this file (`git log --all --oneline -- deployment/kustomize`, 0 commits).
- **Lint settings**\
  Files: `.eslintrc.json` (12)\
  Why: `.eslintrc.json` extends no shared config and sets no rule (`.eslintrc.json:1` to line 12). So `npm run lint` reports only parse errors.\
  Note: `package.json` lists `eslint-config-airbnb-base`, `eslint-config-prettier`, and `eslint-plugin-prettier`, but no ESLint config names them (`package.json:44` to line 47, `git grep -n -i "airbnb\|prettier" -- ':!package-lock.json'`, only `package.json`).
- **Stale docs and config**\
  `README.md:29` asks for a `.env` file in a `server` folder. The repo has no `server` folder, and dotenv reads `.env` from the current folder (`git ls-files server`, 0 files, `src/server.js:1`).\
  `README.md:62` runs `server.js` with `supervisor`, and `README.md:69` to line 70 run `cd server` and `npm run dev`. The entry file is `src/server.js`, and the `dev` script uses nodemon (`package.json:23`).\
  `package.json` lists `morgan`, but no code requires it (`package.json:34`, `git grep -n morgan -- src`, 0 hits).\
  `src/app.js` sets the view engine `html`, but no route renders a view (`src/app.js:24`, `git grep -n "res.render"`, 0 hits).\
  `.releaserc` lists the asset `docs`, but the repo has no `docs` folder (`.releaserc:9`, `git ls-files docs`, 0 files).\
  The base deployment manifest declares no container port, probe, or resource limit (`deployment/base/treetracker-webmap-api-deployment.yml:27` to line 35).\
  Only the `development` overlay adds the sealed secret `dbconnection`. No file of the repo makes that secret for the `test` and `production` overlays (`git grep -n -l dbconnection -- deployment`, 3 files).

## Business Domains

The domain graph has 5 domains, 16 flows, 85 steps, and 6 cross-domain links. The bold names are the flow labels in the graph.

**Browse the Tree Map**: this domain covers GET /trees in the default and single tree map modes, and GET /nearest.

- **Load the Default Map View** (entry: `GET /trees` with no map mode value)\
  The cache and the request checks come first (see Key Concepts).\
  Above zoom level 15, the query planner gives the tree points in the map bounds. From zoom level 12 to 15, it gives the precomputed clusters. Below zoom level 12, it gives the region clusters (`src/models/Map.js:194` to line 204).\
  It also gives zoom targets (see Key Concepts).
- **Show One Tree on the Map** (entry: `GET /trees` with `treeid` or `tree_name`)\
  A `treeid` or a `tree_name` value picks the single tree map mode. It gives the tree point of the active tree with that id or that name (`src/models/Map.js:32` to line 40, `src/models/sqls/SQLCase2.js:47` to line 52).\
  It gives no zoom targets (see Key Concepts). So the answer has no `zoomTargets` key (see Guided Tour step 3).
- **Find the Nearest Trees** (entry: `GET /nearest` with `zoom_level`, `lng`, and `lat`)\
  The route parses the 3 values and checks them with chai (`src/api/nearest.js:28` to line 35).\
  Up to zoom level 11, it finds the nearest region centroid at that zoom level in `active_tree_region` (`src/api/nearest.js:37` to line 52).\
  From zoom level 12 to 14, it finds the nearest row of `clusters`, with no zoom level filter. From zoom level 15, it finds the nearest active tree (`src/api/nearest.js:53` to line 83).\
  So at zoom level 15, GET /nearest reads trees, but the default map mode shows precomputed clusters (`src/models/Map.js:197`).\
  The answer is `{nearest: <GeoJSON point>}`, or `{nearest: null}` with no row (`src/api/nearest.js:87` to line 92). Any error gives HTTP 500 with an empty body (`src/api/nearest.js:93` to line 96).

**Filter the Tree Map**: this domain covers the grower, wallet, organization, timeline, flavor, and certificate token map modes of GET /trees.

- **Show a Grower Map** (entry: `GET /trees?userid=`)\
  The query planner first counts all trees of the grower, also the inactive trees (`src/models/Map.js:46` to line 50).\
  Above zoom level 15, it gives the tree points of the grower. Up to zoom level 15, more than 2000 trees give region clusters, and 2000 or fewer give on-the-fly clusters (`src/models/Map.js:52` to line 68).\
  The zoom targets have no grower filter (`src/models/Map.js:69` to line 73, `src/models/sqls/SQLZoomTargetCase1V2.js:18` to line 50).
- **Show a Wallet Map** (entry: `GET /trees?wallet=`)\
  The query planner counts the tokens of the wallet, not its trees. Then it uses the zoom bands and the limit of 2000 of the grower map mode (`src/models/Map.js:79` to line 107).\
  The statements reach the trees of the wallet through the captures of its tokens (`src/models/sqls/SQLCase2.js:115` to line 120). The wallet map mode gives no zoom targets (see Key Concepts).
- **Show an Organization Map** (entry: `GET /trees?map_name=`)\
  The map shows the trees of the growers in the organization and in its child organizations (`src/models/sqls/SQLCase2.js:53` to line 82).\
  Above zoom level 15, it gives tree points. From zoom level 12 to 15, it gives on-the-fly clusters, except for one map name in the code. Else it gives region clusters (`src/models/Map.js:152` to line 166).\
  The region clusters also count the trees whose planting organization is that organization (`src/models/sqls/SQLCase1.js:69` to line 72). The zoom targets use the organization filter without that part (`src/models/Map.js:167` to line 172, `src/models/sqls/SQLZoomTargetCase1V2.js:18` to line 50).
- **Show a Timeline Map** (entry: `GET /trees?timeline=YYYY-MM-DD_YYYY-MM-DD`)\
  Above zoom level 15, the timeline map mode gives tree points. From zoom level 12 to 15, it gives on-the-fly clusters. Below zoom level 12, it gives region clusters (`src/models/Map.js:174` to line 189).\
  The statements keep the trees with a `time_created` after the start of the first date and before the start of the second date (`src/models/sqls/SQLCase1Timeline.js:36`, `src/models/sqls/SQLCase2Timeline.js:18`, `src/models/sqls/SQLCase3Timeline.js:40`). So a tree of the second date is not in the answer.\
  The timeline map mode gives no zoom targets (see Key Concepts).
- **Show a Flavor or Certificate Map** (entry: `GET /trees?flavor=` or `GET /trees?token=`)\
  Both map modes give on-the-fly clusters up to zoom level 15 and tree points above zoom level 15 (`src/models/Map.js:108` to line 147).\
  The flavor map mode needs the key `app_flavor` and the flavor in `tree_attributes`. The certificate token map mode joins `certificates` by `certificate_id` and the certificate token (`src/models/sqls/SQLCase3.js:90` to line 104).\
  The zoom targets have no flavor or certificate token filter (`src/models/Map.js:122` to line 126, `src/models/Map.js:142` to line 146). For the certificate token map mode above zoom level 15, see Complexity Hotspots.

**Tree and Organization Details**: this domain covers the details of one tree and the entities.

- **View Tree Details** (entry: `GET /tree?tree_id=`, or `uuid=`, `tree_name=`, `token=`)\
  The route uses the first value present: `tree_id`, `uuid`, `tree_name`, then `token` (`src/app.js:78` to line 90).\
  It answers only an active tree with a grower row. Else it answers HTTP 404 (`src/models/sqls/SQLTree.js:52` to line 61, `src/app.js:92` to line 96).\
  The answer holds the 23 public fields of a tree with HTTP 200 (`src/app.js:97`). Any other error gives HTTP 500 with a fixed message (`src/app.js:99` to line 104).
- **Get One Entity** (entry: `GET /entities/:id`)\
  An unknown id gives HTTP 200 with an empty body (`src/api/entity.js:30` to line 31, `src/api/entity.test.js:74` to line 79).\
  The entity answer holds the 6 public fields: the id, the type, the name, the map name, the logo URL, and the website (`src/publicFields.js:11`).
- **Find Organizations by Map Name or Wallet** (entry: `GET /entities?map_name=&wallet=`)\
  The route keeps the entities that match each `wallet` and `map_name` value of the request (`src/api/entity.js:34` to line 52).\
  The organization and wallet map modes of GET /trees take the same two request keys (`src/models/Map.js:25`, `src/models/Map.js:27`).

**Refresh Map Clusters**: this domain covers the cluster job of `src/cron`.

- **Assign New Trees to Clusters** (entry: `npm run update-db`)\
  The `update-db` script of `package.json` starts the job. No workflow, Kubernetes manifest, or `Dockerfile` step starts it (`package.json:24`, `git grep -n "update-db\|assign-new-trees"`, 3 hits).\
  The job reads its database setting from `src/config/config.js`, not from `DATABASE_URL` (`src/cron/assign-new-trees-to-clusters.js:4` to line 7).\
  A tree is new while its `cluster_regions_assigned` flag is false. In batches of up to 1000, the job places the new active trees in one region for each zoom level (`src/cron/assign-new-trees-to-clusters.js:41` to line 58).\
  It keeps the region with the highest `region_zoom` priority (`src/cron/assign-new-trees-to-clusters.js:57`). Then it sets the flag of each tree that has a `tree_region` row (`src/cron/assign-new-trees-to-clusters.js:63` to line 68).\
  The loop ends when no new active tree lies in a region (`src/cron/assign-new-trees-to-clusters.js:76` to line 89). For a risk of this loop, see Complexity Hotspots.\
  Then the job refreshes `active_tree_region` (`src/cron/assign-new-trees-to-clusters.js:95` to line 101).\
  Last, it replaces the precomputed clusters of zoom level 14. It groups all active trees with an `ST_ClusterWithin` distance of 0.005 (`src/cron/assign-new-trees-to-clusters.js:104` to line 130).

**Deliver the Map API**: this domain covers the workflows, the Docker image, and the Kustomize manifests.

- **Check a Pull Request** (entry: a pull request to `master`, `.github/workflows/pull-request-ci.yml`)\
  The workflow "CI checks" builds the Docker image and runs ESLint, the unit tests, and the end-to-end tests (see Guided Tour step 15).
- **Release and Deploy to Development** (entry: a push to `master`, `.github/workflows/treetracker-api-build-deploy-dev.yml`)\
  The `test` job runs unless the head commit message has `skip-ci`. The `release` job needs `test`, and the `deploy` job needs `release` (`.github/workflows/treetracker-api-build-deploy-dev.yml:11` to line 15, `.github/workflows/treetracker-api-build-deploy-dev.yml:35`, `.github/workflows/treetracker-api-build-deploy-dev.yml:95`).\
  The `release` job runs semantic-release. Then it reads the semantic-release version from `package.json` and exports it as `bumped_version` (`.github/workflows/treetracker-api-build-deploy-dev.yml:53` to line 61, `.github/workflows/treetracker-api-build-deploy-dev.yml:84` to line 90).\
  It builds the `Dockerfile` and pushes the Docker image `greenstand/<repo>:<version>` (`.github/workflows/treetracker-api-build-deploy-dev.yml:75` to line 82).\
  The `deploy` job sets that version in `deployment/base`. It applies `deployment/overlays/development` to the Kubernetes cluster that the secret `DEV_CLUSTER_NAME` names (`.github/workflows/treetracker-api-build-deploy-dev.yml:104` to line 113).
- **Deploy a Chosen Tag** (entry: a manual run of "Deploy to Dev Env", "Deploy to Test Env", or "Deploy to Prod Env", with the input `git-tag`)\
  Each workflow checks out the git tag and reads its `package.json` version (`.github/workflows/treetracker-webmap-server-deploy-dev.yml:5` to line 27, `.github/workflows/treetracker-webmap-server-deploy-test.yml:5` to line 27, `.github/workflows/treetracker-webmap-server-deploy-prod.yml:5` to line 27).\
  It sets the Docker image of that version in `deployment/base`. Then it applies one Kustomize overlay to the namespace `webmap` (`.github/workflows/treetracker-webmap-server-deploy-dev.yml:34` to line 44, `.github/workflows/treetracker-webmap-server-deploy-test.yml:31` to line 41, `.github/workflows/treetracker-webmap-server-deploy-prod.yml:31` to line 41).\
  "Deploy to Dev Env" applies `deployment/overlays/development` with the cluster of `DEV_CLUSTER_NAME` (`.github/workflows/treetracker-webmap-server-deploy-dev.yml:41` to line 44). For its copy step, see Complexity Hotspots.\
  "Deploy to Test Env" applies `deployment/overlays/test` with the cluster of `TEST_CLUSTER_NAME` (`.github/workflows/treetracker-webmap-server-deploy-test.yml:38` to line 41).\
  "Deploy to Prod Env" applies `deployment/overlays/production` with the cluster of `PRODUCTION_CLUSTER_NAME` (`.github/workflows/treetracker-webmap-server-deploy-prod.yml:38` to line 41).\
  None of the three workflows builds a Docker image (`.github/workflows/treetracker-webmap-server-deploy-dev.yml:21` to line 45, `.github/workflows/treetracker-webmap-server-deploy-test.yml:21` to line 42, `.github/workflows/treetracker-webmap-server-deploy-prod.yml:21` to line 42).
- **Serve Web Map Requests** (entry: an HTTP request under `/webmap/`)\
  The Ambassador `Mapping` sends the request to the Kubernetes service. The Kubernetes service sends it to port 3000 of a pod (see Guided Tour step 14).\
  Each pod runs `node src/server.js` with `DATABASE_URL` from the secret `dbconnection` (see Key Concepts).
