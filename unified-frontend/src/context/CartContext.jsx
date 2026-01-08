import React, { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import { recommendationAPI } from '../services/api'

const CartContext = createContext()

export function useCart() {
    return useContext(CartContext)
}

export function CartProvider({ children }) {
    const { user, isAuthenticated } = useAuth()
    const [cartItems, setCartItems] = useState([])

    // Load cart from localStorage when user changes
    useEffect(() => {
        if (isAuthenticated && user?.id) {
            const storedCart = localStorage.getItem(`cart_${user.id}`)
            if (storedCart) {
                try {
                    setCartItems(JSON.parse(storedCart))
                } catch (e) {
                    setCartItems([])
                }
            } else {
                setCartItems([])
            }
        } else {
            // For non-authenticated users, use session cart
            const sessionCart = sessionStorage.getItem('guest_cart')
            if (sessionCart) {
                try {
                    setCartItems(JSON.parse(sessionCart))
                } catch (e) {
                    setCartItems([])
                }
            }
        }
    }, [isAuthenticated, user?.id])

    // Save cart to localStorage whenever it changes
    useEffect(() => {
        if (isAuthenticated && user?.id && cartItems.length >= 0) {
            localStorage.setItem(`cart_${user.id}`, JSON.stringify(cartItems))
        } else if (!isAuthenticated) {
            // For guests, use sessionStorage
            sessionStorage.setItem('guest_cart', JSON.stringify(cartItems))
        }
    }, [cartItems, isAuthenticated, user?.id])

    const addToCart = (product) => {
        setCartItems(prev => {
            const existing = prev.find(item => item.id === product.id)
            if (existing) {
                return prev.map(item =>
                    item.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                )
            }
            return [...prev, { ...product, quantity: 1 }]
        })
    }

    const removeFromCart = (productId) => {
        // Track remove-from-cart event for recommendations (negative signal)
        if (user?.id) {
            try {
                recommendationAPI.trackEvent({
                    events: [{
                        user_id: user.id,
                        product_id: String(productId),
                        event_type: 'remove_from_cart',
                        metadata: { action: 'removed_from_cart' }
                    }]
                })
            } catch (e) {
                console.log('Failed to track remove-from-cart event')
            }
        }
        setCartItems(prev => prev.filter(item => item.id !== productId))
    }

    const updateQuantity = (productId, quantity) => {
        if (quantity < 1) {
            removeFromCart(productId)
            return
        }
        setCartItems(prev =>
            prev.map(item =>
                item.id === productId ? { ...item, quantity } : item
            )
        )
    }

    const clearCart = () => {
        setCartItems([])
        if (isAuthenticated && user?.id) {
            localStorage.removeItem(`cart_${user.id}`)
        }
    }

    const cartTotal = cartItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    )

    const cartCount = cartItems.reduce(
        (sum, item) => sum + item.quantity,
        0
    )

    return (
        <CartContext.Provider value={{
            cartItems,
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
            cartTotal,
            cartCount
        }}>
            {children}
        </CartContext.Provider>
    )
}
