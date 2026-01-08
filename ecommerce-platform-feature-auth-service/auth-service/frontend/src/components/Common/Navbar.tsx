import {
  Box,
  Button,
  Flex,
  HStack,
  Text,
  useDisclosure,
  VStack,
  Icon,
} from "@chakra-ui/react"
import { Link as RouterLink, useNavigate } from "@tanstack/react-router"
import { FiMenu, FiX, FiShoppingCart, FiLogOut } from "react-icons/fi"
import { useEffect, useState } from "react"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"

export default function Navbar() {
  const navigate = useNavigate()
  const { open: isOpen, onOpen, onClose } = useDisclosure()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const { logout } = useAuth()

  useEffect(() => {
    setIsAuthenticated(isLoggedIn())
  }, [])

  const handleLogout = async () => {
    await logout()
    setIsAuthenticated(false)
    navigate({ to: "/" })
  }

  return (
    <Box
      bg="white"
      boxShadow="0 2px 8px rgba(0,0,0,0.1)"
      position="sticky"
      top={0}
      zIndex={100}
      borderBottom="1px solid"
      borderColor="ui.border"
    >
      <Flex
        maxW="7xl"
        mx="auto"
        px={{ base: 4, md: 6 }}
        py={4}
        justify="space-between"
        align="center"
      >
        {/* Logo */}
        <RouterLink to="/">
          <HStack gap={2} cursor="pointer">
            <Box bg="ui.main" p={2} borderRadius="lg">
              <FiShoppingCart size={24} color="white" />
            </Box>
            <Text fontWeight="bold" fontSize="lg" color="ui.darker">
              ShopHub
            </Text>
          </HStack>
        </RouterLink>

        {/* Desktop Navigation */}
        <HStack
          gap={8}
          display={{ base: "none", md: "flex" }}
          align="center"
          flex={1}
          justify="center"
        >
          <RouterLink to="/welcome">
            <Text
              _hover={{ color: "ui.main", cursor: "pointer" }}
              fontWeight="500"
              color="ui.dark"
              transition="color 0.2s"
            >
              Home
            </Text>
          </RouterLink>
          <Text
            _hover={{ color: "ui.main", cursor: "pointer" }}
            fontWeight="500"
            color="ui.dark"
            transition="color 0.2s"
            as="a"
            onClick={(e: any) => { e.preventDefault(); window.location.hash = "#features" }}
          >
            Features
          </Text>
          <Text
            _hover={{ color: "ui.main", cursor: "pointer" }}
            fontWeight="500"
            color="ui.dark"
            transition="color 0.2s"
            as="a"
            onClick={(e: any) => { e.preventDefault(); window.location.hash = "#about" }}
          >
            About
          </Text>
        </HStack>

        {/* Auth Buttons */}
        <HStack gap={3} display={{ base: "none", md: "flex" }}>
          {!isAuthenticated ? (
            <>
              <RouterLink to="/login">
                <Button
                  variant="ghost"
                  color="ui.main"
                  _hover={{ bg: "ui.light" }}
                  fontWeight="600"
                >
                  Sign In
                </Button>
              </RouterLink>
              <RouterLink to="/signup">
                <Button
                  bg="ui.accent"
                  color="white"
                  _hover={{ bg: "#FFC107", color: "#0066cc" }}
                  fontWeight="600"
                >
                  Get Started
                </Button>
              </RouterLink>
            </>
          ) : (
            <>
              <RouterLink to="/">
                <Button
                  variant="ghost"
                  color="ui.main"
                  fontWeight="600"
                >
                  Home
                </Button>
              </RouterLink>
              <Button
                onClick={handleLogout}
                variant="outline"
                colorScheme="red"
                fontWeight="600"
              >
                <HStack gap={2}>
                  <Icon as={FiLogOut} />
                  <Text>Logout</Text>
                </HStack>
              </Button>
            </>
          )}
        </HStack>

        {/* Mobile Menu Button */}
        <Button
          display={{ base: "flex", md: "none" }}
          onClick={isOpen ? onClose : onOpen}
          variant="ghost"
          size="lg"
        >
          {isOpen ? <FiX size={24} /> : <FiMenu size={24} />}
        </Button>
      </Flex>

      {/* Mobile Menu */}
      {isOpen && (
        <Box
          pb={4}
          px={4}
          display={{ base: "block", md: "none" }}
          borderTop="1px solid"
          borderColor="ui.border"
        >
          <VStack gap={2} mb={4} align="start">
            <RouterLink to="/welcome" onClick={onClose}>
              <Text py={2} _hover={{ color: "ui.main" }} cursor="pointer">
                Home
              </Text>
            </RouterLink>
            <Text
              py={2}
              _hover={{ color: "ui.main", cursor: "pointer" }}
              onClick={(e: any) => {
                e.preventDefault()
                window.location.hash = "#features"
                onClose()
              }}
              as="a"
            >
              Features
            </Text>
            <Text
              py={2}
              _hover={{ color: "ui.main", cursor: "pointer" }}
              onClick={(e: any) => {
                e.preventDefault()
                window.location.hash = "#about"
                onClose()
              }}
              as="a"
            >
              About
            </Text>
          </VStack>
          <VStack gap={2}>
            {!isAuthenticated ? (
              <>
                <RouterLink to="/login" style={{ width: "100%" }}>
                  <Button variant="outline" w="100%" onClick={onClose}>
                    Sign In
                  </Button>
                </RouterLink>
                <RouterLink to="/signup" style={{ width: "100%" }}>
                  <Button
                    bg="ui.accent"
                    color="white"
                    w="100%"
                    onClick={onClose}
                  >
                    Get Started
                  </Button>
                </RouterLink>
              </>
            ) : (
              <>
                <RouterLink to="/" style={{ width: "100%" }}>
                  <Button variant="outline" w="100%" onClick={onClose}>
                    Home
                  </Button>
                </RouterLink>
                <Button
                  onClick={() => {
                    handleLogout()
                    onClose()
                  }}
                  bg="ui.accent"
                  color="white"
                  w="100%"
                >
                  Logout
                </Button>
              </>
            )}
          </VStack>
        </Box>
      )}
    </Box>
  )
}
