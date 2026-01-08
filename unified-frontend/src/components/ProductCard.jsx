import React from 'react'
import { Heart, Eye, ShoppingCart, Star } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../utils/format'
import { recommendationAPI } from '../services/api'

function ProductCard({ product }) {
    const { addToCart } = useCart()
    const { toggleFavorite, isFavorite } = useFavorites()
    const { isAuthenticated, user } = useAuth()

    const isProductFavorite = isFavorite(product.id)

    // Track user events to recommendation service
    const trackUserEvent = async (eventType) => {
        if (!isAuthenticated || !user) return

        try {
            const userId = user.id || user.sub
            await recommendationAPI.trackEvent({
                events: [{
                    user_id: userId,
                    product_id: String(product.id),
                    event_type: eventType,
                    timestamp: new Date().toISOString()
                }]
            })
        } catch (error) {
            // Silently fail - don't block user actions if tracking fails
            console.debug('Event tracking failed:', error.message)
        }
    }

    const handleAddToCart = () => {
        addToCart(product)
        trackUserEvent('cart')
    }

    const handleFavoriteClick = (e) => {
        e.preventDefault()
        e.stopPropagation()

        if (!isAuthenticated) {
            // Show a subtle indication that login is needed
            alert('Please login to add favorites')
            return
        }

        toggleFavorite(product)
        trackUserEvent(isProductFavorite ? 'unfavorite' : 'favorite')
    }

    const handleProductClick = () => {
        trackUserEvent('click')
    }

    const handleQuickView = (e) => {
        e.preventDefault()
        e.stopPropagation()
        trackUserEvent('view')
    }

    return (
        <div className="product-card" onClick={handleProductClick}>
            <div className="product-image">
                <img
                    src={product.image || `https://picsum.photos/seed/${product.id}/400/400`}
                    alt={product.name}
                    loading="lazy"
                />
                {product.discount && (
                    <span className="product-badge">-{product.discount}%</span>
                )}
                <div className="product-actions">
                    <button
                        className="product-action-btn"
                        aria-label={isProductFavorite ? "Remove from favorites" : "Add to favorites"}
                        onClick={handleFavoriteClick}
                        style={{
                            background: isProductFavorite ? 'var(--primary-500)' : undefined,
                            color: isProductFavorite ? 'white' : undefined
                        }}
                    >
                        <Heart
                            size={18}
                            fill={isProductFavorite ? 'currentColor' : 'none'}
                        />
                    </button>
                    <button
                        className="product-action-btn"
                        aria-label="Quick view"
                        onClick={handleQuickView}
                    >
                        <Eye size={18} />
                    </button>
                </div>
            </div>

            <div className="product-content">
                <span className="product-category">{product.category || 'General'}</span>
                <h3 className="product-name">{product.name}</h3>

                <div className="product-rating">
                    {[...Array(5)].map((_, i) => (
                        <Star
                            key={i}
                            size={14}
                            fill={i < Math.floor(product.rating || 4) ? 'currentColor' : 'none'}
                        />
                    ))}
                    <span>({product.reviews || Math.floor(Math.random() * 100 + 10)})</span>
                </div>

                <div className="product-footer">
                    <div className="product-price">
                        ${formatPrice(product.price)}
                        {product.originalPrice && (
                            <span className="original">${formatPrice(product.originalPrice)}</span>
                        )}
                    </div>
                    <button
                        className="add-to-cart-btn"
                        onClick={handleAddToCart}
                        aria-label="Add to cart"
                    >
                        <ShoppingCart size={18} />
                    </button>
                </div>
            </div>
        </div>
    )
}

export default ProductCard

