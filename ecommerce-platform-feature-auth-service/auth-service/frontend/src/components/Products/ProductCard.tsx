import { Box, Button, Image, Text, Stack, Badge, HStack, Input, VStack } from "@chakra-ui/react"
import { useState } from "react"
import { MdAddShoppingCart, MdStar } from "react-icons/md"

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

interface ProductCardProps {
  product: Product
  onAddToCart: (product: Product) => void
}

const ProductCard = ({ product, onAddToCart }: ProductCardProps) => {
  const [quantity, setQuantity] = useState(1)

  return (
    <Box
      borderWidth="1px"
      borderRadius="lg"
      overflow="hidden"
      bg="white"
      boxShadow="sm"
      transition="all 0.3s"
      _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
      maxW="sm"
    >
      {/* Product Image */}
      <Box position="relative" height="200px" overflow="hidden" bg="gray.100">
        <Image
          src={product.image}
          alt={product.name}
          width="100%"
          height="100%"
          objectFit="cover"
        />
        <Badge
          position="absolute"
          top={2}
          right={2}
          colorScheme={product.inStock ? "green" : "red"}
          variant="solid"
        >
          {product.inStock ? "In Stock" : "Out of Stock"}
        </Badge>
      </Box>

      {/* Product Details */}
      <Box p={4}>
        <Stack gap={3}>
          {/* Category Badge */}
          <Badge width="fit-content" colorScheme="blue" variant="outline" fontSize="xs">
            {product.category}
          </Badge>

          {/* Name */}
          <Text fontWeight="bold" fontSize="md" lineClamp={2}>
            {product.name}
          </Text>

          {/* Description */}
          <Text fontSize="sm" color="gray.600" lineClamp={2}>
            {product.description}
          </Text>

          {/* Rating */}
          <HStack gap={1}>
            {[...Array(5)].map((_, i) => (
              <MdStar
                key={i}
                color={i < Math.floor(product.rating) ? "#F6AD55" : "#CBD5E0"}
                size={14}
              />
            ))}
            <Text fontSize="xs" color="gray.600">
              ({product.rating}/5)
            </Text>
          </HStack>

          {/* Price */}
          <Box py={2} borderTopWidth="1px" borderColor="gray.200">
            <Text fontSize="2xl" fontWeight="bold" color="teal.600">
              ${product.price.toFixed(2)}
            </Text>
          </Box>

          {/* Quantity and Add to Cart */}
          <VStack gap={2}>
            <HStack width="full" gap={2}>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={!product.inStock}
              >
                -
              </Button>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                max="10"
                textAlign="center"
                disabled={!product.inStock}
                size="sm"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => setQuantity(Math.min(10, quantity + 1))}
                disabled={!product.inStock}
              >
                +
              </Button>
            </HStack>

            <Button
              width="full"
              colorScheme="blue"
              size="md"
              disabled={!product.inStock}
              onClick={() => onAddToCart({ ...product })}
            >
              <MdAddShoppingCart /> Add to Cart
            </Button>
          </VStack>
        </Stack>
      </Box>
    </Box>
  )
}

export default ProductCard
