import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Star, Sparkles, ArrowRight, TrendingUp } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { recommendationAPI, productAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

function RecommendationsPage() {
    const [recommendations, setRecommendations] = useState([])
    const [trending, setTrending] = useState([])
    const [loading, setLoading] = useState(true)
    const { isAuthenticated, user } = useAuth()

    useEffect(() => {
        if (isAuthenticated && user) {
            console.log('RecommendationsPage: Fetching for user', user.id, user)
            fetchRecommendations()
            // Auto-refresh recommendations every 30 seconds for real-time updates
            const interval = setInterval(fetchRecommendations, 30000)
            return () => clearInterval(interval)
        } else {
            setLoading(false)
        }
        fetchTrending()
    }, [isAuthenticated, user])

    const fetchRecommendations = async () => {
        try {
            const userId = user?.id || user?.sub
            console.log('RecommendationsPage: Using userId:', userId)
            if (!userId) {
                console.log('RecommendationsPage: No userId found in user object:', user)
                return
            }

            // Get recommendation IDs from recommendation service
            const response = await recommendationAPI.getUserRecommendations(userId, { limit: 12 })
            console.log('RecommendationsPage: API Response:', response.data)
            let recsData = response.data?.data?.recommendations || response.data?.recommendations || []

            if (Array.isArray(recsData) && recsData.length > 0) {
                // Fetch full product details from product service
                const productIds = recsData.map(r => r.product_id || r.id).filter(Boolean)
                const productsWithDetails = await fetchProductDetails(productIds, recsData)
                setRecommendations(productsWithDetails)
            }
        } catch (error) {
            console.log('Recommendations not available:', error.message)
        } finally {
            setLoading(false)
        }
    }

    const fetchProductDetails = async (productIds, recommendations) => {
        try {
            // Fetch all products and filter by IDs
            const response = await productAPI.getProducts({ limit: 100 })
            const allProducts = response.data?.data || response.data || []

            // Create a map of products by ID for quick lookup
            const productMap = {}
            allProducts.forEach(p => {
                productMap[String(p.id)] = p
            })

            // Match recommendations with product details
            return recommendations.map(rec => {
                const productId = String(rec.product_id || rec.id)
                const product = productMap[productId]

                if (product) {
                    return {
                        ...product,
                        recommendationScore: rec.score,
                        recommendationReason: rec.reason || 'Recommended for you'
                    }
                }

                // Fallback if product not found
                return {
                    id: productId,
                    name: rec.metadata?.name || `Product ${productId}`,
                    price: rec.metadata?.price || 29.99,
                    category: rec.metadata?.category || 'Recommended',
                    description: rec.metadata?.description || '',
                    image: rec.metadata?.image_url,
                    recommendationScore: rec.score,
                    recommendationReason: rec.reason || 'Recommended for you'
                }
            })
        } catch (error) {
            console.log('Error fetching product details:', error.message)
            return recommendations.map(rec => ({
                id: rec.product_id || rec.id,
                name: rec.metadata?.name || `Product ${rec.product_id}`,
                price: rec.metadata?.price || 29.99,
                category: rec.metadata?.category || 'Recommended',
                recommendationScore: rec.score,
                recommendationReason: rec.reason || 'Recommended for you'
            }))
        }
    }

    const fetchTrending = async () => {
        try {
            const response = await recommendationAPI.getTrending({ limit: 8 })
            let trendingData = response.data?.data?.products || response.data?.products || response.data || []

            if (Array.isArray(trendingData) && trendingData.length > 0) {
                const productIds = trendingData.map(t => t.product_id || t.id).filter(Boolean)
                if (productIds.length > 0) {
                    const productsResponse = await productAPI.getProducts({ limit: 100 })
                    const allProducts = productsResponse.data?.data || productsResponse.data || []

                    const productMap = {}
                    allProducts.forEach(p => {
                        productMap[String(p.id)] = p
                    })

                    const enrichedTrending = trendingData.map(t => {
                        const productId = String(t.product_id || t.id)
                        return productMap[productId] || {
                            id: productId,
                            name: t.name || `Trending Product`,
                            price: t.price || 39.99,
                            category: 'Trending'
                        }
                    })
                    setTrending(enrichedTrending)
                }
            }
        } catch (error) {
            console.log('Trending not available:', error.message)
        }
    }

    return (
        <div style={{ paddingTop: '100px', minHeight: '100vh', background: 'var(--gray-50)' }}>
            <div className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        background: 'linear-gradient(135deg, var(--primary-500), var(--accent-500))',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        marginBottom: '0.5rem'
                    }}>
                        <Sparkles size={20} style={{ color: 'var(--primary-500)' }} />
                        <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Personalized For You</span>
                    </div>
                    <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                        Recommended For You
                    </h1>
                    <p style={{ color: 'var(--gray-500)', maxWidth: 500, margin: '0 auto' }}>
                        Products picked just for you based on your browsing history, favorites, and purchases.
                    </p>
                </div>

                {/* Personalized Recommendations */}
                {isAuthenticated && (
                    <section style={{ marginBottom: '4rem' }}>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '1.5rem'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div style={{
                                    width: 40,
                                    height: 40,
                                    background: 'linear-gradient(135deg, var(--primary-500), var(--accent-500))',
                                    borderRadius: 'var(--radius-lg)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    <Star size={20} fill="white" color="white" />
                                </div>
                                <div>
                                    <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Just For You</h2>
                                    <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
                                        Based on your activity ({recommendations.length} recommendations)
                                    </p>
                                </div>
                            </div>
                        </div>

                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '3rem' }}>
                                <span className="spinner" style={{ width: 40, height: 40 }}></span>
                                <p style={{ marginTop: '1rem', color: 'var(--gray-500)' }}>
                                    Loading recommendations...
                                </p>
                            </div>
                        ) : recommendations.length > 0 ? (
                            <>
                                <div className="products-grid">
                                    {recommendations.map((product, index) => (
                                        <div key={product.id || index} style={{ position: 'relative' }}>
                                            {/* Recommendation badge */}
                                            {product.recommendationReason && (
                                                <div style={{
                                                    position: 'absolute',
                                                    top: '0.5rem',
                                                    left: '0.5rem',
                                                    zIndex: 10,
                                                    background: 'linear-gradient(135deg, var(--primary-500), var(--accent-500))',
                                                    color: 'white',
                                                    padding: '0.25rem 0.5rem',
                                                    borderRadius: 'var(--radius-md)',
                                                    fontSize: '0.7rem',
                                                    fontWeight: 600
                                                }}>
                                                    {product.recommendationReason}
                                                </div>
                                            )}
                                            <ProductCard product={product} />
                                        </div>
                                    ))}
                                </div>
                                {/* Show product details for verification */}
                                <div style={{
                                    marginTop: '2rem',
                                    padding: '1rem',
                                    background: 'white',
                                    borderRadius: 'var(--radius-lg)',
                                    fontSize: '0.75rem',
                                    color: 'var(--gray-500)'
                                }}>
                                    <strong>Recommended Products:</strong>
                                    <ul style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                                        {recommendations.slice(0, 5).map((p, i) => (
                                            <li key={i}>
                                                ID: {p.id} - <strong>{p.name}</strong> ({p.category}) - ${p.price}
                                                {p.recommendationScore && ` - Score: ${(p.recommendationScore * 100).toFixed(0)}%`}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </>
                        ) : (
                            <div style={{
                                textAlign: 'center',
                                padding: '3rem',
                                background: 'white',
                                borderRadius: 'var(--radius-xl)',
                                boxShadow: 'var(--shadow-sm)'
                            }}>
                                <Star size={48} style={{ color: 'var(--gray-300)', marginBottom: '1rem' }} />
                                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                                    No Recommendations Yet
                                </h3>
                                <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
                                    Browse some products to get personalized recommendations!
                                </p>
                                <Link to="/products" className="btn btn-primary">
                                    Explore Products
                                    <ArrowRight size={18} />
                                </Link>
                            </div>
                        )}
                    </section>
                )}

                {/* Trending Section */}
                <section>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '1.5rem'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{
                                width: 40,
                                height: 40,
                                background: 'var(--accent-500)',
                                borderRadius: 'var(--radius-lg)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <TrendingUp size={20} color="white" />
                            </div>
                            <div>
                                <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Trending Now</h2>
                                <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
                                    Popular with other shoppers
                                </p>
                            </div>
                        </div>
                        <Link to="/products" className="btn btn-secondary" style={{ fontSize: '0.875rem' }}>
                            View All
                            <ArrowRight size={16} />
                        </Link>
                    </div>

                    {trending.length > 0 ? (
                        <div className="products-grid">
                            {trending.map((product, index) => (
                                <ProductCard key={product.id || index} product={product} />
                            ))}
                        </div>
                    ) : (
                        <div style={{
                            textAlign: 'center',
                            padding: '2rem',
                            background: 'white',
                            borderRadius: 'var(--radius-xl)',
                            color: 'var(--gray-500)'
                        }}>
                            Check back soon for trending products!
                        </div>
                    )}
                </section>
            </div>
        </div>
    )
}

export default RecommendationsPage
