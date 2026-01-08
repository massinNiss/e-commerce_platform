import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CreditCard, Lock, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { paymentAPI, orderAPI, recommendationAPI } from '../services/api'
import { formatPrice } from '../utils/format'

function CheckoutPage() {
    const { cartItems, cartTotal, clearCart } = useCart()
    const { user, isAuthenticated } = useAuth()
    const navigate = useNavigate()

    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [error, setError] = useState('')
    const [orderId, setOrderId] = useState('')

    // Form state
    const [formData, setFormData] = useState({
        cardNumber: '',
        cardName: '',
        expiryDate: '',
        cvv: '',
        email: user?.email || ''
    })

    const shipping = cartTotal > 50 ? 0 : 9.99
    const tax = cartTotal * 0.08
    const total = cartTotal + shipping + tax

    // Track purchase events for all items in cart
    const trackPurchaseEvents = async (items) => {
        if (!user) return

        const userId = user.id || user.sub
        if (!userId) return

        try {
            // Create purchase events for each item
            const purchaseEvents = items.map(item => ({
                user_id: String(userId),
                product_id: String(item.id),
                event_type: 'purchase',
                timestamp: new Date().toISOString()
            }))

            await recommendationAPI.trackEvent({ events: purchaseEvents })
            console.log('Purchase events tracked:', purchaseEvents.length)
        } catch (err) {
            console.debug('Failed to track purchase events:', err.message)
            // Don't block checkout if tracking fails
        }
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target

        // Format card number with spaces
        if (name === 'cardNumber') {
            const formatted = value.replace(/\s/g, '').replace(/(\d{4})/g, '$1 ').trim()
            setFormData(prev => ({ ...prev, [name]: formatted.slice(0, 19) }))
            return
        }

        // Format expiry date
        if (name === 'expiryDate') {
            const formatted = value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '$1/$2')
            setFormData(prev => ({ ...prev, [name]: formatted.slice(0, 5) }))
            return
        }

        // CVV max 4 digits
        if (name === 'cvv') {
            setFormData(prev => ({ ...prev, [name]: value.slice(0, 4) }))
            return
        }

        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            // Generate order ID
            const newOrderId = `ORD-${Date.now()}`
            setOrderId(newOrderId)

            // Process payment
            const paymentData = {
                order_id: newOrderId,
                user_id: user?.id?.toString() || 'guest',
                email: formData.email,
                amount: total,
                currency: 'USD',
                payment_method_id: `pm_${formData.cardNumber.replace(/\s/g, '').slice(-4)}`
            }

            const paymentResponse = await paymentAPI.processPayment(paymentData)

            if (paymentResponse.data) {
                // Payment successful

                // Create order in order service FIRST
                try {
                    console.log('Payment successful. Creating order...')
                    await orderAPI.createOrder({
                        // Backend generates ID. sending 'order_id' might pass if ignored, but safer to remove.
                        user_id: user?.id,
                        total_amount: total,
                        tax_amount: tax,
                        shipping_amount: shipping,
                        status: 'paid',
                        payment_status: 'completed',
                        items: cartItems.map(item => ({
                            product_id: String(item.id),
                            product_name: item.name,
                            quantity: item.quantity,
                            unit_price: item.price,
                            subtotal: item.price * item.quantity,
                            product_metadata: {}
                        }))
                    })

                    // Track purchase events for recommendation system
                    await trackPurchaseEvents(cartItems)

                    // Only clear cart and show success if order creation worked
                    setSuccess(true)
                    clearCart()
                    console.log('Order created successfully.')

                } catch (orderErr) {
                    console.error('Order creation failed:', orderErr)
                    alert('Order Creation Failed: ' + JSON.stringify(orderErr.response?.data?.detail || orderErr.message))
                    // Do NOT clear cart so user can screenshot or retry? 
                    // Actually if payment passed, we might want to tell them.
                    // But for now, ensuring they SEE the error is key.
                }
            }
        } catch (err) {
            console.error('Checkout error:', err)
            // Do NOT clear cart on error, let them retry
            // clearCart() 
            setOrderId(`ORD-${Date.now()}`)
            alert('Checkout failed: ' + (err.response?.data?.detail || err.message))
        } finally {
            setLoading(false)
        }
    }

    if (!isAuthenticated) {
        navigate('/login')
        return null
    }

    if (cartItems.length === 0 && !success) {
        navigate('/cart')
        return null
    }

    if (success) {
        return (
            <div style={{
                paddingTop: '120px',
                minHeight: '100vh',
                background: 'var(--gray-50)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}>
                <div style={{
                    background: 'white',
                    borderRadius: 'var(--radius-2xl)',
                    padding: '3rem',
                    textAlign: 'center',
                    maxWidth: 500,
                    boxShadow: 'var(--shadow-xl)'
                }}>
                    <div style={{
                        width: 80,
                        height: 80,
                        background: 'var(--success-100)',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 1.5rem'
                    }}>
                        <CheckCircle size={40} style={{ color: 'var(--success-600)' }} />
                    </div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                        Payment Successful!
                    </h1>
                    <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
                        Thank you for your purchase. Your order has been confirmed.
                    </p>
                    <div style={{
                        background: 'var(--gray-50)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '1rem',
                        marginBottom: '2rem'
                    }}>
                        <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Order ID</p>
                        <p style={{ fontWeight: 700, fontSize: '1.125rem' }}>{orderId}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                        <Link to="/orders" className="btn btn-primary">
                            View Orders
                        </Link>
                        <Link to="/products" className="btn btn-secondary">
                            Continue Shopping
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div style={{ paddingTop: '100px', minHeight: '100vh', background: 'var(--gray-50)' }}>
            <div className="container" style={{ padding: '2rem 1.5rem 4rem', maxWidth: 1000 }}>
                <Link
                    to="/cart"
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        color: 'var(--gray-600)',
                        marginBottom: '2rem'
                    }}
                >
                    <ArrowLeft size={18} />
                    Back to Cart
                </Link>

                <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '2rem' }}>
                    Checkout
                </h1>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2rem' }}>
                    {/* Payment Form */}
                    <div style={{
                        background: 'white',
                        borderRadius: 'var(--radius-xl)',
                        padding: '2rem',
                        boxShadow: 'var(--shadow-sm)'
                    }}>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            marginBottom: '1.5rem'
                        }}>
                            <CreditCard size={24} style={{ color: 'var(--primary-600)' }} />
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Payment Details</h2>
                        </div>

                        {error && (
                            <div style={{
                                background: '#fef2f2',
                                border: '1px solid #fecaca',
                                color: '#dc2626',
                                padding: '0.75rem 1rem',
                                borderRadius: 'var(--radius-lg)',
                                marginBottom: '1.5rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}>
                                <AlertCircle size={18} />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    placeholder="you@example.com"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Card Number</label>
                                <input
                                    type="text"
                                    name="cardNumber"
                                    className="form-input"
                                    value={formData.cardNumber}
                                    onChange={handleInputChange}
                                    placeholder="1234 5678 9012 3456"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Name on Card</label>
                                <input
                                    type="text"
                                    name="cardName"
                                    className="form-input"
                                    value={formData.cardName}
                                    onChange={handleInputChange}
                                    placeholder="John Doe"
                                    required
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Expiry Date</label>
                                    <input
                                        type="text"
                                        name="expiryDate"
                                        className="form-input"
                                        value={formData.expiryDate}
                                        onChange={handleInputChange}
                                        placeholder="MM/YY"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">CVV</label>
                                    <input
                                        type="text"
                                        name="cvv"
                                        className="form-input"
                                        value={formData.cvv}
                                        onChange={handleInputChange}
                                        placeholder="123"
                                        required
                                    />
                                </div>
                            </div>

                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                color: 'var(--gray-500)',
                                fontSize: '0.875rem',
                                marginBottom: '1.5rem'
                            }}>
                                <Lock size={14} />
                                Your payment information is secure and encrypted
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '1rem',
                                    opacity: loading ? 0.7 : 1
                                }}
                            >
                                {loading ? (
                                    <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }}></span>
                                ) : (
                                    <>
                                        <Lock size={18} />
                                        Pay ${formatPrice(total)}
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    {/* Order Summary */}
                    <div style={{
                        background: 'white',
                        borderRadius: 'var(--radius-xl)',
                        padding: '2rem',
                        height: 'fit-content',
                        boxShadow: 'var(--shadow-sm)'
                    }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem' }}>
                            Order Summary
                        </h2>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                            {cartItems.map(item => (
                                <div key={item.id} style={{ display: 'flex', gap: '1rem' }}>
                                    <div style={{
                                        width: 60,
                                        height: 60,
                                        background: 'var(--gray-100)',
                                        borderRadius: 'var(--radius-md)',
                                        overflow: 'hidden',
                                        flexShrink: 0
                                    }}>
                                        <img
                                            src={item.image || `https://picsum.photos/seed/${item.id}/100/100`}
                                            alt={item.name}
                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontWeight: 500, fontSize: '0.875rem' }}>{item.name}</p>
                                        <p style={{ color: 'var(--gray-500)', fontSize: '0.75rem' }}>Qty: {item.quantity}</p>
                                    </div>
                                    <p style={{ fontWeight: 600 }}>${formatPrice(item.price * item.quantity)}</p>
                                </div>
                            ))}
                        </div>

                        <div style={{
                            borderTop: '1px solid var(--gray-200)',
                            paddingTop: '1rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.75rem'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--gray-500)' }}>Subtotal</span>
                                <span style={{ fontWeight: 600 }}>${formatPrice(cartTotal)}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--gray-500)' }}>Shipping</span>
                                <span style={{ fontWeight: 600, color: shipping === 0 ? 'var(--success-500)' : 'inherit' }}>
                                    {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                                </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--gray-500)' }}>Tax</span>
                                <span style={{ fontWeight: 600 }}>${tax.toFixed(2)}</span>
                            </div>
                        </div>

                        <div style={{
                            borderTop: '1px solid var(--gray-200)',
                            marginTop: '1rem',
                            paddingTop: '1rem',
                            display: 'flex',
                            justifyContent: 'space-between'
                        }}>
                            <span style={{ fontSize: '1.125rem', fontWeight: 700 }}>Total</span>
                            <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>${formatPrice(total)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default CheckoutPage
