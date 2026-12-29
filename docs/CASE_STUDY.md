# Case study: getting MM Events onto EKS, and what CI/CD did and didn't do

University team project, September–November 2025. This covers my work (commit author `Putinun-te`) on deployment and CI.

**Evidence.** Hashes marked `dev:` are in the original team repo, [MorningMores/develop](https://github.com/MorningMores/develop); unmarked hashes are in this repo. The GitHub Actions run history and check results from 2025 no longer exist, so outcomes below come from commits and documents written at the time, not from run logs.

## Summary

The backend ran on Amazon EKS in November 2025, deployed with `kubectl` scripts. I also wrote a GitHub Actions job to deploy it automatically, but found no evidence that the job ever ran. The hardest problems were in the CI runners.

## Problems I worked on

### 1. GitHub Actions could not reach the Kubernetes cluster (October)

- **Problem:** The deploy job could not connect to Kubernetes.
- **Cause:** The kubeconfig pointed to Docker Desktop at `127.0.0.1:6443`, which exists only on my laptop. GitHub-hosted runners cannot reach it.
- **Fix:** I disabled the deploy job and documented why (`dev:8a7eedb`), then added a workflow that creates a temporary Kind cluster inside the runner (`dev:59837c8`). That needed three more fixes: a config file instead of inline YAML (`dev:ea4652e`), the `standard` storage class so the MySQL volume could bind (`dev:7c99bce`), and longer MySQL startup limits (`dev:05d369d`).
- **Result:** Kubernetes manifests could be tested without a cloud cluster. No record of a passing run was found.

### 2. EC2 could not pull the backend image (5–8 November)

- **Problem:** The backend container did not start on EC2.
- **Cause:** The instance's IAM role had no permission to read from ECR.
- **Fix:** Attached the ECR read-only policy to the role (`395eeda`).
- **Result:** The commit records that EC2 could then pull images. The problem came back on new auto-scaled instances, which had no IAM role attached (`BACKEND_FIX_SUMMARY.md` in `83823f4`). The lesson: put the role in the launch template, not on one instance.

### 3. The HTTPS site could not call the HTTP backend (November)

- **Problem:** Browsers blocked API calls from the CloudFront site.
- **Cause:** Mixed content: the page used HTTPS and the backend load balancer used HTTP (`HTTPS_BACKEND_SOLUTION.md` in `83823f4`).
- **Fix:** Put an API Gateway HTTPS proxy in front of the backend, pointed the frontend at an API Gateway URL (`e783c4c`), and set the proxy target to the EKS load balancer (`api-gateway-proxy.json` in `5167322`).
- **Result:** The deployment summary in `5167322` lists the frontend as working and the backend as running.

### 4. CI jobs on self-hosted runners did not run reliably (22 November)

- **Problem:** I moved CI to runners on EKS (`6bb27da`, `d4eabf6`). Jobs then waited in the queue. A later commit calls the EKS runners "unavailable" (`9397bb7`).
- **Causes recorded at the time:**
  - Job labels did not match the runner's labels (`a676d10`).
  - The EC2 runner was registered to the organization, not the repository (`470dd11`).
  - The EC2 runner used Amazon Linux 2 with glibc 2.26, too old for the runner's Node 20 (`8eb8f58`, `bd873d4`).
- **Likely cause, not confirmed:** The EKS nodes were `t4g.medium`, which are ARM, but the script written to fix the runners (`fix-eks-runners.sh`) required `kubernetes.io/arch: amd64` (both in `5167322`). Runners created by that script could not have been placed on those nodes. The other runner configs in that commit do not have this setting, and the script was deleted five minutes later (`247e163`), so there may have been other causes. No logs remain.
- **Fix:** Switched to GitHub-hosted runners before an 11am presentation (`a938ea8`), simplified the labels (`a676d10`, `17e7657`), then replaced the EC2 runner with an Amazon Linux 2023 instance (`8eb8f58`).
- **Result:** The new runner was recorded as active (`bd873d4`). I changed the runner configuration more than ten times that day, often before confirming the cause. In 2026 I moved all CI to GitHub-hosted runners (`40ef4da`).

### 5. The automatic EKS deploy was written but not proven (22 November)

- **Problem:** Deploying to EKS was a manual step.
- **Attempted fix:** A pipeline that tests, builds an image, runs `kubectl set image` and waits for the rollout (`07387de`, `b3f60ed`, `5d7381d`).
- **Why it did not deploy:** The job runs only on `main`, but the workflow file exists only on `release/v1.0.1` and was never on `main`. It also targets a deployment named `backend`, while the deploy script used `concert-backend`, and its manifest still has a placeholder database URL.
- **Result:** Not finished. I found no evidence of a successful deploy to EKS from GitHub Actions.

## What was deployed, and what was not

| | 2025 coursework | Added October 2026 |
|---|---|---|
| **What** | EKS cluster `concert-cluster-v2` (2 × t4g.medium), 2 backend pods, RDS MySQL, S3 + CloudFront frontend | Helm chart and Terraform for EKS, GKE and AKS |
| **How** | Scripts and `kubectl` | Checked in CI only |
| **Status** | Deployed, according to `5167322` (deployment summary with a load balancer address) and `3ebfd5b` (config exported from the live cluster) | **Never deployed** |
| **Commits** | `e783c4c`, `5167322`, `3ebfd5b` | `215494f`, `fbc7103`, `6c966b3`, `bde48b4` |

## Does the app use Redis?

**No.** A Redis cache class was added and deleted on the same day, 31 October 2025 (`f9b5755`, `de35ae8`). No Java code uses Redis today. The library is still in `pom.xml` and Docker Compose still starts a Redis container.

The unused library did cause real failures: Spring Boot tried to connect to Redis, and the health check failed. I disabled it on the EC2 backend (`ISSUES_AND_SOLUTIONS.md` in `83823f4`). Teammates fixed the same problem in CI (`c4ec917`, `772976f`).

## Who did what (2025, by commit author)

| Author | CI and deployment work |
|---|---|
| **Putinun-te (me)** | AWS setup, EKS scripts, self-hosted runners, the EKS pipeline, and most of the October Kubernetes workflow |
| Jao.Pichitchai | Kubernetes manifests and a Jenkins pipeline (`7d69c86`), CI workflow (`31ce759`), frontend tests |
| Pichitchai Paecharoenchai / pichitchaipae | Redis and MySQL services in CI (`c4ec917`, `84ba57b`), workflow triggers (`6ac32ce`) |
| Backend Tester | Full CI pipeline (`7e63370`), image push permissions (`3948b1e`), E2E tests (`a943eb8`) |
| Thanason Boonmark | First database and Docker Compose setup (`8b02b4b`), a CI workflow (`fea92ed`) |
| Savataz | A Kubernetes deploy workflow (`669fe0f`) |

"Backend Tester" is not linked to a GitHub account, so I cannot tell from the repo who made those commits.
