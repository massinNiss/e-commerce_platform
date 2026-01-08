import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    LayoutDashboard, Users, Package, ShoppingCart,
    TrendingUp, DollarSign, UserCheck, ArrowUpRight,
    ArrowDownRight, BarChart3, PieChart, Activity, LogOut, MessageCircle, Send
} from 'lucide-react'
import {
    LineChart, Line, AreaChart, Area, BarChart, Bar,
    PieChart as RechartsPie, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    ResponsiveContainer
} from 'recharts'
import { useAuth } from '../context/AuthContext'
import { authAPI, orderAPI, productAPI, messageAPI } from '../services/api'
import { formatPrice } from '../utils/format'
import AdminNavbar from '../components/AdminNavbar'

// Sample data for fallback
const categoryData = [
    { name: 'Electronics', value: 4500, color: '#8b5cf6' },
    { name: 'Fashion', value: 3200, color: '#06b6d4' },
    { name: 'Home', value: 2800, color: '#f97316' },
    { name: 'Sports', value: 1800, color: '#22c55e' },
]

function AdminPage() {
    const { user, isAuthenticated } = useAuth()
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState('dashboard')

    const [users, setUsers] = useState([])
    const [orders, setOrders] = useState([])
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)

    // Messaging state
    const [conversations, setConversations] = useState([])
    const [selectedConversation, setSelectedConversation] = useState(null)
    const [chatMessages, setChatMessages] = useState([])
    const [newReply, setNewReply] = useState('')
    const [loadingMessages, setLoadingMessages] = useState(false)
    const [unreadMessagesCount, setUnreadMessagesCount] = useState(0)

    // Product management state
    const [showProductModal, setShowProductModal] = useState(false)
    const [editingProduct, setEditingProduct] = useState(null)
    const [productForm, setProductForm] = useState({
        name: '', description: '', price: '', category: '', stock: '', images: []
    })
    const [savingProduct, setSavingProduct] = useState(false)
    const productCategories = ['Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Food']

    // Fetch data
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true)
                // Parallel data fetching
                const [usersRes, ordersRes, productsRes, conversationsRes] = await Promise.all([
                    authAPI.getUsers().catch(err => ({ data: { data: [] } })), // Handle potential 403s if not superuser
                    orderAPI.getAllOrders().catch(err => ({ data: [] })),
                    productAPI.getProducts().catch(err => ({ data: { items: [] } })),
                    messageAPI.getConversations().catch(err => ({ data: [] }))
                ])

                // Handle different response structures
                setUsers(usersRes.data.data || (Array.isArray(usersRes.data) ? usersRes.data : []))
                setOrders(ordersRes.data.data || (Array.isArray(ordersRes.data) ? ordersRes.data : []))
                setProducts(productsRes.data.items || (Array.isArray(productsRes.data) ? productsRes.data : []))

                // Set conversations and calculate unread count
                const convos = conversationsRes.data || []
                setConversations(convos)
                const totalUnread = convos.reduce((sum, conv) => sum + (conv.unread_count || 0), 0)
                setUnreadMessagesCount(totalUnread)

            } catch (error) {
                console.error('Error fetching admin data:', error)
            } finally {
                setLoading(false)
            }
        }

        // Must be authenticated AND be a superuser
        if (isAuthenticated && user?.is_superuser) {
            fetchData()
        } else if (isAuthenticated && user && !user.is_superuser) {
            // User is logged in but not an admin
            alert('Access denied. Admin privileges required.')
            navigate('/')
        } else if (!isAuthenticated) {
            navigate('/admin/login')
        }
    }, [isAuthenticated, user, navigate])

    const stats = [
        {
            label: 'Total Revenue',
            value: `$${formatPrice(orders.reduce((acc, order) => acc + (parseFloat(order.total_amount) || 0), 0))}`,
            change: '+20.1%',
            positive: true,
            icon: DollarSign,
            color: 'var(--primary-500)'
        },
        {
            label: 'Total Orders',
            value: orders.length,
            change: '+15.2%',
            positive: true,
            icon: ShoppingCart,
            color: 'var(--accent-500)'
        },
        {
            label: 'Active Users',
            value: users.length,
            change: '+12.5%',
            positive: true,
            icon: Users,
            color: 'var(--success-500)'
        },
        {
            label: 'Products',
            value: products.length,
            change: '-2.4%',
            positive: false,
            icon: Package,
            color: '#06b6d4'
        },
    ]

    const statusColors = {
        paid: { bg: '#dcfce7', text: '#16a34a' },
        pending: { bg: '#fef3c7', text: '#d97706' },
        shipped: { bg: '#dbeafe', text: '#2563eb' },
        cancelled: { bg: '#fee2e2', text: '#dc2626' }
    }

    // Prepare chart data from orders
    const revenueData = orders.reduce((acc, order) => {
        const date = new Date(order.created_at)
        if (isNaN(date.getTime())) return acc

        const month = date.toLocaleString('default', { month: 'short' })
        const existing = acc.find(item => item.name === month)

        if (existing) {
            existing.revenue += order.total_amount || 0
            existing.orders += 1
        } else {
            acc.push({ name: month, revenue: order.total_amount || 0, orders: 1 })
        }
        return acc
    }, []).sort((a, b) => {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        return months.indexOf(a.name) - months.indexOf(b.name)
    })

    // Fallback for empty chart
    const chartData = revenueData.length > 0 ? revenueData : [
        { name: 'Jan', revenue: 0, orders: 0 },
        { name: 'Feb', revenue: 0, orders: 0 }
    ]

    // Calculate top customers by total spending
    const topCustomers = Object.entries(
        orders.reduce((acc, order) => {
            const userId = order.user_id;
            if (!userId) return acc;
            if (!acc[userId]) acc[userId] = { count: 0, total: 0 };
            acc[userId].count++;
            acc[userId].total += parseFloat(order.total_amount) || 0;
            return acc;
        }, {})
    )
        .map(([userId, stats]) => {
            const user = users.find(u => u.id === userId);
            return {
                id: userId,
                name: user?.full_name || 'Unknown',
                email: user?.email || 'No email',
                orders: stats.count,
                total: stats.total
            };
        })
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

    if (loading) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--gray-100)'
            }}>
                <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
            </div>
        )
    }

    return (
        <>
            <AdminNavbar />
            <div style={{
                paddingTop: '72px',
                minHeight: '100vh',
                background: 'var(--gray-100)',
                display: 'flex'
            }}>
                {/* Sidebar */}
                <aside style={{
                    width: 260,
                    background: 'white',
                    borderRight: '1px solid var(--gray-200)',
                    padding: '1.5rem',
                    position: 'fixed',
                    left: 0,
                    top: 72,
                    bottom: 0,
                    overflowY: 'auto',
                    zIndex: 10
                }}>
                    <div style={{ marginBottom: '2rem' }}>
                        <h2 style={{
                            fontSize: '1.25rem',
                            fontWeight: 800,
                            background: 'var(--gradient-primary)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
                        }}>
                            Admin Panel
                        </h2>
                    </div>

                    <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {[
                            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                            { id: 'users', label: 'Users', icon: Users },
                            { id: 'products', label: 'Products', icon: Package },
                            { id: 'orders', label: 'Orders', icon: ShoppingCart },
                            { id: 'messages', label: 'Messages', icon: MessageCircle, badge: unreadMessagesCount },
                        ].map(item => (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(item.id)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.75rem',
                                    padding: '0.75rem 1rem',
                                    borderRadius: 'var(--radius-lg)',
                                    border: 'none',
                                    background: activeTab === item.id ? 'var(--primary-50)' : 'transparent',
                                    color: activeTab === item.id ? 'var(--primary-600)' : 'var(--gray-600)',
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    width: '100%',
                                    transition: 'var(--transition-fast)',
                                    position: 'relative'
                                }}
                            >
                                <item.icon size={20} />
                                {item.label}
                                {item.badge > 0 && (
                                    <span style={{
                                        marginLeft: 'auto',
                                        background: '#ef4444',
                                        color: 'white',
                                        fontSize: '0.7rem',
                                        fontWeight: 700,
                                        padding: '0.125rem 0.5rem',
                                        borderRadius: '999px',
                                        minWidth: '20px',
                                        textAlign: 'center'
                                    }}>
                                        {item.badge}
                                    </span>
                                )}
                            </button>
                        ))}
                    </nav>
                </aside>

                {/* Main Content */}
                <main style={{ flex: 1, marginLeft: 260, padding: '2rem' }}>
                    {activeTab === 'dashboard' && (
                        <>
                            <div style={{ marginBottom: '2rem' }}>
                                <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                                    Dashboard
                                </h1>
                                <p style={{ color: 'var(--gray-500)' }}>
                                    Welcome back! Here's what's happening with your store.
                                </p>
                            </div>

                            {/* Stats Cards */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(4, 1fr)',
                                gap: '1.5rem',
                                marginBottom: '2rem'
                            }}>
                                {stats.map((stat, index) => (
                                    <div
                                        key={index}
                                        style={{
                                            background: 'white',
                                            borderRadius: 'var(--radius-xl)',
                                            padding: '1.5rem',
                                            boxShadow: 'var(--shadow-sm)'
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                            <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', fontWeight: 500 }}>
                                                {stat.label}
                                            </p>
                                            <div style={{
                                                width: 40,
                                                height: 40,
                                                background: `${stat.color}15`,
                                                borderRadius: 'var(--radius-lg)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: stat.color
                                            }}>
                                                <stat.icon size={20} />
                                            </div>
                                        </div>
                                        <p style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                                            {stat.value}
                                        </p>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.25rem',
                                            color: stat.positive ? 'var(--success-500)' : '#ef4444'
                                        }}>
                                            {stat.positive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                                            <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{stat.change}</span>
                                            <span style={{ fontSize: '0.875rem', color: 'var(--gray-400)' }}>vs last month</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Charts Row */}
                            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
                                {/* Revenue Chart */}
                                <div style={{
                                    background: 'white',
                                    borderRadius: 'var(--radius-xl)',
                                    padding: '1.5rem',
                                    boxShadow: 'var(--shadow-sm)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                        <div>
                                            <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Revenue Overview</h3>
                                            <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Monthly revenue and orders</p>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <Activity size={16} style={{ color: 'var(--primary-500)' }} />
                                            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-600)' }}>Live</span>
                                        </div>
                                    </div>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <AreaChart data={chartData}>
                                            <defs>
                                                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
                                            <YAxis stroke="#9ca3af" fontSize={12} />
                                            <Tooltip
                                                contentStyle={{
                                                    background: 'white',
                                                    border: 'none',
                                                    borderRadius: '12px',
                                                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                                                }}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="revenue"
                                                stroke="#8b5cf6"
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill="url(#colorRevenue)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* Category Distribution */}
                                <div style={{
                                    background: 'white',
                                    borderRadius: 'var(--radius-xl)',
                                    padding: '1.5rem',
                                    boxShadow: 'var(--shadow-sm)'
                                }}>
                                    <h3 style={{ fontWeight: 700, marginBottom: '1.5rem' }}>Sales by Category</h3>
                                    <ResponsiveContainer width="100%" height={220}>
                                        <RechartsPie>
                                            <Pie
                                                data={categoryData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={5}
                                                dataKey="value"
                                            >
                                                {categoryData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                        </RechartsPie>
                                    </ResponsiveContainer>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '1rem' }}>
                                        {categoryData.map((cat, index) => (
                                            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <div style={{ width: 12, height: 12, borderRadius: '50%', background: cat.color }} />
                                                <span style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>{cat.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Top Customers Card */}
                            <div style={{ marginBottom: '2rem' }}>
                                <div style={{
                                    background: 'white',
                                    borderRadius: 'var(--radius-xl)',
                                    padding: '1.5rem',
                                    boxShadow: 'var(--shadow-sm)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                        <div>
                                            <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>🏆 Top Customers</h3>
                                            <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Ranked by total spending</p>
                                        </div>
                                        <button
                                            onClick={() => setActiveTab('users')}
                                            style={{ fontSize: '0.875rem', color: 'var(--primary-600)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer' }}
                                        >
                                            View All Users
                                        </button>
                                    </div>
                                    {topCustomers.length > 0 ? (
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem' }}>
                                            {topCustomers.map((customer, index) => (
                                                <div
                                                    key={customer.id}
                                                    style={{
                                                        padding: '1rem',
                                                        borderRadius: 'var(--radius-lg)',
                                                        background: index === 0 ? 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' : 'var(--gray-50)',
                                                        border: index === 0 ? '2px solid #f59e0b' : '1px solid var(--gray-200)',
                                                        textAlign: 'center',
                                                        position: 'relative'
                                                    }}
                                                >
                                                    {index === 0 && (
                                                        <div style={{
                                                            position: 'absolute',
                                                            top: '-10px',
                                                            left: '50%',
                                                            transform: 'translateX(-50%)',
                                                            fontSize: '1.25rem'
                                                        }}>👑</div>
                                                    )}
                                                    <div style={{
                                                        width: 48,
                                                        height: 48,
                                                        borderRadius: '50%',
                                                        background: index === 0 ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : 'var(--gradient-primary)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        color: 'white',
                                                        fontWeight: 700,
                                                        fontSize: '1rem',
                                                        margin: '0 auto 0.75rem'
                                                    }}>
                                                        {customer.name.split(' ').map(n => n?.[0]).join('').slice(0, 2).toUpperCase() || 'U'}
                                                    </div>
                                                    <p style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                                                        {customer.name}
                                                    </p>
                                                    <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginBottom: '0.5rem' }}>
                                                        {customer.email.length > 20 ? customer.email.slice(0, 18) + '...' : customer.email}
                                                    </p>
                                                    <div style={{
                                                        background: index === 0 ? 'rgba(245, 158, 11, 0.2)' : 'var(--primary-50)',
                                                        padding: '0.5rem',
                                                        borderRadius: 'var(--radius-md)'
                                                    }}>
                                                        <p style={{ fontWeight: 800, fontSize: '1.125rem', color: index === 0 ? '#b45309' : 'var(--primary-600)' }}>
                                                            ${formatPrice(customer.total)}
                                                        </p>
                                                        <p style={{ fontSize: '0.7rem', color: 'var(--gray-500)' }}>
                                                            {customer.orders} order{customer.orders !== 1 ? 's' : ''}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p style={{ color: 'var(--gray-500)', textAlign: 'center', padding: '2rem' }}>
                                            No customer data yet. Orders will populate this section.
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Orders & Users Tables */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                {/* Recent Orders */}
                                <div style={{
                                    background: 'white',
                                    borderRadius: 'var(--radius-xl)',
                                    padding: '1.5rem',
                                    boxShadow: 'var(--shadow-sm)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                        <h3 style={{ fontWeight: 700 }}>Recent Orders</h3>
                                        <button
                                            onClick={() => setActiveTab('orders')}
                                            style={{ fontSize: '0.875rem', color: 'var(--primary-600)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer' }}
                                        >
                                            View All
                                        </button>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                        {orders.slice(0, 5).map(order => (
                                            <div
                                                key={order.id}
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    padding: '0.75rem',
                                                    background: 'var(--gray-50)',
                                                    borderRadius: 'var(--radius-lg)'
                                                }}
                                            >
                                                <div>
                                                    <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>#{order.id}</p>
                                                    <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{new Date(order.created_at).toLocaleDateString()}</p>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <p style={{ fontWeight: 700 }}>${formatPrice(order.total_amount)}</p>
                                                    <span style={{
                                                        fontSize: '0.7rem',
                                                        padding: '0.2rem 0.5rem',
                                                        borderRadius: 'var(--radius-full)',
                                                        background: (statusColors[order.status] || statusColors.paid).bg,
                                                        color: (statusColors[order.status] || statusColors.paid).text,
                                                        fontWeight: 600,
                                                        textTransform: 'capitalize'
                                                    }}>
                                                        {order.status || 'Paid'}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                        {orders.length === 0 && <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>No orders found.</p>}
                                    </div>
                                </div>

                                {/* Recent Users */}
                                <div style={{
                                    background: 'white',
                                    borderRadius: 'var(--radius-xl)',
                                    padding: '1.5rem',
                                    boxShadow: 'var(--shadow-sm)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                        <h3 style={{ fontWeight: 700 }}>Recent Users</h3>
                                        <button
                                            onClick={() => setActiveTab('users')}
                                            style={{ fontSize: '0.875rem', color: 'var(--primary-600)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer' }}
                                        >
                                            View All
                                        </button>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                        {users.slice(0, 5).map(user => (
                                            <div
                                                key={user.id}
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    padding: '0.75rem',
                                                    background: 'var(--gray-50)',
                                                    borderRadius: 'var(--radius-lg)'
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                    <div style={{
                                                        width: 40,
                                                        height: 40,
                                                        borderRadius: '50%',
                                                        background: 'var(--gradient-primary)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        color: 'white',
                                                        fontWeight: 700,
                                                        fontSize: '0.875rem'
                                                    }}>
                                                        {(user.full_name || user.email || 'U').split(' ').map(n => n?.[0]).join('').slice(0, 2).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{user.full_name || 'User'}</p>
                                                        <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{user.email}</p>
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>User</p>
                                                    <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{user.is_active ? 'Active' : 'Inactive'}</p>
                                                </div>
                                            </div>
                                        ))}
                                        {users.length === 0 && <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>No users found.</p>}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {activeTab === 'users' && (() => {
                        const admins = users.filter(u => u.is_superuser)
                        const clients = users.filter(u => !u.is_superuser)

                        const UserTable = ({ userList, emptyMessage }) => (
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ borderBottom: '2px solid var(--gray-200)' }}>
                                        <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>User</th>
                                        <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>Email</th>
                                        <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {userList.map(user => (
                                        <tr key={user.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                                            <td style={{ padding: '1rem' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                    <div style={{
                                                        width: 36,
                                                        height: 36,
                                                        borderRadius: '50%',
                                                        background: user.is_superuser
                                                            ? 'linear-gradient(135deg, #8b5cf6 0%, #a855f7 100%)'
                                                            : 'var(--gradient-primary)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        color: 'white',
                                                        fontWeight: 700,
                                                        fontSize: '0.75rem'
                                                    }}>
                                                        {(user.full_name || user.email || 'U').split(' ').map(n => n?.[0]).join('').slice(0, 2).toUpperCase()}
                                                    </div>
                                                    <span style={{ fontWeight: 600 }}>{user.full_name || 'User'}</span>
                                                </div>
                                            </td>
                                            <td style={{ padding: '1rem', color: 'var(--gray-600)' }}>{user.email}</td>
                                            <td style={{ padding: '1rem', fontWeight: 600 }}>
                                                <span style={{
                                                    padding: '0.25rem 0.5rem',
                                                    borderRadius: '1rem',
                                                    background: user.is_active ? 'var(--success-100)' : 'var(--gray-100)',
                                                    color: user.is_active ? 'var(--success-700)' : 'var(--gray-700)',
                                                    fontSize: '0.75rem'
                                                }}>
                                                    {user.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {userList.length === 0 && (
                                        <tr>
                                            <td colSpan="3" style={{ padding: '2rem', textAlign: 'center', color: 'var(--gray-500)' }}>
                                                {emptyMessage}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )

                        return (
                            <div>
                                <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '2rem' }}>User Management</h1>

                                {/* Administrators Section */}
                                <div style={{ marginBottom: '2rem' }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.75rem',
                                        marginBottom: '1rem'
                                    }}>
                                        <div style={{
                                            width: 32,
                                            height: 32,
                                            borderRadius: '8px',
                                            background: 'linear-gradient(135deg, #8b5cf6 0%, #a855f7 100%)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>
                                            <UserCheck size={18} style={{ color: 'white' }} />
                                        </div>
                                        <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                                            Administrators
                                            <span style={{
                                                marginLeft: '0.75rem',
                                                fontSize: '0.875rem',
                                                fontWeight: 500,
                                                color: 'var(--gray-500)'
                                            }}>
                                                ({admins.length})
                                            </span>
                                        </h2>
                                    </div>
                                    <div style={{
                                        background: 'white',
                                        borderRadius: 'var(--radius-xl)',
                                        padding: '1.5rem',
                                        border: '2px solid rgba(139, 92, 246, 0.2)'
                                    }}>
                                        <UserTable userList={admins} emptyMessage="No administrators found." />
                                    </div>
                                </div>

                                {/* Clients Section */}
                                <div>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.75rem',
                                        marginBottom: '1rem'
                                    }}>
                                        <div style={{
                                            width: 32,
                                            height: 32,
                                            borderRadius: '8px',
                                            background: 'var(--gradient-primary)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>
                                            <Users size={18} style={{ color: 'white' }} />
                                        </div>
                                        <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                                            Clients
                                            <span style={{
                                                marginLeft: '0.75rem',
                                                fontSize: '0.875rem',
                                                fontWeight: 500,
                                                color: 'var(--gray-500)'
                                            }}>
                                                ({clients.length})
                                            </span>
                                        </h2>
                                    </div>
                                    <div style={{
                                        background: 'white',
                                        borderRadius: 'var(--radius-xl)',
                                        padding: '1.5rem'
                                    }}>
                                        <UserTable userList={clients} emptyMessage="No clients found." />
                                    </div>
                                </div>
                            </div>
                        )
                    })()}

                    {activeTab === 'products' && (
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                                <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>📦 Product Management</h1>
                                <button
                                    onClick={() => {
                                        setProductForm({ name: '', description: '', price: '', category: '', stock: '', images: [] })
                                        setEditingProduct(null)
                                        setShowProductModal(true)
                                    }}
                                    style={{
                                        padding: '0.75rem 1.5rem',
                                        borderRadius: 'var(--radius-lg)',
                                        border: 'none',
                                        background: 'var(--gradient-primary)',
                                        color: 'white',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem'
                                    }}
                                >
                                    + Add Product
                                </button>
                            </div>

                            {/* Product Table */}
                            <div style={{ background: 'white', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr style={{ borderBottom: '2px solid var(--gray-200)', background: 'var(--gray-50)' }}>
                                            <th style={{ textAlign: 'left', padding: '1rem', fontWeight: 600 }}>Product</th>
                                            <th style={{ textAlign: 'left', padding: '1rem', fontWeight: 600 }}>Category</th>
                                            <th style={{ textAlign: 'right', padding: '1rem', fontWeight: 600 }}>Price</th>
                                            <th style={{ textAlign: 'right', padding: '1rem', fontWeight: 600 }}>Stock</th>
                                            <th style={{ textAlign: 'center', padding: '1rem', fontWeight: 600 }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {products.map(product => (
                                            <tr key={product.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                                                <td style={{ padding: '1rem' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                        <div style={{
                                                            width: 48, height: 48, borderRadius: 'var(--radius-md)',
                                                            background: 'var(--gray-100)', display: 'flex',
                                                            alignItems: 'center', justifyContent: 'center', overflow: 'hidden'
                                                        }}>
                                                            {product.images?.[0] ? (
                                                                <img src={product.images[0]} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                            ) : (
                                                                <Package size={24} style={{ color: 'var(--gray-400)' }} />
                                                            )}
                                                        </div>
                                                        <div>
                                                            <p style={{ fontWeight: 600, margin: 0 }}>{product.name}</p>
                                                            <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)', margin: 0 }}>ID: {product.id}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '1rem' }}>
                                                    <span style={{
                                                        padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)',
                                                        background: 'var(--primary-50)', color: 'var(--primary-600)',
                                                        fontSize: '0.75rem', fontWeight: 600
                                                    }}>{product.category}</span>
                                                </td>
                                                <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 600 }}>${parseFloat(product.price || 0).toFixed(2)}</td>
                                                <td style={{ padding: '1rem', textAlign: 'right' }}>
                                                    <span style={{
                                                        padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)',
                                                        background: product.stock > 10 ? 'var(--success-100)' : product.stock > 0 ? 'var(--warning-100)' : 'var(--error-100)',
                                                        color: product.stock > 10 ? 'var(--success-700)' : product.stock > 0 ? 'var(--warning-700)' : 'var(--error-700)',
                                                        fontSize: '0.875rem', fontWeight: 600
                                                    }}>{product.stock}</span>
                                                </td>
                                                <td style={{ padding: '1rem', textAlign: 'center' }}>
                                                    <button onClick={() => {
                                                        setEditingProduct(product)
                                                        setProductForm({
                                                            name: product.name || '',
                                                            description: product.description || '',
                                                            price: product.price?.toString() || '',
                                                            category: product.category || '',
                                                            stock: product.stock?.toString() || '',
                                                            images: product.images || []
                                                        })
                                                        setShowProductModal(true)
                                                    }} style={{ padding: '0.5rem', marginRight: '0.5rem', border: 'none', background: 'var(--gray-100)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>✏️</button>
                                                    <button onClick={async () => {
                                                        if (!window.confirm('Are you sure you want to delete this product?')) return
                                                        try {
                                                            await productAPI.deleteProduct(product.id)
                                                            alert('Product deleted successfully!')
                                                            const response = await productAPI.getProducts()
                                                            setProducts(response.data || [])
                                                        } catch (error) {
                                                            console.error('Error deleting product:', error)
                                                            alert('Error deleting product')
                                                        }
                                                    }} style={{ padding: '0.5rem', border: 'none', background: 'var(--error-100)', borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--error-600)' }}>🗑️</button>
                                                </td>
                                            </tr>
                                        ))}
                                        {products.length === 0 && (
                                            <tr><td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--gray-500)' }}>No products found.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Product Modal */}
                            {showProductModal && (
                                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                                    <div style={{ background: 'white', borderRadius: 'var(--radius-xl)', padding: '2rem', width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto' }}>
                                        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem' }}>
                                            {editingProduct ? '✏️ Edit Product' : '➕ Add New Product'}
                                        </h2>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>Product Name *</label>
                                                <input type="text" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                                                    style={{ width: '100%', padding: '0.75rem', border: '2px solid var(--gray-200)', borderRadius: 'var(--radius-md)', fontSize: '1rem', boxSizing: 'border-box' }} placeholder="Enter product name" />
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>Description</label>
                                                <textarea value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                                                    style={{ width: '100%', padding: '0.75rem', border: '2px solid var(--gray-200)', borderRadius: 'var(--radius-md)', fontSize: '1rem', minHeight: 80, resize: 'vertical', boxSizing: 'border-box' }} placeholder="Product description" />
                                            </div>

                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>Price *</label>
                                                    <input type="number" step="0.01" min="0" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                                                        style={{ width: '100%', padding: '0.75rem', border: '2px solid var(--gray-200)', borderRadius: 'var(--radius-md)', fontSize: '1rem', boxSizing: 'border-box' }} placeholder="0.00" />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>Stock *</label>
                                                    <input type="number" min="0" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                                                        style={{ width: '100%', padding: '0.75rem', border: '2px solid var(--gray-200)', borderRadius: 'var(--radius-md)', fontSize: '1rem', boxSizing: 'border-box' }} placeholder="0" />
                                                </div>
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>Category *</label>
                                                <select value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                                                    style={{ width: '100%', padding: '0.75rem', border: '2px solid var(--gray-200)', borderRadius: 'var(--radius-md)', fontSize: '1rem', boxSizing: 'border-box', background: 'white' }}>
                                                    <option value="">Select category</option>
                                                    {productCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                                </select>
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>Image URL (optional)</label>
                                                <input type="url" value={productForm.images?.[0] || ''} onChange={(e) => setProductForm({ ...productForm, images: e.target.value ? [e.target.value] : [] })}
                                                    style={{ width: '100%', padding: '0.75rem', border: '2px solid var(--gray-200)', borderRadius: 'var(--radius-md)', fontSize: '1rem', boxSizing: 'border-box' }} placeholder="https://..." />
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                                            <button onClick={() => setShowProductModal(false)} style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-lg)', border: '2px solid var(--gray-200)', background: 'white', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                                            <button onClick={async () => {
                                                if (!productForm.name || !productForm.price || !productForm.category || !productForm.stock) {
                                                    alert('Please fill in all required fields')
                                                    return
                                                }
                                                setSavingProduct(true)
                                                try {
                                                    const data = {
                                                        name: productForm.name,
                                                        description: productForm.description || '',
                                                        price: parseFloat(productForm.price),
                                                        category: productForm.category,
                                                        stock: parseInt(productForm.stock),
                                                        images: productForm.images || []
                                                    }
                                                    if (editingProduct) {
                                                        await productAPI.updateProduct(editingProduct.id, data)
                                                        alert('Product updated successfully!')
                                                    } else {
                                                        await productAPI.createProduct(data)
                                                        alert('Product created successfully!')
                                                    }
                                                    setShowProductModal(false)
                                                    const response = await productAPI.getProducts()
                                                    setProducts(response.data || [])
                                                } catch (error) {
                                                    console.error('Error saving product:', error)
                                                    alert('Error saving product: ' + (error.response?.data?.error || error.message))
                                                } finally {
                                                    setSavingProduct(false)
                                                }
                                            }} disabled={savingProduct} style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-lg)', border: 'none', background: 'var(--gradient-primary)', color: 'white', fontWeight: 600, cursor: savingProduct ? 'not-allowed' : 'pointer', opacity: savingProduct ? 0.7 : 1 }}>
                                                {savingProduct ? 'Saving...' : (editingProduct ? 'Update Product' : 'Create Product')}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}


                    {activeTab === 'orders' && (
                        <div>
                            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '2rem' }}>Order Management</h1>
                            <div style={{ background: 'white', borderRadius: 'var(--radius-xl)', padding: '1.5rem' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr style={{ borderBottom: '2px solid var(--gray-200)' }}>
                                            <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>Order ID</th>
                                            <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>Customer</th>
                                            <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>Date</th>
                                            <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>Total</th>
                                            <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>Payment</th>
                                            <th style={{ textAlign: 'left', padding: '1rem', color: 'var(--gray-500)', fontWeight: 600 }}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders.map(order => {
                                            const customer = users.find(u => u.id === order.user_id);
                                            return (
                                                <tr key={order.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                                                    <td style={{ padding: '1rem', fontWeight: 600, fontSize: '0.75rem' }}>#{String(order.id).slice(0, 8)}...</td>
                                                    <td style={{ padding: '1rem' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                            <div style={{
                                                                width: 32,
                                                                height: 32,
                                                                borderRadius: '50%',
                                                                background: 'var(--gradient-primary)',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                color: 'white',
                                                                fontWeight: 700,
                                                                fontSize: '0.7rem'
                                                            }}>
                                                                {(customer?.full_name || customer?.email || 'U').split(' ').map(n => n?.[0]).join('').slice(0, 2).toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{customer?.full_name || 'Unknown'}</p>
                                                                <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{customer?.email || 'No email'}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '1rem', color: 'var(--gray-600)' }}>{new Date(order.created_at).toLocaleDateString()}</td>
                                                    <td style={{ padding: '1rem', fontWeight: 700 }}>${formatPrice(order.total_amount)}</td>
                                                    <td style={{ padding: '1rem' }}>
                                                        <span style={{
                                                            fontSize: '0.75rem',
                                                            padding: '0.25rem 0.75rem',
                                                            borderRadius: 'var(--radius-full)',
                                                            background: order.payment_status === 'completed' ? '#dcfce7' : '#fef3c7',
                                                            color: order.payment_status === 'completed' ? '#16a34a' : '#d97706',
                                                            fontWeight: 600,
                                                            textTransform: 'capitalize'
                                                        }}>
                                                            {order.payment_status || 'pending'}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '1rem' }}>
                                                        <span style={{
                                                            fontSize: '0.75rem',
                                                            padding: '0.25rem 0.75rem',
                                                            borderRadius: 'var(--radius-full)',
                                                            background: (statusColors[order.status] || statusColors.pending).bg,
                                                            color: (statusColors[order.status] || statusColors.pending).text,
                                                            fontWeight: 600,
                                                            textTransform: 'capitalize'
                                                        }}>
                                                            {order.status || 'pending'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {orders.length === 0 && (
                                            <tr>
                                                <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--gray-500)' }}>
                                                    No orders found.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )
                    }

                    {
                        activeTab === 'messages' && (() => {
                            // Fetch conversations on mount
                            const fetchConversations = async () => {
                                try {
                                    const response = await messageAPI.getConversations()
                                    setConversations(response.data || [])
                                } catch (error) {
                                    console.error('Error fetching conversations:', error)
                                }
                            }

                            const fetchUserMessages = async (userId) => {
                                try {
                                    setLoadingMessages(true)
                                    const response = await messageAPI.getUserMessages(userId)
                                    setChatMessages(response.data.data || [])
                                } catch (error) {
                                    console.error('Error fetching messages:', error)
                                } finally {
                                    setLoadingMessages(false)
                                }
                            }

                            const handleSendReply = async () => {
                                if (!newReply.trim() || !selectedConversation) return
                                try {
                                    await messageAPI.sendMessage(newReply.trim(), selectedConversation.user_id)
                                    setNewReply('')
                                    fetchUserMessages(selectedConversation.user_id)
                                } catch (error) {
                                    console.error('Error sending reply:', error)
                                }
                            }

                            // Initial fetch
                            if (conversations.length === 0) {
                                fetchConversations()
                            }

                            return (
                                <div>
                                    <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '2rem' }}>💬 Customer Messages</h1>

                                    <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '1.5rem', height: 'calc(100vh - 200px)' }}>
                                        {/* Conversations List */}
                                        <div style={{
                                            background: 'white',
                                            borderRadius: 'var(--radius-xl)',
                                            overflow: 'hidden',
                                            display: 'flex',
                                            flexDirection: 'column'
                                        }}>
                                            <div style={{
                                                padding: '1rem',
                                                borderBottom: '1px solid var(--gray-200)',
                                                fontWeight: 700
                                            }}>
                                                Conversations ({conversations.length})
                                            </div>
                                            <div style={{ flex: 1, overflowY: 'auto' }}>
                                                {conversations.length === 0 ? (
                                                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--gray-500)' }}>
                                                        <MessageCircle size={40} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                                                        <p>No messages yet</p>
                                                    </div>
                                                ) : (
                                                    conversations.map(conv => (
                                                        <div
                                                            key={conv.user_id}
                                                            onClick={() => {
                                                                setSelectedConversation(conv)
                                                                fetchUserMessages(conv.user_id)
                                                            }}
                                                            style={{
                                                                padding: '1rem',
                                                                borderBottom: '1px solid var(--gray-100)',
                                                                cursor: 'pointer',
                                                                background: selectedConversation?.user_id === conv.user_id ? 'var(--primary-50)' : 'transparent',
                                                                transition: 'background 0.15s'
                                                            }}
                                                        >
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                                <div style={{
                                                                    width: 40,
                                                                    height: 40,
                                                                    borderRadius: '50%',
                                                                    background: 'var(--gradient-primary)',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    color: 'white',
                                                                    fontWeight: 700,
                                                                    fontSize: '0.875rem'
                                                                }}>
                                                                    {(conv.user_name || conv.user_email || 'U').split(' ').map(n => n?.[0]).join('').slice(0, 2).toUpperCase()}
                                                                </div>
                                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                        <p style={{ fontWeight: 600, fontSize: '0.875rem', margin: 0 }}>
                                                                            {conv.user_name || 'Unknown'}
                                                                        </p>
                                                                        {conv.unread_count > 0 && (
                                                                            <span style={{
                                                                                background: 'var(--primary-500)',
                                                                                color: 'white',
                                                                                fontSize: '0.7rem',
                                                                                padding: '0.125rem 0.5rem',
                                                                                borderRadius: 'var(--radius-full)',
                                                                                fontWeight: 600
                                                                            }}>
                                                                                {conv.unread_count}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p style={{
                                                                        fontSize: '0.75rem',
                                                                        color: 'var(--gray-500)',
                                                                        margin: 0,
                                                                        whiteSpace: 'nowrap',
                                                                        overflow: 'hidden',
                                                                        textOverflow: 'ellipsis'
                                                                    }}>
                                                                        {conv.last_message}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>

                                        {/* Chat Window */}
                                        <div style={{
                                            background: 'white',
                                            borderRadius: 'var(--radius-xl)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            overflow: 'hidden'
                                        }}>
                                            {selectedConversation ? (
                                                <>
                                                    {/* Chat Header */}
                                                    <div style={{
                                                        padding: '1rem 1.5rem',
                                                        borderBottom: '1px solid var(--gray-200)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '0.75rem'
                                                    }}>
                                                        <div style={{
                                                            width: 44,
                                                            height: 44,
                                                            borderRadius: '50%',
                                                            background: 'var(--gradient-primary)',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            color: 'white',
                                                            fontWeight: 700
                                                        }}>
                                                            {(selectedConversation.user_name || selectedConversation.user_email || 'U').split(' ').map(n => n?.[0]).join('').slice(0, 2).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <p style={{ fontWeight: 700, margin: 0 }}>{selectedConversation.user_name || 'Unknown'}</p>
                                                            <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)', margin: 0 }}>{selectedConversation.user_email}</p>
                                                        </div>
                                                    </div>

                                                    {/* Messages */}
                                                    <div style={{
                                                        flex: 1,
                                                        overflowY: 'auto',
                                                        padding: '1.5rem',
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        gap: '1rem',
                                                        background: '#f8f9fa'
                                                    }}>
                                                        {loadingMessages ? (
                                                            <div style={{ textAlign: 'center', padding: '2rem' }}>
                                                                <div className="spinner" style={{ width: 32, height: 32 }}></div>
                                                            </div>
                                                        ) : (
                                                            chatMessages.map(msg => (
                                                                <div
                                                                    key={msg.id}
                                                                    style={{
                                                                        display: 'flex',
                                                                        justifyContent: msg.is_from_admin ? 'flex-end' : 'flex-start'
                                                                    }}
                                                                >
                                                                    <div style={{
                                                                        maxWidth: '70%',
                                                                        padding: '0.75rem 1rem',
                                                                        borderRadius: msg.is_from_admin ? '1rem 1rem 0.25rem 1rem' : '1rem 1rem 1rem 0.25rem',
                                                                        background: msg.is_from_admin ? 'var(--primary-500)' : 'white',
                                                                        color: msg.is_from_admin ? 'white' : 'var(--gray-800)',
                                                                        boxShadow: 'var(--shadow-sm)'
                                                                    }}>
                                                                        <p style={{ margin: 0, lineHeight: 1.5 }}>{msg.content}</p>
                                                                        <p style={{
                                                                            fontSize: '0.7rem',
                                                                            opacity: 0.7,
                                                                            textAlign: 'right',
                                                                            margin: '0.25rem 0 0 0'
                                                                        }}>
                                                                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>

                                                    {/* Reply Input */}
                                                    <div style={{
                                                        padding: '1rem 1.5rem',
                                                        borderTop: '1px solid var(--gray-200)',
                                                        display: 'flex',
                                                        gap: '0.75rem'
                                                    }}>
                                                        <input
                                                            type="text"
                                                            value={newReply}
                                                            onChange={(e) => setNewReply(e.target.value)}
                                                            onKeyPress={(e) => e.key === 'Enter' && handleSendReply()}
                                                            placeholder="Type your reply..."
                                                            style={{
                                                                flex: 1,
                                                                padding: '0.75rem 1rem',
                                                                borderRadius: 'var(--radius-full)',
                                                                border: '2px solid var(--gray-200)',
                                                                fontSize: '0.9rem',
                                                                outline: 'none'
                                                            }}
                                                        />
                                                        <button
                                                            onClick={handleSendReply}
                                                            disabled={!newReply.trim()}
                                                            style={{
                                                                padding: '0.75rem 1.5rem',
                                                                borderRadius: 'var(--radius-full)',
                                                                border: 'none',
                                                                background: newReply.trim() ? 'var(--gradient-primary)' : 'var(--gray-300)',
                                                                color: 'white',
                                                                fontWeight: 600,
                                                                cursor: newReply.trim() ? 'pointer' : 'not-allowed',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '0.5rem'
                                                            }}
                                                        >
                                                            <Send size={18} />
                                                            Send
                                                        </button>
                                                    </div>
                                                </>
                                            ) : (
                                                <div style={{
                                                    flex: 1,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    flexDirection: 'column',
                                                    color: 'var(--gray-400)'
                                                }}>
                                                    <MessageCircle size={64} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                                                    <p style={{ fontSize: '1.125rem' }}>Select a conversation to view messages</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })()
                    }
                </main >
            </div >
        </>
    )
}

export default AdminPage
