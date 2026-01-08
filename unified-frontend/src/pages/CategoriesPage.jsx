import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Grid, Loader, Tag, ChevronRight } from 'lucide-react'
import { productAPI } from '../services/api'

// Category icons/images mapping
const categoryImages = {
    'Electronics': 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=300&fit=crop',
    'Clothing': 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=400&h=300&fit=crop',
    'Home & Garden': 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop',
    'Sports': 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&h=300&fit=crop',
    'Food': 'https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=400&h=300&fit=crop',
    'default': 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400&h=300&fit=crop'
}

const categoryColors = [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
    'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)'
]

function CategoriesPage() {
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()

    useEffect(() => {
        fetchCategories()
    }, [])

    const fetchCategories = async () => {
        try {
            setLoading(true)
            // Fetch all products to calculate real category counts
            const productsResponse = await productAPI.getProducts({ limit: 2000 })
            let productsData = productsResponse.data

            // Handle different response formats
            if (productsData && !Array.isArray(productsData)) {
                productsData = productsData.products || productsData.data || productsData.items || []
            }

            if (Array.isArray(productsData) && productsData.length > 0) {
                // Count products per category
                const categoryCounts = {}
                productsData.forEach(product => {
                    const category = product.category || 'Other'
                    categoryCounts[category] = (categoryCounts[category] || 0) + 1
                })

                // Build categories with real counts
                const categoryDescriptions = {
                    'Electronics': 'Gadgets, computers, phones and electronics',
                    'Clothing': 'Fashion, apparel and accessories',
                    'Home & Garden': 'Home decor and garden supplies',
                    'Sports': 'Sports equipment and fitness gear',
                    'Food': 'Gourmet food and beverages'
                }

                const categoriesList = Object.entries(categoryCounts).map(([name, count], index) => ({
                    id: index + 1,
                    name,
                    description: categoryDescriptions[name] || `Browse ${name} products`,
                    product_count: count
                }))

                // Sort by product count (highest first)
                categoriesList.sort((a, b) => b.product_count - a.product_count)

                setCategories(categoriesList)
            } else {
                setCategories(getDefaultCategories())
            }
        } catch (err) {
            console.error('Error fetching categories:', err)
            setCategories(getDefaultCategories())
        } finally {
            setLoading(false)
        }
    }

    const getDefaultCategories = () => [
        { id: 1, name: 'Electronics', description: 'Gadgets, computers, phones and electronics', product_count: 0 },
        { id: 2, name: 'Clothing', description: 'Fashion, apparel and accessories', product_count: 0 },
        { id: 3, name: 'Home & Garden', description: 'Home decor and garden supplies', product_count: 0 },
        { id: 4, name: 'Sports', description: 'Sports equipment and fitness gear', product_count: 0 },
        { id: 5, name: 'Food', description: 'Gourmet food and beverages', product_count: 0 }
    ]

    const handleCategoryClick = (category) => {
        navigate(`/products?category=${encodeURIComponent(category.name)}`)
    }

    if (loading) {
        return (
            <div style={{
                minHeight: '60vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}>
                <Loader className="spinner" size={48} />
            </div>
        )
    }

    return (
        <div style={{ paddingTop: '100px', minHeight: '100vh' }}>
            <div className="container">
                {/* Header */}
                <div style={{ marginBottom: '3rem', textAlign: 'center' }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        background: 'var(--gradient-primary)',
                        padding: '0.5rem 1.5rem',
                        borderRadius: '2rem',
                        color: 'white',
                        marginBottom: '1rem'
                    }}>
                        <Grid size={20} />
                        <span style={{ fontWeight: 600 }}>Browse Categories</span>
                    </div>
                    <h1 style={{
                        fontSize: '3rem',
                        fontWeight: 800,
                        marginBottom: '1rem',
                        background: 'var(--gradient-primary)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                    }}>
                        Shop by Category
                    </h1>
                    <p style={{
                        fontSize: '1.25rem',
                        color: 'var(--gray-500)',
                        maxWidth: 600,
                        margin: '0 auto'
                    }}>
                        Explore our wide range of product categories and find exactly what you're looking for
                    </p>
                </div>

                {error && (
                    <div style={{
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#dc2626',
                        padding: '1rem',
                        borderRadius: 'var(--radius-lg)',
                        marginBottom: '2rem',
                        textAlign: 'center'
                    }}>
                        {error}
                    </div>
                )}

                {/* Categories Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '2rem'
                }}>
                    {categories.map((category, index) => (
                        <div
                            key={category.id || index}
                            onClick={() => handleCategoryClick(category)}
                            style={{
                                position: 'relative',
                                borderRadius: 'var(--radius-2xl)',
                                overflow: 'hidden',
                                cursor: 'pointer',
                                height: 220,
                                boxShadow: 'var(--shadow-lg)',
                                transition: 'all 0.3s ease',
                                transform: 'translateY(0)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-8px)'
                                e.currentTarget.style.boxShadow = 'var(--shadow-2xl)'
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)'
                                e.currentTarget.style.boxShadow = 'var(--shadow-lg)'
                            }}
                        >
                            {/* Background Image */}
                            <div style={{
                                position: 'absolute',
                                inset: 0,
                                backgroundImage: `url(${categoryImages[category.name] || categoryImages.default})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center'
                            }} />

                            {/* Gradient Overlay */}
                            <div style={{
                                position: 'absolute',
                                inset: 0,
                                background: categoryColors[index % categoryColors.length],
                                opacity: 0.85
                            }} />

                            {/* Content */}
                            <div style={{
                                position: 'relative',
                                height: '100%',
                                padding: '1.5rem',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                color: 'white'
                            }}>
                                <div>
                                    <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        background: 'rgba(255,255,255,0.2)',
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '1rem',
                                        marginBottom: '1rem',
                                        backdropFilter: 'blur(8px)'
                                    }}>
                                        <Tag size={14} />
                                        <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                                            {category.product_count || 0} Products
                                        </span>
                                    </div>
                                    <h2 style={{
                                        fontSize: '1.75rem',
                                        fontWeight: 800,
                                        marginBottom: '0.5rem'
                                    }}>
                                        {category.name}
                                    </h2>
                                    <p style={{
                                        fontSize: '0.9rem',
                                        opacity: 0.9,
                                        lineHeight: 1.4
                                    }}>
                                        {category.description || 'Explore this category'}
                                    </p>
                                </div>

                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    fontWeight: 600,
                                    fontSize: '0.9rem'
                                }}>
                                    Browse Products
                                    <ChevronRight size={18} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {categories.length === 0 && !loading && (
                    <div style={{
                        textAlign: 'center',
                        padding: '4rem 2rem',
                        background: 'var(--gray-50)',
                        borderRadius: 'var(--radius-2xl)'
                    }}>
                        <Grid size={64} color="var(--gray-300)" style={{ marginBottom: '1rem' }} />
                        <h2 style={{ color: 'var(--gray-500)', marginBottom: '0.5rem' }}>
                            No Categories Found
                        </h2>
                        <p style={{ color: 'var(--gray-400)' }}>
                            Categories will appear here once added
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}

export default CategoriesPage
