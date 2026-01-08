import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, ShoppingBag, Trash2 } from 'lucide-react'
import { useFavorites } from '../context/FavoritesContext'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import ProductCard from '../components/ProductCard'

function FavoritesPage() {
    const { favorites, clearFavorites } = useFavorites()
    const { isAuthenticated, loading } = useAuth()
    const { addToCart } = useCart()
    const navigate = useNavigate()

    // Redirect to login if not authenticated
    React.useEffect(() => {
        if (!loading && !isAuthenticated) {
            navigate('/login')
        }
    }, [isAuthenticated, loading, navigate])

    if (loading) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                paddingTop: '72px'
            }}>
                <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
            </div>
        )
    }

    const handleAddAllToCart = () => {
        favorites.forEach(product => addToCart(product))
    }

    return (
        <div style={{ paddingTop: '72px', minHeight: '100vh', background: 'var(--gray-50)' }}>
            <div className="container" style={{ padding: '3rem 1rem' }}>
                {/* Header */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '2rem'
                }}>
                    <div>
                        <h1 style={{
                            fontSize: '2rem',
                            fontWeight: 800,
                            marginBottom: '0.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem'
                        }}>
                            <Heart size={32} style={{ color: 'var(--primary-500)' }} fill="var(--primary-500)" />
                            My Favorites
                        </h1>
                        <p style={{ color: 'var(--gray-500)' }}>
                            {favorites.length} {favorites.length === 1 ? 'item' : 'items'} saved
                        </p>
                    </div>

                    {favorites.length > 0 && (
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button
                                onClick={handleAddAllToCart}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '0.75rem 1.5rem',
                                    background: 'var(--gradient-primary)',
                                    border: 'none',
                                    borderRadius: 'var(--radius-lg)',
                                    color: 'white',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                <ShoppingBag size={18} />
                                Add All to Cart
                            </button>
                            <button
                                onClick={clearFavorites}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '0.75rem 1.5rem',
                                    background: 'white',
                                    border: '1px solid var(--gray-200)',
                                    borderRadius: 'var(--radius-lg)',
                                    color: 'var(--gray-600)',
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                <Trash2 size={18} />
                                Clear All
                            </button>
                        </div>
                    )}
                </div>

                {/* Favorites Grid */}
                {favorites.length > 0 ? (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: '1.5rem'
                    }}>
                        {favorites.map(product => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ) : (
                    <div style={{
                        background: 'white',
                        borderRadius: 'var(--radius-xl)',
                        padding: '4rem 2rem',
                        textAlign: 'center',
                        boxShadow: 'var(--shadow-sm)'
                    }}>
                        <div style={{
                            width: 80,
                            height: 80,
                            borderRadius: '50%',
                            background: 'var(--gray-100)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 1.5rem'
                        }}>
                            <Heart size={40} style={{ color: 'var(--gray-400)' }} />
                        </div>
                        <h2 style={{
                            fontSize: '1.5rem',
                            fontWeight: 700,
                            marginBottom: '0.75rem',
                            color: 'var(--gray-800)'
                        }}>
                            No favorites yet
                        </h2>
                        <p style={{
                            color: 'var(--gray-500)',
                            marginBottom: '1.5rem',
                            maxWidth: '400px',
                            margin: '0 auto 1.5rem'
                        }}>
                            Start adding products you love by clicking the heart icon on any product.
                        </p>
                        <Link
                            to="/products"
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.75rem 2rem',
                                background: 'var(--gradient-primary)',
                                borderRadius: 'var(--radius-lg)',
                                color: 'white',
                                fontWeight: 600,
                                textDecoration: 'none',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            <ShoppingBag size={18} />
                            Browse Products
                        </Link>
                    </div>
                )}
            </div>
        </div>
    )
}

export default FavoritesPage
