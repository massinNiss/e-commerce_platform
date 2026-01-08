import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, ArrowRight, ShoppingBag, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../services/api'

function LoginPage() {
    const [isLogin, setIsLogin] = useState(true)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [fullName, setFullName] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    // Forgot password states
    const [showForgotPassword, setShowForgotPassword] = useState(false)
    const [forgotEmail, setForgotEmail] = useState('')
    const [forgotLoading, setForgotLoading] = useState(false)
    const [forgotMessage, setForgotMessage] = useState('')
    const [forgotError, setForgotError] = useState('')

    const { login, register } = useAuth()
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            if (isLogin) {
                await login(email, password)
            } else {
                await register(email, password, fullName)
                await login(email, password)
            }
            navigate('/')
        } catch (err) {
            console.error('Auth error:', err)
            setError(err.response?.data?.detail || 'Authentication failed. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    const handleForgotPassword = async (e) => {
        e.preventDefault()
        setForgotError('')
        setForgotMessage('')
        setForgotLoading(true)

        try {
            await authAPI.forgotPassword(forgotEmail)
            setForgotMessage('Password reset link has been sent to your email. Please check your inbox.')
        } catch (err) {
            console.error('Forgot password error:', err)
            setForgotError(err.response?.data?.detail || 'Failed to send reset email. Please try again.')
        } finally {
            setForgotLoading(false)
        }
    }

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            background: 'var(--gradient-dark)'
        }}>
            {/* Forgot Password Modal */}
            {showForgotPassword && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: 'var(--radius-2xl)',
                        padding: '2rem',
                        width: '100%',
                        maxWidth: 400,
                        boxShadow: 'var(--shadow-2xl)'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '1.5rem'
                        }}>
                            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Reset Password</h2>
                            <button
                                onClick={() => {
                                    setShowForgotPassword(false)
                                    setForgotEmail('')
                                    setForgotMessage('')
                                    setForgotError('')
                                }}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: 'var(--gray-500)'
                                }}
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
                            Enter your email address and we'll send you a link to reset your password.
                        </p>

                        {forgotError && (
                            <div style={{
                                background: '#fef2f2',
                                border: '1px solid #fecaca',
                                color: '#dc2626',
                                padding: '0.75rem 1rem',
                                borderRadius: 'var(--radius-lg)',
                                marginBottom: '1rem',
                                fontSize: '0.875rem'
                            }}>
                                {forgotError}
                            </div>
                        )}

                        {forgotMessage && (
                            <div style={{
                                background: '#f0fdf4',
                                border: '1px solid #bbf7d0',
                                color: '#16a34a',
                                padding: '0.75rem 1rem',
                                borderRadius: 'var(--radius-lg)',
                                marginBottom: '1rem',
                                fontSize: '0.875rem'
                            }}>
                                {forgotMessage}
                            </div>
                        )}

                        <form onSubmit={handleForgotPassword}>
                            <div className="form-group">
                                <label className="form-label">Email Address</label>
                                <div style={{ position: 'relative' }}>
                                    <Mail
                                        size={18}
                                        style={{
                                            position: 'absolute',
                                            left: '1rem',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            color: 'var(--gray-400)'
                                        }}
                                    />
                                    <input
                                        type="email"
                                        className="form-input"
                                        style={{ paddingLeft: '2.75rem' }}
                                        placeholder="you@example.com"
                                        value={forgotEmail}
                                        onChange={(e) => setForgotEmail(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={forgotLoading}
                                style={{
                                    width: '100%',
                                    padding: '0.875rem',
                                    marginTop: '1rem',
                                    opacity: forgotLoading ? 0.7 : 1
                                }}
                            >
                                {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Left Side - Form */}
            <div style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem'
            }}>
                <div style={{
                    width: '100%',
                    maxWidth: 440,
                    background: 'white',
                    borderRadius: 'var(--radius-2xl)',
                    padding: '3rem',
                    boxShadow: 'var(--shadow-2xl)'
                }}>
                    {/* Logo */}
                    <Link to="/" style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        marginBottom: '2rem'
                    }}>
                        <div style={{
                            width: 48,
                            height: 48,
                            background: 'var(--gradient-primary)',
                            borderRadius: 'var(--radius-xl)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white'
                        }}>
                            <ShoppingBag size={24} />
                        </div>
                        <span style={{
                            fontSize: '1.5rem',
                            fontWeight: 800,
                            background: 'var(--gradient-primary)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
                        }}>
                            ShopElite
                        </span>
                    </Link>

                    <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                        {isLogin ? 'Welcome back!' : 'Create account'}
                    </h1>
                    <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
                        {isLogin
                            ? 'Enter your credentials to access your account'
                            : 'Join us and start shopping today'}
                    </p>

                    {error && (
                        <div style={{
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                            color: '#dc2626',
                            padding: '0.75rem 1rem',
                            borderRadius: 'var(--radius-lg)',
                            marginBottom: '1.5rem',
                            fontSize: '0.875rem'
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        {!isLogin && (
                            <div className="form-group">
                                <label className="form-label">Full Name</label>
                                <div style={{ position: 'relative' }}>
                                    <User
                                        size={18}
                                        style={{
                                            position: 'absolute',
                                            left: '1rem',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            color: 'var(--gray-400)'
                                        }}
                                    />
                                    <input
                                        type="text"
                                        className="form-input"
                                        style={{ paddingLeft: '2.75rem' }}
                                        placeholder="John Doe"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        required={!isLogin}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="form-group">
                            <label className="form-label">Email</label>
                            <div style={{ position: 'relative' }}>
                                <Mail
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '1rem',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: 'var(--gray-400)'
                                    }}
                                />
                                <input
                                    type="email"
                                    className="form-input"
                                    style={{ paddingLeft: '2.75rem' }}
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '1rem',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: 'var(--gray-400)'
                                    }}
                                />
                                <input
                                    type="password"
                                    className="form-input"
                                    style={{ paddingLeft: '2.75rem' }}
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    minLength={8}
                                />
                            </div>
                        </div>

                        {isLogin && (
                            <div style={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                marginBottom: '1.5rem'
                            }}>
                                <button
                                    type="button"
                                    onClick={() => setShowForgotPassword(true)}
                                    style={{
                                        fontSize: '0.875rem',
                                        color: 'var(--primary-600)',
                                        fontWeight: 500,
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Forgot password?
                                </button>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                            style={{
                                width: '100%',
                                padding: '1rem',
                                marginBottom: '1.5rem',
                                opacity: loading ? 0.7 : 1
                            }}
                        >
                            {loading ? (
                                <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }}></span>
                            ) : (
                                <>
                                    {isLogin ? 'Sign In' : 'Create Account'}
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>

                    <p style={{ textAlign: 'center', color: 'var(--gray-500)' }}>
                        {isLogin ? "Don't have an account? " : "Already have an account? "}
                        <button
                            onClick={() => {
                                setIsLogin(!isLogin)
                                setError('')
                            }}
                            style={{
                                color: 'var(--primary-600)',
                                fontWeight: 600,
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer'
                            }}
                        >
                            {isLogin ? 'Sign up' : 'Sign in'}
                        </button>
                    </p>
                </div>
            </div>

            {/* Right Side - Decorative */}
            <div style={{
                flex: 1,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem',
                overflow: 'hidden'
            }}>
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'var(--gradient-hero)',
                    opacity: 0.3
                }} />
                <div style={{
                    position: 'relative',
                    textAlign: 'center',
                    color: 'white',
                    maxWidth: 500
                }}>
                    <h2 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '1rem' }}>
                        Shop Smarter, Not Harder
                    </h2>
                    <p style={{ fontSize: '1.25rem', opacity: 0.8 }}>
                        Discover thousands of products from your favorite brands,
                        all in one place with fast, secure checkout.
                    </p>
                </div>
            </div>
        </div>
    )
}

export default LoginPage

