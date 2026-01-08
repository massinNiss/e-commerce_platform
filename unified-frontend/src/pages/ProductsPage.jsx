import React, { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Filter, Grid, List, ChevronDown, X } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { productAPI } from '../services/api'

const sampleProducts = [
    { id: 1, name: 'Premium Wireless Headphones', price: 299.99, originalPrice: 399.99, category: 'Electronics', rating: 4.8, discount: 25 },
    { id: 2, name: 'Smart Watch Pro', price: 449.99, category: 'Electronics', rating: 4.6 },
    { id: 3, name: 'Leather Messenger Bag', price: 189.99, category: 'Clothing', rating: 4.9 },
    { id: 4, name: 'Minimalist Desk Lamp', price: 79.99, category: 'Home & Garden', rating: 4.5 },
    { id: 5, name: 'Running Shoes Elite', price: 159.99, originalPrice: 199.99, category: 'Sports', rating: 4.7, discount: 20 },
    { id: 6, name: 'Organic Coffee Blend', price: 24.99, category: 'Food', rating: 4.4 },
    { id: 7, name: 'Bluetooth Speaker', price: 129.99, category: 'Electronics', rating: 4.6 },
    { id: 8, name: 'Yoga Mat Premium', price: 59.99, category: 'Sports', rating: 4.8 },
    { id: 9, name: 'Wireless Earbuds', price: 149.99, category: 'Electronics', rating: 4.5 },
    { id: 10, name: 'Canvas Backpack', price: 89.99, category: 'Clothing', rating: 4.7 },
    { id: 11, name: 'Smart Home Hub', price: 199.99, category: 'Electronics', rating: 4.4 },
    { id: 12, name: 'Fitness Tracker Band', price: 79.99, category: 'Sports', rating: 4.6 },
]

const categories = ['All', 'Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Food']

function ProductsPage() {
    const [searchParams, setSearchParams] = useSearchParams()
    const categoryFromUrl = searchParams.get('category')
    const searchFromUrl = searchParams.get('search')

    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState(['All'])
    const [loading, setLoading] = useState(true)
    const [selectedCategory, setSelectedCategory] = useState(categoryFromUrl || 'All')
    const [searchQuery, setSearchQuery] = useState(searchFromUrl || '')
    const [sortBy, setSortBy] = useState('featured')
    const [viewMode, setViewMode] = useState('grid')

    useEffect(() => {
        fetchProducts()
    }, [])

    // Update state when URL changes
    useEffect(() => {
        if (categoryFromUrl) {
            setSelectedCategory(categoryFromUrl)
        } else {
            setSelectedCategory('All') // Reset if removed
        }
        if (searchFromUrl) {
            setSearchQuery(searchFromUrl)
        } else {
            setSearchQuery('')
        }
    }, [categoryFromUrl, searchFromUrl])

    const fetchProducts = async () => {
        try {
            setLoading(true)
            const response = await productAPI.getProducts({ limit: 1000 })
            // Handle different response formats
            let productsData = response.data
            // If response.data is an object with a products/data array, extract it
            if (productsData && !Array.isArray(productsData)) {
                productsData = productsData.products || productsData.data || productsData.items || []
            }
            if (Array.isArray(productsData) && productsData.length > 0) {
                // Normalize price to number
                const normalizedProducts = productsData.map(p => ({
                    ...p,
                    price: parseFloat(p.price) || 0,
                    rating: p.rating || (Math.random() * 2 + 3).toFixed(1) // Generate random rating if none exists
                }))
                setProducts(normalizedProducts)

                // Extract unique categories from products
                const uniqueCategories = ['All', ...new Set(normalizedProducts.map(p => p.category).filter(Boolean))]
                setCategories(uniqueCategories)
            }
        } catch (error) {
            console.log('Error fetching products', error)
        } finally {
            setLoading(false)
        }
    }

    const handleCategoryChange = (category) => {
        setSelectedCategory(category)
        const params = {}
        if (category !== 'All') params.category = category
        if (searchQuery) params.search = searchQuery
        setSearchParams(params)
    }

    const clearCategoryFilter = () => {
        setSelectedCategory('All')
        setSearchQuery('')
        setSearchParams({})
    }

    const filteredProducts = products.filter(product => {
        const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory
        const matchesSearch = !searchQuery ||
            product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            product.description?.toLowerCase().includes(searchQuery.toLowerCase())
        return matchesCategory && matchesSearch
    })

    const sortedProducts = [...filteredProducts].sort((a, b) => {
        switch (sortBy) {
            case 'price-low':
                return a.price - b.price
            case 'price-high':
                return b.price - a.price
            case 'rating':
                return b.rating - a.rating
            default:
                return 0
        }
    })

    return (
        <div style={{ paddingTop: '100px', minHeight: '100vh' }}>
            <div className="container">
                {/* Page Header */}
                <div style={{ marginBottom: '2rem' }}>
                    <h1 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--gray-900)', marginBottom: '0.5rem' }}>
                        {selectedCategory === 'All' ? 'All Products' : selectedCategory}
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <p style={{ color: 'var(--gray-500)', fontSize: '1.125rem' }}>
                            Showing {sortedProducts.length} products
                        </p>
                        {selectedCategory !== 'All' && (
                            <button
                                onClick={clearCategoryFilter}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                    padding: '0.25rem 0.75rem',
                                    background: 'var(--primary-100)',
                                    color: 'var(--primary-600)',
                                    border: 'none',
                                    borderRadius: 'var(--radius-full)',
                                    cursor: 'pointer',
                                    fontSize: '0.875rem',
                                    fontWeight: 500
                                }}
                            >
                                <X size={14} />
                                Clear filter
                            </button>
                        )}
                    </div>
                </div>

                {/* Filters Bar */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '2rem',
                    padding: '1rem 1.5rem',
                    background: 'white',
                    borderRadius: 'var(--radius-xl)',
                    boxShadow: 'var(--shadow-sm)',
                    flexWrap: 'wrap',
                    gap: '1rem'
                }}>
                    {/* Categories */}
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {categories.map(category => (
                            <button
                                key={category}
                                onClick={() => handleCategoryChange(category)}
                                style={{
                                    padding: '0.5rem 1rem',
                                    borderRadius: 'var(--radius-full)',
                                    border: 'none',
                                    background: selectedCategory === category
                                        ? 'var(--gradient-primary)'
                                        : 'var(--gray-100)',
                                    color: selectedCategory === category ? 'white' : 'var(--gray-600)',
                                    fontWeight: 500,
                                    fontSize: '0.875rem',
                                    cursor: 'pointer',
                                    transition: 'var(--transition-fast)'
                                }}
                            >
                                {category}
                            </button>
                        ))}
                    </div>

                    {/* Sort & View */}
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Sort by:</span>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                style={{
                                    padding: '0.5rem 1rem',
                                    border: '2px solid var(--gray-200)',
                                    borderRadius: 'var(--radius-lg)',
                                    background: 'white',
                                    fontSize: '0.875rem',
                                    cursor: 'pointer'
                                }}
                            >
                                <option value="featured">Featured</option>
                                <option value="price-low">Price: Low to High</option>
                                <option value="price-high">Price: High to Low</option>
                                <option value="rating">Highest Rated</option>
                            </select>
                        </div>

                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                            <button
                                onClick={() => setViewMode('grid')}
                                style={{
                                    padding: '0.5rem',
                                    borderRadius: 'var(--radius-md)',
                                    border: 'none',
                                    background: viewMode === 'grid' ? 'var(--primary-100)' : 'transparent',
                                    color: viewMode === 'grid' ? 'var(--primary-600)' : 'var(--gray-400)',
                                    cursor: 'pointer'
                                }}
                            >
                                <Grid size={20} />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                style={{
                                    padding: '0.5rem',
                                    borderRadius: 'var(--radius-md)',
                                    border: 'none',
                                    background: viewMode === 'list' ? 'var(--primary-100)' : 'transparent',
                                    color: viewMode === 'list' ? 'var(--primary-600)' : 'var(--gray-400)',
                                    cursor: 'pointer'
                                }}
                            >
                                <List size={20} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Products Grid */}
                {loading ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
                        <div className="spinner"></div>
                    </div>
                ) : (
                    <div className="products-grid" style={{ marginBottom: '4rem' }}>
                        {sortedProducts.map(product => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default ProductsPage
