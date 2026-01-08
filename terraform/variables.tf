variable "cluster_name" {
  description = "Name of the Kind cluster"
  type        = string
  default     = "magic-box"
}

variable "kubernetes_version" {
  description = "Kubernetes version for Kind nodes"
  type        = string
  default     = "v1.31.1"
}

variable "worker_nodes" {
  description = "Number of worker nodes"
  type        = number
  default     = 3
}
