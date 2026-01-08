import {
  Box,
  Container,
  Heading,
  Input,
  Button,
  VStack,
  HStack,
  Stack,
  SimpleGrid,
  Badge,
  Text,
} from "@chakra-ui/react"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { MdSearch, MdShoppingCart } from "react-icons/md"
import ProductCard from "@/components/Products/ProductCard"

export const Route = createFileRoute("/_layout/products")({
  component: Products,
})

interface Product {
  id: string
  name: string
  description: string
  price: number
  image: string
  rating: number
  category: string
  inStock: boolean
}

// Mock products data
const MOCK_PRODUCTS: Product[] = [
  {
    id: "1",
    name: "Wireless Headphones",
    description: "Premium noise-cancelling wireless headphones",
    price: 199.99,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop",
    rating: 4.5,
    category: "Electronics",
    inStock: true,
  },
  {
    id: "2",
    name: "Smart Watch",
    description: "Advanced fitness tracking and notifications",
    price: 299.99,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop",
    rating: 4.8,
    category: "Electronics",
    inStock: true,
  },
  {
    id: "3",
    name: "USB-C Cable",
    description: "Fast charging USB-C cable 2M",
    price: 19.99,
    image: "https://images.unsplash.com/photo-1625948515291-69613efd103f?w=400&h=400&fit=crop",
    rating: 4.2,
    category: "Accessories",
    inStock: true,
  },
  {
    id: "4",
    name: "Phone Case",
    description: "Durable protective phone case",
    price: 29.99,
    image: "https://images.unsplash.com/photo-1592286927505-1def25e6accelerated?w=400&h=400&fit=crop",
    rating: 4.6,
    category: "Accessories",
    inStock: false,
  },
  {
    id: "5",
    name: "Portable Charger",
    description: "20000mAh power bank with fast charging",
    price: 49.99,
    image: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400&h=400&fit=crop",
    rating: 4.7,
    category: "Electronics",
    inStock: true,
  },
  {
    id: "6",
    name: "Screen Protector",
    description: "Tempered glass screen protector",
    price: 9.99,
    image: "https://images.unsplash.com/photo-1599850435164-33ba30b52ab3?w=400&h=400&fit=crop",
    rating: 4.3,
    category: "Accessories",
    inStock: true,
  },
  {
    id: "7",
    name: "Bluetooth Speaker",
    description: "360-degree surround sound speaker",
    price: 79.99,
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop",
    rating: 4.5,
    category: "Audio",
    inStock: true,
  },
  {
    id: "8",
    name: "Laptop Stand",
    description: "Adjustable aluminum laptop stand",
    price: 39.99,
    image: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop",
    rating: 4.4,
    category: "Accessories",
    inStock: true,
  },
]

function Products() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [priceRange, setPriceRange] = useState("All")
  const [cartCount, setCartCount] = useState(0)

  const categories = ["All", "Electronics", "Accessories", "Audio"]
  const priceRanges = ["All", "Under $50", "$50-$150", "$150-$300", "Over $300"]

  const filteredProducts = MOCK_PRODUCTS.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.description.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = selectedCategory === "All" || product.category === selectedCategory

    const matchesPrice =
      priceRange === "All" ||
      (priceRange === "Under $50" && product.price < 50) ||
      (priceRange === "$50-$150" && product.price >= 50 && product.price < 150) ||
      (priceRange === "$150-$300" && product.price >= 150 && product.price < 300) ||
      (priceRange === "Over $300" && product.price >= 300)

    return matchesSearch && matchesCategory && matchesPrice
  })

  const handleAddToCart = () => {
    setCartCount(cartCount + 1)
  }

  return (
    <Container maxW="100%" py={8}>
      {/* Header */}
      <VStack align="stretch" gap={6}>
        {/* Title and Cart */}
        <HStack justify="space-between" align="center">
          <VStack align="start" gap={1}>
            <Heading size="lg">Products Catalog</Heading>
            <Text color="gray.600" fontSize="sm">
              Discover our amazing collection of premium products
            </Text>
          </VStack>
          <Button
            colorScheme="blue"
            variant="solid"
            position="relative"
          >
            <MdShoppingCart /> Cart
            {cartCount > 0 && (
              <Badge
                position="absolute"
                top="-2"
                right="-2"
                colorScheme="red"
                borderRadius="full"
              >
                {cartCount}
              </Badge>
            )}
          </Button>
        </HStack>

        {/* Search and Filters */}
        <Stack direction={{ base: "column", md: "row" }} gap={4}>
          {/* Search Bar */}
          <Box flex={1} position="relative">
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              pl={10}
              borderRadius="md"
              size="md"
            />
            <MdSearch
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#718096",
                pointerEvents: "none",
              }}
            />
          </Box>

          {/* Category Filter */}
          <Box position="relative" maxW="150px">
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "6px",
                borderWidth: "1px",
                fontSize: "14px",
                width: "100%",
                cursor: "pointer"
              }}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </Box>

          {/* Price Filter */}
          <Box position="relative" maxW="150px">
            <select 
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "6px",
                borderWidth: "1px",
                fontSize: "14px",
                width: "100%",
                cursor: "pointer"
              }}
            >
              {priceRanges.map((range) => (
                <option key={range} value={range}>
                  {range}
                </option>
              ))}
            </select>
          </Box>

          {/* Reset Filters */}
          {(searchTerm || selectedCategory !== "All" || priceRange !== "All") && (
            <Button
              variant="outline"
              colorScheme="gray"
              onClick={() => {
                setSearchTerm("")
                setSelectedCategory("All")
                setPriceRange("All")
              }}
            >
              Reset
            </Button>
          )}
        </Stack>

        {/* Results Count */}
        <HStack justify="space-between">
          <Text color="gray.600" fontSize="sm">
            Showing {filteredProducts.length} of {MOCK_PRODUCTS.length} products
          </Text>
        </HStack>

        {/* Products Grid */}
        {filteredProducts.length > 0 ? (
          <SimpleGrid
            columns={{ base: 1, sm: 2, md: 3, lg: 4 }}
            gap={6}
            width="100%"
          >
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
              />
            ))}
          </SimpleGrid>
        ) : (
          <Box
            width="100%"
            py={20}
            textAlign="center"
            borderWidth="2px"
            borderStyle="dashed"
            borderColor="gray.200"
            borderRadius="lg"
          >
            <Text color="gray.500" fontSize="lg" fontWeight="medium">
              No products found matching your criteria
            </Text>
            <Button
              mt={4}
              variant="outline"
              onClick={() => {
                setSearchTerm("")
                setSelectedCategory("All")
                setPriceRange("All")
              }}
            >
              Clear Filters
            </Button>
          </Box>
        )}
      </VStack>
    </Container>
  )
}
