import { useState, useEffect } from 'react'
import { Box, Heading, Text, Badge, Button } from '@chakra-ui/react'
import { MockUser } from '../services/authService'

interface Order {
  id: string
  user_id: string
  status: string
  created_at: string
  total_amount?: number
}

const API_BASE = "http://localhost:8001/api/v1"

interface OrderListProps {
  currentUser: MockUser | null
}

export default function OrderList({ currentUser }: OrderListProps) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    if (currentUser) {
      fetchOrders()
    }
  }, [currentUser])

  const fetchOrders = async () => {
    setLoading(true)
    setError('')
    try {
      console.log('Fetching orders for user:', currentUser?.id)
      const response = await fetch(`${API_BASE}/orders/`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'X-User-ID': currentUser?.id || '',
        },
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP ${response.status}: ${errorText}`)
      }
      
      const data = await response.json()
      console.log('Orders fetched:', data)
      
      // Backend returns { data: [...], count: N }
      const ordersList = data.data || (Array.isArray(data) ? data : [])
      setOrders(ordersList)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to fetch orders'
      console.error('Order fetch error:', errorMsg)
      setError(errorMsg)
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'yellow'
      case 'confirmed':
        return 'blue'
      case 'shipped':
        return 'cyan'
      case 'delivered':
        return 'green'
      case 'cancelled':
        return 'red'
      default:
        return 'gray'
    }
  }

  return (
    <Box>
      {/* Page Header */}
      <Box mb={8}>
        <Heading size="xl" color="blue.700" mb={2} fontWeight="800">
          📋 My Orders
        </Heading>
        <Text color="gray.600">
          View and manage all your orders {currentUser && `for ${currentUser.name}`}
        </Text>
      </Box>

      {!currentUser && (
        <Box
          bg="yellow.50"
          border="1px solid"
          borderColor="yellow.300"
          p={4}
          rounded="lg"
          mb={6}
          color="yellow.800"
        >
          <Text fontWeight="600">⚠️ Please select a user in the header to view their orders</Text>
        </Box>
      )}

      {/* Refresh Button */}
      <Box mb={6}>
        <Button
          onClick={fetchOrders}
          loading={loading}
          bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
          color="white"
          fontWeight="600"
          _hover={{ boxShadow: "md" }}
        >
          🔄 Refresh Orders
        </Button>
      </Box>

      {/* Error Display */}
      {error && (
        <Box
          bg="red.50"
          border="1px solid"
          borderColor="red.300"
          p={4}
          rounded="lg"
          mb={6}
          color="red.700"
        >
          <Text fontWeight="600">Error Loading Orders:</Text>
          <Text fontSize="sm">{error}</Text>
        </Box>
      )}

      {/* Loading State */}
      {loading ? (
        <Box textAlign="center" py={12} color="gray.500">
          <Text fontSize="lg">Loading your orders...</Text>
        </Box>
      ) : orders.length === 0 ? (
        /* Empty State */
        <Box
          bg="white"
          p={12}
          rounded="lg"
          textAlign="center"
          boxShadow="sm"
          borderLeftWidth="4px"
          borderLeftColor="#FFD700"
        >
          <Heading size="md" color="gray.600" mb={2}>
            No Orders Yet
          </Heading>
          <Text color="gray.500">
            Start shopping and create your first order!
          </Text>
        </Box>
      ) : (
        /* Orders Grid */
        <Box display="grid" gridTemplateColumns={{ base: "1fr", md: "repeat(2, 1fr)" }} gap={6}>
          {orders.map((order) => (
            <Box
              key={order.id}
              bg="white"
              p={6}
              rounded="lg"
              boxShadow="md"
              borderTopWidth="4px"
              borderTopColor="#FFD700"
              transition="all 0.3s"
              _hover={{ boxShadow: "lg", transform: "translateY(-2px)" }}
            >
              {/* Order Header */}
              <Box display="flex" justifyContent="space-between" alignItems="start" mb={4}>
                <Box>
                  <Heading size="sm" color="gray.900" fontWeight="700" mb={1}>
                    Order #{order.id?.slice(0, 8) || 'N/A'}
                  </Heading>
                  <Text fontSize="sm" color="gray.600">
                    {(() => {
                      try {
                        if (!order.created_at) return 'Date unavailable'
                        return new Date(order.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      } catch (e) {
                        console.error('Date parsing error:', e)
                        return order.created_at || 'Invalid date'
                      }
                    })()}
                  </Text>
                </Box>
                <Badge
                  colorScheme={getStatusColor(order.status)}
                  fontSize="md"
                  px={3}
                  py={1}
                  fontWeight="700"
                >
                  {order.status || 'Unknown'}
                </Badge>
              </Box>

              {/* Order Details */}
              <Box
                bg="gray.50"
                p={4}
                rounded="md"
                mb={4}
                borderLeftWidth="2px"
                borderLeftColor="blue.500"
              >
                <Box display="flex" justifyContent="space-between" mb={2}>
                  <Text fontSize="sm" color="gray.600">Status:</Text>
                  <Text fontSize="sm" fontWeight="600" color="gray.900">
                    {order.status || 'N/A'}
                  </Text>
                </Box>
                {order.total_amount && (
                  <Box display="flex" justifyContent="space-between">
                    <Text fontSize="sm" color="gray.600">Total Amount:</Text>
                    <Text fontSize="sm" fontWeight="700" color="blue.600">
                      ${order.total_amount.toFixed(2)}
                    </Text>
                  </Box>
                )}
              </Box>

              {/* Action Buttons */}
              <Box display="flex" gap={2}>
                <Button
                  size="sm"
                  flex={1}
                  variant="outline"
                  borderColor="blue.600"
                  color="blue.600"
                  fontWeight="600"
                  _hover={{ bg: "blue.50" }}
                >
                  View Details
                </Button>
                <Button
                  size="sm"
                  flex={1}
                  bg="blue.50"
                  color="blue.600"
                  fontWeight="600"
                  _hover={{ bg: "blue.100" }}
                >
                  Track Order
                </Button>
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}
