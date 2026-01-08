import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Package, Clock, CheckCircle, XCircle, ChevronRight, ShoppingBag } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { orderAPI } from '../services/api'
import { formatPrice } from '../utils/format'

// Sample orders for demo
const sampleOrders = [
    {
        id: 'ORD-001',
        date: '2024-01-15',
        status: 'delivered',
        total: 299.99,
        items: [
            { name: 'Premium Wireless Headphones', quantity: 1, price: 299.99 }
        ]
    },
    {
        id: 'ORD-002',
        date: '2024-01-20',
        status: 'processing',
        total: 189.99,
        items: [
            { name: 'Leather Messenger Bag', quantity: 1, price: 189.99 }
        ]
    },
    {
        id: 'ORD-003',
        date: '2024-01-22',
        status: 'shipped',
        total: 239.98,
        items: [
            { name: 'Running Shoes Elite', quantity: 1, price: 159.99 },
            { name: 'Yoga Mat Premium', quantity: 1, price: 79.99 }
        ]
    }
]

const statusConfig = {
    paid: { color: '#22c55e', bg: '#dcfce7', icon: CheckCircle, label: 'Paid' },
    completed: { color: '#22c55e', bg: '#dcfce7', icon: CheckCircle, label: 'Completed' },
    processing: { color: '#f59e0b', bg: '#fef3c7', icon: Clock, label: 'Processing' },
    shipped: { color: '#3b82f6', bg: '#dbeafe', icon: Package, label: 'Shipped' },
    delivered: { color: '#22c55e', bg: '#dcfce7', icon: CheckCircle, label: 'Delivered' },
    cancelled: { color: '#ef4444', bg: '#fee2e2', icon: XCircle, label: 'Cancelled' }
}

function OrdersPage() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const { isAuthenticated } = useAuth()
    const navigate = useNavigate()

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login')
            return
        }
        fetchOrders()
    }, [isAuthenticated])

    const fetchOrders = async () => {
        try {
            setLoading(true)
            const response = await orderAPI.getOrders()
            // Backend returns { data: [...], count: ... }
            if (response.data && Array.isArray(response.data.data)) {
                setOrders(response.data.data)
            }
        } catch (error) {
            console.error('Failed to fetch orders:', error)
        } finally {
            setLoading(false)
        }
    }

    if (!isAuthenticated) {
        return null
    }

    return (
        <div style={{ paddingTop: '100px', minHeight: '100vh', background: 'var(--gray-50)' }}>
            <div className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                    My Orders
                </h1>
                <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
                    Track and manage your orders
                </p>

                {loading ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
                        <div className="spinner"></div>
                    </div>
                ) : orders.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem 0' }}>
                        <div style={{
                            width: 120,
                            height: 120,
                            margin: '0 auto 2rem',
                            background: 'var(--gray-100)',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <ShoppingBag size={48} style={{ color: 'var(--gray-400)' }} />
                        </div>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                            No orders yet
                        </h2>
                        <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
                            Start shopping to see your orders here
                        </p>
                        <Link to="/products" className="btn btn-primary">
                            Start Shopping
                        </Link>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {orders.map(order => {
                            const status = statusConfig[order.status] || statusConfig.processing
                            const StatusIcon = status.icon

                            return (
                                <div
                                    key={order.id}
                                    style={{
                                        background: 'white',
                                        borderRadius: 'var(--radius-xl)',
                                        padding: '1.5rem',
                                        boxShadow: 'var(--shadow-sm)'
                                    }}
                                >
                                    {/* Order Header */}
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        marginBottom: '1.5rem',
                                        paddingBottom: '1rem',
                                        borderBottom: '1px solid var(--gray-200)'
                                    }}>
                                        <div>
                                            <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>
                                                Order #{order.id.slice(0, 8)}
                                            </h3>
                                            <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
                                                Placed on {new Date(order.created_at).toLocaleDateString('en-US', {
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric'
                                                })}
                                            </p>
                                        </div>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            padding: '0.5rem 1rem',
                                            background: status.bg,
                                            color: status.color,
                                            borderRadius: 'var(--radius-full)',
                                            fontWeight: 600,
                                            fontSize: '0.875rem',
                                            textTransform: 'capitalize'
                                        }}>
                                            <StatusIcon size={16} />
                                            {order.status}
                                        </div>
                                    </div>

                                    {/* Order Items */}
                                    <div style={{ marginBottom: '1.5rem' }}>
                                        {order.items && order.items.map((item, index) => (
                                            <div
                                                key={index}
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    padding: '0.75rem 0',
                                                    borderBottom: index < order.items.length - 1 ? '1px solid var(--gray-100)' : 'none'
                                                }}
                                            >
                                                <div>
                                                    <p style={{ fontWeight: 500 }}>{item.product_name || item.name}</p>
                                                    <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
                                                        Qty: {item.quantity}
                                                    </p>
                                                </div>
                                                <p style={{ fontWeight: 600 }}>
                                                    ${formatPrice(item.unit_price || item.price)}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Order Footer */}
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center'
                                    }}>
                                        <div style={{ fontSize: '1.125rem' }}>
                                            <span style={{ color: 'var(--gray-500)' }}>Total: </span>
                                            <span style={{ fontWeight: 800 }}>${formatPrice(order.total_amount || order.total)}</span>
                                        </div>
                                        <button className="btn btn-ghost" style={{ color: 'var(--primary-600)' }}>
                                            View Details
                                            <ChevronRight size={18} />
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}

export default OrdersPage
