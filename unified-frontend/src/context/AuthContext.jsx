import React, { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext()

export function useAuth() {
    return useContext(AuthContext)
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [token, setToken] = useState(() => localStorage.getItem('token'))
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (token) {
            fetchUser()
        } else {
            setLoading(false)
        }
    }, [token])

    const fetchUser = async () => {
        try {
            const response = await authAPI.getMe()
            setUser(response.data)
        } catch (error) {
            console.error('Failed to fetch user:', error)
            localStorage.removeItem('token')
            setToken(null)
        } finally {
            setLoading(false)
        }
    }

    const login = async (email, password) => {
        const response = await authAPI.login(email, password)
        const accessToken = response.data.access_token
        localStorage.setItem('token', accessToken)
        setToken(accessToken)

        // Fetch and return user data so we can check is_superuser
        const userResponse = await authAPI.getMe()
        setUser(userResponse.data)
        return userResponse.data  // Return user data with is_superuser field
    }

    const register = async (email, password, fullName) => {
        const response = await authAPI.register(email, password, fullName)
        return response
    }

    const logout = () => {
        localStorage.removeItem('token')
        setToken(null)
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{
            user,
            token,
            loading,
            login,
            register,
            logout,
            isAuthenticated: !!token
        }}>
            {children}
        </AuthContext.Provider>
    )
}
