# Onboarding Guide: treetracker-infrastructure

_Generated from the Understand-Anything knowledge graph and domain graph. Source commit `b2a0065`. The writer checked each claim in the source._

> Since commit `a740d11` of the last guide, 7 commits changed 9 files. Five commits changed Keycloak: the registration page, the login theme, the Dockerfile, the image tags, and a database pool (see Key Concepts). One commit added a Sealed Secret for the database connection URI of OpenProject. One commit gave the two wallet app CloudFormation templates a `.html` path rewrite, a 404 page, an alias, and a certificate.

## Project Overview

treetracker-infrastructure holds the cloud infrastructure of the Treetracker project (`README.md:3`). A separate ADR repo holds the decisions behind it (`README.md:5` to line 6). The repo has Terraform stacks, Kubernetes manifests with Kustomize overlays, Ansible playbooks, two CloudFormation templates, and operator scripts (`git ls-files`). An operator is a person who runs a script or a playbook by hand from a workstation (see Key Concepts).

This guide uses the terms of the domain graph and the estate glossary. The DOKS clusters are the three DigitalOcean Kubernetes clusters. The shared database is the `treetracker` database on the managed Postgres cluster `treetracker-cluster` (`database/terraform/database.tf:2` to line 9, lines 64 to 67). Ambassador is the API gateway of each DOKS cluster. Keycloak is the identity server. The glossary calls it Sign-in.

The code names the environments in more than one way. Most Terraform folders use `dev`, `test`, and `prod`. The `api_gateway/terraform/environments` folders use `development` and `production`. The Keycloak overlays, the pgpool overlays, and the Airflow inventories use `development`, `test`, and `production` (`git ls-files kubernetes/terraform api_gateway/terraform/environments keycloak/lib/kubernetes/overlays pgpool/deployment/overlays airflow/environments`). This guide always uses the name of the folder, overlay, or inventory at hand.

- **Repository**\
  Branch and commit: `master`, `b2a0065` of 2026-10-17 (`git log -1`)\
  Files: 369 tracked files (`git ls-files`). 29 of them are git symlinks (`git ls-files -s`, mode 120000). Each symlink points from a path in a `dev`, `test`, or `production` folder to a sibling folder.\
  License: GNU General Public License version 2 (`LICENSE:1` to line 2)
- **Languages and tools**\
  Languages of the knowledge graph: config, CSS, Dockerfile, FTL, HTML, JavaScript, Markdown, properties, Python, shell, Terraform, and YAML\
  Frameworks of the knowledge graph: Docker, GitHub Actions, and Terraform\
  Other tools in the code: Kustomize, Ansible with Helm charts, CloudFormation, kubeseal, and doctl (`keycloak/lib/kubernetes/base/kustomization.yaml:1` to line 9, `airflow/roles/airflow/tasks/main.yml:91` to line 97, `web-apps/cloudformation/wallet-app/wallet-app-prod/infrastructure.yaml:2`, `sealed-secrets/scripts/create-secret.sh:55`, `scripts/doctl_setup.sh:9`)
- **Clouds**\
  DigitalOcean: the DOKS clusters, the managed Postgres cluster, the bastion, the ingress hosts, and the monitoring droplet (`kubernetes/terraform/dev/cluster.tf:3`, `database/terraform/database.tf:2`, `bastion/bastion.tf:1` to line 2, `api_gateway/terraform/environments/development/dns.tf:10`, `monitoring/terraform/monitoring-nodes.tf:1`)\
  AWS: the IAM users, the static websites, the wallet app stack, the backup bucket, and the earnings upload buckets (`aws_access/terraform/users.tf:1`, `web-apps/terraform/prod-web-map.tf:1` to line 2, `web-apps/cloudformation/wallet-app/wallet-app-prod/infrastructure.yaml:39` to line 41, `database-backup-storage/production-backups.tf:1` to line 2, `terraform/earnings/prod/main.tf:21` to line 24)
- **Quick start**\
  Access: `scripts/README.md` tells how to log in with doctl and save the kubeconfig of a DOKS cluster (lines 1 to 9).\
  Keys: before a run, source the key script of the stack, for example `database/terraform/setup_keys.sh` (`database/terraform/README.md:7` to line 11). It reads the keys of the remote state backend from `~/.netrc` (`database/terraform/setup_keys.sh:6` to line 8).\
  Terraform: run `terraform init`, `terraform plan`, and `terraform apply` in the stack folder (`database/terraform/README.md:15` to line 19). The `database-grants` roots also need `-backend-config=backend-config.tfvars` and `-var-file=<env>.env.tfvars` (`database-grants/terraform/README.md:47` to line 61).\
  Ansible: run a playbook from its folder, for example `ansible-playbook airflow-playbook.yml -i environments/development` (`airflow/README.md:56` to line 57). The playbooks need doctl, helm, Ansible, and the `community.kubernetes` collection (`airflow/README.md:18` to line 26).\
  Format check: `pre-commit run --all-files` runs the `terraform_fmt` hook (`README.md:19` to line 23, `.pre-commit-config.yaml:6`).
- **Graph size**\
  Files: 334 file-level nodes. The knowledge graph leaves out 35 tracked files: the git symlinks of the Repository item, `LICENSE`, and 5 `.gitignore` files.\
  Nodes and edges: 672 and 1053 (467 resource nodes, 2 function nodes)\
  Complexity of the file-level nodes: 1 complex, 29 moderate, 304 simple\
  Layers: 8. Tour: 15 steps.\
  Domains: 6 domains, 30 flows, 173 steps

How the parts fit:

- Terraform creates the DOKS clusters, one for each folder of `kubernetes/terraform/` (see Key Concepts).
- Terraform creates the managed Postgres cluster and its firewall (see Key Concepts).
- A second Terraform stack creates the microservice schemas and the database roles in the shared database (`database-grants/terraform/prod/main.tf:2` to line 109).
- An operator seals the database connection of each service into a Sealed Secret (`sealed-secrets/scripts/create-database-secret.sh:6` to line 9).
- Ansible playbooks, Kustomize overlays, Terraform, and one plain manifest put the shared services into the DOKS clusters. The services are the API gateway, Keycloak, pgpool, the message broker, Solr, Airflow, CKAN, OpenProject, the metrics stack, Loki, and Jaeger (see Architecture Layers).
- Ambassador Mappings publish the web UIs under paths on the ingress host of each cluster (see Key Concepts).
- On AWS, Terraform and CloudFormation serve the static websites. Terraform also creates the AWS storage buckets and IAM users (see Business Domains).

## Architecture Layers

The counts are file-level nodes. The bold names are the layer labels in the knowledge graph.

- **DigitalOcean Cluster and Database Foundation** (27)\
  This layer holds the Terraform stacks of the DOKS clusters, the managed Postgres cluster, and the bastion.\
  Key files: `kubernetes/terraform/dev/cluster.tf`, `kubernetes/terraform/prod/cluster.tf`, `database/terraform/database.tf`, `bastion/bastion.tf`
- **PostgreSQL Roles and Schema Grants** (60)\
  This layer holds the `database-grants/terraform` roots of `dev`, `test`, and `prod`, the `microservice_schema` module, the schema folders, and the roles outside the module.\
  Key files: `database-grants/terraform/prod/main.tf`, `database-grants/terraform/prod/modules/microservice_schema/main.tf`, `database-grants/terraform/prod/read-only-user.tf`, `database-grants/terraform/dev/main.tf`
- **AWS Access, Storage and Static Hosting** (43)\
  This layer holds the IAM users, the static websites, and the wallet app templates. It also holds the image CDN distribution, the backup bucket, and the earnings upload buckets.\
  Key files: `aws_access/terraform/users.tf`, `web-apps/terraform/prod-web-map.tf`, `web-apps/cloudformation/wallet-app/wallet-app-prod/infrastructure.yaml`, `terraform/earnings/prod/main.tf`
- **API Gateway and Identity** (56)\
  This layer holds the Ansible roles of the API gateway and its basic auth service, and the ingress host DNS. It also holds Keycloak with its image, custom theme, and overlays.\
  Key files: `api_gateway/roles/ambassador/tasks/main.yml`, `api_gateway/terraform/environments/development/dns.tf`, `keycloak/lib/docker/Dockerfile`, `keycloak/lib/kubernetes/base/deployment.yaml`, `keycloak/deploy.sh`
- **In-Cluster Data, Messaging and App Services** (68)\
  This layer holds pgpool, the message broker, Solr, Airflow, CKAN, and OpenProject.\
  Key files: `pgpool/deployment/base/kustomization.yaml`, `rabbitmq/deployment/base/definition.yaml`, `solr/solr_chart/main.tf`, `airflow/roles/airflow/tasks/main.yml`, `openproject/deployment.yaml`
- **Monitoring, Logging and Tracing** (37)\
  This layer holds the playbooks of the metrics stack, Loki, the metrics server, and Jaeger. It also holds the monitoring droplet stack and the BotKube notes.\
  Key files: `monitoring/roles/prometheus_operator/files/values.yaml`, `monitoring/roles/loki/files/values.yaml`, `tracing/simple-tracing-playbook.yml`, `monitoring/terraform/monitoring-nodes.tf`
- **Operator Tooling and Secret Sealing** (38)\
  This layer holds the operator scripts, the Terraform wrapper scripts, the Sealed Secret scripts, the Sealed Secrets web UI, and the image lister.\
  Key files: `scripts/doctl_setup.sh`, `sealed-secrets/scripts/create-secret.sh`, `terraform/scripts/plan-prod.sh`, `tag_lister/list_tags_for_deployments.py`
- **Repository Docs and CI** (5)\
  This layer holds the README, the GitHub Pages overview, and the format check.\
  Key files: `README.md`, `docs/index.md`, `.pre-commit-config.yaml`, `.github/workflows/pre-commit.yaml`

## Key Concepts

- **An operator runs each stack by hand.**\
  The repo has one workflow (`git ls-files .github`). It only checks the Terraform format (see Guided Tour, step 15). So no workflow applies Terraform or deploys a workload.\
  Each Terraform root keeps its own remote state. The DigitalOcean stacks use Spaces buckets, for example `treetracker-production-terraform` (`database/terraform/backend.tf:3` to line 7). Most AWS stacks use the AWS bucket `treetracker-infrastructure` (`web-apps/terraform/backend.tf:2` to line 5).\
  Two roots differ. `other-sites/terraform` serves a static website on AWS. It keeps its state in the Spaces bucket `greenstandtf` (`other-sites/terraform/backend.tf:3` to line 6). `cdn-images-api` has no backend block, so Terraform keeps its state on the workstation (`git ls-files cdn-images-api`).\
  The repo has 13 key scripts to source before a Terraform run, for example `kubernetes/terraform/prod/setup_keys.sh` (`git ls-files '*setup_keys.sh'`). Each script reads the keys of a remote state backend from one or two entries of `~/.netrc` (`kubernetes/terraform/prod/setup_keys.sh:6` to line 8). The scripts read different entry names (`kubernetes/terraform/dev/setup_keys.sh:7`, `database-grants/terraform/dev/setup_keys.sh:6`).
- **The DOKS clusters have three role node pools.**\
  Each cluster has a default node pool and three more: `microservices-node-pool`, `cloud-services-node-pool`, and `monitoring-node-pool` (`kubernetes/terraform/dev/cluster.tf:14` to line 60). Each pool carries the tag `treetracker-database-access` (`kubernetes/terraform/dev/cluster.tf:20`, lines 33, 46, and 58).\
  `dev` runs in `sfo2` on Kubernetes `1.32.13-do.2`. Its pools scale automatically (`kubernetes/terraform/dev/cluster.tf:10` to line 12, lines 17, 30, 43, and 56).\
  `prod` runs in `nyc1` on the latest Kubernetes 1.25 release. Its pools have fixed sizes of 2, 5, 8, and 3 nodes (`kubernetes/terraform/prod/cluster.tf:3` to line 55).\
  `kubernetes/terraform/test/cluster.tf`, `kubernetes/terraform/test/provider.tf`, and `kubernetes/terraform/test/backend.tf` are symlinks to the `dev` files. So `test` gets the `dev` pool layout. The cluster name, the state bucket, and the key script differ (`kubernetes/terraform/test/test.env.tfvars:1`, `kubernetes/terraform/test/backend-config.tfvars:1`, `kubernetes/terraform/test/setup_keys.sh:6`). The folder also has its own `kubernetes/terraform/test/configurations/` (see Complexity Hotspots).\
  Each cluster sets `prevent_destroy`, so Terraform refuses to delete it (`kubernetes/terraform/dev/cluster.tf:6` to line 8, `kubernetes/terraform/prod/cluster.tf:10` to line 12).\
  A workload picks a pool by the node label `doks.digitalocean.com/node-pool`. The API gateway, Airflow, CKAN, and the message broker use `cloud-services-node-pool`. The metrics stack and Loki use `monitoring-node-pool` (`api_gateway/roles/ambassador/tasks/main.yml:30` to line 33, `airflow/roles/airflow/tasks/main.yml:86` to line 89, `ckan/roles/ckan/files/values.yaml:9` to line 12, `rabbitmq/deployment/base/definition.yaml:19` to line 22, `monitoring/roles/prometheus_operator/files/values.yaml:14` to line 17, `monitoring/roles/loki/files/values.yaml:9` to line 12).
- **One managed Postgres cluster holds the shared database.**\
  `database/terraform/database.tf` creates the cluster `treetracker-cluster`: PostgreSQL 11 on two nodes in `nyc1` (lines 2 to 9). It also creates a read replica (lines 48 to 53).\
  The cluster holds five databases: `treetracker`, `data_pipeline`, `ckan`, `ckan_datastore`, and `world_bank_backup` (`database/terraform/database.tf:64` to line 87).\
  The firewall admits the droplets with the tag `treetracker-database-access` or `bastion` (`database/terraform/database.tf:19` to line 30). It also has three IP address rules (`database/terraform/database.tf:32` to line 45). The node pools carry the first tag. The bastion carries the second tag (`bastion/bastion.tf:6`).\
  `database/terraform/README.md` says that Terraform manages only this cluster (line 3). The `dev` and `test` roots of `database-grants` connect to database clusters that this repo does not create (`database-grants/terraform/dev/dev.env.tfvars:1`, `database-grants/terraform/test/test.env.tfvars:1` to line 2).
- **The `microservice_schema` module gives each service a schema and two database roles.**\
  This guide calls a `postgresql_role` a database role and a `postgresql_grant` a grant.\
  From one schema name, the module creates the schema with `prevent_destroy` (`database-grants/terraform/prod/modules/microservice_schema/main.tf:1` to line 8).\
  It creates the service role `s_<schema>` and the migration role `m_<schema>`. Both roles log in with a random password (`database-grants/terraform/prod/modules/microservice_schema/main.tf:10` to line 21, lines 67 to 78).\
  The service role gets `SELECT`, `INSERT`, and `UPDATE` on the tables by default (`database-grants/terraform/prod/modules/microservice_schema/variables.tf:2` to line 5). The `reporting` and `denormalized` schemas add `DELETE` (`database-grants/terraform/prod/schemas/reporting/main.tf:5`, `database-grants/terraform/prod/schemas/denormalized/main.tf:5`).\
  The migration role gets `USAGE` and `CREATE` on the schema (`database-grants/terraform/prod/modules/microservice_schema/main.tf:81` to line 87). Default privileges give the service role access to the new tables of the migration role (`database-grants/terraform/prod/modules/microservice_schema/main.tf:31` to line 49).\
  The module also grants read access to the role `readonlyuser` (lines 107 to 139). `database-grants/terraform/prod/read-only-user.tf` creates this role in `prod` (lines 7 to 12).\
  `database-grants/terraform/prod/main.tf` has 15 module calls: 14 schema folders and `extra` (lines 2 to 109). 12 schema folders call the module (`git grep -c modules/microservice_schema -- database-grants/terraform/prod/schemas`).\
  The `keycloak` and `airflow` folders create their schema and service role without the module. Their service roles get `CREATE` on the schema (`database-grants/terraform/prod/schemas/keycloak/main.tf:21` to line 27, `database-grants/terraform/prod/schemas/airflow/main.tf:24` to line 30). With this privilege, Keycloak and Airflow can create their own tables.\
  The `query` folder adds read grants on `messaging`, `treetracker`, `stakeholder`, and `regions`, and `USAGE` on `public` (`database-grants/terraform/prod/schemas/query/main.tf:7` to line 77).\
  The `extra` module grants one human role access to five schemas: `wallet`, `public`, `herbarium`, `stakeholder`, and `treetracker` (`database-grants/terraform/prod/extra/main.tf:1` to line 128). `database-grants/terraform/prod/main.tf` applies it after the wallet schema (lines 94 to 102). The README explains this order (`database-grants/terraform/README.md:63` to line 67).\
  The `dev` root has symlinks from 13 schema folders to `prod`. It adds its own `messaging` and `queue` folders (`git ls-files -s database-grants/terraform/dev`, `database-grants/terraform/dev/main.tf:1` to line 105).\
  Each root connects as `doadmin` through the provider alias `postgresql.treetracker` (`database-grants/terraform/prod/provider.tf:22` to line 33).
- **Sealed Secrets keep the credentials of the cluster workloads in git.**\
  A Sealed Secret (Kind `SealedSecret`) holds only encrypted values. The sealed-secrets controller in the cluster turns it into a Kubernetes Secret (`sealed-secrets/README.md:2` to line 4).\
  `sealed-secrets/README.md` tells the operator to install the controller and kubeseal by hand (lines 33 to 42). The controller URL and the Linux kubeseal step pin version 0.13.1 (`sealed-secrets/README.md:34`, line 40).\
  `sealed-secrets/scripts/create-secret.sh` asks for the namespace and the kubectl context. It also asks for the Secret name, the key, and the value when no flag gives them. It writes `<name>-sealed-secret.yaml`. Then it deletes the raw file (lines 15 to 58).\
  Wrapper scripts call it with a fixed Secret name and key. Examples are `database-connection`, `database-migration-connection`, `rabbitmq-connection`, and `sqs-url` (`sealed-secrets/scripts/create-database-secret.sh:9`, `sealed-secrets/scripts/create-database-migration-secret.sh:9`, `sealed-secrets/scripts/create-rabbitmq-secret.sh:16`, `sealed-secrets/scripts/create-sqs-secret.sh:4`).\
  `sealed-secrets/scripts/get-database-uri.sh` reads the password and the host of a database role with doctl. Then it builds a `postgresql://` connection URI (lines 7 to 26).\
  Four files hold Sealed Secrets: `keycloak/lib/kubernetes/overlays/<overlay>/sealed-secret.yaml` for each Keycloak overlay and `openproject/openproject-db-sealed-secret.yaml` (`git grep -l "kind: SealedSecret"`). The Airflow role creates four more from Ansible variables (`airflow/roles/airflow/tasks/main.yml:8` to line 78).\
  `sealed-secrets/sealed-secrets-web-playbook.yml` installs the Sealed Secrets web UI into `kube-system` (`sealed-secrets/roles/sealed-secrets-web/tasks/main.yml:8` to line 14).
- **Ambassador Mappings publish the services on the ingress hosts.**\
  Terraform creates the ingress hosts `dev-k8s.treetracker.org`, `test-k8s.treetracker.org`, and `prod-k8s.treetracker.org` in DigitalOcean DNS (`api_gateway/terraform/environments/development/dns.tf:10` to line 35). The `development` folder manages all three. Its comment says that the dev account controls the DNS records (lines 23 to 25).\
  A service publishes a path through an Ambassador Mapping (Kind `Mapping`). The Mappings publish `/keycloak/`, `/raw-client/`, `/airflow/`, `/openproject/`, `/grafana/`, `/alertmanager/`, `/prometheus/`, and `/tracing/` (`git grep -n "prefix:" -- '*.yaml' '*.yml'`).\
  pgpool, the message broker, Solr, CKAN, and Loki have no Mapping (the same command).\
  The operator sets up TLS by hand with `edgectl` (`api_gateway/README.md:15` to line 17, lines 37 to 40).
- **Keycloak runs from a custom image with Kustomize overlays.**\
  Image: `keycloak/lib/docker/Dockerfile` builds in two stages from `quay.io/keycloak/keycloak`. The build argument `KC_VERSION` defaults to 23.0.3 (lines 8 to 9, line 22). The image adds the `treetracker` custom theme (line 19). A comment says "dev runs 23.0.3, prod runs 22.0.4" (line 7).\
  Images in use: no workflow builds or pushes the image. The base Deployment pulls an image with the name `keycloak-23` and the tag `1.8` from Docker Hub (`keycloak/lib/kubernetes/base/deployment.yaml:19`). The `production` overlay patches this Deployment to pull `keycloak` with the tag `1.8` (`keycloak/lib/kubernetes/overlays/production/deployment-keycloak.yaml:11`, line 18).\
  Theme: the login theme extends the base Keycloak theme (`keycloak/lib/docker/themes/treetracker/login/theme.properties:1`). Its stylesheet sets a tree photo background, the white Treetracker logo, and green colors (`keycloak/lib/docker/themes/treetracker/login/resources/css/treetracker.css:1` to line 29). A script adds a banner with a link to a tree on the web map (`keycloak/lib/docker/themes/treetracker/login/resources/js/treetracker.js:1` to line 18). A bottom padding keeps the banner off the submit button (`keycloak/lib/docker/themes/treetracker/login/resources/css/treetracker.css:37` to line 41).\
  Registration: `keycloak/lib/docker/themes/treetracker/login/register.ftl` copies the base registration page of Keycloak 22.0.4 (line 1). It adds the identity provider list of the login page (lines 144 to 166). So the page offers the identity providers of the Keycloak realm. No file in this repo holds the realm settings (`git ls-files keycloak`).\
  Deploy: `keycloak/deploy.sh` asks for `dev`, `test`, or `prod` (lines 5 to 10). It stops when the current kubectl context is not the expected cluster (lines 17 to 25, `keycloak/lib/js/checkK8sClusterNameByEnv.js:7` to line 17). Then `keycloak/lib/playbook.yml` applies the `development`, `test`, or `production` overlay in the namespace `keycloak` (lines 5 to 11, lines 29 to 39).\
  Base: the Deployment connects to the `keycloak` schema of the shared database as `s_keycloak` (`keycloak/lib/kubernetes/base/deployment.yaml:23` to line 42). It reads the database host, the database password, and the admin login from the Secret `keycloak-secret` (lines 29 to 52). It serves under `/keycloak` (lines 53 to 54, `keycloak/lib/kubernetes/base/mapping.yaml:8`).\
  Overlays: each overlay adds its own `keycloak-secret` Sealed Secret (`keycloak/lib/kubernetes/overlays/development/kustomization.yaml:5` to line 6). The `test` and `production` overlays set the host of the raw client page (`keycloak/lib/kubernetes/overlays/test/deployment-raw-client.yaml:12` to line 14). The `production` overlay also keeps 5 to 20 database connections (`keycloak/lib/kubernetes/overlays/production/deployment-keycloak.yaml:19` to line 25). Its comment gives the reason: "Prod CoreDNS" timeouts caused "Acquisition timeout" errors for new connections (lines 3 to 7).\
  Raw client: the base also runs the raw client page in a `node` container behind its own Mapping (`keycloak/lib/kubernetes/base/deployment-raw-client.yaml:17` to line 27, line 285, `keycloak/lib/kubernetes/base/mapping-raw-client.yaml:8`).
- **Kustomize bases with overlays deploy pgpool and the message broker.**\
  pgpool: the base bundles a namespace, a ConfigMap, a Deployment, a Service on port 9999, and a CronJob (`pgpool/deployment/base/kustomization.yaml:1` to line 6, `pgpool/deployment/base/treetracker-pgpool-service.yml:13`). The `test` and `production` overlays replace the ConfigMap (`pgpool/deployment/overlays/test/kustomization.yaml:3` to line 4, `pgpool/deployment/overlays/production/kustomization.yaml:3` to line 4).\
  The `production` ConfigMap points pgpool at a read-only host of `treetracker-cluster` (`pgpool/deployment/overlays/production/pgpool_configmap.yaml:16`). pgpool keeps a query cache in shared memory (`pgpool/deployment/base/pgpool_configmap.yaml:33` to line 39).\
  The CronJob `tile-pre-request` requests map tiles from the tile server every five minutes (`pgpool/deployment/base/cronjob.yaml:4`, line 10, lines 26 to 50).\
  Message broker: the base defines a `RabbitmqCluster` named `rabbitmqcluster-main` with 3 replicas, and a PodMonitor (`rabbitmq/deployment/base/definition.yaml:1` to line 6, `rabbitmq/deployment/base/kustomization.yaml:1` to line 3). The RabbitMQ Cluster Operator runs the cluster. `rabbitmq/README.md` installs the RabbitMQ Cluster Operator with one `kubectl apply` step (line 13).\
  The `dev` overlay cuts it to one replica (`rabbitmq/deployment/overlays/dev/definition.yaml:6`). The `test` and `prod` overlays keep the base (`rabbitmq/deployment/overlays/test/kustomization.yaml:1` to line 2, `rabbitmq/deployment/overlays/prod/kustomization.yaml:1` to line 2).\
  Each deploy script first switches the kubectl context. Then it applies one overlay in the namespace `rabbitmq-cluster` (`rabbitmq/deployment/deploy-dev.sh:1` to line 2).
- **Helm charts install the third-party services.**\
  Ansible: 12 of the 13 playbooks run on the workstation. Ten use the host `localhost-py3`, and two use `localhost` (`git grep -n "hosts:" -- '*.yml' '*.yaml'`). The roles install the charts with `community.kubernetes.helm` (`airflow/roles/airflow/tasks/main.yml:92`).\
  The roles install eight charts: `datawire/ambassador` 6.7.8, `airflow-stable/airflow` 8.5.2, `keitaro-charts/ckan` 1.0.2, `prometheus-community/kube-prometheus-stack` 31.0.0, `grafana/loki-stack` 2.5.1, `bitnami/metrics-server` 5.8.3, `jaegertracing/jaeger-operator` 2.18.3, and `bakito/sealed-secrets-web` v2.6.1 (`git grep -n chart_version`).\
  Terraform: the module `solr/solr_chart` installs the charts `solr-operator` and `solr` 0.7.0 (`solr/solr_chart/main.tf:15` to line 49). The roots `solr/dev`, `solr/test`, and `solr/prod` call it with their own cluster name (`solr/prod/main.tf:1` to line 4).
- **Ansible Vault files keep the playbook values encrypted.**\
  Seven Ansible Vault files hold values for the playbooks: three in `api_gateway/`, three in `monitoring/`, and `ckan/dev-values.enc` (`git ls-files '*.enc'`). A playbook reads one with `-e @<file>` (`monitoring/README.md:9`). These files hold encrypted values. This guide does not describe their content.

## Guided Tour

The tour has 15 steps. The bold names are the tour titles in the knowledge graph.

1. **Project Overview**\
   Files: `README.md`, `docs/index.md`\
   What to see: the README shows how to run pre-commit on a workstation (`README.md:10` to line 28). `docs/index.md` is the GitHub Pages page of the repo (`docs/_config.yml:1`). It names the plan for the services in the DOKS clusters: Kustomize, kubeseal, Ambassador, and DNS in Terraform (`docs/index.md:13` to line 22). Its line 27 is stale (see Complexity Hotspots).
2. **Kubernetes Cluster Stacks**\
   Files: `kubernetes/terraform/dev/cluster.tf`, `kubernetes/terraform/prod/cluster.tf`, `kubernetes/terraform/dev/backend.tf`, `kubernetes/terraform/test/test.env.tfvars`, `kubernetes/terraform/test/backend-config.tfvars`\
   What to see: Key Concepts gives the clusters. All three folders use the state key `terraform-kubernetes.tfstate` (`kubernetes/terraform/dev/backend.tf:6`, `kubernetes/terraform/prod/backend.tf:6`). Their buckets are `treetracker-dev-terraform`, `treetracker-test-terraform`, and `treetracker-production-terraform` (`kubernetes/terraform/dev/backend-config.tfvars:1`, `kubernetes/terraform/test/backend-config.tfvars:1`, `kubernetes/terraform/prod/backend-config.tfvars:1`).
3. **Production Database and Bastion**\
   Files: `database/terraform/database.tf`, `bastion/bastion.tf`, `database/terraform/README.md`\
   What to see: Key Concepts gives the database. The bastion is one call to the Greenstand module `terraform-digitalocean-bastion` in `nyc1` with the prefix `production` (`bastion/bastion.tf:1` to line 6).
4. **Operator Access and Remote State**\
   Files: `scripts/README.md`, `scripts/doctl_setup.sh`, `database/terraform/setup_keys.sh`, `terraform/scripts/plan-prod.sh`\
   What to see: `scripts/doctl_setup.sh` first runs `doctl auth init` (line 2). Then it saves the kubeconfig of the cluster that its argument names (line 9). Without an argument, it lists the clusters and stops (lines 4 to 8). `terraform/scripts/` holds 10 scripts (`git ls-files terraform/scripts`). Seven are one-line Terraform commands. Three load keys. No file calls these scripts (`git grep -n terraform/scripts` gives 0 hits).
5. **Microservice Schema Module**\
   Files: `database-grants/terraform/prod/modules/microservice_schema/main.tf`, `database-grants/terraform/prod/modules/microservice_schema/variables.tf`, `database-grants/terraform/prod/main.tf`, `database-grants/terraform/prod/provider.tf`, `database-grants/terraform/README.md`\
   What to see: Key Concepts gives the module. `database-grants/terraform/prod/provider.tf` defines a second alias, `postgresql.data_pipeline`, for the `data_pipeline` database (lines 35 to 46). The README asks for Terraform 1.4.6 or later (`database-grants/terraform/README.md:5`). Only `database-grants/terraform/dev/provider.tf` sets `required_version`. Its value `~> 1.4.6` allows only 1.4 releases (line 11).
6. **Schema Variants and Access Roles**\
   Files: `database-grants/terraform/prod/schemas/query/main.tf`, `database-grants/terraform/prod/schemas/keycloak/main.tf`, `database-grants/terraform/prod/read-only-user.tf`, `database-grants/terraform/prod/extra/main.tf`, `database-grants/terraform/dev/main.tf`\
   What to see: `database-grants/terraform/prod/read-only-user.tf` gives `readonlyuser` 34 grants and 5 default privileges on 12 schemas and `public` (`grep -c 'resource "postgresql_grant"' database-grants/terraform/prod/read-only-user.tf` gives 34, `grep -c 'resource "postgresql_default_privileges"' database-grants/terraform/prod/read-only-user.tf` gives 5, `grep -o 'schema *= *"[a-z_]*"' database-grants/terraform/prod/read-only-user.tf | tr -d ' ' | sort -u | wc -l` gives 13). `database-grants/terraform/prod/human-users.tf` creates 7 human login roles (lines 2 to 95). `database-grants/terraform/prod/legacy-db-users.tf` keeps the old roles `treetracker` and `data_pipeline` (lines 7 to 25). `database-grants/terraform/prod/remote-machine-users.tf` creates the machine role `cvat_annotator` (lines 7 to 12).
7. **Sealing Secrets for Clusters**\
   Files: `sealed-secrets/README.md`, `sealed-secrets/scripts/create-secret.sh`, `sealed-secrets/scripts/create-database-secret.sh`, `sealed-secrets/scripts/get-database-uri.sh`\
   What to see: Key Concepts gives the routine. `sealed-secrets/scripts/create-database-secret.sh` passes the prefix `s_` to `sealed-secrets/scripts/get-database-uri.sh` (line 6). `sealed-secrets/scripts/create-database-migration-secret.sh` passes `m_` (line 6). Both scripts seal the URI under the key `db` (line 9).
8. **Ambassador API Gateway**\
   Files: `api_gateway/README.md`, `api_gateway/roles/ambassador/tasks/main.yml`, `api_gateway/ambassador-auth-playbook.yml`, `api_gateway/terraform/environments/development/dns.tf`\
   What to see: the `ambassador` role also adds a ServiceMonitor for the admin port of the gateway (`api_gateway/roles/ambassador/tasks/main.yml:35` to line 55). Its label does not match the release of the metrics stack (see Complexity Hotspots).
9. **Keycloak Image and Theme**\
   Files: `keycloak/lib/docker/Dockerfile`, `keycloak/lib/docker/themes/treetracker/login/theme.properties`, `keycloak/lib/docker/themes/treetracker/login/resources/css/treetracker.css`, `keycloak/lib/docker/themes/treetracker/login/register.ftl`\
   What to see: the builder stage turns on the health and metrics endpoints. It sets `KC_DB=postgres` (`keycloak/lib/docker/Dockerfile:10` to line 14). The build step `kc.sh build` is in a comment (line 20). The account theme extends `keycloak.v2`. It adds a welcome text (`keycloak/lib/docker/themes/treetracker/account/theme.properties:1`, `keycloak/lib/docker/themes/treetracker/account/messages/messages_en.properties:1`).
10. **Keycloak Deployment with Kustomize**\
   Files: `keycloak/deploy.sh`, `keycloak/lib/playbook.yml`, `keycloak/lib/kubernetes/base/kustomization.yaml`, `keycloak/lib/kubernetes/base/deployment.yaml`, `keycloak/lib/kubernetes/overlays/production/kustomization.yaml`\
   What to see: Key Concepts gives the deploy flow. The playbook installs the Python packages `openshift`, `pyyaml`, and `kubernetes` first (`keycloak/lib/playbook.yml:13` to line 18). The README gives a fix for a changeset checksum error: clean the tables of the schema (`keycloak/README.md:28` to line 30).
11. **Connection Pooling and Messaging**\
   Files: `pgpool/deployment/base/kustomization.yaml`, `pgpool/deployment/base/cronjob.yaml`, `pgpool/deployment/overlays/production/kustomization.yaml`, `rabbitmq/deployment/base/kustomization.yaml`, `rabbitmq/deployment/deploy-prod.sh`\
   What to see: Key Concepts gives both bases. The pgpool image is `pgpool/pgpool:4.2.2` (`pgpool/deployment/base/treetracker-pgpool-deployment.yml:20`). `rabbitmq/deployment/deploy-prod.sh` uses a context name that the Keycloak check does not use (see Complexity Hotspots).
12. **Helm-Installed Platform Apps**\
   Files: `solr/solr_chart/main.tf`, `solr/prod/main.tf`, `airflow/airflow-playbook.yml`, `airflow/roles/airflow/tasks/main.yml`, `ckan/roles/ckan/tasks/main.yaml`\
   What to see: Business Domains gives Airflow and CKAN. The Solr module reads the cluster with a `digitalocean_kubernetes_cluster` data source. It gives the endpoint and the token of the cluster to the `helm` provider (`solr/solr_chart/main.tf:1` to line 13).
13. **Monitoring and Tracing**\
   Files: `monitoring/prom-operator-playbook.yml`, `monitoring/roles/prometheus_operator/tasks/main.yml`, `monitoring/roles/prometheus_operator/files/values.yaml`, `monitoring/roles/prometheus_operator/files/monitor-mapping.yaml`, `tracing/simple-tracing-playbook.yml`\
   What to see: Business Domains gives the settings. The values use the Ansible variables `domain` and `slack_channel` (`monitoring/roles/prometheus_operator/files/values.yaml:21`, line 101). The playbook gets them with `-e @<env>-values.enc` (`monitoring/README.md:64`).
14. **AWS Hosting and Storage**\
   Files: `web-apps/terraform/prod-web-map.tf`, `web-apps/cloudformation/wallet-app/wallet-app-prod/infrastructure.yaml`, `aws_access/terraform/users.tf`, `terraform/earnings/prod/main.tf`, `database-backup-storage/production-backups.tf`\
   What to see: `web-apps/terraform/prod-web-map.tf` sends old links with the prefix `finorx-` or `tree/` to the host `map.treetracker.org` (lines 5 to 24). `aws_access/terraform/users.tf` lets `cf_user` write to the buckets of eight static websites (lines 54 to 133).
15. **Formatting Checks in CI**\
   Files: `.pre-commit-config.yaml`, `.github/workflows/pre-commit.yaml`\
   What to see: the hook comes from `antonbabenko/pre-commit-terraform` v1.71.0 (`.pre-commit-config.yaml:3` to line 6). The workflow "Pre-Commit" runs on each pull request and on each push to `master` (`.github/workflows/pre-commit.yaml:2` to line 8). The job has `continue-on-error: true` (line 13). So a format failure does not fail the workflow.

## File Map (by layer)

**DigitalOcean Cluster and Database Foundation**

- `kubernetes/terraform/dev/`, `kubernetes/terraform/prod/`: the DOKS cluster stacks of `dev` and `prod`, with their backend, provider, variable, and key files.
- `kubernetes/terraform/test/`: the `test` stack, with symlinks to the `dev` files (see Key Concepts).
- `kubernetes/terraform/test/configurations/`: two more cluster files that Terraform does not read (see Complexity Hotspots).
- `kubernetes/terraform/import.sh`: one `terraform import` command with `-var-file=dev.env.tfvars` (line 1).
- `database/terraform/database.tf`: the managed Postgres cluster, its firewall, its read replica, and its databases.
- `database/terraform/old`: older role blocks. The file has no `.tf` extension, so Terraform does not read it.
- `bastion/bastion.tf`: the bastion module call.

**PostgreSQL Roles and Schema Grants**

- `database-grants/terraform/prod/main.tf`, `database-grants/terraform/prod/provider.tf`: the `prod` root and its two provider aliases.
- `database-grants/terraform/prod/modules/microservice_schema/`: the module.
- `database-grants/terraform/prod/schemas/`: 14 schema folders.
- `database-grants/terraform/prod/extra/main.tf`: the grants that run after the wallet schema.
- `database-grants/terraform/prod/human-users.tf`, `database-grants/terraform/prod/legacy-db-users.tf`, `database-grants/terraform/prod/remote-machine-users.tf`, `database-grants/terraform/prod/read-only-user.tf`: the database roles outside the module.
- `database-grants/terraform/dev/`: the `dev` root with 13 schema folders as symlinks and its own `messaging` and `queue` folders.
- `database-grants/terraform/test/`: the `test` root. Its only own Terraform file is `database-grants/terraform/test/read-only-user.tf`, which creates only `readonlyuser` (lines 1 to 12). Five other entries are symlinks to `prod` (`git ls-files -s database-grants/terraform/test`).
- `database-grants/terraform/dev/get-db-password.sh`: shows the connection details of a database in the doctl context `development` (lines 1 to 4).
- `database-grants/terraform/notes/import`: one `terraform import` command for the role `s_airflow` (line 1).
- `database-grants/terraform/README.md`: the setup, the run steps, the `extra` rule, and a known error.

**AWS Access, Storage and Static Hosting**

- `aws_access/terraform/`: the IAM users (`aws_iam_user`) and their inline policies.
- `web-apps/terraform/`, `web-apps/terraform-admin/`: the static websites of the web map, the wallet app of `web-apps/terraform/dev-web-wallet.tf`, and the admin panel.
- `web-apps/cloudformation/wallet-app/wallet-app-prod/infrastructure.yaml`, `web-apps/cloudformation/wallet-app/wallet-app-test/infrastructure.yaml`: the wallet app templates. The two files are the same (`cmp` gives no difference).
- `other-sites/terraform/herbarium.tf`: the herbarium static website.
- `cdn-images-api/main.tf`: the image CDN distribution.
- `database-backup-storage/production-backups.tf`: the backup bucket.
- `terraform/earnings/`: the earnings upload buckets of `dev`, `test`, and `prod`.

**API Gateway and Identity**

- `api_gateway/ambassador-playbook.yml`, `api_gateway/roles/ambassador/tasks/main.yml`: the API gateway install.
- `api_gateway/ambassador-auth-playbook.yml`, `api_gateway/roles/ambassador-auth/`, `api_gateway/produce_yaml_from_pw.py`: the basic auth service.
- `api_gateway/dev-values.enc`, `api_gateway/test-values.enc`, `api_gateway/prod-values.enc`: Ansible Vault files with encrypted values.
- `api_gateway/redirects/`: two redirect Mappings. No playbook applies them.
- `api_gateway/mappings/README.md`: a note about Mappings that operators apply by hand. The folder holds no Mapping.
- `api_gateway/terraform/environments/development/`, `api_gateway/terraform/environments/production/`: the ingress host DNS roots (see Complexity Hotspots).
- `api_gateway/terraform/dns.tf`, `api_gateway/terraform/provider.tf`: an older root without a backend (see Complexity Hotspots).
- `keycloak/deploy.sh`, `keycloak/lib/playbook.yml`, `keycloak/lib/js/checkK8sClusterNameByEnv.js`: the Keycloak deploy flow.
- `keycloak/lib/docker/`: the Dockerfile and the `treetracker` custom theme.
- `keycloak/lib/kubernetes/base/`: the Deployments, Services, and Mappings of Keycloak and the raw client.
- `keycloak/lib/kubernetes/overlays/`: the `development`, `test`, and `production` overlays.
- `keycloak/test-website/index.html`: a static copy of the raw client page. No file refers to it.

**In-Cluster Data, Messaging and App Services**

- `pgpool/deployment/`: the pgpool base and its `development`, `test`, and `production` overlays.
- `rabbitmq/deployment/`: the message broker base, its `dev`, `test`, and `prod` overlays, and one deploy script for each overlay.
- `rabbitmq/scripts/`: two helper scripts of the message broker (see Business Domains and Complexity Hotspots).
- `solr/solr_chart/`, `solr/dev/`, `solr/test/`, `solr/prod/`: the Solr module and its three roots.
- `airflow/`: the Airflow playbook, the `development`, `test`, and `production` inventories, and the role.
- `ckan/`: the CKAN playbook, the role, and an Ansible Vault file.
- `openproject/`: the OpenProject manifest, its Sealed Secret, and a README.

**Monitoring, Logging and Tracing**

- `monitoring/prom-operator-playbook.yml`, `monitoring/roles/prometheus_operator/`: the metrics stack.
- `monitoring/loki-playbook.yml`, `monitoring/roles/loki/`: Loki.
- `monitoring/metrics-server-playbook.yml`, `monitoring/roles/metrics_server/tasks/main.yml`: the metrics server.
- `monitoring/dev-values.enc`, `monitoring/test-values.enc`, `monitoring/prod-values.enc`: the Ansible Vault files of the metrics stack, with encrypted values.
- `monitoring/cleanup_prom.sh`: removes the release `prom` and the Loki workloads (lines 2 to 4).
- `monitoring/roles/elasticsearch/cleanup.sh`: removes the old Elasticsearch stack (lines 2 to 7).
- `monitoring/elasticsearch-kibana-filebeat.yml`, `monitoring/exporter-playbook.yml`: two playbooks with a defect (see Complexity Hotspots).
- `monitoring/terraform/`: the monitoring droplet stack.
- `tracing/`: the Jaeger playbooks and roles.
- `botkube/README.md`: install notes for BotKube. No playbook installs it (`git grep -il botkube`).

**Operator Tooling and Secret Sealing**

- `scripts/`: the doctl setup, the key scripts, and two workstation setup scripts.
- `terraform/scripts/`: the Terraform wrapper scripts and the key scripts (see Guided Tour, step 4).
- `sealed-secrets/scripts/`: `sealed-secrets/scripts/create-secret.sh`, its wrappers, and `sealed-secrets/scripts/get-database-uri.sh`.
- `sealed-secrets/sealed-secrets-web-playbook.yml`, `sealed-secrets/roles/sealed-secrets-web/`: the Sealed Secrets web UI.
- `tag_lister/`: the image lister and its compare script.

**Repository Docs and CI**

- `README.md`: the purpose, the ADR link, and the pre-commit steps.
- `docs/index.md`, `docs/_config.yml`: the GitHub Pages overview and its theme.
- `.pre-commit-config.yaml`, `.github/workflows/pre-commit.yaml`: the format check.

## Complexity Hotspots

The knowledge graph rates 1 file-level node as complex and 29 as moderate. The groups below need care.

- **Airflow role**\
  Files: `airflow/roles/airflow/tasks/main.yml` (242 lines)\
  Why: this is the only complex file. One task list creates four Sealed Secrets, installs the chart, and applies a Mapping (lines 8 to 242). The chart values set the external database, the users, the DAG sync, Redis, and the resources of each workload (lines 98 to 229).\
  Note: the Redis image comes from the `bitnamilegacy/redis` archive, tag `5.0.14`. The comment says that Bitnami delisted its free public images (lines 181 to 191).
- **Schema grants**\
  Files: `database-grants/terraform/prod/main.tf` (109), `database-grants/terraform/prod/modules/microservice_schema/main.tf` (140), `database-grants/terraform/prod/read-only-user.tf` (376), `database-grants/terraform/prod/extra/main.tf` (128), `database-grants/terraform/dev/main.tf` (105)\
  Why: the `dev`, `test`, and `prod` roots share the module and most schema folders through symlinks. So one change touches all three databases.\
  Note: `database-grants/terraform/test/main.tf` is a symlink (see File Map). Its target calls `./extra` (`database-grants/terraform/prod/main.tf:94` to line 102). The `test` folder has no `extra` entry (`git ls-files database-grants/terraform/test`).\
  Note: `database-grants/terraform/dev/schemas/queue/main.tf` calls the module, which creates the role `s_queue` (lines 1 to 5). The same file also creates a role `s_queue` (lines 13 to 18).\
  Note: the README names a known error on the first apply of a new grant. A second apply works (`database-grants/terraform/README.md:69` to line 73).
- **Cluster stacks**\
  Files: `kubernetes/terraform/dev/cluster.tf` (60), `kubernetes/terraform/prod/cluster.tf` (56), `kubernetes/terraform/dev/provider.tf`, `kubernetes/terraform/prod/provider.tf`\
  Why: these stacks hold the DOKS clusters of all workloads.\
  Note: both provider files read a data source named `kuberntes-cluster` (line 22). No data source has this name. In `kubernetes/terraform/prod/provider.tf`, lines 19 to 20 use the data source `kubernetes-cluster`. Its block is in a comment (lines 14 to 16). No resource of these stacks uses the `kubernetes` provider.\
  Note: Terraform reads only the `.tf` files of the root folder. So a run in `kubernetes/terraform/test` ignores the two files in `kubernetes/terraform/test/configurations/`.
- **Keycloak**\
  Files: `keycloak/lib/kubernetes/base/deployment.yaml` (56), `keycloak/lib/kubernetes/base/deployment-raw-client.yaml` (288), `keycloak/lib/docker/themes/treetracker/login/register.ftl` (168)\
  Why: the image, the custom theme, and the overlays change together.\
  Note: the base and the `production` overlay pull different images (see Key Concepts). The Dockerfile names two Keycloak versions (see Key Concepts). The first line of `keycloak/lib/docker/themes/treetracker/login/register.ftl` asks for a new check of the file after each Keycloak upgrade.
- **Monitor labels**\
  Files: `api_gateway/roles/ambassador/tasks/main.yml`, `rabbitmq/deployment/base/rabbitmq-pod-monitor.yaml`, `monitoring/roles/prometheus_operator/files/values.yaml`\
  Why: the ServiceMonitor of the API gateway and the PodMonitor of the message broker carry the label `release: prometheus-community` (`api_gateway/roles/ambassador/tasks/main.yml:46`, `rabbitmq/deployment/base/rabbitmq-pod-monitor.yaml:6`). The release of the metrics stack is `prom` (`monitoring/roles/prometheus_operator/tasks/main.yml:9`).\
  Note: the values file sets no monitor selector (`git grep -n -i monitorselector` gives 0 hits). By default, the kube-prometheus-stack chart selects only the monitors with the label of its own release (chart 31.0.0, `monitoring/roles/prometheus_operator/tasks/main.yml:11`). This is the behavior of the chart, not code of the repo.
- **pgpool**\
  Files: `pgpool/deployment/base/cronjob.yaml` (75), `pgpool/deployment/overlays/production/kustomization.yaml`\
  Why: two pgpool files do not take effect as they are.\
  Note: the CronJob uses the API `batch/v1beta1` (line 1). Kubernetes 1.25 and later do not serve this API. This is the behavior of Kubernetes, not code of the repo. The `dev` and `prod` clusters run 1.25 or later (see Key Concepts).\
  Note: `pgpool/deployment/overlays/production/` holds a Deployment file with a node affinity. Its kustomization does not list it (`pgpool/deployment/overlays/production/kustomization.yaml:1` to line 4).
- **Message broker**\
  Files: `rabbitmq/deployment/deploy-prod.sh`, `rabbitmq/deployment/base/kustomization.yaml`, `rabbitmq/scripts/get-all.sh`\
  Why: these files name a context, a file, and a label that do not match the rest of the repo.\
  Note: `rabbitmq/deployment/deploy-prod.sh` switches to the context `do-nyc1-treetracker-cluster-production` (line 1). The Keycloak check expects `do-nyc1-prod-k8s-treetracker` for `prod` (`keycloak/lib/js/checkK8sClusterNameByEnv.js:10`).\
  Note: the base kustomization of the message broker does not list `rabbitmq/deployment/base/namespace.yaml` (`rabbitmq/deployment/base/kustomization.yaml:1` to line 3). `rabbitmq/scripts/get-all.sh` selects the label value `rabbitmqcluster-sample` (line 1). The cluster is `rabbitmqcluster-main`.
- **State and variable files**\
  Files: `solr/prod/backend.tf`, `terraform/earnings/prod/main.tf`, `terraform/earnings/prod/prod.env-tfvars`, `api_gateway/terraform/environments/production/dns.tf`\
  Why: in each note, two files disagree on a name, or two roots share one state or the same hosts.\
  Note: `solr/prod/backend.tf` uses the bucket and the key of `solr/test` (lines 5 to 6, `solr/test/backend.tf:5` to line 6).\
  Note: the variable file of `terraform/earnings/prod` is `terraform/earnings/prod/prod.env-tfvars` (`git ls-files terraform/earnings/prod`). `terraform/scripts/plan-prod.sh` passes `-var-file prod.env.tfvars` (line 1).\
  Note: the earnings upload policy names the bucket `payments-batch-upload` (`terraform/earnings/prod/main.tf:58`). The variable files name the buckets `payments-batch-upload-for-dev`, `-for-test`, and `-for-prod` (`terraform/earnings/dev/dev.env.tfvars:2`, `terraform/earnings/test/test.env.tfvars:2`, `terraform/earnings/prod/prod.env-tfvars:2`).\
  Note: `api_gateway/terraform/environments/production/dns.tf` is a symlink to the `development` file (`api_gateway/terraform/environments/production/dns.tf:1`). So both roots describe the same three hosts.
- **Broken or unused code**\
  `cdn-images-api/main.tf` puts the `origin` block inside a block named `optimizer` (lines 2 to 12). The AWS provider has no such block in `aws_cloudfront_distribution` (provider `~> 2.0`, `cdn-images-api/provider.tf:5` to line 8). So Terraform rejects the file.\
  `api_gateway/terraform/dns.tf` reads `vars.name` and `vars.load_balancer_ip_address` (lines 6 to 7). Terraform knows `var.`, not `vars.`.\
  `monitoring/elasticsearch-kibana-filebeat.yml` and `monitoring/exporter-playbook.yml` name roles that the repo does not have (`monitoring/elasticsearch-kibana-filebeat.yml:6` to line 10, `monitoring/exporter-playbook.yml:5` to line 6, `git ls-files monitoring/roles`).\
  `scripts/install-latest-ansible.sh` downloads `get_helm.sh` but runs `chmod` on `get-helm.sh` (line 6). It never runs the Helm installer.\
  No file refers to `airflow/namespace.yaml`, `monitoring/roles/metrics_server/tasks/values.yaml`, or `monitoring/hosts_vagrant` (`git grep -n "airflow/namespace\|metrics_server/tasks/values\|hosts_vagrant"` gives 0 hits).\
  Both files in `api_gateway/redirects/` use the Mapping name `redirect` (`api_gateway/redirects/redirect.yaml:4`, `api_gateway/redirects/redirect-wallet-v0.yaml:4`).
- **Stale docs**\
  Three READMEs point to `./monitoring/doctl_setup.sh` (`airflow/README.md:62`, `api_gateway/README.md:49`, `rabbitmq/README.md:12`). The script is `scripts/doctl_setup.sh`.\
  `api_gateway/README.md:34` says `cd terraform/development`. The folder is `api_gateway/terraform/environments/development`.\
  `database-grants/terraform/README.md:18` saves the `~/.netrc` entry `sfo2.digitaloceanspaces.com`. `database-grants/terraform/dev/setup_keys.sh` reads the entry `digitalocean.dev.treetracker.org` (line 6).\
  `monitoring/README.md:42` to line 49 names the services `prometheus-community-*`. The Mappings name the services `prom-*` (`monitoring/roles/prometheus_operator/files/monitor-mapping.yaml:9`, line 19, line 28). The README also points to Kibana (line 59).\
  `docs/index.md:27` names Elasticsearch and Kibana for logs. The repo installs Loki and removes the old Elasticsearch stack (see Business Domains and File Map).\
  `openproject/README.md:3` says that OpenProject does not use Sealed Secrets. The folder now has `openproject/openproject-db-sealed-secret.yaml`.\
  `scripts/README.md:11` to line 13 lists only `dev-k8s-treetracker` and `test-k8s-treetracker`. `airflow/README.md:6` names only "dev and prod" clusters. The playbook also has a `test` inventory.

## Business Domains

The domain graph has 6 domains, 30 flows, and 173 steps. The bold names are the flow labels in the domain graph.

**Cloud & Cluster Provisioning**: this domain creates the DOKS clusters, the bastion, and the AWS IAM users. It also holds the Sealed Secret tools.

- **Provision DOKS Cluster** (entry: `terraform apply -var-file=<env>.env.tfvars` in `kubernetes/terraform/<env>`)\
  The `dev` key script also loads the DigitalOcean API token (`kubernetes/terraform/dev/setup_keys.sh:11` to line 12). The `prod` and `test` key scripts load only the Spaces keys (`kubernetes/terraform/prod/setup_keys.sh:6` to line 8). Key Concepts gives the clusters.
- **Provision Production Bastion** (entry: `terraform apply` in `bastion`)\
  The state goes to the Spaces bucket `treetracker-production-terraform` with the key `terraform-bastion.tfstate` (`bastion/backend.tf:4` to line 5). The Guided Tour (step 3) gives the module.
- **Provision AWS Access Users** (entry: `terraform apply` in `aws_access/terraform`)\
  The stack keeps its state in the AWS bucket `treetracker-infrastructure` under the key `cdn-info` (`aws_access/terraform/backend.tf:3` to line 6). It creates `cf_user` for the static website deploys (see Guided Tour, step 14).\
  It creates consumer users that read the batch upload buckets and the SQS queues of `dev`, `test`, and `prod` (`aws_access/terraform/bulk-data-consumer-prod.tf:1` to line 3, lines 17 to 43). It also creates a test upload user and two personal users (`aws_access/terraform/bulk-data-tester-test.tf:1` to line 3, lines 17 to 56, `git grep -n person_user -- aws_access`). The glossary calls these buckets Photo and upload storage.
- **Manage Sealed Secrets** (entry: `sealed-secrets/scripts/create-secret.sh`)\
  Key Concepts gives the routine, the wrappers, and the web UI.

**Database Platform**: this domain creates the managed Postgres cluster, the microservice schemas, the database roles, the backup bucket, and the connection pooler.

- **Provision Managed Postgres** (entry: `terraform apply` in `database/terraform`)\
  The state key is `terraform-database.tfstate` in `treetracker-production-terraform` (`database/terraform/backend.tf:4` to line 5). The stack pins the `digitalocean` provider 1.22.2 (`database/terraform/provider.tf:5` to line 8). Key Concepts gives the cluster.
- **Provision Microservice Schemas and Grants** (entry: `terraform apply -var-file=<env>.env.tfvars` in `database-grants/terraform/<env>`)\
  The plan asks for the database password (`database-grants/terraform/README.md:51` to line 55). Key Concepts gives the module and the schema variants.
- **Provision Human and Legacy Database Roles** (entry: `terraform apply -var-file=prod.env.tfvars` in `database-grants/terraform/prod`)\
  The Guided Tour (step 6) lists the roles. The `extra` module gives one of the human roles its access (see Key Concepts).
- **Database Backup Storage** (entry: `terraform apply` in `database-backup-storage`)\
  Terraform creates the private S3 bucket `treetracker-production-backups` (`database-backup-storage/production-backups.tf:1` to line 9). `aws_access/terraform/database-backups.tf` creates the IAM user that writes to it (lines 1 to 3, lines 17 to 48). No file in this repo runs the backup job (`git grep -n treetracker-production-backups`).
- **Deploy pgpool Connection Pooler** (entry: `kubectl kustomize deployment/overlays/<env> | kubectl apply -f -` in `pgpool`)\
  The `development` overlay uses the base ConfigMap without a patch (`pgpool/deployment/overlays/development/kustomization.yaml:1` to line 2). The README shows a port forward to port 9999 for a test connection (`pgpool/README.md:17` to line 27). Key Concepts gives the base and the overlays.

**Ingress & Identity**: this domain brings outside traffic into the DOKS clusters and signs users in.

- **Deploy API Gateway** (entry: `ansible-playbook ambassador-playbook.yml` in `api_gateway`)\
  The README asks for doctl, helm, and Ansible first (`api_gateway/README.md:21` to line 24). Key Concepts gives the chart and the TLS step.
- **Manage Ingress Host DNS** (entry: `terraform apply` in `api_gateway/terraform/environments/development`)\
  The state goes to the Spaces bucket `greenstandtf` (`api_gateway/terraform/environments/development/backend.tf:4` to line 5). The host `dev-k8s.treetracker.org` also gets a `www` CNAME record (`api_gateway/terraform/environments/development/dns.tf:15` to line 20). Key Concepts gives the ingress hosts.
- **Add Gateway Basic Auth** (entry: `ansible-playbook ambassador-auth-playbook.yml` in `api_gateway`)\
  `api_gateway/produce_yaml_from_pw.py` hashes an admin password into a `userData` value (lines 6 to 14). The README says to seal this value with `ansible-vault` or Sealed Secrets (`api_gateway/README.md:44` to line 46). The role applies it as the Secret `ambassador-auth-httpbasic` (`api_gateway/roles/ambassador-auth/tasks/main.yml:7` to line 11, `api_gateway/roles/ambassador-auth/files/basic-auth-secret.yml:5`). It also deploys the auth service and an Ambassador `Filter` (`api_gateway/roles/ambassador-auth/files/basic-auth-service.yml:1` to line 80).
- **Build Keycloak Image** (entry: `docker build` in `keycloak/lib/docker`)\
  The operator passes `--build-arg KC_VERSION=...` for another Keycloak version (`keycloak/lib/docker/Dockerfile:7`). Key Concepts gives the image and the custom theme.
- **Deploy Keycloak Identity** (entry: `keycloak/deploy.sh`)\
  Key Concepts gives the deploy flow, the base, and the overlays.

**Application & Data Platform**: this domain runs the shared workloads in the DOKS clusters and serves the web front ends on AWS.

- **Deploy Message Broker (RabbitMQ)** (entry: `rabbitmq/deployment/deploy-<env>.sh`)\
  `sealed-secrets/scripts/create-rabbitmq-secret.sh` seals an `amqp://` connection string for `rabbitmqcluster-main.rabbitmq-cluster` (lines 11 to 16). `rabbitmq/scripts/get-credentials.sh` reads the default user from the Secret `rabbitmqcluster-main-default-user` (lines 7 to 10). Key Concepts gives the base and the overlays.
- **Deploy Workflow Orchestration (Airflow)** (entry: `ansible-playbook airflow-playbook.yml -i environments/<env>` in `airflow`)\
  The file `airflow/environments/<inventory>/group_vars/local` sets the database host, the user `s_airflow`, the base URL, and the DAG branch (`airflow/environments/production/group_vars/local:1` to line 10). The DAG branches are `main`, `test`, and `production` (`airflow/environments/development/group_vars/local:7`, `airflow/environments/test/group_vars/local:7`, `airflow/environments/production/group_vars/local:7`).\
  The role turns off the bundled PostgreSQL. It uses the external database (`airflow/roles/airflow/tasks/main.yml:99` to line 119). It creates three web UI users: admin, user, and viewer (lines 132 to 163).\
  Airflow syncs each Airflow DAG from the `treetracker-airflow-dags` repo every 60 seconds (lines 173 to 180). A Mapping publishes the web UI (`airflow/roles/airflow/files/panel-mapping.yaml:8` to line 9).
- **Deploy Solr Search** (entry: `terraform apply` in `solr/<env>`)\
  `solr/solr_chart/solr-operator-values.yaml` makes the `solr-operator` chart create the ZooKeeper CRDs (lines 1 to 3). `solr/solr_chart/solr-values.yaml` is empty (`wc -c` gives 0). `solr/cleanup_clusterroles.sh` deletes the cluster roles of `solr-operator` (lines 2 to 3). Key Concepts gives the module.
- **Deploy CKAN Portal** (entry: `ansible-playbook ckan-playbook.yml` in `ckan`)\
  The role creates the Service `ckan-postgres` and an Endpoints object for an external database on port 25060 (`ckan/roles/ckan/tasks/main.yaml:8` to line 18, `ckan/roles/ckan/files/ckan-database-service.yaml:1` to line 9). CKAN uses the `ckan` and `ckan_datastore` databases (`ckan/roles/ckan/files/values.yaml:21` to line 39).\
  The values file takes its settings from template variables (`ckan/roles/ckan/files/values.yaml:15` to line 44). The only CKAN vault file is `ckan/dev-values.enc` (`git ls-files ckan`).
- **Deploy OpenProject** (entry: `kubectl apply -f deployment.yaml` in `openproject`)\
  One manifest creates the namespace, a Deployment of `openproject/community:13`, a Service, and a Mapping (`openproject/deployment.yaml:1` to line 85). The Deployment reads `DATABASE_URL` from the Secret `openproject-db-secret` (lines 42 to 47).\
  `openproject/openproject-db-sealed-secret.yaml` seals this Secret (lines 1 to 12). Its commit message says "add the dev database sealed secret" (`git log -1 --format=%s dc26d42`). The host setting names `prod-k8s.treetracker.org` (`openproject/deployment.yaml:38`). The README asks the operator to change it (`openproject/README.md:3` to line 4).
- **Deploy Static Web Apps & CDN** (entry: `terraform apply` in `web-apps/terraform`, `web-apps/terraform-admin`, `other-sites/terraform`, or `cdn-images-api`)\
  Each static website is one call to the Greenstand module `terraform-aws-staticwebsite` (`web-apps/terraform/prod-web-map.tf:1` to line 4). The glossary calls these static websites Web hosting and CDN.\
  `web-apps/terraform` serves the static websites of four web maps and the wallet app of `web-apps/terraform/dev-web-wallet.tf` (`git ls-files web-apps/terraform`). `web-apps/terraform-admin` serves the static websites of four admin panels (`git ls-files web-apps/terraform-admin`). Their file names start with `dev-`, `test-`, `staging-`, and `prod-`.\
  `other-sites/terraform` serves `herbarium.greenstand.org` with the module branch `with_cert` (`other-sites/terraform/herbarium.tf:2` to line 3). `cdn-images-api/main.tf` defines a CloudFront distribution for optimized images (lines 1 to 55). Complexity Hotspots gives its defect.
- **Host the Wallet App with CloudFormation** (entry: a CloudFormation change set with `web-apps/cloudformation/wallet-app/wallet-app-prod/infrastructure.yaml` or `web-apps/cloudformation/wallet-app/wallet-app-test/infrastructure.yaml`)\
  The first line of the template asks for a change set and a check of `Replacement=False` (line 1). The template creates an S3 bucket that blocks all public access (lines 40 to 51). Only the CloudFront distribution reads it, through an origin access control (lines 53 to 61, lines 153 to 168).\
  A CloudFront Function adds `index.html` or `.html` to a path without a file extension (lines 63 to 100). The distribution serves the alias `DomainName` with the ACM certificate `AcmCertificateArn` (lines 111 to 116). It shows `/404.html` for a missing file (lines 118 to 127).
- **Provision Earnings Upload Bucket** (entry: `terraform apply -var-file=<env>.env.tfvars` in `terraform/earnings/<env>`)\
  Each folder creates one S3 bucket and one IAM user with an access key (`terraform/earnings/prod/main.tf:21` to line 32). `terraform/earnings/dev/main.tf`, `terraform/earnings/dev/provider.tf`, `terraform/earnings/test/main.tf`, and `terraform/earnings/test/provider.tf` are symlinks to `prod`. Their variable files name the bucket and the user (`terraform/earnings/dev/dev.env.tfvars:1` to line 3). Complexity Hotspots gives two mismatches. The glossary calls this storage Photo and upload storage.

**Observability & Alerting**: this domain watches the DOKS clusters. The glossary calls this area Monitoring and logs.

- **Deploy Metrics Stack** (entry: `ansible-playbook prom-operator-playbook.yml -e @<env>-values.enc --vault-password-file password_file` in `monitoring`)\
  The role installs the release `prom` into the namespace `monitoring` (`monitoring/roles/prometheus_operator/tasks/main.yml:7` to line 14). The values give Prometheus, Grafana, and Alertmanager block storage volumes (`monitoring/roles/prometheus_operator/files/values.yaml:22` to line 29, lines 44 to 48, lines 72 to 79).\
  Grafana signs users in with GitHub for the members of the Greenstand organization (lines 56 to 63). Alertmanager sends alerts to a Slack channel (lines 81 to 101). It drops the `Watchdog` alert (lines 91 to 93). The values turn off the etcd, controller manager, and scheduler targets (lines 122 to 132).\
  `monitoring/metrics-server-playbook.yml` installs the metrics server (`monitoring/roles/metrics_server/tasks/main.yml:7` to line 13).
- **Deploy Logging (Loki)** (entry: `ansible-playbook loki-playbook.yml` in `monitoring`)\
  The role installs the release `loki` into `monitoring` (`monitoring/roles/loki/tasks/main.yml:8` to line 15). Loki keeps logs for seven days (`monitoring/roles/loki/files/values.yaml:18` to line 24). It stores them on a block storage volume of 115 Gi (lines 49 to 53). Promtail ships the logs (lines 62 to 67).\
  The Grafana and Prometheus of the Loki chart are off (lines 79 to 83).
- **Deploy Tracing (Jaeger)** (entry: `tracing/simple-tracing-playbook.yml`, then `tracing/trace-ambassador.yml`, with `ansible-playbook -i hosts`)\
  The first playbook installs the Jaeger Operator and an all-in-one Jaeger instance (`tracing/roles/jaeger_operator/tasks/main.yml:7` to line 13, `tracing/roles/simple_jaeger/files/simple-jaeger.yaml:7` to line 8). A Mapping publishes the Jaeger UI (`tracing/roles/simple_jaeger/files/jaeger-ui-mapping.yaml:8` to line 10).\
  The second playbook adds a `TracingService`. It makes the API gateway send a span for each request to Jaeger (`tracing/roles/trace_ambassador/files/trace-ambassador.yaml:4` to line 13). When the `TracingService` changes, the role restarts the gateway (`tracing/roles/trace_ambassador/tasks/main.yml:9` to line 11).
- **Provision Monitoring Droplet** (entry: `terraform apply` in `monitoring/terraform`)\
  The stack creates the droplet `prom-graf` in `sfo2` and the host `monitoring.treetracker.org` (`monitoring/terraform/monitoring-nodes.tf:1` to line 13). It keeps its state in the Spaces bucket `greenstandtf` (`monitoring/terraform/backend.tf:4` to line 5). The README puts the DigitalOcean token into a `terraform.tfvars` file (`monitoring/terraform/README.md:5` to line 9).

**Platform Operations & CI**: this domain holds the operator scripts and the only CI check.

- **Cluster Access Setup** (entry: `scripts/doctl_setup.sh <cluster-name>`)\
  `scripts/export_do_tf_tokens.sh` takes an environment name. It loads the DigitalOcean API token and the Spaces keys from `~/.netrc` (lines 3 to 9). `scripts/install-latest-ansible.sh` installs Ansible and the `community.kubernetes` collection on Ubuntu (lines 2 to 10). The Guided Tour (step 4) gives `scripts/doctl_setup.sh`.
- **Run a Terraform Stack by Hand** (entry: a script of `terraform/scripts/` in a stack folder)\
  `terraform/scripts/init.sh` runs `terraform init` (line 1). Each `terraform/scripts/plan-<env>.sh` and `terraform/scripts/apply-<env>.sh` passes `<env>.env.tfvars` (`terraform/scripts/plan-dev.sh:1`, `terraform/scripts/apply-dev.sh:1`). The Guided Tour (step 4) says that no file calls them.
- **Compare Deployed Images** (entry: `python3 list_tags_for_deployments.py` in `tag_lister`)\
  The script lists each Deployment of the current cluster with its namespace, its last state change, and its images (`tag_lister/list_tags_for_deployments.py:11` to line 35). `tag_lister/compare.sh` writes the lists of the contexts `do-sfo2-dev-k8s-treetracker` and `do-sfo2-test-k8s-treetracker`. Then it opens them in `vimdiff` (lines 1 to 8).
- **CI Validation** (entry: a pull request or a push to `master`)\
  The Guided Tour (step 15) gives the hook and the workflow.
