import React, { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import { recommendationAPI } from '../services/api'

const FavoritesContext = createContext()

export function useFavorites() {
    return useContext(FavoritesContext)
}

export function FavoritesProvider({ children }) {
    const { user, isAuthenticated } = useAuth()
    const [favorites, setFavorites] = useState([])

    // Load favorites from localStorage when user changes
    useEffect(() => {
        if (isAuthenticated && user?.id) {
            const storedFavorites = localStorage.getItem(`favorites_${user.id}`)
            if (storedFavorites) {
                try {
                    setFavorites(JSON.parse(storedFavorites))
                } catch (e) {
                    setFavorites([])
                }
            } else {
                setFavorites([])
            }
        } else {
            setFavorites([])
        }
    }, [isAuthenticated, user?.id])

    // Save favorites to localStorage whenever they change
    useEffect(() => {
        if (isAuthenticated && user?.id && favorites.length >= 0) {
            localStorage.setItem(`favorites_${user.id}`, JSON.stringify(favorites))
        }
    }, [favorites, isAuthenticated, user?.id])

    const addFavorite = (product) => {
        if (!isAuthenticated) return false

        setFavorites(prev => {
            // Don't add duplicates
            if (prev.find(p => p.id === product.id)) {
                return prev
            }
            return [...prev, product]
        })
        return true
    }

    const removeFavorite = (productId) => {
        if (!isAuthenticated) return false

        // Track unfavorite event for recommendations
        if (user?.id) {
            try {
                recommendationAPI.trackEvent({
                    events: [{
                        user_id: user.id,
                        product_id: String(productId),
                        event_type: 'unfavorite',
                        metadata: { action: 'removed_from_favorites' }
                    }]
                })
            } catch (e) {
                console.log('Failed to track unfavorite event')
            }
        }

        setFavorites(prev => prev.filter(p => p.id !== productId))
        return true
    }

    const toggleFavorite = (product) => {
        if (!isAuthenticated) return false

        if (isFavorite(product.id)) {
            removeFavorite(product.id)
        } else {
            addFavorite(product)
        }
        return true
    }

    const isFavorite = (productId) => {
        return favorites.some(p => p.id === productId)
    }

    const clearFavorites = () => {
        setFavorites([])
        if (isAuthenticated && user?.id) {
            localStorage.removeItem(`favorites_${user.id}`)
        }
    }

    return (
        <FavoritesContext.Provider value={{
            favorites,
            addFavorite,
            removeFavorite,
            toggleFavorite,
            isFavorite,
            clearFavorites,
            favoritesCount: favorites.length
        }}>
            {children}
        </FavoritesContext.Provider>
    )
}
