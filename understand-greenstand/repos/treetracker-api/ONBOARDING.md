# Onboarding Guide: treetracker-api

_Generated from the Understand-Anything knowledge graph and domain graph. Source commit `f5d1063`. The writer checked each claim in the source._

> Since the last guide (commit `85258c8`), the repo got 7 commits and the release 1.34.1. The commit "refactor: remove the RabbitMQ dependence" removed the message broker client, the domain event code, and their tests. So the service now has no message code. The migrations still create the `domain_event` table (see Complexity Hotspots). The CI test jobs now run in the container `node:16-bullseye`, not `node:10.18-jessie`.

## Project Overview

treetracker-api is a Node.js service with Express. It gives a REST API for captures, trees, tags, and grower accounts over PostgreSQL with PostGIS (`server/routes/index.js:1` to line 7, `server/infra/database/knex.js:10` to line 15). The README calls the service "Wallet API", but that name is a template leftover (see Complexity Hotspots).

This guide uses these names:

- **A capture** is one photo record from the field. The `capture` table stores it (`database/migrations/sqls/20210218195106-capture-up.sql:3` to line 27).
- **A tree** is the verified tree that captures match to. The `tree` table stores it. Each tree names one latest capture in `latest_capture_id` (`database/migrations/sqls/20210219043110-tree-up.sql:1` to line 16).
- **A grower** is the person who plants a tree and makes captures. **A grower account** is the record of a grower in this service, in the table `grower_account`. Each capture holds the id of the grower account of its grower in `grower_account_id` (`database/migrations/sqls/20220203200214-rename-grower-id-in-capture-up.sql:2`).
- **The `planter` table** is the legacy table of growers. `planter` is the old code word for a grower. The migrations of this repo do not create the `planter` table (`git grep -n "CREATE TABLE" -- database/migrations`).
- **A legacy tree** is the record of a capture in the legacy admin API. The `reference_id` of a capture is the id of its legacy tree (`server/services/CaptureService.js:27` to line 28, `server/services/LegacyAPIService.js:19` to line 21). A legacy tree and a tree are two different records.
- **The legacy admin API** is the HTTP API at `TREETRACKER_LEGACY_API_URL` (`server/services/LegacyAPIService.js:3` to line 5).
- **A wallet** is the text in the `wallet` field that identifies a grower account. The database allows one grower account for each wallet (`database/migrations/sqls/20220119035317-add-wallet-unique-up.sql:1` to line 2).
- **An organization** is a group that captures, grower accounts, and tags belong to. A capture names its planting organization in `planting_organization_id`. A grower account links to organizations through the table `grower_account_org` (`database/migrations/sqls/20220321204145-grower-account-organization-up.sql:1` to line 9). A tag can have an owner organization in `owner_id` (`database/migrations/sqls/20220411233052-add-owner-id-to-tag-up.sql:1`, `server/models/Tag.js:52`).
- **A tag** is a label for captures and trees. **A capture tag** links one tag to one capture. **A tree tag** links one tag to one tree (`database/migrations/sqls/20211219142620-capture-tag-up.sql:1`, `database/migrations/sqls/20211219143359-tree-tag-up.sql:1`).
- **A potential match** is a tree within 6 meters of a capture, other than the tree that the capture already has (`server/models/tree.js:127`, `server/repositories/TreeRepository.js:28` to line 34).
- **A session** is a tracking session of the grower in the app. A capture holds its id in `session_id` (`database/migrations/sqls/20211219211814-capture-session-id-up.sql:1`). **The database session** is a different thing: an object of the class `Session` that holds one database transaction (`server/infra/database/Session.js:3` to line 41).
- **A grower account image** is a photo of a grower. S3 stores the file. The table `grower_account_image` stores its URL (`server/services/GrowerAccountImageService.js:15` to line 24).

Facts:

- **Package**\
  Name and version: `treetracker` 1.34.1, license GPL-3.0-or-later (`package.json:2` to line 3, `package.json:34`). The main entry is `server/server.js` (`package.json:9`).\
  Newest version tag: `v1.34.1` (`git tag --sort=-v:refname | head -n 1`). `CHANGELOG.md` starts with 1.34.1 (`CHANGELOG.md:1`).
- **Languages and frameworks**\
  Languages of the graph: Dockerfile, JavaScript, JSON, Markdown, shell, SQL, and YAML (the knowledge graph, `project.languages`).\
  API: Express 4, Joi 17, joi-to-swagger, and swagger-ui-express (`package.json:45`, `package.json:48` to line 49, `package.json:54`)\
  Data: Knex 0.95 with the `pg` client (`package.json:50`, `package.json:53`)\
  Outbound calls: axios to the legacy admin API, aws-sdk v2 to S3, and multer for the upload (`package.json:37` to line 38, `package.json:52`)\
  Tests: Mocha 10, Chai, supertest, sinon, and mock-knex (`package.json:60`, `package.json:76` to line 77, `package.json:81`, `package.json:83`)\
  Release: GitHub Actions, semantic-release, Docker images, and Kustomize with Argo CD hooks (`.github/workflows/treetracker-api-build-deploy-dev.yml:58` to line 133, `deployment/base/database-migration-job.yaml:5` to line 7)
- **Node version**\
  `package.json` accepts Node `>=16.0.0` (`package.json:5` to line 8). `.npmrc` sets `engine-strict=true` (`.npmrc:1`).\
  The Docker image uses `node:16-alpine` (`Dockerfile:1`). The CI test jobs use `node:16-bullseye` (`.github/workflows/treetracker-api-pull-request-ci.yml:18`). The release job uses Node 18 for semantic-release (`.github/workflows/treetracker-api-build-deploy-dev.yml:69` to line 72).
- **Quick start**\
  Install: `npm install` (`README.md:17` to line 19). The service needs a PostgreSQL database with PostGIS. `server/infra/database/knex.js` stops at load time unless `DATABASE_URL` starts with `postgresql:/` (`server/infra/database/knex.js:3` to line 8).\
  Run: `npm run server` sets `NODE_ENV=development` and starts `server/server.js` with nodemon (`package.json:19`). `server/server.js` loads `.env.<NODE_ENV>`, so this script reads `.env.development` (`server/server.js:1`).\
  Port: `NODE_PORT`, else 3006 (`server/server.js:7`). API docs: `/docs` (`server/app.js:65`).\
  Schema: `npm run db-migrate-ci` runs `db-migrate up` in `database/` (`package.json:25`).\
  Tests: `npm test` runs the integration tests and the repository tests with `.env.test` (`package.json:15`, `package.json:18`, `package.json:21`).
- **Graph size**\
  Files: 291 (the knowledge graph). The graph leaves out 5 of the 296 tracked files: `.eslintrc.json`, `.gitignore`, `LICENSE`, `__tests__/mock/test.jpeg`, and `package-lock.json` (`git ls-files | wc -l`).\
  Nodes and edges: 559 and 1483 (178 function nodes, 50 class nodes, 29 endpoint nodes, 111 table nodes)\
  File-level nodes: 331. These are the nodes of the 291 files, 11 table nodes for single tables, and the 29 endpoint nodes. Their complexity: 4 complex, 51 moderate, 276 simple\
  Layers: 10. Tour: 14 steps.\
  Domains: 4 domains, 17 flows, 93 steps (the domain graph)\
  Tests: the 57 `tested_by` edges point to the 7 `*.spec.js` files (`git ls-files '*.spec.js'`).

How the parts fit:

- Each request goes from a router to a handler, a service, a model, and a repository (see Key Concepts).
- The repositories use one shared Knex pool for PostgreSQL (`server/infra/database/knex.js:24`).
- Two services call outside systems: the legacy admin API and S3 (see Guided Tour step 11).
- GitHub Actions workflows test, release, and set the Docker image tags of the Kustomize overlays (see Guided Tour steps 13 and 14).

## Architecture Layers

The counts are file-level nodes (see Graph size). The bold names are the layer labels in the graph.

- **Application Bootstrap and Utilities** (6)\
  This layer holds the process start, the Express app, and the shared helpers for errors and pages.\
  Key files: `server/server.js`, `server/app.js`, `server/setup.js`, `server/utils/utils.js`, `server/utils/HttpError.js`, `server/utils/helper.js`
- **API Layer** (51)\
  This layer holds the 5 routers, the handlers, the Joi schemas, and the `docs.js` files of the Swagger document. Its 29 endpoint nodes are the 28 routes and the version route of `server/app.js`.\
  Key files: `server/routes/index.js`, `server/routes/captureRoutes.js`, `server/handlers/captureHandler/index.js`, `server/handlers/captureHandler/schemas.js`, `server/handlers/swaggerDoc.js`
- **Service Layer** (9)\
  This layer holds the services of captures, trees, tags, capture tags, tree tags, grower accounts, and grower account images. It also holds the S3 upload and the call to the legacy admin API.\
  Key files: `server/services/CaptureService.js`, `server/services/TreeService.js`, `server/services/GrowerAccountService.js`, `server/services/LegacyAPIService.js`
- **Domain Model Layer** (7)\
  This layer holds the models of captures, trees, tags, grower accounts, grower account images, capture tags, and tree tags.\
  Key files: `server/models/Capture.js`, `server/models/tree.js`, `server/models/GrowerAccount.js`, `server/models/Tag.js`
- **Data Access Layer** (12)\
  This layer holds the repositories, the Knex pool, the database session, and the S3 client.\
  Key files: `server/repositories/BaseRepository.js`, `server/repositories/CaptureRepository.js`, `server/repositories/TreeRepository.js`, `server/infra/database/Session.js`, `server/infra/database/knex.js`
- **Database Schema and Data Tooling** (183)\
  This layer holds the 52 db-migrate migrations with their 100 SQL files and the 111 table nodes. It also holds the Knex seeds, the seed tool, one ETL query, two developer SQL files, and two setup scripts.\
  Key files: `database/migrations/20210218195106-capture.js`, `database/seed-cli.js`, `database/seeds/cli/seed.js`, `knexfile.js`, `database/etl/create-grower-account-from-legacy.sql`
- **Test Layer** (18)\
  This layer holds the Mocha and supertest integration suites, their JSON fixtures, and the test helpers. It also holds the hook that creates the `planter` table and two specs next to the server code.\
  Key files: `__tests__/integration/capture/capture.spec.js`, `__tests__/integration/tree/potential_matches.spec.js`, `__tests__/utils.js`, `__tests__/integration/grower_account/legacy-planter-creation.js`
- **Deployment and CI/CD** (31)\
  This layer holds the Dockerfile, the Kustomize base and the overlays `development`, `test`, and `production`, and the seven GitHub Actions workflows.\
  Key files: `Dockerfile`, `deployment/base/kustomization.yaml`, `deployment/base/database-migration-job.yaml`, `.github/workflows/treetracker-api-build-deploy-dev.yml`
- **Project Configuration** (8)\
  This layer holds `package.json` and the settings for npm, Prettier, ESLint, Husky, commitlint, semantic-release, and code owners.\
  Key files: `package.json`, `.releaserc`, `.huskyrc`, `.npmrc`
- **Documentation** (6)\
  This layer holds the README, the changelog, decision record 0001, and the QA guide of the matching tool. It also holds a hand-written OpenAPI file and the logo of the `/docs` page.\
  Key files: `README.md`, `CHANGELOG.md`, `docs/decisions/0001-grower-accounts-having-multiple-organizations.md`, `docs/api/spec/matcheing-tool-test-case.md`

## Key Concepts

- **Each request goes through five layers.**\
  A router wraps each handler in `handlerWrapper`. A rejected promise then goes to `next()` and the error handler (`server/utils/utils.js:24` to line 31, `server/routes/captureRoutes.js:17` to line 20).\
  A handler validates the input with Joi and creates one service for each request (`server/handlers/captureHandler/index.js:46` to line 65).\
  A service opens its own database session and binds a model to it (`server/services/CaptureService.js:6` to line 9).\
  A model turns rows into frozen objects and holds the business rules (`server/models/Capture.js:11` to line 54). A repository holds the SQL (`server/repositories/CaptureRepository.js:86` to line 140).\
  The README describes four of these layers: the Express routers, the services, the models, and the repositories (`README.md:64` to line 95).
- **The database session holds one transaction.**\
  `getDB()` returns the open transaction, else the shared Knex instance. A second `beginTransaction()` in one session throws an error (`server/infra/database/Session.js:8` to line 24).\
  The services of captures, trees, tags, capture tags, tree tags, and grower accounts run each write in one transaction. On any error, the service rolls back and passes the error on (`server/services/CaptureService.js:61` to line 74). The reads run without a transaction (`server/services/CaptureService.js:11` to line 21).\
  The Knex pool has 0 to 10 connections. With `DATABASE_SCHEMA`, the search path is that schema, then `public` (`server/infra/database/knex.js:10` to line 21).
- **One error handler builds each error answer.**\
  `errorHandler` sends an `HttpError` with its own code. A Joi `ValidationError` gives HTTP 422 (`server/utils/utils.js:35` to line 44).\
  An axios error from the legacy admin API gives HTTP 500 with the message of that API (`server/utils/utils.js:45` to line 62). Any other error gives HTTP 500 (`server/utils/utils.js:63` to line 67).\
  `HttpError` sets its rollback flag to `toRollback || true`, so the flag is always true (`server/utils/HttpError.js:16`). No code calls `shouldRollback()` (`git grep -n shouldRollback`, 1 hit, the definition).
- **The app checks the content type first.**\
  A POST, PATCH, or PUT needs the header `Content-Type: application/json`, else HTTP 415 (`server/app.js:36` to line 47). The check compares the full header text. So `application/json; charset=utf-8` also gets HTTP 415 (`server/app.js:41`).\
  `POST /grower_accounts/image` needs `multipart/form-data` instead (`server/app.js:27` to line 35).\
  The app adds `cors()` only when `NODE_ENV` is `development` (`server/app.js:15` to line 18).\
  After the routers, a GET that no route matches returns the version of `package.json` with HTTP 200 (`server/app.js:73` to line 77).
- **A create request is idempotent, and a delete request is soft.**\
  The `status` type has the values `active` and `deleted` (`database/migrations/sqls/20210117023353-status-enum-up.sql:1`). A PATCH with `status: deleted` is the delete request of the API.\
  A create request for a capture with a known capture id returns that capture with HTTP 200. For a deleted capture, it first sets the status back to `active` (`server/models/Capture.js:151` to line 164).\
  A create request for a tree with a known tree id returns that tree with HTTP 200 (`server/models/tree.js:80` to line 86). A create request for a grower account with a known wallet returns that grower account with HTTP 200, deleted grower accounts included (`server/models/GrowerAccount.js:100` to line 107).\
  The lists leave out deleted captures, trees, tags, and grower accounts (`server/repositories/CaptureRepository.js:20`, `server/models/tree.js:48` to line 58, `server/models/Tag.js:25` to line 36, `server/repositories/GrowerAccountRepository.js:27` to line 29).
- **The not-found answer differs for each resource.**\
  `GET /captures/<id>` gives HTTP 404 for an unknown or deleted capture. It reads through the list query, which leaves out deleted captures (`server/models/Capture.js:126` to line 134, `server/handlers/captureHandler/index.js:97` to line 101).\
  `GET /grower_accounts/<id>` gives HTTP 400 for an unknown grower account (`server/handlers/growerAccountHandler/index.js:94` to line 98).\
  `GET /trees/<id>` and `GET /tags/<id>` give HTTP 500 for an unknown id. The model passes `undefined` to the function that builds the answer. That function destructures its argument (`server/models/tree.js:60` to line 63, `server/models/Tag.js:38` to line 41).\
  So the 404 checks of these two handlers do not run for an unknown id (`server/handlers/treeHandler/index.js:79` to line 80, `server/handlers/tagHandler/index.js:82` to line 84).\
  `PATCH /captures/<id>/tags/<tag id>` and `PATCH /trees/<id>/tags/<tag id>` return an empty object. The repository `update` returns a row count, not a row (`server/repositories/CaptureTagRepository.js:35` to line 40, `server/repositories/TreeTagRepository.js:35` to line 40).
- **A capture links to a tree in two places.**\
  `PATCH /captures/<id>` with a `tree_id` makes the capture the latest capture of that tree. Then it writes the `tree_id` into the capture (`server/models/Capture.js:170` to line 186).\
  `POST /trees` and `PATCH /trees/<id>` with a `latest_capture_id` write the tree id into that capture (`server/models/tree.js:92` to line 98, `server/models/tree.js:107` to line 115).\
  The database checks that the `tree_id` of a capture names a tree (`database/migrations/sqls/20220810061329-add-capture-tree-id-up.sql:1`). It does not check the `latest_capture_id` of a tree (`git grep -n latest_capture_id -- database/migrations`, no foreign key).
- **The service bridges to the legacy schema.**\
  Creating a capture first approves the legacy tree through the legacy admin API (see Business Domains, Capture Ingestion).\
  Creating a grower account finds or creates a row of the `planter` table and stores its id as `reference_id` (`server/models/GrowerAccount.js:118` to line 135).\
  The organization filter of the capture list joins the `planter` table and the table `stakeholder.stakeholder` (`server/repositories/CaptureRepository.js:35` to line 53).\
  The migrations of this repo create neither table (`git grep -n "CREATE TABLE" -- database/migrations`). The integration tests create `public.planter` in a root hook (`__tests__/integration/grower_account/legacy-planter-creation.js:3` to line 23).
- **The settings come from environment variables.**\
  `server/server.js` loads `.env.<NODE_ENV>` with dotenv (`server/server.js:1`). `server/setup.js` sets the log level from `NODE_LOG_LEVEL`, else `info` (`server/setup.js:6` to line 10).\
  The code also reads `DATABASE_URL`, `DATABASE_SCHEMA`, `NODE_PORT`, `TREETRACKER_LEGACY_API_URL`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` (`git grep -n "process.env" -- server`).\
  The base deployment manifest sets only `DATABASE_URL` from a sealed secret and `DATABASE_SCHEMA=treetracker` (`deployment/base/deployment.yaml:31` to line 38).\
  So the pods run without `NODE_ENV` and skip `cors()`. They call the default URL of the legacy admin API (`server/services/LegacyAPIService.js:3` to line 5).\
  No file of the repo sets the three S3 variables (`git grep -n S3_ -- deployment .github`, 0 hits).
- **The Swagger document comes from the Joi schemas.**\
  `server/handlers/swaggerDoc.js` merges the paths of the five `docs.js` files into one OpenAPI 3.0.0 document. It reads the version from `package.json` (`server/handlers/swaggerDoc.js:23` to line 50).\
  Each `docs.js` file converts Joi schemas with joi-to-swagger (`server/handlers/captureHandler/docs.js:1` to line 14). `server/app.js` serves the document at `/docs` (`server/app.js:65`).\
  `docs/api/spec/treetracker.v1.yaml` is a different, hand-written file. No code loads it (`git grep -n treetracker.v1`, 0 hits).

## Guided Tour

The tour has 14 steps. The bold names are the tour titles in the graph.

1. **Project Overview**\
   Files: `README.md`, `package.json`\
   What to see: the README gives the database setup, the migrations, the layers, and the test commands (`README.md:20` to line 121). For its stale points, see Complexity Hotspots.
2. **Process Start and App Wiring**\
   Files: `server/server.js`, `server/setup.js`, `server/app.js`, and the endpoint node `GET *`\
   What to see: `server/app.js` mounts the content type check, `/assets`, `/docs`, the body parsers, the routers, and the error handler, in this order (`server/app.js:25` to line 71). Key Concepts describes the check and the version route.
3. **Routers and Error Plumbing**\
   Files: `server/routes/index.js`, `server/routes/captureRoutes.js`, `server/routes/treeRoutes.js`, `server/utils/utils.js`, `server/utils/HttpError.js`\
   What to see: `server/routes/index.js` exports an array of the five routers, and `server/app.js` mounts it at `/` (`server/routes/index.js:1` to line 7, `server/app.js:69`).\
   `server/routes/treeRoutes.js` registers `/trees/potential_matches` before `/trees/:tree_id`. So the literal path wins (`server/routes/treeRoutes.js:23` to line 30).
4. **Handlers and Joi Validation**\
   Files: `server/handlers/captureHandler/index.js`, `server/handlers/captureHandler/schemas.js`, the endpoint node `POST /captures`, `server/utils/helper.js`\
   What to see: each list handler splits `limit` and `offset` from the filter. The default page size is 100, from offset 0 (`server/utils/helper.js:32` to line 44).\
   The list answer holds the objects of the page, `links` with `next` and `prev`, and `query` with the count (`server/handlers/captureHandler/index.js:31` to line 42).\
   The capture list handler validates the query, but it then uses the raw query values, not the Joi result (`server/handlers/captureHandler/index.js:19` to line 23).
5. **Swagger API Documentation**\
   Files: `server/handlers/swaggerDoc.js`, `server/handlers/captureHandler/docs.js`, `docs/api/spec/treetracker.v1.yaml`\
   What to see: Key Concepts describes the two documents. The Swagger answer of `GET /captures` names a `tags` array, but the handler sends `captures`, `links`, and `query` (`server/handlers/captureHandler/docs.js:51` to line 68).\
   The hand-written file uses `/grower_account` and `/tags/{tagid}`, but the routes use `/grower_accounts` and `/tags/:tag_id` (`docs/api/spec/treetracker.v1.yaml:737`, `docs/api/spec/treetracker.v1.yaml:710`).
6. **Services and Transactions**\
   Files: `server/services/CaptureService.js`, `server/services/TreeService.js`, `server/services/GrowerAccountService.js`, `server/infra/database/Session.js`\
   What to see: Key Concepts describes the database session. `server/services/GrowerAccountImageService.js` opens no transaction, so its rollback checks do nothing (`server/services/GrowerAccountImageService.js:12` to line 53).
7. **Domain Models**\
   Files: `server/models/Capture.js`, `server/models/tree.js`, `server/models/Tag.js`, `server/models/CaptureTag.js`, `server/models/GrowerAccount.js`\
   What to see: `server/models/Capture.js` turns the query filters into a criteria object for its repository. `tree_associated` becomes a test for a null or a non-null `tree_id` (`server/models/Capture.js:56` to line 105).\
   The capture and the tree store the request coordinates as a PostGIS point with SRID 4326 (`server/models/Capture.js:137` to line 143, `server/models/tree.js:66` to line 76).
8. **Repositories and Knex**\
   Files: `server/repositories/BaseRepository.js`, `server/repositories/CaptureRepository.js`, `server/repositories/TreeRepository.js`, `server/infra/database/knex.js`\
   What to see: `BaseRepository` gives `getById`, a filter query with nested `and` and `or` groups, a count, `update`, and `create` (`server/repositories/BaseRepository.js:10` to line 119).\
   `CaptureRepository` adds the tag names of each capture as `tag_array` (`server/repositories/CaptureRepository.js:111` to line 118). Its date filters compare `captured_at` with `00:00` of the start date and `23:59:59` of the end date (`server/repositories/CaptureRepository.js:66` to line 81).
9. **Database Schema and Migrations**\
   Files: `database/migrations/20210218195106-capture.js`, and the table nodes `capture`, `tree`, `status`, and `tag`\
   What to see: 52 db-migrate migrations build the schema. 50 of them load an up and a down SQL file (`git ls-files 'database/migrations/*.js'`, `git ls-files 'database/migrations/sqls/*-up.sql'`).\
   The capture and the tree each have a geometry point and a geography point (`database/migrations/sqls/20210218195106-capture-up.sql:11`, `database/migrations/20210318003922-geography-capture.js:17`, `database/migrations/sqls/20210219043110-tree-up.sql:8`, `database/migrations/20210317210236-geography.js:17`).
10. **Grower Accounts and Organizations**\
   Files: the table nodes `grower_account` and `grower_account_org`, `docs/decisions/0001-grower-accounts-having-multiple-organizations.md`, `server/repositories/GrowerAccountRepository.js`\
   What to see: decision record 0001 chooses a link table, because the app lets a tracking session name an organization (`docs/decisions/0001-grower-accounts-having-multiple-organizations.md:11` to line 19).\
   The grower account list joins `grower_account_org` for the organization filter and the `organizations` array (`server/repositories/GrowerAccountRepository.js:16` to line 19, `server/repositories/GrowerAccountRepository.js:58` to line 75).\
   No server or seed code writes a row into `grower_account_org` (`git grep -n grower_account_org -- server database/seeds`, only reads). Only the grower account suite inserts one (`__tests__/integration/grower_account/grower_account.spec.js:106`).
11. **Legacy API and S3 Adapters**\
   Files: `server/services/LegacyAPIService.js`, `server/repositories/Legacy/PlanterRepository.js`, `server/services/GrowerAccountImageService.js`, `server/services/S3Service.js`, `server/infra/S3/s3.js`\
   What to see: `PlanterRepository.findUser` finds a `planter` row by phone or by email (`server/repositories/Legacy/PlanterRepository.js:10` to line 17). The code that creates a grower account passes the wallet as that value (`server/models/GrowerAccount.js:120`).\
   `S3Service.uploadImage` sends the file to the bucket in `S3_BUCKET` (`server/services/S3Service.js:3` to line 14). For the legacy admin API call and the upload flow, see Business Domains.
12. **Capture to Tree Matching**\
   Files: the endpoint node `GET /trees/potential_matches`, `__tests__/integration/tree/potential_matches.spec.js`, the table node `capture_tree_match`, `database/seed-cli.js`, `docs/api/spec/matcheing-tool-test-case.md`\
   What to see: the materialized view `capture_tree_match` counts the trees within 6 meters of each capture. It counts a tree only when the capture time is more than 30 days after the creation time of the tree (`database/migrations/sqls/20230501015815-materialized-view-capture-match-up.sql:1` to line 23).\
   The migration creates the view `WITH NO DATA`. No code of the repo refreshes it (`git grep -n -i "refresh materialized"`, 0 hits).\
   The QA guide tells testers how to make test data with the seed tool workflow (`docs/api/spec/matcheing-tool-test-case.md:5` to line 11).
13. **Integration Tests and CI**\
   Files: `__tests__/integration/capture/capture.spec.js`, `__tests__/utils.js`, `.github/workflows/treetracker-api-pull-request-ci.yml`\
   What to see: the suites send HTTP requests to the app with supertest and need a real PostgreSQL database with PostGIS (`__tests__/integration/capture/capture.spec.js:1` to line 10, `__tests__/utils.js:1` to line 13).\
   `__tests__/integration/capture/capture.spec.js` replaces the legacy tree approval with a sinon stub (`__tests__/integration/capture/capture.spec.js:62` to line 66).\
   The workflow "API CI for New Pull Requests" runs on each pull request to `main`. It runs `npm ci`, ESLint, the migrations, and `npm run test` against a `postgis/postgis` service (`.github/workflows/treetracker-api-pull-request-ci.yml:4` to line 60).
14. **Build and Deployment**\
   Files: `.github/workflows/treetracker-api-build-deploy-dev.yml`, `Dockerfile`, `deployment/base/kustomization.yaml`, `deployment/base/mapping.yaml`, `deployment/base/database-migration-job.yaml`\
   What to see: the workflow "Service CI/CD Pipeline" runs on each push to `main`. Its `test` job runs the checks of step 13, unless the head commit message has `skip-ci` (`.github/workflows/treetracker-api-build-deploy-dev.yml:3` to line 56).\
   Its `release` job runs semantic-release, then builds `Dockerfile` and pushes the Docker image `greenstand/<repo>:<version>` (`.github/workflows/treetracker-api-build-deploy-dev.yml:58` to line 107).\
   Then it sets that tag in `deployment/overlays/development` and pushes the change (`.github/workflows/treetracker-api-build-deploy-dev.yml:117` to line 131). It commits only when the head commit message has no `chore` (`.github/workflows/treetracker-api-build-deploy-dev.yml:120` to line 122).\
   The Ambassador Mapping sends paths under `/treetracker/` to the service without that prefix (`deployment/base/mapping.yaml:6` to line 8).\
   The migration job runs `db-migrate up` as an Argo CD PostSync hook (`deployment/base/database-migration-job.yaml:5` to line 7, `deployment/base/database-migration-job.yaml:30` to line 31).

## File Map (by layer)

**Application Bootstrap and Utilities**

- `server/server.js`: the process entry. It loads the env file, sets the log level, and starts the app.
- `server/setup.js`: the log level.
- `server/app.js`: the Express app with the content type check, `/assets`, `/docs`, the routers, the error handler, and the version route.
- `server/utils/utils.js`: `handlerWrapper` and `errorHandler`.
- `server/utils/HttpError.js`: the error class with an HTTP code.
- `server/utils/helper.js`: the page helpers for `limit`, `offset`, and the `next` and `prev` links.

**API Layer**

- `server/routes/index.js`: the array of the five routers.
- `server/routes/captureRoutes.js`, `server/routes/treeRoutes.js`, `server/routes/tagRoutes.js`, `server/routes/growerAccountRoutes.js`: the routes of captures, trees, tags, and grower accounts.
- `server/routes/growerAccoutImageRoutes.js`: the routes of grower account images. The file name has the typo "Accout". Multer stores the upload in `tmp/img/` with a limit of 500000 bytes (`server/routes/growerAccoutImageRoutes.js:5` to line 20).
- `server/handlers/*/index.js`: the handlers.
- `server/handlers/*/schemas.js`: the Joi schemas.
- `server/handlers/*/docs.js`, `server/handlers/swaggerDoc.js`: the Swagger document.

**Service Layer**

- `server/services/CaptureService.js`, `server/services/TreeService.js`, `server/services/TagService.js`, `server/services/GrowerAccountService.js`: the services of captures, trees, tags, and grower accounts.
- `server/services/CaptureTagService.js`, `server/services/TreeTagService.js`: the services of capture tags and tree tags.
- `server/services/GrowerAccountImageService.js`, `server/services/S3Service.js`: the upload of grower account images to S3.
- `server/services/LegacyAPIService.js`: the approval call to the legacy admin API.

**Domain Model Layer**

- `server/models/Capture.js`, `server/models/tree.js`: the capture and tree rules, the filters, and the potential matches.
- `server/models/GrowerAccount.js`, `server/models/GrowerAccountImage.js`: the grower account rules and the rows of grower account images.
- `server/models/Tag.js`, `server/models/CaptureTag.js`, `server/models/TreeTag.js`: the tag rules and the duplicate checks of capture tags and tree tags.

**Data Access Layer**

- `server/repositories/BaseRepository.js`: the generic table repository.
- `server/repositories/CaptureRepository.js`: the capture list with its filters and tag names.
- `server/repositories/TreeRepository.js`: the PostGIS query of the potential matches.
- `server/repositories/GrowerAccountRepository.js`: the grower account list with organizations and active images, and `updateInfo` by wallet.
- `server/repositories/CaptureTagRepository.js`, `server/repositories/TreeTagRepository.js`: the reads of capture tags and tree tags with tag names, and the updates by both ids.
- `server/repositories/TagRepository.js`, `server/repositories/GrowerAccountImageRepository.js`: thin repositories with no SQL of their own.
- `server/repositories/Legacy/PlanterRepository.js`: the `planter` table.
- `server/infra/database/knex.js`, `server/infra/database/Session.js`: the Knex pool and the database session.
- `server/infra/S3/s3.js`: the S3 client.

**Database Schema and Data Tooling**

- `database/migrations/*.js`, `database/migrations/sqls/`: the db-migrate migrations.
- `database/seeds/0*.js`, `database/seeds/data/`: the Knex seeds and their JSON data. `knexfile.js` runs them with `DATABASE_URL_SEEDER` (`knexfile.js:4` to line 10).
- `database/seed-cli.js`, `database/seeds/cli/seed.js`: the seed tool for the matching tool (see Business Domains).
- `database/etl/create-grower-account-from-legacy.sql`: the import of grower accounts from the legacy tables (see Business Domains).
- `tools/create-grower.sql`, `tools/create-testing-data.sql`: developer SQL (see Complexity Hotspots).
- `database/database.json.example`, `scripts/setup-dev-database-passwords.sh`, `scripts/vars.sh`: the files for the local db-migrate settings.

**Test Layer**

- `__tests__/integration/*/*.spec.js`: the suites for captures, trees, potential matches, tags, and grower accounts.
- `__tests__/integration/grower_account/legacy-planter-creation.js`: the root hook that creates `public.planter`.
- `__tests__/utils.js`: the helpers that insert and delete trees and captures through Knex.
- `__tests__/mock/`: the JSON fixtures.
- `server/repositories/BaseRepository.spec.js`: unit tests with mock-knex.
- `server/app.spec.js`: a placeholder. All its requests and checks are in comments (`server/app.spec.js:1` to line 16).

**Deployment and CI/CD**

- `Dockerfile`, `.dockerignore`: the Docker image. It runs `npm ci` and starts `node .` (`Dockerfile:1` to line 8).
- `deployment/base/`: the deployment manifest with 2 replicas, the Kubernetes service, and the Mapping. It also holds the two sealed database secrets, the migration job, and a ClusterRole with its binding.
- `deployment/overlays/development/`: one replica, CORS for any origin, and the Docker image tag (`deployment/overlays/development/deployment.yaml:8`, `deployment/overlays/development/mapping.yaml:6` to line 7).
- `deployment/overlays/test/`: CORS for one origin and the Docker image tag (`deployment/overlays/test/mapping.yaml:6` to line 7).
- `deployment/overlays/production/`: the database secrets and the Docker image tag only.
- `.github/workflows/treetracker-api-pull-request-ci.yml`, `.github/workflows/treetracker-api-build-deploy-dev.yml`: the pull request checks and the release (see Guided Tour steps 13 and 14).
- `.github/workflows/treetracker-api-deploy-dev.yml`, `.github/workflows/treetracker-api-deploy-test.yml`, `.github/workflows/treetracker-api-deploy-prod.yml`: three manual workflows. Each sets a given tag in one overlay and pushes the change (`.github/workflows/treetracker-api-deploy-prod.yml:3` to line 33).
- `.github/workflows/test-tool.yml`, `.github/workflows/test-tool-test-env.yml`: the seed tool workflows (see Complexity Hotspots).

**Project Configuration**

- `package.json`: the scripts, the dependencies, and the Node range.
- `.releaserc`: semantic-release on `main`. It commits `docs`, `package.json`, and `CHANGELOG.md` with `[skip ci]` (`.releaserc:2` to line 13).
- `.huskyrc`, `commitlint.config.js`: commitlint on each commit message and ESLint before each commit (`.huskyrc:1`).
- `.prettierrc.json`, `.eslintignore`, `.npmrc`: the format, lint, and npm settings.
- `CODEOWNERS`: the GitHub sample file with placeholder owners.

**Documentation**

- `README.md`: the setup, the layers, and the test commands.
- `CHANGELOG.md`: the release notes from 1.0.0 to 1.34.1.
- `docs/decisions/0001-grower-accounts-having-multiple-organizations.md`: the decision on the organizations of a grower account.
- `docs/api/spec/matcheing-tool-test-case.md`: the QA guide of the matching tool. The file name has the typo "matcheing".
- `docs/api/spec/treetracker.v1.yaml`: the hand-written OpenAPI file (see Key Concepts).
- `assets/greenstand.webp`: the logo in the top bar of `/docs` (`server/app.js:52` to line 63).

## Complexity Hotspots

The graph rates 4 file-level nodes as complex and 51 as moderate. The line counts come from `wc -l`.

- **Capture code**\
  Files: `server/models/Capture.js` (189 lines), `server/repositories/CaptureRepository.js` (154), `server/handlers/captureHandler/index.js` (186)\
  Why: the capture list has ten filters, two sort fields, and a raw SQL part for the organization filter (`server/handlers/captureHandler/schemas.js:35` to line 50, `server/repositories/CaptureRepository.js:35` to line 53).\
  Note: the two matching filters keep only the captures in `capture_tree_match`. The code ignores their values (`server/repositories/CaptureRepository.js:56` to line 64). The view is empty until a person refreshes it (see Guided Tour step 12).
- **Grower account code**\
  Files: `server/models/GrowerAccount.js` (195), `server/repositories/GrowerAccountRepository.js` (106), `server/handlers/growerAccountHandler/index.js` (127)\
  Why: creating one grower account uses the `grower_account` table and the `planter` table in one transaction (`server/models/GrowerAccount.js:99` to line 139, `server/services/GrowerAccountService.js:22` to line 36).\
  Note: the list counts by the `organization_id` field of the grower account. The list rows filter by the `grower_account_org` links. So with an organization filter, the count and the rows can differ (`server/models/GrowerAccount.js:84` to line 89, `server/repositories/GrowerAccountRepository.js:16` to line 19).
- **Handlers and Swagger files**\
  Files: `server/handlers/treeHandler/docs.js` (288), `server/handlers/captureHandler/docs.js` (239), `server/handlers/treeHandler/index.js` (186)\
  Why: the graph lists 9 functions in `server/handlers/treeHandler/index.js` and 8 Joi schemas in `server/handlers/treeHandler/schemas.js` (the knowledge graph). Guided Tour step 5 names a gap between the Swagger file and the handler.\
  Note: the tree schema accepts a latitude from 0 to 90 and a longitude from 0 to 180 (`server/handlers/treeHandler/schemas.js:7` to line 8). The capture schema accepts -90 to 90 and -180 to 180 (`server/handlers/captureHandler/schemas.js:7` to line 8).
- **Integration suites**\
  Files: `__tests__/integration/capture/capture.spec.js` (428), `__tests__/integration/grower_account/grower_account.spec.js` (228), `__tests__/integration/tree/tree.spec.js` (214)\
  Why: the suites share one database and delete rows in their `after` hooks (`__tests__/integration/capture/capture.spec.js:46` to line 52).\
  Note: `npm test` does not run `server/app.spec.js` (`package.json:15`, `package.json:18`, `package.json:21`). The globs of `npm run test-unit` match no file (`package.json:17`, `git ls-files '*.spec.js'`).
- **Large seed data**\
  Files: `database/seeds/data/20220210-Captures.json` (462385), `database/seeds/data/20220130-Captures.json` (475002)\
  Why: these files are the two complex data nodes of the graph. `database/seeds/02_table_captures.js` inserts the 2022-02-10 file in batches of 1000 (`database/seeds/02_table_captures.js:2` to line 28).\
  Note: no code loads `20220130-Captures.json`, `20220130-Trees.json`, or `database/seeds/data/mocks.js` (`git grep -n "20220130-Captures\|20220130-Trees\|data/mocks"`, 0 hits).
- **Seed tool workflows**\
  Files: `.github/workflows/test-tool.yml` (28), `.github/workflows/test-tool-test-env.yml` (28)\
  Why: the only trigger of the workflows "Test Tool for Dev Env" and "Test Tool for Test Env" is `workflow_dispatch`, with a `command` input (`.github/workflows/test-tool.yml:1` to line 8, `.github/workflows/test-tool-test-env.yml:1` to line 8).\
  Note: each `seed` job has an `if: |` block that mixes plain text with a `${{ }}` part (`.github/workflows/test-tool.yml:16` to line 19, `.github/workflows/test-tool-test-env.yml:16` to line 19).\
  The job runs `npm run seed-cli -- <command>` with `kubectl exec` in the deployment `treetracker-api`. The cluster name and the namespace come from secrets (`.github/workflows/test-tool.yml:20` to line 28).\
  Note: `create-capture` keeps the `reference_id` of the first capture in the fixture (`database/seeds/cli/seed.js:14` to line 16). The database allows one capture for each `reference_id` (`database/migrations/sqls/20220820032302-add-reference-id-unique-up.sql:1`). So a second `create-capture` in the same database fails.
- **Schema leftovers**\
  Files: `database/migrations/sqls/20210219042951-domain-event-up.sql`, `database/migrations/sqls/20230501015815-materialized-view-capture-match-up.sql`\
  Why: the `domain_event` table has partitions by status. The `sent` and `handled` partitions have year partitions for 2021 to 2023 only (`database/migrations/sqls/20210219042951-domain-event-up.sql:2` to line 25). No code outside the migrations reads or writes it (`git grep -n domain_event`, only migration hits).
- **Stale docs and config**\
  `README.md:1` and `README.md:3` are template text. `README.md:12` gives a placeholder clone URL. `README.md:73` calls the service "Wallet API". `README.md:68` links `/layers.png`, which the repo does not have.\
  `README.md:44` to line 47 asks for a `.env` file. `server/server.js` reads `.env.<NODE_ENV>` instead (see Project Overview).\
  `README.md:124` says that the seeds only add data. `database/seeds/00_job_database_cleaner.js`, `database/seeds/02_table_captures.js`, and `database/seeds/03_table_trees.js` delete rows first (`database/seeds/00_job_database_cleaner.js:2` to line 6, `database/seeds/02_table_captures.js:12` to line 13, `database/seeds/03_table_trees.js:4` to line 5).\
  `README.md:149` says that `test-watch` stops at the first error. Only `test-watch-debug` has the bail flag `-b` (`package.json:22` to line 23).\
  `README.md:160` names `npm run server-test`. `package.json` has no such script (`package.json:10` to line 29). `README.md:155` links the API spec of another repo.\
  `scripts/setup-dev-database-passwords.sh` copies `.env.test.example` and `.env.development.example` (`scripts/setup-dev-database-passwords.sh:14`, `scripts/setup-dev-database-passwords.sh:18`). The repo has no such files, and `.gitignore:3` ignores `.env*`.\
  `tools/create-grower.sql` writes `wallet_id` and `name`. Later migrations dropped `wallet_id` and renamed `name` (`database/migrations/sqls/20220204225428-drop-wallet-id-grower-account-up.sql:2`, `database/migrations/sqls/20220124203531-update-grower-account-name-up.sql:1`).\
  `tools/create-testing-data.sql` writes `grower_photo_url` and `grower_username`, which a later migration dropped (`tools/create-testing-data.sql:11` to line 12, `database/migrations/sqls/20220203193500-drop-grower-username-photo-url-up.sql:2` to line 3).\
  `package.json` lists `express-validator`, `body-parser`, `express-async-handler`, and `expect`, but no code requires them (`package.json:39`, `package.json:43`, `package.json:46` to line 47, `git grep -n "require('express-validator')"`, 0 hits).\
  `package.json:93` and `package.json:95` keep the placeholder `{project}` in the URLs. `CODEOWNERS` is the GitHub sample with placeholder owners (`CODEOWNERS:1` to line 38).\
  The deployment manifest declares the container port 80, but the app listens on 3006. The Kubernetes service sends port 80 to 3006 (`deployment/base/deployment.yaml:29` to line 30, `deployment/base/service.yaml:11` to line 12).\
  `deployment/base/kustomization.yaml` does not list `namespace.yaml` (`deployment/base/kustomization.yaml:1` to line 9). No manifest or script names the ClusterRole `k8s-wait-for` outside its two files. No container runs a wait-for tool (`git grep -n wait-for`, only the two role files).\
  `deployment/overlays/test` pins the Docker image tag 1.33.4. The `development` and `production` overlays pin 1.34.1 (`deployment/overlays/test/kustomization.yaml:7`, `deployment/overlays/development/kustomization.yaml:8`, `deployment/overlays/production/kustomization.yaml:6`).\
  The CORS rules of the `development` and `test` overlays allow GET, POST, PATCH, and OPTIONS, not PUT (`deployment/overlays/development/mapping.yaml:8`, `deployment/overlays/test/mapping.yaml:8`).\
  The input of the three deploy workflows has the name `environment`, but it holds a git tag (`.github/workflows/treetracker-api-deploy-dev.yml:5` to line 8).

## Business Domains

The domain graph has 4 domains, 17 flows, 93 steps, and 5 cross-domain links. The bold names are the flow labels in the graph.

**Capture Management**: this domain covers the captures. Captures link to grower accounts, trees, and tags.

- **Capture Ingestion** (entry: `POST /captures`)\
  Joi requires the ids of the capture, the session, the grower account, and the device configuration. It also requires the image URL, the coordinates, the GPS accuracy, the `reference_id`, and `captured_at` (`server/handlers/captureHandler/schemas.js:3` to line 33).\
  The handler needs an `Authorization` header, else HTTP 422. A legacy integer species id (`species_id_int`) needs the species UUID too (`server/handlers/captureHandler/index.js:51` to line 59).\
  The service first sends a PATCH to the legacy admin API that sets the legacy tree to approved and active. The call passes on the `Authorization` header of the request (`server/services/LegacyAPIService.js:18` to line 36).\
  The path has `organization/<id>/` when the request has the legacy organization id (`server/services/LegacyAPIService.js:7`). A failed call stops the flow before any database work (`server/services/CaptureService.js:27` to line 44).\
  The service then removes the legacy fields. It stores the age `over_two_years` as 2 and any other age as 0 (`server/services/CaptureService.js:38` to line 42). Key Concepts gives the rule for a known capture id.
- **Capture Query** (entry: `GET /captures`)\
  Guided Tour step 4 gives the page rules. The default sort is `created_at`, descending. `order_by` can also be `captured_at` (`server/repositories/CaptureRepository.js:124` to line 127, `server/handlers/captureHandler/schemas.js:44`).\
  An organization filter keeps a capture with that planting organization. It also keeps a capture whose grower has a `planter` row in that organization (`server/repositories/CaptureRepository.js:35` to line 53).\
  The tag names come from all capture tags, deleted ones included (`server/repositories/CaptureRepository.js:113` to line 118).
- **Capture Update** (entry: `PATCH /captures/:capture_id`)\
  Joi accepts only `tree_id` and `status`, both as free strings (`server/handlers/captureHandler/schemas.js:52` to line 55). The database type of `status` accepts only `active` and `deleted` (`database/migrations/sqls/20211219213129-update-capture-status-up.sql:2`). Key Concepts describes the link to the tree.

**Tree Management**: this domain covers the trees, the potential matches, and the seed tool for the matching tool.

- **Tree Registration** (entry: `POST /trees`)\
  Joi requires the tree id, the latest capture id, the image URL, the coordinates, and the GPS accuracy (`server/handlers/treeHandler/schemas.js:3` to line 22). For the coordinate range, see Complexity Hotspots. The new tree gets HTTP 201 (`server/models/tree.js:88` to line 103).
- **Tree Update** (entry: `PATCH /trees/:tree_id`)\
  Joi accepts the latest capture id, the image URL, the species, the morphology, the age, and the status (`server/handlers/treeHandler/schemas.js:24` to line 31). Key Concepts describes the link to the capture.
- **Tree Query** (entry: `GET /trees`)\
  Joi accepts only `limit` and `offset` (`server/handlers/treeHandler/schemas.js:54` to line 57). The list holds only active trees (`server/models/tree.js:48` to line 58).
- **Capture-to-Tree Matching** (entry: `GET /trees/potential_matches`)\
  Joi needs a `capture_id` UUID and rejects other parameters (`server/handlers/treeHandler/schemas.js:37` to line 39).\
  The query compares the geography points with `ST_DWithin`. It leaves out the tree of the capture and does not test the status of a tree (`server/repositories/TreeRepository.js:12` to line 35).\
  Each potential match gets its captures, without deleted captures. The answer is `{ matches }` with HTTP 200 (`server/models/tree.js:133` to line 140, `server/handlers/treeHandler/index.js:64` to line 67).
- **Matching Test Data Seeding** (entry: `npm run seed-cli -- create-capture` or `create-tree`)\
  `create-capture` needs a date, an organization, a latitude, a longitude, and a grower account. `create-tree` needs a capture id (`database/seed-cli.js:27` to line 60).\
  `create-tree` inserts a tree from the capture and writes the new tree id into the capture (`database/seeds/cli/seed.js:36` to line 67). For the workflows and the `reference_id` limit, see Complexity Hotspots.

**Grower Account Management**: this domain covers the grower accounts, their organizations, and their images.

- **Grower Account Registration** (entry: `POST /grower_accounts`)\
  Joi requires the wallet, the first and last name, the coordinates, the image URL, and `first_registration_at` (`server/handlers/growerAccountHandler/schemas.js:13` to line 30). The handler needs a phone or an email, else HTTP 422 (`server/handlers/growerAccountHandler/index.js:50` to line 52).\
  A new grower account gets HTTP 201 and a link to a `planter` row (see Key Concepts). The new `planter` row holds the names, the phone, the email, and the UUID of the grower account (`server/models/GrowerAccount.js:122` to line 130).
- **Grower Account Upsert** (entry: `PUT /grower_accounts`)\
  The handler uses the registration schema and the phone or email rule (`server/handlers/growerAccountHandler/index.js:103` to line 110).\
  When an active grower account has the wallet, the model updates its names, contact data, `about`, gender, and coordinates, with HTTP 200 (`server/models/GrowerAccount.js:164` to line 184).\
  Else it runs the registration (`server/models/GrowerAccount.js:185` to line 189). So a deleted grower account with that wallet comes back unchanged.
- **Grower Account Query** (entry: `GET /grower_accounts`)\
  Joi accepts at most 100 grower accounts for each page and filters by organization, id, wallet, bulk pack file name, and `show_in_map` (`server/handlers/growerAccountHandler/schemas.js:3` to line 11).\
  Each row holds the organization ids and the active images of the grower account (`server/repositories/GrowerAccountRepository.js:58` to line 82). For the count, see Complexity Hotspots.
- **Grower Account Image Upload** (entry: `POST /grower_accounts/image`)\
  Multer accepts one `image` file with a jpeg, jpg, png, or webp MIME type (`server/routes/growerAccoutImageRoutes.js:10` to line 19). The form must hold only a `grower_account_id` UUID (`server/handlers/growerAccountImageHandler/index.js:11` to line 14).\
  The service uploads the file to S3 with the key `treetracker_grower_account_image/<time>_<grower account id>` (`server/services/GrowerAccountImageService.js:15` to line 19).\
  It stores the S3 URL as a new active grower account image, deletes the temporary file, and answers HTTP 201 (`server/services/GrowerAccountImageService.js:21` to line 29, `server/handlers/growerAccountImageHandler/index.js:23`).\
  `PATCH /grower_accounts/image/<image id>` sets the `active` flag of one grower account image (`server/handlers/growerAccountImageHandler/index.js:27` to line 44).
- **Legacy Grower Account Import** (entry: `database/etl/create-grower-account-from-legacy.sql`, run by hand)\
  The query makes one grower account for each wallet. The wallet is the phone of the grower, else the email (`database/etl/create-grower-account-from-legacy.sql:16` to line 17).\
  It skips wallets that have a grower account, and growers with no phone and no email (`database/etl/create-grower-account-from-legacy.sql:46` to line 51).\
  An inner join on the legacy `trees` table leaves out a grower with no row there (`database/etl/create-grower-account-from-legacy.sql:39` to line 45).

**Tagging**: this domain covers the tags, the capture tags, and the tree tags.

- **Tag Creation** (entry: `POST /tags`)\
  Joi requires `name` and `isPublic`. `owner_id` is optional (`server/handlers/tagHandler/schemas.js:9` to line 13).\
  A tag with the same name and owner gives HTTP 422, deleted tags included. A new tag gets HTTP 201 (`server/models/Tag.js:43` to line 56, `server/handlers/tagHandler/index.js:50`).\
  For tags with an owner, the database allows one tag for each pair of name and owner. PostgreSQL does not compare an empty owner (`database/migrations/sqls/20220412072449-update-tag-unique-constraint-up.sql:2`, `database/migrations/sqls/20220411233052-add-owner-id-to-tag-up.sql:1`).
- **Tag Listing** (entry: `GET /tags`)\
  Joi accepts at most 100 tags for each page and an `owner_id` filter (`server/handlers/tagHandler/schemas.js:3` to line 7). The list and the count hold only active tags (`server/models/Tag.js:25` to line 36).
- **Capture Tag Assignment** (entry: `POST /captures/:capture_id/tags`)\
  The body holds a `tags` list of at least one tag UUID (`server/handlers/captureHandler/schemas.js:66` to line 68).\
  A tag with an active capture tag on the capture gives HTTP 400. Else the model inserts all capture tags in one insert, and the handler answers HTTP 204 (`server/models/CaptureTag.js:41` to line 57, `server/handlers/captureHandler/index.js:135`).\
  The database allows one capture tag for each pair of capture and tag, deleted ones included (`database/migrations/sqls/20211222232655-add-capture-tag-unique-up.sql:1` to line 2). So a second POST of a deleted capture tag fails in the database. A PATCH with `status: active` restores it.
- **Tree Tag Assignment** (entry: `POST /trees/:tree_id/tags`)\
  The rules are the same as for capture tags, with the table `tree_tag` (`server/models/TreeTag.js:41` to line 57, `database/migrations/sqls/20211222232830-add-tree-tag-unique-up.sql:1` to line 2).
