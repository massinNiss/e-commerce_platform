import {
  Box,
  Container,
  Grid,
  Heading,
  Icon,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react"
import { createFileRoute } from "@tanstack/react-router"
import {
  FiShoppingBag,
  FiTrendingUp,
  FiUsers,
  FiAward,
  FiPackage,
  FiHeart,
} from "react-icons/fi"

import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout/")({
  component: Dashboard,
})

interface StatCard {
  icon: any
  label: string
  value: string
  bgColor: string
  iconColor: string
}

function Dashboard() {
  const { user: currentUser } = useAuth()

  const stats: StatCard[] = [
    {
      icon: FiShoppingBag,
      label: "Total Orders",
      value: "0",
      bgColor: "bg.light",
      iconColor: "ui.main",
    },
    {
      icon: FiTrendingUp,
      label: "Spent This Month",
      value: "$0.00",
      bgColor: "bg.light",
      iconColor: "ui.success",
    },
    {
      icon: FiAward,
      label: "Loyalty Points",
      value: "0",
      bgColor: "bg.light",
      iconColor: "ui.accent",
    },
    {
      icon: FiHeart,
      label: "Wishlist Items",
      value: "0",
      bgColor: "bg.light",
      iconColor: "ui.warning",
    },
  ]

  return (
    <Box bg="ui.lighter" minH="100vh" py={12}>
      <Container maxW="7xl">
        <VStack gap={12} align="stretch">
          {/* Welcome Section */}
          <VStack gap={3} align="start">
            <Heading as="h1" size="xl" color="ui.darker">
              Welcome back, {currentUser?.full_name || currentUser?.email}! 👋
            </Heading>
            <Text color="ui.dark" fontSize="lg">
              Here's a summary of your shopping activity
            </Text>
          </VStack>

          {/* Stats Grid */}
          <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={6}>
            {stats.map((stat, index) => (
              <Box
                key={index}
                bg="white"
                p={6}
                borderRadius="lg"
                boxShadow="sm"
                _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                transition="all 0.3s ease"
              >
                <VStack gap={4} align="start">
                  <Box
                    bg="ui.light"
                    p={3}
                    borderRadius="lg"
                    w="fit-content"
                  >
                    <Icon
                      as={stat.icon}
                      w={6}
                      h={6}
                      color={stat.iconColor}
                    />
                  </Box>
                  <VStack gap={1} align="start" w="100%">
                    <Text color="ui.dark" fontSize="sm" fontWeight="500">
                      {stat.label}
                    </Text>
                    <Heading as="h3" size="lg" color="ui.darker">
                      {stat.value}
                    </Heading>
                  </VStack>
                </VStack>
              </Box>
            ))}
          </SimpleGrid>

          {/* Recent Activity */}
          <Box
            bg="white"
            p={8}
            borderRadius="lg"
            boxShadow="sm"
          >
            <VStack gap={6} align="stretch">
              <Heading as="h2" size="md" color="ui.darker">
                Recent Orders
              </Heading>
              <Box
                textAlign="center"
                py={12}
                borderStyle="dashed"
                borderWidth={2}
                borderColor="ui.border"
                borderRadius="lg"
              >
                <Icon
                  as={FiPackage}
                  w={12}
                  h={12}
                  color="ui.border"
                  mb={4}
                  mx="auto"
                  display="block"
                />
                <Text color="ui.dark" fontWeight="500">
                  No orders yet
                </Text>
                <Text color="ui.border" fontSize="sm">
                  Start shopping to see your orders here
                </Text>
              </Box>
            </VStack>
          </Box>

          {/* Quick Actions */}
          <Grid
            templateColumns={{ base: "1fr", md: "repeat(2, 1fr)" }}
            gap={6}
          >
            <Box
              bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
              color="white"
              p={8}
              borderRadius="lg"
              cursor="pointer"
              _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
              transition="all 0.3s ease"
            >
              <VStack gap={2} align="start">
                <Icon as={FiShoppingBag} w={8} h={8} />
                <Heading as="h3" size="md">
                  Start Shopping
                </Heading>
                <Text opacity="0.9" fontSize="sm">
                  Browse our collection of products
                </Text>
              </VStack>
            </Box>

            <Box
              bg="linear-gradient(135deg, #FFD700 0%, #FFC107 100%)"
              color="#0066cc"
              p={8}
              borderRadius="lg"
              cursor="pointer"
              _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
              transition="all 0.3s ease"
            >
              <VStack gap={2} align="start">
                <Icon as={FiUsers} w={8} h={8} />
                <Heading as="h3" size="md">
                  Account Settings
                </Heading>
                <Text opacity="0.9" fontSize="sm">
                  Manage your profile and preferences
                </Text>
              </VStack>
            </Box>
          </Grid>

          {/* Account Status */}
          <Box
            bg="white"
            p={8}
            borderRadius="lg"
            boxShadow="sm"
            borderLeft="4px solid"
            borderLeftColor="ui.main"
          >
            <VStack gap={4} align="start">
              <Heading as="h2" size="md" color="ui.darker">
                Account Status
              </Heading>
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={6} w="100%">
                <VStack align="start" gap={1}>
                  <Text color="ui.dark" fontSize="sm" fontWeight="500">
                    Account Status
                  </Text>
                  <Text color="ui.success" fontWeight="600">
                    Active
                  </Text>
                </VStack>
                <VStack align="start" gap={1}>
                  <Text color="ui.dark" fontSize="sm" fontWeight="500">
                    Email Verified
                  </Text>
                  <Text color="ui.warning" fontWeight="600">
                    Pending Verification
                  </Text>
                </VStack>
                <VStack align="start" gap={1}>
                  <Text color="ui.dark" fontSize="sm" fontWeight="500">
                    Failed Login Attempts
                  </Text>
                  <Text color="ui.darker" fontWeight="600">
                    0
                  </Text>
                </VStack>
                <VStack align="start" gap={1}>
                  <Text color="ui.dark" fontSize="sm" fontWeight="500">
                    Account Locked
                  </Text>
                  <Text color="ui.success" fontWeight="600">
                    No
                  </Text>
                </VStack>
              </SimpleGrid>
            </VStack>
          </Box>
        </VStack>
      </Container>
    </Box>
  )
}
