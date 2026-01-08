import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Lock, ShoppingBag, ArrowRight, CheckCircle } from 'lucide-react'
import { authAPI } from '../services/api'

function ResetPasswordPage() {
    const [searchParams] = useSearchParams()
    const token = searchParams.get('token')
    const navigate = useNavigate()

    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters')
            return
        }

        setLoading(true)

        try {
            await authAPI.resetPassword(token, password)
            setSuccess(true)
            setTimeout(() => navigate('/login'), 3000)
        } catch (err) {
            console.error('Reset password error:', err)
            setError(err.response?.data?.detail || 'Failed to reset password. The link may have expired.')
        } finally {
            setLoading(false)
        }
    }

    if (!token) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--gradient-dark)'
            }}>
                <div style={{
                    background: 'white',
                    borderRadius: 'var(--radius-2xl)',
                    padding: '3rem',
                    textAlign: 'center',
                    maxWidth: 400
                }}>
                    <h1 style={{ color: '#dc2626', marginBottom: '1rem' }}>Invalid Link</h1>
                    <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
                        This password reset link is invalid or has expired.
                    </p>
                    <Link to="/login" className="btn btn-primary">
                        Back to Login
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--gradient-dark)'
        }}>
            <div style={{
                width: '100%',
                maxWidth: 440,
                background: 'white',
                borderRadius: 'var(--radius-2xl)',
                padding: '3rem',
                boxShadow: 'var(--shadow-2xl)'
            }}>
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

                {success ? (
                    <div style={{ textAlign: 'center' }}>
                        <CheckCircle size={64} color="#16a34a" style={{ marginBottom: '1rem' }} />
                        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                            Password Reset!
                        </h1>
                        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
                            Your password has been successfully reset. Redirecting to login...
                        </p>
                    </div>
                ) : (
                    <>
                        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                            Set New Password
                        </h1>
                        <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
                            Enter your new password below.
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
                            <div className="form-group">
                                <label className="form-label">New Password</label>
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

                            <div className="form-group">
                                <label className="form-label">Confirm Password</label>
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
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                        minLength={8}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '1rem',
                                    marginBottom: '1.5rem',
                                    marginTop: '1rem',
                                    opacity: loading ? 0.7 : 1
                                }}
                            >
                                {loading ? (
                                    <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }}></span>
                                ) : (
                                    <>
                                        Reset Password
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>

                        <p style={{ textAlign: 'center', color: 'var(--gray-500)' }}>
                            Remember your password?{' '}
                            <Link to="/login" style={{ color: 'var(--primary-600)', fontWeight: 600 }}>
                                Sign in
                            </Link>
                        </p>
                    </>
                )}
            </div>
        </div>
    )
}

export default ResetPasswordPage
