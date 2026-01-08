import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle, Send, ArrowLeft, CheckCheck, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { messageAPI } from '../services/api'
import Navbar from '../components/Navbar'

function InboxPage() {
    const { user, isAuthenticated } = useAuth()
    const navigate = useNavigate()
    const [messages, setMessages] = useState([])
    const [newMessage, setNewMessage] = useState('')
    const [loading, setLoading] = useState(true)
    const [sending, setSending] = useState(false)
    const [unreadCount, setUnreadCount] = useState(0)
    const messagesEndRef = useRef(null)

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login')
            return
        }
        fetchMessages()
    }, [isAuthenticated, navigate])

    const fetchMessages = async () => {
        try {
            setLoading(true)
            const response = await messageAPI.getMessages()
            // Sort by created_at ascending for chat view
            const sortedMessages = (response.data.data || []).sort(
                (a, b) => new Date(a.created_at) - new Date(b.created_at)
            )
            setMessages(sortedMessages)
            setUnreadCount(response.data.unread_count || 0)

            // Mark all as read when viewing
            if (response.data.unread_count > 0) {
                await messageAPI.markAllAsRead()
            }
        } catch (error) {
            console.error('Error fetching messages:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleSendMessage = async (e) => {
        e.preventDefault()
        if (!newMessage.trim() || sending) return

        try {
            setSending(true)
            const response = await messageAPI.sendMessage(newMessage.trim())
            setMessages(prev => [...prev, response.data])
            setNewMessage('')
            scrollToBottom()
        } catch (error) {
            console.error('Error sending message:', error)
            alert('Failed to send message. Please try again.')
        } finally {
            setSending(false)
        }
    }

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
        }, 100)
    }

    useEffect(() => {
        if (messages.length > 0) {
            scrollToBottom()
        }
    }, [messages])

    const formatTime = (dateString) => {
        const date = new Date(dateString)
        const now = new Date()
        const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24))

        if (diffDays === 0) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        } else if (diffDays === 1) {
            return 'Yesterday ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        } else if (diffDays < 7) {
            return date.toLocaleDateString([], { weekday: 'short' }) + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
        return date.toLocaleDateString()
    }

    if (loading) {
        return (
            <>
                <Navbar />
                <div style={{
                    paddingTop: '72px',
                    minHeight: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--gray-100)'
                }}>
                    <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
                </div>
            </>
        )
    }

    return (
        <>
            <Navbar />
            <div style={{
                minHeight: '100vh',
                background: 'var(--gray-100)',
                display: 'flex',
                justifyContent: 'center',
                paddingTop: '120px',
                paddingLeft: '2rem',
                paddingRight: '2rem',
                paddingBottom: '2rem'
            }}>
                <div style={{
                    width: '100%',
                    maxWidth: '800px',
                    background: 'white',
                    borderRadius: 'var(--radius-xl)',
                    boxShadow: 'var(--shadow-lg)',
                    display: 'flex',
                    flexDirection: 'column',
                    height: 'calc(100vh - 160px)',
                    overflow: 'hidden'
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '1.25rem 1.5rem',
                        borderBottom: '1px solid var(--gray-200)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'var(--gradient-primary)',
                        color: 'white'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <button
                                onClick={() => navigate(-1)}
                                style={{
                                    background: 'rgba(255,255,255,0.2)',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: 36,
                                    height: 36,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: 'white'
                                }}
                            >
                                <ArrowLeft size={20} />
                            </button>
                            <div>
                                <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
                                    💬 Support Inbox
                                </h1>
                                <p style={{ fontSize: '0.875rem', opacity: 0.9, margin: 0 }}>
                                    Chat with our support team
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={fetchMessages}
                            style={{
                                background: 'rgba(255,255,255,0.2)',
                                border: 'none',
                                borderRadius: 'var(--radius-md)',
                                padding: '0.5rem',
                                cursor: 'pointer',
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}
                        >
                            <RefreshCw size={18} />
                        </button>
                    </div>

                    {/* Messages Area */}
                    <div style={{
                        flex: 1,
                        overflowY: 'auto',
                        padding: '1.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                        background: '#f8f9fa'
                    }}>
                        {messages.length === 0 ? (
                            <div style={{
                                textAlign: 'center',
                                padding: '3rem',
                                color: 'var(--gray-500)'
                            }}>
                                <MessageCircle size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                                <h3 style={{ marginBottom: '0.5rem' }}>No messages yet</h3>
                                <p style={{ fontSize: '0.875rem' }}>
                                    Send a message to start a conversation with our support team!
                                </p>
                            </div>
                        ) : (
                            messages.map(msg => {
                                const isMyMessage = msg.sender_id === user?.id
                                return (
                                    <div
                                        key={msg.id}
                                        style={{
                                            display: 'flex',
                                            justifyContent: isMyMessage ? 'flex-end' : 'flex-start'
                                        }}
                                    >
                                        <div style={{
                                            maxWidth: '70%',
                                            padding: '0.75rem 1rem',
                                            borderRadius: isMyMessage
                                                ? '1rem 1rem 0.25rem 1rem'
                                                : '1rem 1rem 1rem 0.25rem',
                                            background: isMyMessage
                                                ? 'var(--primary-500)'
                                                : 'white',
                                            color: isMyMessage ? 'white' : 'var(--gray-800)',
                                            boxShadow: 'var(--shadow-sm)'
                                        }}>
                                            {!isMyMessage && (
                                                <div style={{
                                                    fontSize: '0.75rem',
                                                    fontWeight: 600,
                                                    marginBottom: '0.25rem',
                                                    color: 'var(--primary-600)'
                                                }}>
                                                    🛡️ Support Team
                                                </div>
                                            )}
                                            <p style={{
                                                margin: 0,
                                                lineHeight: 1.5,
                                                wordBreak: 'break-word'
                                            }}>
                                                {msg.content}
                                            </p>
                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'flex-end',
                                                gap: '0.25rem',
                                                marginTop: '0.5rem',
                                                fontSize: '0.7rem',
                                                opacity: 0.7
                                            }}>
                                                {formatTime(msg.created_at)}
                                                {isMyMessage && msg.is_read && (
                                                    <CheckCheck size={14} />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Message Input */}
                    <form
                        onSubmit={handleSendMessage}
                        style={{
                            padding: '1rem 1.5rem',
                            borderTop: '1px solid var(--gray-200)',
                            display: 'flex',
                            gap: '0.75rem',
                            background: 'white'
                        }}
                    >
                        <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Type your message..."
                            style={{
                                flex: 1,
                                padding: '0.875rem 1rem',
                                borderRadius: 'var(--radius-full)',
                                border: '2px solid var(--gray-200)',
                                fontSize: '1rem',
                                outline: 'none',
                                transition: 'border-color 0.2s'
                            }}
                            onFocus={(e) => e.target.style.borderColor = 'var(--primary-400)'}
                            onBlur={(e) => e.target.style.borderColor = 'var(--gray-200)'}
                        />
                        <button
                            type="submit"
                            disabled={!newMessage.trim() || sending}
                            style={{
                                padding: '0.875rem 1.5rem',
                                borderRadius: 'var(--radius-full)',
                                border: 'none',
                                background: newMessage.trim() ? 'var(--gradient-primary)' : 'var(--gray-300)',
                                color: 'white',
                                fontWeight: 600,
                                cursor: newMessage.trim() ? 'pointer' : 'not-allowed',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                transition: 'transform 0.2s, opacity 0.2s'
                            }}
                        >
                            {sending ? (
                                <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }}></div>
                            ) : (
                                <>
                                    <Send size={18} />
                                    Send
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </>
    )
}

export default InboxPage
