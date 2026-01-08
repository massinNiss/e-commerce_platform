terraform {
  required_version = ">= 1.0.0"
  
  required_providers {
    kind = {
      source  = "tehcyx/kind"
      version = "~> 0.2.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.23"
    }
  }
}

provider "kind" {}

# Kind Cluster Configuration
# Matches README.md Step 2: Create Kind Cluster
resource "kind_cluster" "magic_box" {
  name           = var.cluster_name
  node_image     = "kindest/node:v1.31.1"
  wait_for_ready = true

  kind_config {
    kind        = "Cluster"
    api_version = "kind.x-k8s.io/v1alpha4"

    # Control Plane Node
    node {
      role = "control-plane"
      kubeadm_config_patches = [
        <<-EOT
        kind: InitConfiguration
        nodeRegistration:
          kubeletExtraArgs:
            node-labels: "ingress-ready=true"
        EOT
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

    # Worker Node 1
    node {
      role = "worker"
    }

    # Worker Node 2
    node {
      role = "worker"
    }

    # Worker Node 3
    node {
      role = "worker"
    }
  }
}

# Configure Kubernetes provider to use the Kind cluster
provider "kubernetes" {
  host                   = kind_cluster.magic_box.endpoint
  client_certificate     = kind_cluster.magic_box.client_certificate
  client_key             = kind_cluster.magic_box.client_key
  cluster_ca_certificate = kind_cluster.magic_box.cluster_ca_certificate
}
