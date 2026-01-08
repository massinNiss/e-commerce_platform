import {
  Box,
  Container,
  Heading,
  HStack,
  Input,
  Link as ChakraLink,
  Text,
  VStack,
  Icon,
} from "@chakra-ui/react"
import {
  createFileRoute,
  Link as RouterLink,
  redirect,
} from "@tanstack/react-router"
import { type SubmitHandler, useForm } from "react-hook-form"
import { FiLock, FiMail, FiShoppingCart, FiAlertCircle } from "react-icons/fi"

import type { Body_login_login_access_token as AccessToken } from "@/client"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { InputGroup } from "@/components/ui/input-group"
import { PasswordInput } from "@/components/ui/password-input"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"
import Navbar from "@/components/Common/Navbar"
import { emailPattern, passwordRules } from "../utils"

export const Route = createFileRoute("/login")({
  component: Login,
  beforeLoad: async () => {
    if (isLoggedIn()) {
      throw redirect({
        to: "/",
      })
    }
  },
})

function Login() {
  const { loginMutation, error, resetError } = useAuth()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AccessToken>({
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      username: "",
      password: "",
    },
  })

  const onSubmit: SubmitHandler<AccessToken> = async (data) => {
    if (isSubmitting) return

    resetError()

    try {
      await loginMutation.mutateAsync(data)
    } catch {
      // error is handled by useAuth hook
    }
  }

  return (
    <Box bg="white" minH="100vh">
      <Navbar />
      
      <Container maxW="md" py={{ base: 8, md: 12 }}>
        <VStack gap={8} align="stretch">
          {/* Header */}
          <VStack gap={4} align="center" textAlign="center">
            <Box
              bg="linear-gradient(135deg, #0066cc 0%, #0052a3 100%)"
              p={3}
              borderRadius="lg"
              display="fit-content"
              mx="auto"
            >
              <FiShoppingCart size={32} color="white" />
            </Box>
            <VStack gap={2}>
              <Heading as="h1" size="lg" color="ui.darker">
                Welcome Back
              </Heading>
              <Text color="ui.dark" fontSize="sm">
                Sign in to your ShopHub account
              </Text>
            </VStack>
          </VStack>

          {/* Error Alert */}
          {error && (
            <Box
              bg="red.50"
              border="1px solid"
              borderColor="red.200"
              borderRadius="md"
              p={4}
              gap={2}
            >
              <HStack gap={3} mb={2}>
                <Icon as={FiAlertCircle} color="red.600" />
                <Text fontWeight="600" color="red.700">Login Failed</Text>
              </HStack>
              <Text fontSize="sm" color="red.600">{error}</Text>
            </Box>
          )}

          {/* Form */}
          <Box
            as="form"
            onSubmit={handleSubmit(onSubmit)}
            display="flex"
            flexDirection="column"
            gap={4}
          >
            {/* Email Field */}
            <Field
              invalid={!!errors.username}
              errorText={errors.username?.message}
            >
              <InputGroup w="100%" startElement={<FiMail />}>
                <Input
                  {...register("username", {
                    required: "Email is required",
                    pattern: emailPattern,
                  })}
                  placeholder="Email address"
                  type="email"
                  size="lg"
                  borderRadius="md"
                  _placeholder={{ color: "ui.border" }}
                />
              </InputGroup>
            </Field>

            {/* Password Field */}
            <Field
              invalid={!!errors.password}
              errorText={errors.password?.message}
            >
              <PasswordInput
                type="password"
                startElement={<FiLock />}
                {...register("password", passwordRules())}
                placeholder="Password"
                errors={errors}
                size="lg"
                borderRadius="md"
              />
            </Field>

            {/* Forgot Password Link */}
            <HStack justify="flex-end">
              <RouterLink to="/recover-password">
                <Text
                  color="ui.main"
                  fontSize="sm"
                  fontWeight="600"
                  _hover={{ textDecoration: "underline" }}
                  cursor="pointer"
                >
                  Forgot password?
                </Text>
              </RouterLink>
            </HStack>

            {/* Submit Button */}
            <Button
              variant="solid"
              type="submit"
              loading={isSubmitting}
              size="lg"
              w="100%"
              bg="ui.accent"
              color="#0066cc"
              _hover={{ bg: "#FFC107" }}
              fontWeight="600"
              mt={2}
            >
              {isSubmitting ? "Signing In..." : "Sign In"}
            </Button>
          </Box>

          {/* Divider */}
          <HStack gap={4}>
            <Box flex={1} h="1px" bg="ui.border" />
            <Text color="ui.dark" fontSize="sm" fontWeight="500">
              OR
            </Text>
            <Box flex={1} h="1px" bg="ui.border" />
          </HStack>

          {/* Sign Up Link */}
          <VStack gap={2} textAlign="center">
            <Text color="ui.dark">
              Don't have an account?{" "}
              <RouterLink to="/signup">
                <Text
                  as="span"
                  color="ui.main"
                  fontWeight="600"
                  _hover={{ textDecoration: "underline" }}
                  cursor="pointer"
                >
                  Create one
                </Text>
              </RouterLink>
            </Text>
            <Text color="ui.dark" fontSize="xs">
              By signing in, you agree to our{" "}
              <ChakraLink
                href="#"
                color="ui.main"
                fontWeight="500"
                _hover={{ textDecoration: "underline" }}
              >
                Terms of Service
              </ChakraLink>{" "}
              and{" "}
              <ChakraLink
                href="#"
                color="ui.main"
                fontWeight="500"
                _hover={{ textDecoration: "underline" }}
              >
                Privacy Policy
              </ChakraLink>
            </Text>
          </VStack>

          {/* Test Credentials Info */}
          <Box
            bg="ui.light"
            p={4}
            borderRadius="md"
            borderLeft="4px solid"
            borderLeftColor="ui.main"
          >
            <Text fontSize="xs" color="ui.dark" fontWeight="500" mb={2}>
              Demo Account
            </Text>
            <Text fontSize="xs" color="ui.dark">
              Email: <code>admin@example.com</code>
              <br />
              Password: <code>changethis</code>
            </Text>
          </Box>
        </VStack>
      </Container>
    </Box>
  )
}
