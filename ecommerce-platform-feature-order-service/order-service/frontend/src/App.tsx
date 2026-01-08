import { Box, Container, Button, Heading, Text } from "@chakra-ui/react"
import { useState, ReactElement, useEffect } from "react"
import Products from "./pages/Products.tsx"
import OrderForm from "./pages/OrderForm.tsx"
import OrderList from "./pages/OrderList.tsx"
import { authService, MockUser } from "./services/authService"

interface CartProduct {
  id: string
  name: string
  price: number
  quantity: number
  image: string
}

export default function App(): ReactElement {
  const [currentPage, setCurrentPage] = useState<"products" | "orders" | "new-order">("products")
  const [cart, setCart] = useState<CartProduct[]>([])
  const [currentUser, setCurrentUser] = useState<MockUser | null>(null)
  const mockUsers = authService.getMockUsers()

  useEffect(() => {
    authService.initialize()
    setCurrentUser(authService.getCurrentUser())
  }, [])

  const handleUserChange = (userId: string) => {
    authService.login(userId)
    setCurrentUser(authService.getCurrentUser())
    setCart([])
  }

  return (
    <Box minHeight="100vh" display="flex" flexDirection="column" bg="gray.50">
      {/* Header */}
      <Box
        background="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
        color="white"
        paddingX={4}
        paddingY={6}
        boxShadow="lg"
        borderBottomWidth="4px"
        borderBottomColor="#FFD700"
      >
        <Container maxW="1200px">
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
            <Box>
              <Heading size="lg" fontSize="28px" fontWeight="800" letterSpacing="-0.5px">
                🛒 Order Service
              </Heading>
              <Text fontSize="sm" color="blue.100" mt={1}>
                Professional Order Management System
              </Text>
            </Box>
            <Box display="flex" alignItems="center" gap={3} fontSize="24px">
              {cart.length > 0 && (
                <Box
                  bg="#FFD700"
                  color="#0066cc"
                  px={3}
                  py={2}
                  rounded="full"
                  fontWeight="bold"
                  fontSize="sm"
                >
                  {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                </Box>
              )}
            </Box>
          </Box>
          
          {/* User Selector */}
          <Box display="flex" gap={3} alignItems="center">
            <Text fontSize="sm" fontWeight="600">👤 Current User:</Text>
            <select
              value={currentUser?.id || ""}
              onChange={(e) => handleUserChange(e.target.value)}
              style={{
                backgroundColor: "white",
                color: "#0066cc",
                fontWeight: "600",
                maxWidth: "250px",
                padding: "8px 12px",
                borderRadius: "6px",
                fontSize: "14px",
                cursor: "pointer",
                border: "1px solid #ccc",
              }}
            >
              {mockUsers.map(user => (
                <option key={user.id} value={user.id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </Box>
        </Container>
      </Box>

      {/* Navigation */}
      <Box bg="white" borderBottomWidth="2px" borderBottomColor="gray.200">
        <Container maxW="1200px">
          <Box display="flex" gap={2} py={4}>
            <Button
              colorScheme={currentPage === "products" ? "blue" : undefined}
              variant={currentPage === "products" ? "solid" : "ghost"}
              onClick={() => setCurrentPage("products")}
              size="md"
              fontWeight="600"
              _active={{ bg: "blue.600" }}
            >
              🛍️ Shop Products
            </Button>
            <Button
              colorScheme={currentPage === "new-order" ? "blue" : undefined}
              variant={currentPage === "new-order" ? "solid" : "ghost"}
              onClick={() => setCurrentPage("new-order")}
              size="md"
              fontWeight="600"
              disabled={cart.length === 0}
              _active={{ bg: "blue.600" }}
            >
              ➕ Checkout {cart.length > 0 && `(${cart.length})`}
            </Button>
            <Button
              colorScheme={currentPage === "orders" ? "blue" : undefined}
              variant={currentPage === "orders" ? "solid" : "ghost"}
              onClick={() => setCurrentPage("orders")}
              size="md"
              fontWeight="600"
              _active={{ bg: "blue.600" }}
            >
              📋 My Orders
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Main Content */}
      <Box flex={1} py={8}>
        <Container maxW="1200px">
          {currentPage === "products" && <Products cart={cart} setCart={setCart} />}
          {currentPage === "new-order" && (
            <OrderForm 
              onOrderCreated={() => {
                setCart([])
                setCurrentPage("orders")
              }} 
              cart={cart}
              setCart={setCart}
              currentUser={currentUser}
            />
          )}
          {currentPage === "orders" && <OrderList currentUser={currentUser} />}
        </Container>
      </Box>

      {/* Footer */}
      <Box
        bg="white"
        borderTopWidth="2px"
        borderTopColor="gray.200"
        py={6}
        mt={12}
      >
        <Container maxW="1200px">
          <Box
            display="grid"
            gridTemplateColumns={{ base: "1fr", md: "repeat(3, 1fr)" }}
            gap={8}
            mb={6}
          >
            <Box>
              <Heading size="sm" color="blue.600" mb={3} fontWeight="700">
                📦 About
              </Heading>
              <Text color="gray.600" fontSize="sm">
                Professional order management for your business needs
              </Text>
            </Box>
            <Box>
              <Heading size="sm" color="blue.600" mb={3} fontWeight="700">
                🔗 Services
              </Heading>
              <Text color="gray.600" fontSize="sm">
                Product browsing, cart management, secure checkout
              </Text>
            </Box>
            <Box>
              <Heading size="sm" color="blue.600" mb={3} fontWeight="700">
                💼 Support
              </Heading>
              <Text color="gray.600" fontSize="sm">
                Microservice architecture for scalability
              </Text>
            </Box>
          </Box>
          <Box
            borderTopWidth="1px"
            borderTopColor="gray.200"
            pt={4}
            textAlign="center"
            color="gray.500"
            fontSize="xs"
          >
            © 2025 Order Service. All rights reserved. | Microservice Architecture
          </Box>
        </Container>
      </Box>
    </Box>
  )
}
