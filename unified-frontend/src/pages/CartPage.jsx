import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft, CreditCard } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../utils/format'

function CartPage() {
    const { cartItems, removeFromCart, updateQuantity, cartTotal, clearCart } = useCart()
    const { isAuthenticated } = useAuth()
    const navigate = useNavigate()
    const [promoCode, setPromoCode] = useState('')

    const shipping = cartTotal > 50 ? 0 : 9.99
    const tax = cartTotal * 0.08
    const total = cartTotal + shipping + tax

    const handleCheckout = () => {
        if (!isAuthenticated) {
            navigate('/login')
            return
        }
        navigate('/checkout')
    }

    if (cartItems.length === 0) {
        return (
            <div style={{ paddingTop: '120px', minHeight: '80vh' }}>
                <div className="container" style={{ textAlign: 'center', padding: '4rem 0' }}>
                    <div style={{
                        width: 120,
                        height: 120,
                        margin: '0 auto 2rem',
                        background: 'var(--gray-100)',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <ShoppingBag size={48} style={{ color: 'var(--gray-400)' }} />
                    </div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                        Your cart is empty
                    </h2>
                    <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
                        Looks like you haven't added anything yet
                    </p>
                    <Link to="/products" className="btn btn-primary">
                        Continue Shopping
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div style={{ paddingTop: '100px', minHeight: '100vh', background: 'var(--gray-50)' }}>
            <div className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '2rem' }}>
                    Shopping Cart ({cartItems.length})
                </h1>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '2rem' }}>
                    {/* Cart Items */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {cartItems.map(item => (
                            <div
                                key={item.id}
                                style={{
                                    background: 'white',
                                    borderRadius: 'var(--radius-xl)',
                                    padding: '1.5rem',
                                    display: 'flex',
                                    gap: '1.5rem',
                                    boxShadow: 'var(--shadow-sm)'
                                }}
                            >
                                <div style={{
                                    width: 120,
                                    height: 120,
                                    background: 'var(--gray-100)',
                                    borderRadius: 'var(--radius-lg)',
                                    overflow: 'hidden',
                                    flexShrink: 0
                                }}>
                                    <img
                                        src={item.image || `https://picsum.photos/seed/${item.id}/200/200`}
                                        alt={item.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                </div>

                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                    <div>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--primary-500)', fontWeight: 600, textTransform: 'uppercase' }}>
                                            {item.category}
                                        </p>
                                        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginTop: '0.25rem' }}>
                                            {item.name}
                                        </h3>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <button
                                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                                style={{
                                                    width: 36,
                                                    height: 36,
                                                    border: '2px solid var(--gray-200)',
                                                    borderRadius: 'var(--radius-md)',
                                                    background: 'white',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}
                                            >
                                                <Minus size={16} />
                                            </button>
                                            <span style={{ fontWeight: 600, minWidth: 30, textAlign: 'center' }}>
                                                {item.quantity}
                                            </span>
                                            <button
                                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                                style={{
                                                    width: 36,
                                                    height: 36,
                                                    border: '2px solid var(--gray-200)',
                                                    borderRadius: 'var(--radius-md)',
                                                    background: 'white',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}
                                            >
                                                <Plus size={16} />
                                            </button>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                                            <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                                                ${formatPrice(item.price * item.quantity)}
                                            </span>
                                            <button
                                                onClick={() => removeFromCart(item.id)}
                                                style={{
                                                    color: 'var(--gray-400)',
                                                    background: 'none',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    padding: '0.5rem'
                                                }}
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Order Summary */}
                    <div style={{
                        background: 'white',
                        borderRadius: 'var(--radius-xl)',
                        padding: '2rem',
                        height: 'fit-content',
                        boxShadow: 'var(--shadow-sm)',
                        position: 'sticky',
                        top: '100px'
                    }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem' }}>
                            Order Summary
                        </h2>

                        {/* Promo Code */}
                        <div style={{ marginBottom: '1.5rem' }}>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <input
                                    type="text"
                                    value={promoCode}
                                    onChange={(e) => setPromoCode(e.target.value)}
                                    placeholder="Promo code"
                                    className="form-input"
                                    style={{ flex: 1 }}
                                />
                                <button className="btn btn-secondary" style={{ whiteSpace: 'nowrap' }}>
                                    Apply
                                </button>
                            </div>
                        </div>

                        <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '1rem',
                            paddingBottom: '1.5rem',
                            borderBottom: '1px solid var(--gray-200)'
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
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '1.5rem 0',
                            marginBottom: '1.5rem'
                        }}>
                            <span style={{ fontSize: '1.125rem', fontWeight: 700 }}>Total</span>
                            <span style={{ fontSize: '1.5rem', fontWeight: 800 }}>${formatPrice(total)}</span>
                        </div>

                        <button
                            className="btn btn-primary"
                            onClick={handleCheckout}
                            style={{ width: '100%', padding: '1rem' }}
                        >
                            <CreditCard size={20} />
                            Proceed to Checkout
                        </button>

                        {cartTotal < 50 && (
                            <p style={{
                                marginTop: '1rem',
                                fontSize: '0.875rem',
                                color: 'var(--gray-500)',
                                textAlign: 'center'
                            }}>
                                Add ${formatPrice(50 - cartTotal)} more for free shipping!
                            </p>
                        )}
                    </div>
                </div>

                <Link
                    to="/products"
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginTop: '2rem',
                        color: 'var(--primary-600)',
                        fontWeight: 500
                    }}
                >
                    <ArrowLeft size={18} />
                    Continue Shopping
                </Link>
            </div>
        </div>
    )
}

export default CartPage
