import axios from 'axios'

// API Base URLs - these will be routed through NGINX
const AUTH_API = '/api/auth'
const ORDER_API = '/api/orders'
const PAYMENT_API = '/api/payments'
const PRODUCT_API = '/api/products'

// Create axios instance with interceptors
const apiClient = axios.create({
    headers: {
        'Content-Type': 'application/json'
    }
})

// Add auth token to requests
// Add auth token to requests
apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
        try {
            // Extract user ID from token and pass as header for services relying on it
            const base64Url = token.split('.')[1]
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function (c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
            }).join(''))
            const payload = JSON.parse(jsonPayload)

            if (payload.sub) {
                config.headers['X-User-ID'] = payload.sub
                console.log('DEBUG: Set X-User-ID header to', payload.sub)
            }
        } catch (e) {
            console.error('Failed to parse token for user ID', e)
        }
    }
    return config
})

// Handle auth errors
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token')
            window.location.href = '/login'
        }
        return Promise.reject(error)
    }
)

// Auth Service API
export const authAPI = {
    login: (email, password) =>
        apiClient.post(`${AUTH_API}/login/access-token`,
            new URLSearchParams({ username: email, password }),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        ),

    register: (email, password, fullName) =>
        apiClient.post(`${AUTH_API}/users/signup`, {
            email,
            password,
            full_name: fullName
        }),

    getMe: () => apiClient.get(`${AUTH_API}/users/me`),

    updateMe: (data) => apiClient.patch(`${AUTH_API}/users/me`, data),

    getUsers: () => apiClient.get(`${AUTH_API}/users/`),

    deleteUser: (id) => apiClient.delete(`${AUTH_API}/users/${id}`),

    forgotPassword: (email) =>
        apiClient.post(`${AUTH_API}/password-recovery/${encodeURIComponent(email)}`),

    resetPassword: (token, newPassword) =>
        apiClient.post(`${AUTH_API}/reset-password/`, {
            token,
            new_password: newPassword
        })
}

// Product Service API
export const productAPI = {
    getProducts: (params = {}) =>
        apiClient.get(`${PRODUCT_API}`, { params }),

    getProduct: (id) =>
        apiClient.get(`${PRODUCT_API}/${id}`),

    getCategories: () =>
        apiClient.get(`${PRODUCT_API}/categories`),

    searchProducts: (query) =>
        apiClient.get(`${PRODUCT_API}/search`, { params: { q: query } }),

    // Admin: Create product
    createProduct: (productData) =>
        apiClient.post(`${PRODUCT_API}`, productData),

    // Admin: Update product
    updateProduct: (id, productData) =>
        apiClient.put(`${PRODUCT_API}/${id}`, productData),

    // Admin: Delete product
    deleteProduct: (id) =>
        apiClient.delete(`${PRODUCT_API}/${id}`)
}

// Order Service API
export const orderAPI = {
    getOrders: () =>
        apiClient.get(`${ORDER_API}/orders/`),

    getAllOrders: () =>
        apiClient.get(`${ORDER_API}/orders/all`),

    getOrder: (id) =>
        apiClient.get(`${ORDER_API}/orders/${id}`),

    createOrder: (orderData) =>
        apiClient.post(`${ORDER_API}/orders/`, orderData),

    cancelOrder: (id) =>
        apiClient.post(`${ORDER_API}/orders/${id}/cancel`)
}

// Payment Service API  
export const paymentAPI = {
    getPaymentMethods: () =>
        apiClient.get(`${PAYMENT_API}/payment-methods`),

    processPayment: (paymentData) =>
        apiClient.post(`${PAYMENT_API}/`, paymentData),

    getPaymentHistory: () =>
        apiClient.get(`${PAYMENT_API}/history`)
}

// Message API for inbox functionality
export const messageAPI = {
    // Get user's inbox messages
    getMessages: (skip = 0, limit = 50) =>
        apiClient.get(`${AUTH_API}/messages/`, { params: { skip, limit } }),

    // Send a message
    sendMessage: (content, recipientId = null) =>
        apiClient.post(`${AUTH_API}/messages/`, { content, recipient_id: recipientId }),

    // Get unread count
    getUnreadCount: () =>
        apiClient.get(`${AUTH_API}/messages/unread-count`),

    // Mark message as read
    markAsRead: (messageId) =>
        apiClient.put(`${AUTH_API}/messages/${messageId}/read`),

    // Mark all as read
    markAllAsRead: () =>
        apiClient.put(`${AUTH_API}/messages/mark-all-read`),

    // Admin: Get all conversations
    getConversations: () =>
        apiClient.get(`${AUTH_API}/messages/admin/conversations`),

    // Admin: Get messages for specific user
    getUserMessages: (userId, skip = 0, limit = 50) =>
        apiClient.get(`${AUTH_API}/messages/admin/user/${userId}`, { params: { skip, limit } })
}

// Recommendation Service API
const RECOMMENDATION_API = '/api/recommendations'

export const recommendationAPI = {
    // Get personalized recommendations for a user
    getUserRecommendations: (userId, params = {}) =>
        apiClient.get(`${RECOMMENDATION_API}/user/${userId}`, { params }),

    // Get similar products
    getSimilarProducts: (productId, params = {}) =>
        apiClient.get(`${RECOMMENDATION_API}/product/${productId}`, { params }),

    // Get trending products
    getTrending: (params = {}) =>
        apiClient.get(`${RECOMMENDATION_API}/trending/`, { params }),

    // Submit feedback on a recommendation
    submitFeedback: (feedbackData) =>
        apiClient.post(`${RECOMMENDATION_API}/feedback/`, feedbackData),

    // Track user event
    trackEvent: (eventData) =>
        apiClient.post(`${RECOMMENDATION_API}/events/`, eventData)
}

export default apiClient

