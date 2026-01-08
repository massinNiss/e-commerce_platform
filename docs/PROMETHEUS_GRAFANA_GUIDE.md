# Prometheus & Grafana Monitoring Guide

## In-Cluster Monitoring for E-Commerce Platform

This guide covers deploying **Prometheus** and **Grafana** inside the Kind Kubernetes cluster using the **kube-prometheus-stack** Helm chart.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Part 1: Deploy Monitoring Stack](#part-1-deploy-monitoring-stack)
3. [Part 2: Access Grafana Dashboard](#part-2-access-grafana-dashboard)
4. [Part 3: Configure Service Monitoring](#part-3-configure-service-monitoring)
5. [Part 4: PromQL Queries & Dashboards](#part-4-promql-queries--dashboards)
6. [Part 5: Alerting Configuration](#part-5-alerting-configuration)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Tool | Version | Installation |
|------|---------|--------------|
| Docker Desktop | Latest | https://www.docker.com/products/docker-desktop |
| Kind | v0.20+ | `choco install kind` |
| kubectl | v1.28+ | `choco install kubernetes-cli` |
| Helm | v3.0+ | `choco install kubernetes-helm` |

Ensure your Kind cluster is running:
```powershell
kind get clusters
kubectl get nodes
```

---

## Part 1: Deploy Monitoring Stack

### Step 1: Add Helm Repository

```powershell
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
```

### Step 2: Create Monitoring Namespace

```powershell
kubectl create namespace monitoring
```

### Step 3: Install kube-prometheus-stack

```powershell
helm install prometheus prometheus-community/kube-prometheus-stack `
  --namespace monitoring `
  --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false `
  --set prometheus.prometheusSpec.podMonitorSelectorNilUsesHelmValues=false
```

> **Note**: The `serviceMonitorSelectorNilUsesHelmValues=false` flag allows Prometheus to scrape **all** ServiceMonitors in the cluster, not just those with specific labels.

### Step 4: Verify Deployment

```powershell
kubectl --namespace monitoring get pods
```

Expected output (all pods Running):
```
NAME                                                     READY   STATUS    RESTARTS   AGE
alertmanager-prometheus-kube-prometheus-alertmanager-0   2/2     Running   0          5m
prometheus-grafana-75dc985848-xxxxx                      3/3     Running   0          5m
prometheus-kube-prometheus-operator-xxxx                 1/1     Running   0          5m
prometheus-kube-state-metrics-xxxx                       1/1     Running   0          5m
prometheus-prometheus-kube-prometheus-prometheus-0       2/2     Running   0          5m
prometheus-prometheus-node-exporter-xxxx                 1/1     Running   0          5m
```

---

## Part 2: Access Grafana Dashboard

### Step 1: Port Forward Grafana

```powershell
kubectl port-forward -n monitoring svc/prometheus-grafana 3000:80
```

### Step 2: Open Dashboard

Open browser to: **http://localhost:3000**

### Step 3: Login Credentials

| Username | Password |
|----------|----------|
| `admin` | `prom-operator` |

### Step 4: Explore Pre-built Dashboards

Navigate to: **Dashboards** → **Browse**

Pre-installed dashboards include:
- **Kubernetes / Compute Resources / Cluster**
- **Kubernetes / Compute Resources / Namespace (Pods)**
- **Node Exporter / Nodes**
- **Prometheus / Overview**

---

## Part 3: Configure Service Monitoring

### ServiceMonitor for Your Application

The project includes a ServiceMonitor for the recommendation-backend:

**File:** `kubernetes/monitoring-servicemonitor.yaml`

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: recommendation-backend
  namespace: monitoring
  labels:
    release: prometheus
spec:
  namespaceSelector:
    matchNames:
      - default
  selector:
    matchLabels:
      app: recommendation-backend
  endpoints:
  - port: http
    path: /metrics
    interval: 15s
```

Apply the ServiceMonitor:
```powershell
kubectl apply -f kubernetes/monitoring-servicemonitor.yaml
```

### Verify ServiceMonitor is Registered

```powershell
kubectl get servicemonitor -n monitoring
```

### Check Prometheus Targets

```powershell
kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-prometheus 9090:9090
```

Open **http://localhost:9090/targets** to verify your service is being scraped.

---

## Part 4: PromQL Queries & Dashboards

### Useful PromQL Queries

| Metric | Query | Description |
|--------|-------|-------------|
| Request Rate | `sum(rate(http_requests_total[5m]))` | Requests/second |
| Error Rate | `sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) * 100` | Error % |
| P95 Latency | `histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))` | 95th percentile |
| Service Up | `up{job="recommendation-backend"}` | 1=up, 0=down |
| Memory Usage | `container_memory_usage_bytes{namespace="default"}` | Container memory |
| CPU Usage | `sum(rate(container_cpu_usage_seconds_total{namespace="default"}[5m])) by (pod)` | CPU per pod |

### Creating Custom Dashboard

1. Go to **Dashboards** → **New Dashboard**
2. Click **Add visualization**
3. Select **Prometheus** data source
4. Enter PromQL query
5. Configure visualization options
6. Save dashboard

---

## Part 5: Alerting Configuration

### Pre-configured Alerts

kube-prometheus-stack includes pre-configured alerts for:
- Node down
- Pod crash looping
- High CPU/Memory usage
- Disk space low

View alerts in Grafana: **Alerting** → **Alert rules**

### Adding Custom Alerts

Create a PrometheusRule:

```yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: recommendation-alerts
  namespace: monitoring
  labels:
    release: prometheus
spec:
  groups:
  - name: recommendation.rules
    rules:
    - alert: HighErrorRate
      expr: |
        sum(rate(http_requests_total{job="recommendation-backend",status=~"5.."}[5m]))
        / sum(rate(http_requests_total{job="recommendation-backend"}[5m])) > 0.05
      for: 5m
      labels:
        severity: critical
      annotations:
        summary: "High error rate on recommendation-backend"
        description: "Error rate is above 5% for more than 5 minutes"
```

---

## Troubleshooting

### Pods Not Starting

```powershell
kubectl describe pod -n monitoring <pod-name>
kubectl logs -n monitoring <pod-name>
```

### Prometheus Not Scraping Service

1. Verify ServiceMonitor exists:
   ```powershell
   kubectl get servicemonitor -n monitoring
   ```

2. Check service has correct labels:
   ```powershell
   kubectl get svc <service-name> --show-labels
   ```

3. Ensure port name matches ServiceMonitor:
   ```powershell
   kubectl get svc <service-name> -o yaml
   ```

### Grafana Cannot Connect to Prometheus

1. Verify Prometheus is running:
   ```powershell
   kubectl get pods -n monitoring | grep prometheus
   ```

2. Check data source URL: `http://prometheus-kube-prometheus-prometheus:9090`

### Upgrade or Uninstall

```powershell
# Upgrade
helm upgrade prometheus prometheus-community/kube-prometheus-stack -n monitoring

# Uninstall
helm uninstall prometheus -n monitoring
kubectl delete namespace monitoring
```

---

## Quick Reference

### Commands

```powershell
# Check monitoring pods
kubectl get pods -n monitoring

# Access Grafana
kubectl port-forward -n monitoring svc/prometheus-grafana 3000:80

# Access Prometheus
kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-prometheus 9090:9090

# Access AlertManager
kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-alertmanager 9093:9093

# List ServiceMonitors
kubectl get servicemonitor -n monitoring

# Apply ServiceMonitor
kubectl apply -f kubernetes/monitoring-servicemonitor.yaml
```

### URLs (with port-forward)

| Service | URL | Credentials |
|---------|-----|-------------|
| Grafana | http://localhost:3000 | admin / prom-operator |
| Prometheus | http://localhost:9090 | - |
| AlertManager | http://localhost:9093 | - |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    KIND CLUSTER (magic-box)                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    default namespace                                 │   │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                 │   │
│  │  │ auth-backend │ │order-backend │ │recommendation│◄─── /metrics   │   │
│  │  └──────────────┘ └──────────────┘ └──────────────┘                 │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    ▲                                        │
│                                    │ ServiceMonitor                         │
│  ┌─────────────────────────────────┴───────────────────────────────────┐   │
│  │                    monitoring namespace                              │   │
│  │                                                                      │   │
│  │  ┌─────────────┐    ┌─────────────┐    ┌─────────────────────────┐  │   │
│  │  │  Prometheus │───►│   Grafana   │    │     AlertManager        │  │   │
│  │  │    :9090    │    │    :3000    │    │        :9093            │  │   │
│  │  └─────────────┘    └─────────────┘    └─────────────────────────┘  │   │
│  │                                                                      │   │
│  │  ┌───────────────────────────────────────────────────────────────┐  │   │
│  │  │              Node Exporters (one per node)                    │  │   │
│  │  └───────────────────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

**Last Updated:** January 7, 2026  
**Compatible with:** Helm 3+, kube-prometheus-stack 45+, Kind 0.20+
