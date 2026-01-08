output "cluster_name" {
  description = "Name of the Kind cluster"
  value       = kind_cluster.magic_box.name
}

output "cluster_endpoint" {
  description = "Kubernetes API server endpoint"
  value       = kind_cluster.magic_box.endpoint
}

output "kubeconfig" {
  description = "Kubeconfig for the cluster"
  value       = kind_cluster.magic_box.kubeconfig
  sensitive   = true
}

output "kubeconfig_path" {
  description = "Path to kubeconfig file"
  value       = kind_cluster.magic_box.kubeconfig_path
}
