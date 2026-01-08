# 🛠️ DevOps Guide: Jenkins & Terraform Integration

This guide provides step-by-step instructions on how to integrate **Jenkins** (CI/CD) and **Terraform** (Infrastructure as Code) with the ShopElite microservices platform.

---

## 🏗️ 1. Infrastructure with Terraform

We use Terraform to manage the lifecycle of our Kubernetes cluster (Kind).

### Prerequisite
- [Terraform Installed](https://developer.hashicorp.com/terraform/downloads)

### Configuration

Ensure your `terraform/main.tf` is configured to use the Kind provider.

**`terraform/main.tf`**:
```hcl
terraform {
  required_providers {
    kind = {
      source = "tehcyx/kind"
      version = "0.2.0"
    }
  }
}

provider "kind" {}

resource "kind_cluster" "default" {
  name = "ecommerce-cluster"
  node_image = "kindest/node:v1.27.3"
  wait_for_ready = true

  kind_config {
    kind = "Cluster"
    apiVersion = "kind.x-k8s.io/v1alpha4"
    node {
      role = "control-plane"
      kubeadm_config_patches = [
        "kind: InitConfiguration\nnodeRegistration:\n  kubeletExtraArgs:\n    node-labels: \"ingress-ready=true\"\n"
      ]
      extra_port_mappings {
        container_port = 80
        host_port      = 80
        protocol       = "TCP"
      }
      extra_port_mappings {
        container_port = 443
        host_port      = 443
        protocol       = "TCP"
      }
    }
  }
}
```

### Running Terraform

1.  **Initialize**: Downloads providers.
    ```bash
    cd terraform
    terraform init
    ```

2.  **Plan**: Preview changes.
    ```bash
    terraform plan
    ```

3.  **Apply**: Create the cluster.
    ```bash
    terraform apply -auto-approve
    ```
    *This will create the `ecommerce-cluster` and generate the kubeconfig.*

---

## 🚀 2. CI/CD with Jenkins (Windows Native)

Since you have installed Jenkins natively on Windows, we will configure it to work with your project.

### Step 1: Grant Jenkins Access to Tools
By default, the Jenkins Windows Service might run as `Local System`, which may not have access to your user's Docker or Git configuration.

1.  **Check Permissions**:
    *   Open `services.msc` (Win + R, type `services.msc`).
    *   Find **Jenkins**.
    *   Right-click -> **Properties** -> **Log On**.
    *   Ideally, change this to **"This account"** and use your current Windows User credentials (the one that has Docker and Git working).
    *   Restart the Jenkins service.

2.  **Install Plugins**:
    *   Go to `Provide URL` (http://localhost:8080) -> **Manage Jenkins** -> **Plugins**.
    *   Install: **Docker Pipeline**, **Kubernetes CLI**, **Git**.

3.  **Configure Tools (Global Tool Configuration)**:
    *   Go to **Manage Jenkins** -> **Tools**.
    *   **Git**: Ensure it points to your `git.exe` (e.g., `C:\Program Files\Git\bin\git.exe`).
    *   **Docker**: Usually picked up from Path if running as your user.
    *   **Terraform**: Add a Terraform installation or ensure `terraform` is in your System PATH.

### Step 2: Create the Pipeline

1.  **New Item**:
    *   Click **New Item** on dashboard.
    *   Name: `shopelite-pipeline`.
    *   Select **Pipeline** -> Click OK.

2.  **Configure Source**:
    *   Scroll to **Pipeline** section.
    *   **Definition**: `Pipeline script from SCM`.
    *   **SCM**: `Git`.
    *   **Repository URL**: `https://github.com/YourUsername/your-repo.git` (or local path `file:///C:/Users/Massin777/OneDrive/Documents/ecommerce-platform-features` for testing).
    *   **Branch Specifier**: `*/main` (or your feature branch).
    *   **Script Path**: `Jenkinsfile` (ensure this matches the file in your repo).

### Step 3: Triggering on GitHub Push

Since Jenkins is running locally (`localhost`), GitHub cannot "see" it to send a Webhook directly. You have two options:

#### Option A: Poll SCM (Easiest for Local)
Jenkins will ask GitHub "Are there changes?" every minute.
1.  In your Pipeline job configuration, go to **Build Triggers**.
2.  Check **Poll SCM**.
3.  Schedule: `* * * * *` (Checks every minute).
*Result: When you push to GitHub, Jenkins will detect it within 60 seconds and start.*

#### Option B: Webhooks with Ngrok (Real-time)
If you want real-time triggers like a production server:
1.  **Install Ngrok**: Download and run `ngrok http 8080`.
    *   This gives you a public URL (e.g., `https://random-id.ngrok-free.app`).
2.  **Configure GitHub**:
    *   Go to your Repo -> **Settings** -> **Webhooks** -> **Add webhook**.
    *   Payload URL: `https://your-ngrok-url.app/github-webhook/` (Don't forget the trailing slash).
    *   Content type: `application/json`.
    *   Events: `Just the push event`.
3.  **Configure Jenkins**:
    *   Manage Jenkins -> System -> GitHub -> Add GitHub Server (if using GitHub plugin).
    *   In your Job -> Build Triggers -> Check **GitHub hook trigger for GITScm polling**.

### Note on Windows Paths in Jenkinsfile
In your `Jenkinsfile`, ensure paths work on Windows. Since you are running natively, standard Docker commands might need `bat` instead of `sh` if not using a specific shell, but modern Jenkins on Windows usually handles `sh` if Git Bash is installed. **However, it is safer to use `bat` script blocks or ensure Git Bash is your shell.**

**Modifying `Jenkinsfile` for Windows Compatibility**:
If basic `sh` commands fail with "script not found", replace `sh "..."` with `bat "..."`.

Example:
```groovy
// Instead of sh:
// sh "docker build ..."
// Use:
bat "docker build ..."
```

---

## 🔄 3. The Workflow

1.  **Developer** modifies code and pushes to Git.
2.  **Jenkins** triggers the pipeline.
3.  **Build Stage**: Docker images are rebuilt.
4.  **Load Stage**: Images are side-loaded into the Kind cluster nodes.
5.  **Provision Stage**: Terraform ensures the Cluster exists and is healthy.
6.  **Deploy Stage**: Kubectl applies manifests and restarts pods to use new images.

## 🛠️ Troubleshooting

- **Jenkins cannot access Docker**: Ensure the `/var/run/docker.sock` is correctly mounted and permissions are set (`chmod 666` on sock if needed locally).
- **Kind command not found**: You may need to install `kind` inside the Jenkins container or use a Jenkins agent that has these tools installed.
- **Terraform State**: Local state is stored in `terraform.tfstate`. In production, use remote backend (S3/Azure Blob).
