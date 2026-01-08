import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingCart, User, Menu, Search, ShoppingBag, X, Heart, Star, MessageCircle } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { messageAPI } from '../services/api'

function Navbar() {
    const [scrolled, setScrolled] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const { cartCount } = useCart()
    const { isAuthenticated, user, logout } = useAuth()
    const { favoritesCount } = useFavorites()
    const navigate = useNavigate()
    const [unreadMessages, setUnreadMessages] = useState(0)

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20)
        }
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    // Fetch unread message count when authenticated
    useEffect(() => {
        const fetchUnreadCount = async () => {
            if (isAuthenticated) {
                try {
                    const response = await messageAPI.getUnreadCount()
                    setUnreadMessages(response.data.unread_count || 0)
                } catch (error) {
                    console.error('Error fetching unread count:', error)
                }
            }
        }
        fetchUnreadCount()
        // Refresh every 30 seconds
        const interval = setInterval(fetchUnreadCount, 30000)
        return () => clearInterval(interval)
    }, [isAuthenticated])

    const [showSearch, setShowSearch] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')

    const handleSearch = (e) => {
        e.preventDefault()
        if (searchQuery.trim()) {
            navigate(`/products?search=${encodeURIComponent(searchQuery)}`)
            setShowSearch(false)
            setSearchQuery('')
        }
    }

    // ... (existing effects)

    return (
        <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
            <div className="container navbar-content">
                <Link to="/" className="navbar-brand">
                    <ShoppingBag size={28} />
                    <span>ShopElite</span>
                </Link>

                <ul className="navbar-nav">
                    <li><Link to="/" className="nav-link">Home</Link></li>
                    <li><Link to="/products" className="nav-link">Products</Link></li>
                    {isAuthenticated && (
                        <li>
                            <Link to="/recommendations" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <Star size={14} fill="currentColor" />
                                For You
                            </Link>
                        </li>
                    )}
                    <li><Link to="/orders" className="nav-link">Orders</Link></li>
                    <li><Link to="/categories" className="nav-link">Categories</Link></li>
                    <li><a href="#contact" className="nav-link">Contact</a></li>
                </ul>

                <div className="navbar-actions">
                    {showSearch ? (
                        <form onSubmit={handleSearch} style={{ display: 'flex', alignItems: 'center', background: 'var(--gray-100)', borderRadius: 'var(--radius-full)', padding: '0.25rem 0.5rem' }}>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search..."
                                autoFocus
                                onBlur={() => !searchQuery && setShowSearch(false)}
                                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.875rem', width: '150px', marginLeft: '0.5rem' }}
                            />
                            <button type="submit" className="btn btn-ghost btn-icon" style={{ padding: '0.25rem' }}>
                                <Search size={16} />
                            </button>
                        </form>
                    ) : (
                        <button className="btn btn-ghost btn-icon" aria-label="Search" onClick={() => setShowSearch(true)}>
                            <Search size={20} />
                        </button>
                    )}

                    {isAuthenticated && (
                        <Link
                            to="/favorites"
                            className="cart-btn"
                            aria-label="Favorites"
                            style={{ position: 'relative' }}
                        >
                            <Heart size={22} />
                            {favoritesCount > 0 && (
                                <span className="cart-badge" style={{ background: 'var(--accent-500)' }}>
                                    {favoritesCount}
                                </span>
                            )}
                        </Link>
                    )}

                    {isAuthenticated && (
                        <Link
                            to="/inbox"
                            className="cart-btn"
                            aria-label="Inbox"
                            style={{ position: 'relative' }}
                        >
                            <MessageCircle size={22} />
                            {unreadMessages > 0 && (
                                <span className="cart-badge" style={{ background: 'var(--success-500)' }}>
                                    {unreadMessages > 9 ? '9+' : unreadMessages}
                                </span>
                            )}
                        </Link>
                    )}

                    <Link to="/cart" className="cart-btn" aria-label="Shopping cart">
                        <ShoppingCart size={22} />
                        {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                    </Link>

                    {isAuthenticated ? (
                        <div className="user-menu">
                            <button className="btn btn-ghost" onClick={() => navigate('/orders')}>
                                <User size={20} />
                                <span>{user?.full_name || 'Account'}</span>
                            </button>
                            <button className="btn btn-secondary" onClick={logout}>
                                Logout
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <Link to="/admin/login" className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                Admin
                            </Link>
                            <Link to="/login" className="btn btn-primary">
                                Sign In
                            </Link>
                        </div>
                    )}

                    <button
                        className="btn btn-ghost btn-icon mobile-menu-btn"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        aria-label="Menu"
                        style={{ display: 'none' }}
                    >
                        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>
        </nav>
    )
}

export default Navbar
