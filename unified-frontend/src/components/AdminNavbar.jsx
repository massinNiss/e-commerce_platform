import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Shield, Home } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function AdminNavbar() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const handleLogout = () => {
        logout()
        localStorage.removeItem('isAdmin')
        navigate('/admin/login')
    }

    return (
        <nav style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: 72,
            background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 2rem',
            zIndex: 1000,
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
        }}>
            {/* Left: Logo & Home Link */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                <Link to="/" style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    textDecoration: 'none'
                }}>
                    <div style={{
                        width: 40,
                        height: 40,
                        background: 'rgba(255, 255, 255, 0.15)',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <Shield size={24} style={{ color: 'white' }} />
                    </div>
                    <span style={{
                        fontSize: '1.25rem',
                        fontWeight: 800,
                        color: 'white',
                        letterSpacing: '-0.02em'
                    }}>
                        ShopElite Admin
                    </span>
                </Link>

                <Link to="/" style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 1rem',
                    background: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    color: 'rgba(255, 255, 255, 0.8)',
                    textDecoration: 'none',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    transition: 'all 0.2s ease'
                }}>
                    <Home size={16} />
                    Back to Store
                </Link>
            </div>

            {/* Right: User Info & Logout */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                {/* User Info */}
                <div style={{ textAlign: 'right' }}>
                    <p style={{
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.9rem',
                        marginBottom: '0.15rem'
                    }}>
                        {user?.full_name || 'Administrator'}
                    </p>
                    <p style={{
                        color: 'rgba(255, 255, 255, 0.6)',
                        fontSize: '0.75rem'
                    }}>
                        {user?.email || 'admin@shopelite.com'}
                    </p>
                </div>

                {/* Avatar */}
                <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #8b5cf6 0%, #a855f7 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    border: '2px solid rgba(255, 255, 255, 0.3)'
                }}>
                    {(user?.full_name || user?.email || 'A')
                        .split(' ')
                        .map(n => n?.[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                </div>

                {/* Logout Button */}
                <button
                    onClick={handleLogout}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.6rem 1.25rem',
                        background: 'rgba(239, 68, 68, 0.9)',
                        border: 'none',
                        borderRadius: '10px',
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.875rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        boxShadow: '0 2px 10px rgba(239, 68, 68, 0.3)'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 1)'}
                    onMouseOut={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.9)'}
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </div>
        </nav>
    )
}

export default AdminNavbar
