// Mock authentication system for testing
export interface MockUser {
  id: string
  name: string
  email: string
}

// Mock users with proper UUID format for testing
const MOCK_USERS = [
  {
    id: "550e8400-e29b-41d4-a716-446655440001",
    name: "John Doe",
    email: "john@example.com",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440002",
    name: "Jane Smith",
    email: "jane@example.com",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440003",
    name: "Bob Wilson",
    email: "bob@example.com",
  },
]

const STORAGE_KEY = "order_service_current_user"

export const authService = {
  // Get current user from localStorage
  getCurrentUser: (): MockUser | null => {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  },

  // Set current user
  setCurrentUser: (user: MockUser) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  },

  // Login with mock user
  login: (userId: string): MockUser | null => {
    const user = MOCK_USERS.find(u => u.id === userId)
    if (user) {
      authService.setCurrentUser(user)
      return user
    }
    return null
  },

  // Logout
  logout: () => {
    localStorage.removeItem(STORAGE_KEY)
  },

  // Get all mock users
  getMockUsers: (): MockUser[] => MOCK_USERS,

  // Initialize with default user if not set
  initialize: () => {
    if (!authService.getCurrentUser()) {
      authService.setCurrentUser(MOCK_USERS[0])
    }
  },
}
