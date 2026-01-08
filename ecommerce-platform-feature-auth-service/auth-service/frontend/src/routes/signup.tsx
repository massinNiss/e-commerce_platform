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
import { FiLock, FiUser, FiMail, FiShoppingCart, FiAlertCircle, FiCheck } from "react-icons/fi"

import type { UserRegister } from "@/client"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { InputGroup } from "@/components/ui/input-group"
import { PasswordInput } from "@/components/ui/password-input"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"
import { confirmPasswordRules, emailPattern, passwordRules } from "@/utils"
import Navbar from "@/components/Common/Navbar"

export const Route = createFileRoute("/signup")({
  component: SignUp,
  beforeLoad: async () => {
    if (isLoggedIn()) {
      throw redirect({
        to: "/",
      })
    }
  },
})

interface UserRegisterForm extends UserRegister {
  confirm_password: string
}

function SignUp() {
  const { signUpMutation } = useAuth()
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<UserRegisterForm>({
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      email: "",
      full_name: "",
      password: "",
      confirm_password: "",
    },
  })

  const onSubmit: SubmitHandler<UserRegisterForm> = (data) => {
    signUpMutation.mutate(data)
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
                Create Account
              </Heading>
              <Text color="ui.dark" fontSize="sm">
                Join ShopHub and start shopping today
              </Text>
            </VStack>
          </VStack>

          {/* Error Alert */}
          {signUpMutation.error && (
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
                <Text fontWeight="600" color="red.700">Registration Failed</Text>
              </HStack>
              <Text fontSize="sm" color="red.600">{signUpMutation.error.message}</Text>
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
            {/* Full Name Field */}
            <Field
              invalid={!!errors.full_name}
              errorText={errors.full_name?.message}
            >
              <InputGroup w="100%" startElement={<FiUser />}>
                <Input
                  minLength={3}
                  {...register("full_name", {
                    required: "Full name is required",
                  })}
                  placeholder="Full name"
                  type="text"
                  size="lg"
                  borderRadius="md"
                  _placeholder={{ color: "ui.border" }}
                />
              </InputGroup>
            </Field>

            {/* Email Field */}
            <Field
              invalid={!!errors.email}
              errorText={errors.email?.message}
            >
              <InputGroup w="100%" startElement={<FiMail />}>
                <Input
                  {...register("email", {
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

            {/* Confirm Password Field */}
            <Field
              invalid={!!errors.confirm_password}
              errorText={errors.confirm_password?.message}
            >
              <PasswordInput
                type="confirm_password"
                startElement={<FiLock />}
                {...register("confirm_password", confirmPasswordRules(getValues))}
                placeholder="Confirm password"
                errors={errors}
                size="lg"
                borderRadius="md"
              />
            </Field>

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
              {isSubmitting ? "Creating Account..." : "Create Account"}
            </Button>
          </Box>

          {/* Benefits */}
          <VStack gap={2} align="stretch">
            <Text fontSize="xs" fontWeight="600" color="ui.dark" mb={2}>
              Benefits of joining ShopHub:
            </Text>
            {[
              "Secure shopping with advanced encryption",
              "Exclusive deals and personalized recommendations",
              "Easy account recovery options",
              "24/7 customer support",
            ].map((benefit, index) => (
              <HStack key={index} gap={2}>
                <Icon as={FiCheck} color="ui.success" />
                <Text fontSize="xs" color="ui.dark">
                  {benefit}
                </Text>
              </HStack>
            ))}
          </VStack>

          {/* Divider */}
          <HStack gap={4}>
            <Box flex={1} h="1px" bg="ui.border" />
            <Text color="ui.dark" fontSize="sm" fontWeight="500">
              OR
            </Text>
            <Box flex={1} h="1px" bg="ui.border" />
          </HStack>

          {/* Login Link */}
          <VStack gap={2} textAlign="center">
            <Text color="ui.dark">
              Already have an account?{" "}
              <RouterLink to="/login">
                <Text
                  as="span"
                  color="ui.main"
                  fontWeight="600"
                  _hover={{ textDecoration: "underline" }}
                  cursor="pointer"
                >
                  Sign in
                </Text>
              </RouterLink>
            </Text>
            <Text color="ui.dark" fontSize="xs">
              By signing up, you agree to our{" "}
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
        </VStack>
      </Container>
    </Box>
  )
}
