import {
  Box,
  Container,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  Text,
  VStack,
} from "@chakra-ui/react"
import { useNavigate, createFileRoute } from "@tanstack/react-router"
import {
  FiArrowRight,
  FiShield,
  FiTrendingUp,
  FiUsers,
  FiZap,
} from "react-icons/fi"
import Navbar from "@/components/Common/Navbar"

export const Route = createFileRoute("/welcome")({
  component: Welcome,
})

function Welcome() {
  const navigate = useNavigate()

  return (
    <Box bg="white" minH="100vh">
      <Navbar />

      {/* Hero Section */}
      <Box bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)" color="white" py={{ base: 12, md: 20 }}>
        <Container maxW="5xl">
          <VStack gap={8} align="start">
            <VStack gap={4} align="start">
              <Heading
                as="h1"
                size="2xl"
                fontWeight="800"
                maxW="600px"
              >
                Welcome to ShopHub
              </Heading>
              <Text fontSize="xl" fontWeight="300" maxW="600px" opacity="0.95">
                Your intelligent e-commerce platform. Discover, shop, and experience
                the future of online retail with advanced security and seamless shopping.
              </Text>
            </VStack>

            <HStack gap={4}>
              <Box
                onClick={() => navigate({ to: "/signup" })}
                px={6}
                py={2.5}
                bg="ui.accent"
                color="#0066cc"
                borderRadius="md"
                fontWeight="600"
                fontSize="lg"
                _hover={{ bg: "#FFC107", textDecoration: "none" }}
                cursor="pointer"
                display="flex"
                alignItems="center"
                gap={2}
              >
                Get Started Free
                <FiArrowRight />
              </Box>
              <Box
                onClick={() => navigate({ to: "/login" })}
                px={6}
                py={2.5}
                border="2px solid white"
                borderRadius="md"
                fontWeight="600"
                fontSize="lg"
                color="white"
                _hover={{ bg: "rgba(255,255,255,0.1)", textDecoration: "none" }}
                cursor="pointer"
              >
                Sign In
              </Box>
            </HStack>

            <Text fontSize="sm" opacity="0.8">
              ✓ Free account • No credit card required • Join thousands of shoppers
            </Text>
          </VStack>
        </Container>
      </Box>

      {/* Features Section */}
      <Box py={{ base: 12, md: 16 }} bg="ui.lighter" id="features">
        <Container maxW="5xl">
          <VStack gap={12}>
            <VStack gap={2} textAlign="center">
              <Heading as="h2" size="xl" color="ui.darker">
                Why Choose ShopHub?
              </Heading>
              <Text fontSize="lg" color="ui.dark">
                Experience the next generation of e-commerce
              </Text>
            </VStack>

            <Grid
              templateColumns={{ base: "1fr", md: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }}
              gap={8}
              w="100%"
            >
              {/* Feature 1 */}
              <Box
                bg="white"
                p={8}
                borderRadius="lg"
                boxShadow="sm"
                _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                transition="all 0.3s ease"
              >
                <Flex gap={4} direction="column">
                  <Box
                    bg="ui.light"
                    p={3}
                    borderRadius="md"
                    w="fit-content"
                  >
                    <Icon as={FiZap} w={6} h={6} color="ui.main" />
                  </Box>
                  <Heading as="h3" size="md" color="ui.darker">
                    Lightning Fast
                  </Heading>
                  <Text color="ui.dark" fontSize="sm">
                    Experience blazing-fast browsing and checkout with our optimized platform.
                  </Text>
                </Flex>
              </Box>

              {/* Feature 2 */}
              <Box
                bg="white"
                p={8}
                borderRadius="lg"
                boxShadow="sm"
                _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                transition="all 0.3s ease"
              >
                <Flex gap={4} direction="column">
                  <Box
                    bg="ui.light"
                    p={3}
                    borderRadius="md"
                    w="fit-content"
                  >
                    <Icon as={FiShield} w={6} h={6} color="ui.main" />
                  </Box>
                  <Heading as="h3" size="md" color="ui.darker">
                    Secure & Safe
                  </Heading>
                  <Text color="ui.dark" fontSize="sm">
                    Your data is protected with enterprise-grade security and privacy measures.
                  </Text>
                </Flex>
              </Box>

              {/* Feature 3 */}
              <Box
                bg="white"
                p={8}
                borderRadius="lg"
                boxShadow="sm"
                _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                transition="all 0.3s ease"
              >
                <Flex gap={4} direction="column">
                  <Box
                    bg="ui.light"
                    p={3}
                    borderRadius="md"
                    w="fit-content"
                  >
                    <Icon as={FiUsers} w={6} h={6} color="ui.main" />
                  </Box>
                  <Heading as="h3" size="md" color="ui.darker">
                    Community Driven
                  </Heading>
                  <Text color="ui.dark" fontSize="sm">
                    Join thousands of shoppers and sellers in our growing marketplace.
                  </Text>
                </Flex>
              </Box>

              {/* Feature 4 */}
              <Box
                bg="white"
                p={8}
                borderRadius="lg"
                boxShadow="sm"
                _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                transition="all 0.3s ease"
              >
                <Flex gap={4} direction="column">
                  <Box
                    bg="ui.light"
                    p={3}
                    borderRadius="md"
                    w="fit-content"
                  >
                    <Icon as={FiTrendingUp} w={6} h={6} color="ui.main" />
                  </Box>
                  <Heading as="h3" size="md" color="ui.darker">
                    Smart Analytics
                  </Heading>
                  <Text color="ui.dark" fontSize="sm">
                    Get insights into your shopping habits and personalized recommendations.
                  </Text>
                </Flex>
              </Box>

              {/* Feature 5 */}
              <Box
                bg="white"
                p={8}
                borderRadius="lg"
                boxShadow="sm"
                _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                transition="all 0.3s ease"
              >
                <Flex gap={4} direction="column">
                  <Box
                    bg="ui.light"
                    p={3}
                    borderRadius="md"
                    w="fit-content"
                  >
                    <Icon as={FiUsers} w={6} h={6} color="ui.main" />
                  </Box>
                  <Heading as="h3" size="md" color="ui.darker">
                    24/7 Support
                  </Heading>
                  <Text color="ui.dark" fontSize="sm">
                    Our dedicated support team is always ready to help you succeed.
                  </Text>
                </Flex>
              </Box>

              {/* Feature 6 */}
              <Box
                bg="white"
                p={8}
                borderRadius="lg"
                boxShadow="sm"
                _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                transition="all 0.3s ease"
              >
                <Flex gap={4} direction="column">
                  <Box
                    bg="ui.light"
                    p={3}
                    borderRadius="md"
                    w="fit-content"
                  >
                    <Icon as={FiArrowRight} w={6} h={6} color="ui.main" />
                  </Box>
                  <Heading as="h3" size="md" color="ui.darker">
                    Easy Integration
                  </Heading>
                  <Text color="ui.dark" fontSize="sm">
                    Seamlessly integrate with your favorite tools and services.
                  </Text>
                </Flex>
              </Box>
            </Grid>
          </VStack>
        </Container>
      </Box>

      {/* Stats Section */}
      <Box bg="white" py={{ base: 12, md: 16 }}>
        <Container maxW="5xl">
          <Grid
            templateColumns={{ base: "1fr", md: "repeat(3, 1fr)" }}
            gap={8}
            textAlign="center"
          >
            <VStack>
              <Heading as="h3" size="lg" color="ui.main">
                50K+
              </Heading>
              <Text color="ui.dark" fontWeight="500">
                Active Users
              </Text>
            </VStack>
            <VStack>
              <Heading as="h3" size="lg" color="ui.main">
                100K+
              </Heading>
              <Text color="ui.dark" fontWeight="500">
                Products Available
              </Text>
            </VStack>
            <VStack>
              <Heading as="h3" size="lg" color="ui.main">
                99.9%
              </Heading>
              <Text color="ui.dark" fontWeight="500">
                Uptime Guarantee
              </Text>
            </VStack>
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box
        bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
        color="white"
        py={{ base: 12, md: 16 }}
      >
        <Container maxW="2xl">
          <VStack gap={6} textAlign="center">
            <Heading as="h2" size="xl" fontWeight="800">
              Ready to Start Shopping?
            </Heading>
            <Text fontSize="lg" opacity="0.95">
              Join ShopHub today and get access to thousands of products
              with exclusive deals and security features.
            </Text>
            <HStack gap={4} justify="center" flexWrap="wrap">
              <Box
                onClick={() => navigate({ to: "/signup" })}
                px={6}
                py={2.5}
                bg="ui.accent"
                color="#0066cc"
                borderRadius="md"
                fontWeight="600"
                fontSize="lg"
                _hover={{ bg: "#FFC107", textDecoration: "none" }}
                cursor="pointer"
              >
                Create Free Account
              </Box>
              <Box
                onClick={() => navigate({ to: "/login" })}
                px={6}
                py={2.5}
                border="2px solid white"
                borderRadius="md"
                fontWeight="600"
                fontSize="lg"
                color="white"
                _hover={{ bg: "rgba(255,255,255,0.1)", textDecoration: "none" }}
                cursor="pointer"
              >
                Already a Member?
              </Box>
            </HStack>
          </VStack>
        </Container>
      </Box>

      {/* Footer */}
      <Box bg="ui.darker" color="white" py={8}>
        <Container maxW="5xl">
          <Flex
            justify="space-between"
            align="center"
            gap={4}
            flexDirection={{ base: "column", md: "row" }}
          >
            <Text fontWeight="600">© 2024 ShopHub. All rights reserved.</Text>
            <HStack gap={6}>
              <Box as="button" onClick={() => {}} cursor="pointer" _hover={{ textDecoration: "underline" }}>
                Privacy
              </Box>
              <Box as="button" onClick={() => {}} cursor="pointer" _hover={{ textDecoration: "underline" }}>
                Terms
              </Box>
              <Box as="button" onClick={() => {}} cursor="pointer" _hover={{ textDecoration: "underline" }}>
                Contact
              </Box>
            </HStack>
          </Flex>
        </Container>
      </Box>
    </Box>
  )
}
