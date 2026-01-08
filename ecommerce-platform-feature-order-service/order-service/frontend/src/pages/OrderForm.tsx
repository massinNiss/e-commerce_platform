import { useState } from 'react'
import { Box, Button, Input, Heading, Text } from '@chakra-ui/react'
import { MockUser } from '../services/authService'

const API_BASE = "http://localhost:8001/api/v1"

interface CartProduct {
  id: string
  name: string
  price: number
  quantity: number
  image: string
}

interface OrderFormProps {
  onOrderCreated: () => void
  cart: CartProduct[]
  setCart: (cart: CartProduct[]) => void
  currentUser: MockUser | null
}

interface CartItem {
  product_id: string
  product_name: string
  price: number
  quantity: number
}

export default function OrderForm({ onOrderCreated, cart: initialCart, setCart, currentUser }: OrderFormProps) {
  const [cart, setLocalCart] = useState<CartItem[]>(
    initialCart.map(item => ({
      product_id: item.id,
      product_name: item.name,
      price: item.price,
      quantity: item.quantity,
    }))
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [shippingInfo, setShippingInfo] = useState({
    recipient_name: '',
    phone_number: '',
    street_address: '',
    city: '',
    postal_code: '',
    country: 'USA',
  })

  const removeFromCart = (productId: string) => {
    setLocalCart(cart.filter(item => item.product_id !== productId))
  }

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId)
    } else {
      setLocalCart(cart.map(item =>
        item.product_id === productId
          ? { ...item, quantity }
          : item
      ))
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const tax = subtotal * 0.10
  const shipping = cart.length > 0 ? 10 : 0
  const discount = 0
  const total = subtotal + tax + shipping - discount

  const handleCheckout = async () => {
    setError('')
    
    if (cart.length === 0) {
      setError('Please add items to your cart')
      return
    }

    if (!shippingInfo.recipient_name || !shippingInfo.street_address || !shippingInfo.city || !shippingInfo.postal_code) {
      setError('Please fill in all shipping information')
      return
    }

    if (!currentUser) {
      setError('Please select a user before creating an order')
      return
    }

    setLoading(true)

    try {
      console.log('Creating order with data:', {
        user_id: currentUser.id,
        total_amount: total,
        tax_amount: tax,
        shipping_amount: shipping,
        discount_amount: discount,
        notes: `Order with ${cart.length} items`,
      })

      const orderResponse = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-ID': currentUser.id,
        },
        body: JSON.stringify({
          user_id: currentUser.id,
          total_amount: total,
          tax_amount: tax,
          shipping_amount: shipping,
          discount_amount: discount,
          notes: `Order with ${cart.length} items`,
        }),
      })

      if (!orderResponse.ok) {
        const errorText = await orderResponse.text()
        console.error('Order creation error:', errorText)
        throw new Error(`Failed to create order: ${orderResponse.status} - ${errorText}`)
      }

      const orderData = await orderResponse.json()
      const orderId = orderData.id

      // Add order items
      console.log('Adding order items...')
      for (const item of cart) {
        const itemResponse = await fetch(`${API_BASE}/orders/${orderId}/items`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'X-User-ID': currentUser.id,
          },
          body: JSON.stringify({
            product_id: item.product_id,
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.price,
            subtotal: item.price * item.quantity,
          }),
        })
        if (!itemResponse.ok) {
          console.error('Failed to add item:', await itemResponse.text())
        }
      }

      // Add shipping address
      console.log('Adding shipping address...')
      const addressResponse = await fetch(`${API_BASE}/orders/${orderId}/shipping-address`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-ID': currentUser.id,
        },
        body: JSON.stringify(shippingInfo),
      })
      
      if (!addressResponse.ok) {
        console.error('Failed to add shipping address:', await addressResponse.text())
      }

      alert(`✅ Order ${orderId.slice(0, 8)} created!\n\nTotal: $${total.toFixed(2)}\n\nRedirecting to payment...`)

      setLocalCart([])
      setCart([])
      setSuccess(true)
      setShippingInfo({
        recipient_name: '',
        phone_number: '',
        street_address: '',
        city: '',
        postal_code: '',
        country: 'USA',
      })

      setTimeout(onOrderCreated, 2000)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to create order'
      console.error('Checkout error:', errorMsg)
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box>
      <Box mb={8}>
        <Heading size="xl" color="blue.700" mb={2} fontWeight="800">
          ✅ Checkout
        </Heading>
        <Text color="gray.600">
          Complete your order by providing shipping information
        </Text>
      </Box>

      {error && (
        <Box
          bg="red.50"
          color="red.700"
          p={4}
          rounded="lg"
          borderLeftWidth="4px"
          borderLeftColor="red.500"
          mb={6}
          fontWeight="500"
        >
          ❌ {error}
        </Box>
      )}

      {success && (
        <Box
          bg="green.50"
          color="green.700"
          p={4}
          rounded="lg"
          borderLeftWidth="4px"
          borderLeftColor="green.500"
          mb={6}
          fontWeight="500"
        >
          ✅ Order created successfully! Redirecting...
        </Box>
      )}

      <Box display="grid" gridTemplateColumns={{ base: "1fr", lg: "2fr 1fr" }} gap={8}>
        <Box>
          <Box bg="white" p={6} rounded="lg" boxShadow="md" borderTopWidth="4px" borderTopColor="#FFD700">
            <Heading size="md" color="blue.700" mb={6} fontWeight="700" display="flex" alignItems="center" gap={2}>
              🚚 Shipping Information
            </Heading>

            <Box display="grid" gridTemplateColumns={{ base: "1fr", md: "repeat(2, 1fr)" }} gap={4}>
              <Box gridColumn={{ md: "1 / -1" }}>
                <Text fontSize="sm" fontWeight="600" color="gray.700" mb={2}>
                  Full Name *
                </Text>
                <Input
                  value={shippingInfo.recipient_name}
                  onChange={(e) => setShippingInfo({ ...shippingInfo, recipient_name: e.target.value })}
                  placeholder="John Doe"
                  size="lg"
                  bg="gray.50"
                  borderColor="blue.200"
                  _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #0066cc" }}
                />
              </Box>

              <Box>
                <Text fontSize="sm" fontWeight="600" color="gray.700" mb={2}>
                  Phone Number
                </Text>
                <Input
                  value={shippingInfo.phone_number}
                  onChange={(e) => setShippingInfo({ ...shippingInfo, phone_number: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  size="lg"
                  bg="gray.50"
                  borderColor="blue.200"
                  _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #0066cc" }}
                />
              </Box>

              <Box>
                <Text fontSize="sm" fontWeight="600" color="gray.700" mb={2}>
                  Country
                </Text>
                <Input
                  value={shippingInfo.country}
                  disabled
                  size="lg"
                  bg="gray.100"
                  borderColor="gray.300"
                />
              </Box>

              <Box gridColumn={{ md: "1 / -1" }}>
                <Text fontSize="sm" fontWeight="600" color="gray.700" mb={2}>
                  Street Address *
                </Text>
                <Input
                  value={shippingInfo.street_address}
                  onChange={(e) => setShippingInfo({ ...shippingInfo, street_address: e.target.value })}
                  placeholder="123 Main Street"
                  size="lg"
                  bg="gray.50"
                  borderColor="blue.200"
                  _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #0066cc" }}
                />
              </Box>

              <Box>
                <Text fontSize="sm" fontWeight="600" color="gray.700" mb={2}>
                  City *
                </Text>
                <Input
                  value={shippingInfo.city}
                  onChange={(e) => setShippingInfo({ ...shippingInfo, city: e.target.value })}
                  placeholder="New York"
                  size="lg"
                  bg="gray.50"
                  borderColor="blue.200"
                  _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #0066cc" }}
                />
              </Box>

              <Box>
                <Text fontSize="sm" fontWeight="600" color="gray.700" mb={2}>
                  Postal Code *
                </Text>
                <Input
                  value={shippingInfo.postal_code}
                  onChange={(e) => setShippingInfo({ ...shippingInfo, postal_code: e.target.value })}
                  placeholder="10001"
                  size="lg"
                  bg="gray.50"
                  borderColor="blue.200"
                  _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #0066cc" }}
                />
              </Box>
            </Box>
          </Box>
        </Box>

        <Box>
          <Box bg="white" p={6} rounded="lg" boxShadow="md" borderTopWidth="4px" borderTopColor="#FFD700" position={{ base: "static", lg: "sticky" }} top={{ base: 0, lg: "20px" }}>
            <Heading size="md" color="blue.700" mb={6} fontWeight="700" display="flex" alignItems="center" gap={2}>
              🛒 Order Summary
            </Heading>

            <Box
              maxH="300px"
              overflowY="auto"
              borderBottom="2px solid"
              borderBottomColor="gray.200"
              pb={4}
              mb={4}
            >
              {cart.length === 0 ? (
                <Box color="gray.500" textAlign="center" py={8} fontSize="sm">
                  Your cart is empty
                </Box>
              ) : (
                <Box display="flex" flexDirection="column" gap={3}>
                  {cart.map(item => (
                    <Box
                      key={item.product_id}
                      display="flex"
                      gap={2}
                      pb={3}
                      borderBottom="1px solid"
                      borderBottomColor="gray.100"
                    >
                      <Box flex={1}>
                        <Text fontWeight="600" fontSize="sm" color="gray.900" mb={1}>
                          {item.product_name}
                        </Text>
                        <Text fontSize="xs" color="gray.600">
                          ${item.price.toFixed(2)} each
                        </Text>
                      </Box>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.product_id, parseInt(e.target.value))}
                          width="50px"
                          size="sm"
                          bg="gray.50"
                          borderColor="blue.200"
                        />
                        <Box fontWeight="700" width="70px" textAlign="right" color="blue.600">
                          ${(item.price * item.quantity).toFixed(2)}
                        </Box>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>

            <Box display="flex" flexDirection="column" gap={3} mb={6} fontSize="sm">
              <Box display="flex" justifyContent="space-between" color="gray.700">
                <Text>Subtotal</Text>
                <Text fontWeight="600">${subtotal.toFixed(2)}</Text>
              </Box>
              <Box display="flex" justifyContent="space-between" color="gray.700">
                <Text>Tax (10%)</Text>
                <Text fontWeight="600">${tax.toFixed(2)}</Text>
              </Box>
              <Box display="flex" justifyContent="space-between" color="gray.700">
                <Text>Shipping</Text>
                <Text fontWeight="600">${shipping.toFixed(2)}</Text>
              </Box>
              {discount > 0 && (
                <Box display="flex" justifyContent="space-between" color="green.600">
                  <Text>Discount</Text>
                  <Text fontWeight="600">-${discount.toFixed(2)}</Text>
                </Box>
              )}
              
              <Box
                display="flex"
                justifyContent="space-between"
                pt={3}
                borderTopWidth="2px"
                borderTopColor="blue.200"
                fontSize="lg"
              >
                <Text fontWeight="800" color="blue.700">
                  Total
                </Text>
                <Text fontWeight="800" color="blue.600">
                  ${total.toFixed(2)}
                </Text>
              </Box>
            </Box>

            <Button
              width="100%"
              size="lg"
              bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
              color="white"
              fontWeight="700"
              disabled={cart.length === 0 || loading}
              opacity={cart.length === 0 ? 0.5 : 1}
              _hover={cart.length > 0 ? { boxShadow: "lg" } : {}}
              onClick={handleCheckout}
            >
              {loading ? '⏳ Processing...' : '💳 Proceed to Payment'}
            </Button>

            <Box
              mt={6}
              p={4}
              bg="blue.50"
              rounded="lg"
              borderLeftWidth="3px"
              borderLeftColor="blue.500"
              fontSize="xs"
              color="blue.800"
            >
              <Text fontWeight="600" mb={1}>ℹ️ Order Information</Text>
              <Text>Complete your shipping information to place the order. All fields marked with * are required.</Text>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
