import { useState } from 'react'
import { Box, Button, Heading, Input, Badge, Text } from '@chakra-ui/react'

interface CartProduct {
  id: string
  name: string
  price: number
  quantity: number
  image: string
}

const DEMO_PRODUCTS = [
  {
    id: "prod-001",
    name: "MacBook Pro 14\"",
    price: 1999.99,
    category: "Laptops",
    description: "M3 Max, 36GB RAM, 512GB SSD",
    image: "💻",
  },
  {
    id: "prod-002",
    name: "Magic Mouse",
    price: 79.99,
    category: "Accessories",
    description: "Wireless, rechargeable",
    image: "🖱️",
  },
  {
    id: "prod-003",
    name: "USB-C Cable",
    price: 19.99,
    category: "Cables",
    description: "High-speed charging & data",
    image: "🔌",
  },
  {
    id: "prod-004",
    name: "Pro Display XDR",
    price: 4999.00,
    category: "Monitors",
    description: "6K Retina display, 1,000 nits",
    image: "🖥️",
  },
  {
    id: "prod-005",
    name: "Magic Keyboard",
    price: 299.99,
    category: "Keyboards",
    description: "Touch ID, rechargeable",
    image: "⌨️",
  },
  {
    id: "prod-006",
    name: "AirPods Pro",
    price: 249.00,
    category: "Audio",
    description: "Active noise cancellation",
    image: "🎧",
  },
  {
    id: "prod-007",
    name: "Apple Watch Ultra",
    price: 799.00,
    category: "Wearables",
    description: "Titanium, always-on display",
    image: "⌚",
  },
  {
    id: "prod-008",
    name: "iPad Pro 12.9\"",
    price: 1099.00,
    category: "Tablets",
    description: "M2 chip, 256GB storage",
    image: "📱",
  },
]

interface ProductsProps {
  cart: CartProduct[]
  setCart: (cart: CartProduct[]) => void
}

export default function Products({ cart, setCart }: ProductsProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const categories = ['All', ...Array.from(new Set(DEMO_PRODUCTS.map(p => p.category)))]

  const filteredProducts = DEMO_PRODUCTS.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || selectedCategory === 'All' || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const addToCart = (product: typeof DEMO_PRODUCTS[0]) => {
    const existingItem = cart.find(item => item.id === product.id)
    if (existingItem) {
      setCart(cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ))
    } else {
      setCart([...cart, {
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        image: product.image,
      }])
    }
  }

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.id !== productId))
  }

  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)

  return (
    <Box>
      {/* Page Header */}
      <Box mb={8}>
        <Heading size="xl" color="blue.700" mb={2} fontWeight="800">
          🏪 Premium Product Catalog
        </Heading>
        <Text color="gray.600">
          Browse our collection of premium products and add them to your order
        </Text>
      </Box>

      {/* Search and Filter Section */}
      <Box
        display="grid"
        gridTemplateColumns={{ base: "1fr", md: "2fr 1fr" }}
        gap={4}
        mb={8}
        bg="white"
        p={6}
        rounded="xl"
        boxShadow="sm"
        borderLeftWidth="4px"
        borderLeftColor="#FFD700"
      >
        <Box>
          <Text fontSize="sm" fontWeight="600" color="gray.700" mb={2}>
            Search Products
          </Text>
          <Input
            placeholder="Search by name or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            size="lg"
            bg="gray.50"
            borderColor="blue.200"
            _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #0066cc" }}
          />
        </Box>

        {/* Cart Summary Button */}
        <Box>
          <Text fontSize="sm" fontWeight="600" color="gray.700" mb={2}>
            Shopping Cart
          </Text>
          <Button
            width="100%"
            size="lg"
            bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
            color="white"
            fontWeight="700"
            disabled={cart.length === 0}
            opacity={cart.length === 0 ? 0.5 : 1}
            _hover={cart.length > 0 ? { boxShadow: "lg" } : {}}
          >
            🛒 {cart.length} items - ${totalPrice.toFixed(2)}
          </Button>
        </Box>
      </Box>

      {/* Category Filter */}
      <Box display="flex" gap={2} mb={8} flexWrap="wrap">
        {categories.map(category => (
          <Button
            key={category}
            size="sm"
            fontWeight="600"
            borderWidth="2px"
            borderColor={selectedCategory === category || (!selectedCategory && category === 'All') ? "blue.600" : "gray.300"}
            bg={selectedCategory === category || (!selectedCategory && category === 'All') ? "blue.50" : "white"}
            color={selectedCategory === category || (!selectedCategory && category === 'All') ? "blue.700" : "gray.700"}
            onClick={() => setSelectedCategory(category === 'All' ? null : category)}
            _hover={{
              borderColor: "blue.500",
              bg: "blue.50",
            }}
          >
            {category}
          </Button>
        ))}
      </Box>

      {/* Products Grid */}
      <Box display="grid" gridTemplateColumns={{ base: "1fr", md: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" }} gap={6} mb={8}>
        {filteredProducts.map(product => {
          const cartItem = cart.find(item => item.id === product.id)
          return (
            <Box
              key={product.id}
              bg="white"
              rounded="lg"
              overflow="hidden"
              boxShadow="md"
              transition="all 0.3s"
              _hover={{ boxShadow: "lg", transform: "translateY(-4px)" }}
              display="flex"
              flexDirection="column"
              borderTopWidth="4px"
              borderTopColor={cartItem ? "#FFD700" : "gray.200"}
            >
              {/* Product Icon Section */}
              <Box
                bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
                h="100px"
                display="flex"
                alignItems="center"
                justifyContent="center"
                fontSize="3xl"
                position="relative"
              >
                {product.image}
                {cartItem && (
                  <Badge
                    position="absolute"
                    top={2}
                    right={2}
                    bg="#FFD700"
                    color="#0066cc"
                    fontWeight="700"
                    fontSize="md"
                    px={3}
                    py={1}
                  >
                    x{cartItem.quantity}
                  </Badge>
                )}
              </Box>

              {/* Product Info */}
              <Box p={4} flex={1} display="flex" flexDirection="column">
                <Heading size="md" color="gray.900" mb={1} fontSize="16px" fontWeight="700">
                  {product.name}
                </Heading>
                <Badge colorScheme="blue" fontSize="xs" width="fit-content" mb={2}>
                  {product.category}
                </Badge>

                <Text color="gray.600" fontSize="sm" mb={3} flex={1}>
                  {product.description}
                </Text>

                <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
                  <Box fontSize="xl" fontWeight="800" color="blue.600">
                    ${product.price.toFixed(2)}
                  </Box>
                </Box>

                {/* Action Buttons */}
                <Box display="flex" gap={2}>
                  {cartItem ? (
                    <>
                      <Button
                        size="sm"
                        flex={1}
                        bg="blue.600"
                        color="white"
                        fontWeight="600"
                        onClick={() => addToCart(product)}
                        _hover={{ bg: "blue.700" }}
                      >
                        + Add
                      </Button>
                      <Button
                        size="sm"
                        flex={1}
                        variant="outline"
                        borderColor="red.500"
                        color="red.600"
                        fontWeight="600"
                        onClick={() => removeFromCart(product.id)}
                        _hover={{ bg: "red.50" }}
                      >
                        Remove
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      width="100%"
                      bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
                      color="white"
                      fontWeight="600"
                      onClick={() => addToCart(product)}
                      _hover={{ boxShadow: "md" }}
                    >
                      Add to Cart
                    </Button>
                  )}
                </Box>
              </Box>
            </Box>
          )
        })}
      </Box>

      {/* No Results */}
      {filteredProducts.length === 0 && (
        <Box
          textAlign="center"
          py={12}
          bg="white"
          rounded="lg"
          boxShadow="sm"
          color="gray.500"
        >
          <Heading size="md" mb={2} color="gray.600">
            No products found
          </Heading>
          <Text>Try adjusting your search or filter criteria</Text>
        </Box>
      )}
    </Box>
  )
}
