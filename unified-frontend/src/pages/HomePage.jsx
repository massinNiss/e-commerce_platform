import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles, Truck, Shield, CreditCard, Headphones, ChevronRight, Star } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { productAPI, recommendationAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

// Sample products for demo
const sampleProducts = [
    { id: 1, name: 'Premium Wireless Headphones', price: 299.99, originalPrice: 399.99, category: 'Electronics', rating: 4.8, discount: 25 },
    { id: 2, name: 'Smart Watch Pro', price: 449.99, category: 'Electronics', rating: 4.6 },
    { id: 3, name: 'Leather Messenger Bag', price: 189.99, category: 'Fashion', rating: 4.9 },
    { id: 4, name: 'Minimalist Desk Lamp', price: 79.99, category: 'Home', rating: 4.5 },
    { id: 5, name: 'Running Shoes Elite', price: 159.99, originalPrice: 199.99, category: 'Sports', rating: 4.7, discount: 20 },
    { id: 6, name: 'Organic Coffee Blend', price: 24.99, category: 'Food', rating: 4.4 },
    { id: 7, name: 'Bluetooth Speaker', price: 129.99, category: 'Electronics', rating: 4.6 },
    { id: 8, name: 'Yoga Mat Premium', price: 59.99, category: 'Sports', rating: 4.8 },
]

// Default category configuration with images
const categoryConfig = {
    'Electronics': { image: 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=600' },
    'Clothing': { image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600' },
    'Home & Garden': { image: 'https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=600' },
    'Sports': { image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600' },
    'Food': { image: 'https://images.unsplash.com/photo-1506617420156-8e4536971650?w=600' },
}

function HomePage() {
    const [products, setProducts] = useState(sampleProducts)
    const [recommendations, setRecommendations] = useState([])
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(false)
    const { isAuthenticated, user } = useAuth()

    useEffect(() => {
        fetchProducts()
        fetchCategoryCounts()
        if (isAuthenticated && user) {
            fetchRecommendations()
        }
    }, [isAuthenticated, user])

    const fetchProducts = async () => {
        try {
            setLoading(true)
            const response = await productAPI.getProducts({ limit: 8 })
            // Handle different response formats
            let productsData = response.data
            // If response.data is an object with a products/data array, extract it
            if (productsData && !Array.isArray(productsData)) {
                productsData = productsData.products || productsData.data || productsData.items || []
            }
            if (Array.isArray(productsData) && productsData.length > 0) {
                setProducts(productsData)
            }
        } catch (error) {
            console.log('Using sample products:', error.message)
            // Keep sample products on error
        } finally {
            setLoading(false)
        }
    }

    const fetchCategoryCounts = async () => {
        try {
            // Fetch ALL products to get accurate counts
            const response = await productAPI.getProducts({ limit: 10000 })
            let allProducts = response.data
            if (allProducts && !Array.isArray(allProducts)) {
                allProducts = allProducts.products || allProducts.data || allProducts.items || []
            }

            // Calculate counts per category
            const counts = {}
            if (Array.isArray(allProducts)) {
                allProducts.forEach(product => {
                    const cat = product.category
                    if (cat) {
                        counts[cat] = (counts[cat] || 0) + 1
                    }
                })
            }

            // Build categories array with counts, sorted by count
            const categoriesWithCounts = Object.entries(counts)
                .map(([name, count]) => ({
                    name,
                    count,
                    image: categoryConfig[name]?.image || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600'
                }))
                .sort((a, b) => b.count - a.count)

            if (categoriesWithCounts.length > 0) {
                setCategories(categoriesWithCounts)
            } else {
                // Fallback to default categories
                setCategories(Object.entries(categoryConfig).map(([name, config]) => ({
                    name,
                    count: 0,
                    image: config.image
                })))
            }
        } catch (error) {
            console.log('Error fetching category counts:', error.message)
            // Fallback to default categories
            setCategories(Object.entries(categoryConfig).map(([name, config]) => ({
                name,
                count: 0,
                image: config.image
            })))
        }
    }

    const fetchRecommendations = async () => {
        try {
            // Get user ID from user object
            const userId = user?.id || user?.sub
            if (!userId) return

            const response = await recommendationAPI.getUserRecommendations(userId, { limit: 8 })
            // Handle different response formats
            let recsData = response.data?.data?.items || response.data?.items || response.data || []
            if (Array.isArray(recsData) && recsData.length > 0) {
                setRecommendations(recsData)
            }
        } catch (error) {
            console.log('Recommendations not available:', error.message)
            // Silently fail - recommendations are optional
        }
    }

    return (
        <>
            {/* Hero Section */}
            <section className="hero">
                <div className="container hero-content">
                    <div className="hero-text">
                        <div className="hero-badge">
                            <Sparkles size={16} />
                            <span>New Collection 2024</span>
                        </div>
                        <h1 className="hero-title">
                            Discover Your <span>Perfect Style</span>
                        </h1>
                        <p className="hero-description">
                            Explore our curated collection of premium products.
                            From cutting-edge electronics to timeless fashion pieces,
                            find everything you need in one place.
                        </p>
                        <div className="hero-buttons">
                            <Link to="/products" className="btn btn-accent">
                                Shop Now
                                <ArrowRight size={18} />
                            </Link>
                            <Link to="#categories" className="btn btn-secondary">
                                Explore Categories
                            </Link>
                        </div>
                        <div className="hero-stats">
                            <div className="stat">
                                <div className="stat-value">50K+</div>
                                <div className="stat-label">Happy Customers</div>
                            </div>
                            <div className="stat">
                                <div className="stat-value">10K+</div>
                                <div className="stat-label">Products</div>
                            </div>
                            <div className="stat">
                                <div className="stat-value">99%</div>
                                <div className="stat-label">Satisfaction</div>
                            </div>
                        </div>
                    </div>
                    <div className="hero-image">
                        <div className="hero-image-wrapper">
                            <img
                                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800"
                                alt="Shopping experience"
                            />
                        </div>
                        <div className="floating-card floating-card-1">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg, #667eea, #764ba2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                                    <Truck size={20} />
                                </div>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>Free Shipping</div>
                                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>On orders $50+</div>
                                </div>
                            </div>
                        </div>
                        <div className="floating-card floating-card-2">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg, #f093fb, #f5576c)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                                    <Shield size={20} />
                                </div>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>Secure Payment</div>
                                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>100% Protected</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="features">
                <div className="container">
                    <div className="section-header">
                        <span className="section-label">Why Choose Us</span>
                        <h2 className="section-title">Shopping Made Simple</h2>
                        <p className="section-description">
                            We provide the best shopping experience with top-notch services
                        </p>
                    </div>
                    <div className="features-grid">
                        <div className="feature-card">
                            <div className="feature-icon">
                                <Truck size={28} />
                            </div>
                            <h3 className="feature-title">Fast Delivery</h3>
                            <p className="feature-description">
                                Free shipping on orders over $50. Same-day delivery available.
                            </p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <Shield size={28} />
                            </div>
                            <h3 className="feature-title">Secure Checkout</h3>
                            <p className="feature-description">
                                Your payment information is always safe and encrypted.
                            </p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <CreditCard size={28} />
                            </div>
                            <h3 className="feature-title">Easy Returns</h3>
                            <p className="feature-description">
                                30-day hassle-free returns. No questions asked.
                            </p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <Headphones size={28} />
                            </div>
                            <h3 className="feature-title">24/7 Support</h3>
                            <p className="feature-description">
                                Round-the-clock customer service to assist you anytime.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Products Section */}
            <section className="products">
                <div className="container">
                    <div className="products-header">
                        <div>
                            <span className="section-label">Featured Products</span>
                            <h2 className="section-title">Trending Now</h2>
                        </div>
                        <Link to="/products" className="btn btn-secondary">
                            View All
                            <ChevronRight size={18} />
                        </Link>
                    </div>
                    <div className="products-grid">
                        {Array.isArray(products) && products.map(product => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </div>
            </section>

            {/* Recommended For You Section */}
            {isAuthenticated && recommendations.length > 0 && (
                <section className="products" style={{ background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)' }}>
                    <div className="container">
                        <div className="products-header">
                            <div>
                                <span className="section-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Star size={16} fill="currentColor" />
                                    Personalized For You
                                </span>
                                <h2 className="section-title">Recommended For You</h2>
                            </div>
                            <Link to="/products" className="btn btn-secondary">
                                View More
                                <ChevronRight size={18} />
                            </Link>
                        </div>
                        <div className="products-grid">
                            {recommendations.map(item => (
                                <ProductCard key={item.product_id || item.id} product={item.product || item} />
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Categories Section */}
            <section className="categories" id="categories">
                <div className="container">
                    <div className="section-header">
                        <span className="section-label">Browse by Category</span>
                        <h2 className="section-title">Shop by Category</h2>
                        <p className="section-description">
                            Find exactly what you're looking for in our organized categories
                        </p>
                    </div>
                    <div className="categories-grid">
                        {categories.map((category, index) => (
                            <Link to={`/products?category=${encodeURIComponent(category.name)}`} className="category-card" key={index}>
                                <img src={category.image} alt={category.name} />
                                <div className="category-content">
                                    <h3 className="category-title">{category.name}</h3>
                                    <p className="category-count">{category.count} Products</p>
                                </div>
                                <div className="category-arrow">
                                    <ArrowRight size={20} />
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="cta">
                <div className="container cta-content">
                    <h2 className="cta-title">Stay Updated</h2>
                    <p className="cta-description">
                        Subscribe to our newsletter and get 15% off your first order plus exclusive access to new arrivals.
                    </p>
                    <form className="cta-form" onSubmit={(e) => e.preventDefault()}>
                        <input
                            type="email"
                            className="cta-input"
                            placeholder="Enter your email"
                            required
                        />
                        <button type="submit" className="cta-btn">
                            Subscribe
                        </button>
                    </form>
                </div>
            </section>
        </>
    )
}

export default HomePage
