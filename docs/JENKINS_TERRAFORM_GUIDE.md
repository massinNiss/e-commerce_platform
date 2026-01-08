# Jenkins & Terraform Integration Guide

## Complete DevOps Setup for E-Commerce Platform

This guide provides step-by-step instructions for setting up **Jenkins CI/CD** and **Terraform Infrastructure as Code (IaC)** for the ShopElite e-commerce microservices platform.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Part 1: Jenkins Installation](#part-1-jenkins-installation)
3. [Part 2: GitHub Integration](#part-2-github-integration)
4. [Part 3: Jenkins Pipeline Setup](#part-3-jenkins-pipeline-setup)
5. [Part 4: Terraform Setup](#part-4-terraform-setup)
6. [Part 5: Terraform Commands Reference](#part-5-terraform-commands-reference)
7. [Part 6: Running the Complete Pipeline](#part-6-running-the-complete-pipeline)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before starting, ensure you have:

| Tool | Version | Installation |
|------|---------|--------------|
| Docker Desktop | Latest | https://www.docker.com/products/docker-desktop |
| Kind | v0.20+ | `choco install kind` or https://kind.sigs.k8s.io/ |
| kubectl | v1.28+ | `choco install kubernetes-cli` |
| Terraform | v1.0+ | `choco install terraform` |
| Java JDK | 11 or 17 | `choco install openjdk17` |
| Git | Latest | `choco install git` |

---

## Part 1: Jenkins Installation

### Option A: Docker Installation (Recommended)

```powershell
# Create a Docker network for Jenkins
docker network create jenkins

# Run Jenkins with Docker-in-Docker support
docker run --name jenkins `
  --restart=on-failure `
  --detach `
  --network jenkins `
  --env DOCKER_HOST=tcp://docker:2376 `
  --env DOCKER_CERT_PATH=/certs/client `
  --env DOCKER_TLS_VERIFY=1 `
  --publish 8080:8080 `
  --publish 50000:50000 `
  --volume jenkins-data:/var/jenkins_home `
  --volume jenkins-docker-certs:/certs/client:ro `
  --volume //var/run/docker.sock:/var/run/docker.sock `
  jenkins/jenkins:lts-jdk17
```

### Option B: Windows Installation

1. **Download Jenkins**: https://www.jenkins.io/download/
2. **Run the installer** and follow the wizard
3. **Access Jenkins** at http://localhost:8080

### Get Initial Admin Password

```powershell
# For Docker installation:
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword

# For Windows installation:
type "C:\ProgramData\Jenkins\.jenkins\secrets\initialAdminPassword"
```

### Initial Setup

1. Open http://localhost:8080
2. Enter the initial admin password
3. Click **"Install suggested plugins"**
4. Create your admin user
5. Configure Jenkins URL (http://localhost:8080)

### Required Plugins

Install these additional plugins via **Manage Jenkins > Plugins > Available**:

- **Docker Pipeline** - For Docker build steps
- **Kubernetes CLI** - For kubectl commands
- **Pipeline: Stage View** - Visual pipeline view
- **GitHub Integration** - For webhooks
- **Terraform** - For Terraform steps

---

## Part 2: GitHub Integration

### Step 1: Generate GitHub Personal Access Token

1. Go to GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. Click **"Generate new token (classic)"**
3. Set expiration and select scopes:
   - ✅ `repo` (Full control)
   - ✅ `admin:repo_hook` (Webhooks)
4. Copy the generated token

### Step 2: Configure GitHub Server in Jenkins

1. Go to **Manage Jenkins** → **System**
2. Scroll to **GitHub** section
3. Click **"Add GitHub Server"**
4. Name: `GitHub`
5. API URL: `https://api.github.com`
6. Credentials: Click **"Add"** → **"Jenkins"**
   - Kind: **Secret text**
   - Secret: *Your GitHub token*
   - ID: `github-token`
   - Description: `GitHub Personal Access Token`
7. Select the credential you just created
8. Check **"Manage hooks"**
9. Click **"Test connection"** to verify

### Step 3: Configure GitHub Webhook (Optional - for auto-trigger)

For automatic builds on push:

1. Go to your GitHub repository → **Settings** → **Webhooks**
2. Click **"Add webhook"**
3. Payload URL: `http://YOUR_JENKINS_URL:8080/github-webhook/`
4. Content type: `application/json`
5. Select: **"Just the push event"**
6. Ensure **Active** is checked

> ⚠️ **Note**: For local development, webhooks won't work unless you expose Jenkins via ngrok or similar.

---

## Part 3: Jenkins Pipeline Setup

### Step 1: Create Pipeline Job

1. From Jenkins dashboard, click **"New Item"**
2. Enter name: `ecommerce-platform`
3. Select **"Pipeline"**
4. Click **OK**

### Step 2: Configure Pipeline

In the pipeline configuration:

**General:**
- ✅ GitHub project
- Project url: `https://github.com/YOUR_USERNAME/ecommerce-platform/`

**Build Triggers:**
- ✅ GitHub hook trigger for GITScm polling

**Pipeline:**
- Definition: **Pipeline script from SCM**
- SCM: **Git**
- Repository URL: `https://github.com/YOUR_USERNAME/ecommerce-platform.git`
- Credentials: Add your GitHub credentials
- Branch: `*/main`
- Script Path: `Jenkinsfile`

### Step 3: Configure Jenkins Credentials

Go to **Manage Jenkins** → **Credentials** → **System** → **Global credentials**:

1. **GitHub Credentials** (for repository access):
   - Kind: Username with password
   - Username: Your GitHub username
   - Password: Your GitHub token
   - ID: `github-credentials`

### Step 4: Environment Setup

Ensure Jenkins has access to these tools (add to PATH or configure in Jenkins):

```powershell
# Add to Windows PATH or Jenkins Global Tool Configuration
docker --version
kind --version
kubectl version --client
terraform --version
```

---

## Part 4: Terraform Setup

### Understanding the Terraform Configuration

Our Terraform setup manages the Kind Kubernetes cluster:

```
terraform/
├── main.tf        # Kind cluster resource definition
├── variables.tf   # Configurable variables
└── outputs.tf     # Cluster information outputs
```

### Configuration Details

**main.tf** creates:
- 1 Control-plane node (with ingress ports 80/443)
- 3 Worker nodes
- Cluster name: `magic-box`

**variables.tf** allows customization:
| Variable | Default | Description |
|----------|---------|-------------|
| cluster_name | magic-box | Kind cluster name |
| kubernetes_version | v1.31.1 | K8s version |
| worker_nodes | 3 | Number of worker nodes |

---

## Part 5: Terraform Commands Reference

### Initialize Terraform

```powershell
cd terraform

# Initialize - downloads providers
terraform init
```

Expected output:
```
Initializing the backend...
Initializing provider plugins...
- Finding tehcyx/kind versions matching "~> 0.2.0"...
- Installing tehcyx/kind v0.2.0...
Terraform has been successfully initialized!
```

### Validate Configuration

```powershell
# Check for syntax errors
terraform validate
```

### Plan Infrastructure

```powershell
# Preview changes (dry run)
terraform plan
```

Expected output shows:
```
Plan: 1 to add, 0 to change, 0 to destroy.
```

### Apply Infrastructure

```powershell
# Create the cluster
terraform apply

# Or auto-approve (for CI/CD)
terraform apply -auto-approve
```

### View Outputs

```powershell
# See cluster information
terraform output

# Get specific output
terraform output cluster_name
terraform output cluster_endpoint
```

### Destroy Infrastructure

```powershell
# Delete the cluster
terraform destroy

# Or auto-approve
terraform destroy -auto-approve
```

### State Management

```powershell
# List resources in state
terraform state list

# Show specific resource
terraform state show kind_cluster.magic_box

# Refresh state
terraform refresh
```

### Common Workflows

```powershell
# Full setup from scratch
cd c:\Users\Massin777\OneDrive\Documents\ecommerce-platform\terraform
terraform init
terraform plan
terraform apply -auto-approve

# Get kubeconfig
terraform output -raw kubeconfig > ~/.kube/config

# Verify cluster
kubectl get nodes
kubectl cluster-info
```

---

## Part 6: Running the Complete Pipeline

### Manual Pipeline Execution

1. Go to Jenkins dashboard
2. Click on `ecommerce-platform` job
3. Click **"Build Now"**
4. Monitor progress in **"Build History"** and **"Console Output"**

### Pipeline Stages

The Jenkinsfile executes these stages:

| Stage | Duration | Description |
|-------|----------|-------------|
| Checkout | ~5s | Clone repository |
| Build Docker Images | ~10-15min | Build all 6 services |
| Load Images to Kind | ~2-3min | Load images into cluster |
| Deploy Infrastructure | ~1-2min | Terraform apply |
| Deploy Kubernetes Resources | ~2min | kubectl apply manifests |
| Verify Deployments | ~2min | Wait for pods ready |

### Post-Deployment Steps

After a successful pipeline run:

```powershell
# 1. Seed the database
python scripts/seed_data.py

# 2. Initialize ML pipeline
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/sync-products" -Method Post
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/generate-embeddings" -Method Post

# 3. Access the application
Start-Process "http://localhost"
```

---

## Troubleshooting

### Jenkins Issues

**Problem: Jenkins can't find Docker**
```powershell
# Add Docker to Jenkins PATH
# Manage Jenkins > System > Environment variables
# Add: DOCKER_HOST = npipe:////./pipe/docker_engine
```

**Problem: Permission denied on Docker socket**
```powershell
# For Docker installation, mount the socket:
--volume //var/run/docker.sock:/var/run/docker.sock
```

**Problem: Kind not found**
```powershell
# Install Kind and add to PATH
choco install kind
# Restart Jenkins after installation
```

### Terraform Issues

**Problem: Provider not found**
```powershell
terraform init -upgrade
```

**Problem: Cluster already exists**
```powershell
# Delete existing cluster first
kind delete cluster --name magic-box
terraform apply
```

**Problem: State lock**
```powershell
# Force unlock (use with caution)
terraform force-unlock LOCK_ID
```

### Kubernetes Issues

**Problem: Pods stuck in Pending**
```powershell
kubectl describe pod POD_NAME
kubectl get events --sort-by='.lastTimestamp'
```

**Problem: ImagePullBackOff**
```powershell
# Reload image into Kind
kind load docker-image IMAGE_NAME:TAG --name magic-box
kubectl rollout restart deployment DEPLOYMENT_NAME
```

---

## Quick Reference Card

### Essential Commands

```powershell
# Terraform
terraform init              # Initialize
terraform plan              # Preview
terraform apply             # Create
terraform destroy           # Delete
terraform output            # Show outputs

# Kind
kind create cluster --config kind-config.yaml --name magic-box
kind get clusters
kind delete cluster --name magic-box
kind load docker-image IMAGE --name magic-box

# Kubernetes
kubectl get nodes
kubectl get pods -A
kubectl get deployments
kubectl logs -l app=SERVICE_NAME
kubectl rollout restart deployment/NAME

# Docker
docker build -t NAME:TAG ./path
docker images | findstr NAME
docker system prune -a
```

### Important URLs

| Service | URL |
|---------|-----|
| Jenkins | http://localhost:8080 |
| Application | http://localhost |
| API Docs (Auth) | http://localhost/api/auth/docs |
| API Docs (Products) | http://localhost/api/products |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          DEVOPS ARCHITECTURE                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────┐    ┌─────────┐    ┌─────────────┐    ┌─────────────────┐  │
│  │ GitHub  │───▶│ Jenkins │───▶│  Terraform  │───▶│  Kind Cluster   │  │
│  │  Repo   │    │   CI    │    │    IaC      │    │  (magic-box)    │  │
│  └─────────┘    └────┬────┘    └─────────────┘    └────────┬────────┘  │
│                      │                                      │           │
│                      │ Docker Build                         │           │
│                      ▼                                      ▼           │
│  ┌───────────────────────────────────────────────────────────────────┐ │
│  │                     Docker Images                                  │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐│ │
│  │  │auth:v3   │ │product   │ │order     │ │payment   │ │recom:v19 ││ │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘│ │
│  │  ┌──────────┐                                                     │ │
│  │  │frontend  │                                                     │ │
│  │  │   :v8    │                                                     │ │
│  │  └──────────┘                                                     │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

**Last Updated:** December 26, 2024  
**Compatible with:** Jenkins 2.x LTS, Terraform 1.x, Kind 0.20+
