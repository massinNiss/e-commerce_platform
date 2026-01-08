pipeline {
    agent any

    environment {
        CLUSTER_NAME = "magic-box"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Docker Images') {
            steps {
                script {
                    // Define services with their build paths and image tags
                    // Matches README.md Step 3: Build All Docker Images
                    def services = [
                        [name: 'auth-backend', tag: 'v3', path: './ecommerce-platform-feature-auth-service/auth-service/backend'],
                        [name: 'order-backend', tag: 'latest', path: './ecommerce-platform-feature-order-service/order-service/backend'],
                        [name: 'payment-backend', tag: 'latest', path: './ecommerce-platform-feature-payment-service/payment-service-backend'],
                        [name: 'product-backend', tag: 'latest', path: './ecommerce-platform-feature-product-service/backend'],
                        [name: 'recommendation-backend', tag: 'v19', path: './ecommerce-platform-recommandation-system', buildArgs: '--target production'],
                        [name: 'unified-frontend', tag: 'v8', path: './unified-frontend']
                    ]
                    
                    services.each { svc ->
                        def imageName = "${svc.name}:${svc.tag}"
                        def buildArgs = svc.buildArgs ?: ''
                        echo "🔨 Building ${imageName}..."
                        
                        if (isUnix()) {
                            sh "docker build ${buildArgs} -t ${imageName} ${svc.path}"
                        } else {
                            bat "docker build ${buildArgs} -t ${imageName} ${svc.path}"
                        }
                    }
                }
            }
        }

        stage('Load Images to Kind') {
            steps {
                script {
                    // Matches README.md Step 4: Load Images into Kind Cluster
                    def images = [
                        'auth-backend:v3',
                        'order-backend:latest',
                        'payment-backend:latest',
                        'product-backend:latest',
                        'recommendation-backend:v19',
                        'unified-frontend:v8'
                    ]

                    images.each { img ->
                        echo "🚚 Loading ${img} into Kind cluster ${CLUSTER_NAME}..."
                        if (isUnix()) {
                            sh "kind load docker-image ${img} --name ${CLUSTER_NAME}"
                        } else {
                            bat "kind load docker-image ${img} --name ${CLUSTER_NAME}"
                        }
                    }
                }
            }
        }

        stage('Deploy Infrastructure (Terraform)') {
            steps {
                dir('terraform') {
                    script {
                        echo "🏗️ Initializing Terraform..."
                        if (isUnix()) {
                            sh 'terraform init'
                            sh 'terraform apply -auto-approve'
                        } else {
                            bat 'terraform init'
                            bat 'terraform apply -auto-approve'
                        }
                    }
                }
            }
        }

        stage('Deploy Kubernetes Resources') {
            steps {
                script {
                    def deploy = { cmd -> 
                        echo "📦 ${cmd}"
                        if (isUnix()) { sh cmd } else { bat cmd }
                    }

                    // Matches README.md Step 6: Deploy Kubernetes Manifests
                    echo "🔐 Deploying secrets and storage..."
                    deploy "kubectl apply -f kubernetes/secrets.yaml"
                    deploy "kubectl apply -f kubernetes/storage.yaml"

                    echo "🗄️ Deploying databases..."
                    deploy "kubectl apply -f kubernetes/databases.yaml"

                    // Wait for databases to be ready
                    echo "⏳ Waiting for databases to be ready..."
                    deploy "kubectl wait --for=condition=available deployment/auth-db --timeout=120s"
                    deploy "kubectl wait --for=condition=available deployment/order-db --timeout=120s"
                    deploy "kubectl wait --for=condition=available deployment/payment-db --timeout=120s"
                    deploy "kubectl wait --for=condition=available deployment/product-db --timeout=120s"

                    echo "🚀 Deploying backend services..."
                    deploy "kubectl apply -f kubernetes/auth.yaml"
                    deploy "kubectl apply -f kubernetes/product.yaml"
                    deploy "kubectl apply -f kubernetes/order.yaml"
                    deploy "kubectl apply -f kubernetes/payment.yaml"
                    deploy "kubectl apply -f kubernetes/recommendation.yaml"

                    echo "🎨 Deploying frontend..."
                    deploy "kubectl apply -f kubernetes/frontend.yaml"

                    echo "🌐 Deploying ingress..."
                    deploy "kubectl apply -f kubernetes/ingress.yaml"
                }
            }
        }

        stage('Verify Deployments') {
            steps {
                script {
                    def verify = { cmd -> 
                        if (isUnix()) { sh cmd } else { bat cmd }
                    }

                    echo "✅ Verifying all deployments are ready..."
                    
                    // Wait for all core services
                    def deployments = [
                        'auth-backend',
                        'order-backend',
                        'payment-backend',
                        'product-backend',
                        'recommendation-backend',
                        'unified-frontend'
                    ]

                    deployments.each { dep ->
                        echo "⏳ Waiting for ${dep}..."
                        verify "kubectl wait --for=condition=available deployment/${dep} --timeout=180s"
                    }

                    echo "📊 Deployment status:"
                    verify "kubectl get deployments"
                    verify "kubectl get pods"
                }
            }
        }
    }

    post {
        success {
            echo """
            ✅ ═══════════════════════════════════════════════════════════════
            ✅  DEPLOYMENT SUCCESSFUL!
            ✅ ═══════════════════════════════════════════════════════════════
            ✅  
            ✅  🌐 Application: http://localhost
            ✅  📊 Cluster: ${CLUSTER_NAME}
            ✅  
            ✅  Next Steps:
            ✅  1. Run: python scripts/seed_data.py
            ✅  2. Initialize ML: POST http://localhost/api/recommendations/admin/sync-products
            ✅  
            ✅ ═══════════════════════════════════════════════════════════════
            """
        }
        failure {
            echo """
            ❌ ═══════════════════════════════════════════════════════════════
            ❌  DEPLOYMENT FAILED!
            ❌ ═══════════════════════════════════════════════════════════════
            ❌  
            ❌  Check the logs above for error details.
            ❌  Common issues:
            ❌  - Docker not running
            ❌  - Kind cluster not created
            ❌  - Insufficient disk space
            ❌  
            ❌ ═══════════════════════════════════════════════════════════════
            """
        }
    }
}
