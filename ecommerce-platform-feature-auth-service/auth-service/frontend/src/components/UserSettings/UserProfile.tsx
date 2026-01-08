import {
  Box,
  Button,
  Container,
  Heading,
  Input,
  Text,
  VStack,
  Stack,
} from "@chakra-ui/react"
import { useMutation } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { type SubmitHandler, useForm } from "react-hook-form"

import type { ApiError } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"
import { Field } from "../ui/field"

interface UserProfileData {
  phone_number?: string
  avatar_url?: string
  bio?: string
  preferred_language?: string
}

const UserProfile = () => {
  const { showSuccessToast } = useCustomToast()
  const [isEditing, setIsEditing] = useState(false)
  const [currentProfile, setCurrentProfile] = useState<UserProfileData>({
    phone_number: "+1 (555) 123-4567",
    avatar_url: "https://bit.ly/chakra-kent-c-dodds",
    bio: "Software Engineer",
    preferred_language: "en",
  })

  const {
    register,
    handleSubmit,
    reset,
  } = useForm<UserProfileData>({
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: currentProfile,
  })

  useEffect(() => {
    reset(currentProfile)
  }, [currentProfile, reset])

  const updateMutation = useMutation({
    mutationFn: (data: UserProfileData) => {
      // TODO: Replace with actual API call
      return Promise.resolve(data)
    },
    onSuccess: (data) => {
      showSuccessToast("Profile updated successfully.")
      setCurrentProfile(data)
      setIsEditing(false)
    },
    onError: (err: ApiError) => {
      handleError(err)
    },
  })

  const onSubmit: SubmitHandler<UserProfileData> = async (data) => {
    updateMutation.mutate(data)
  }

  const handleCancel = () => {
    reset(currentProfile)
    setIsEditing(false)
  }

  return (
    <Container maxW="full">
      <Heading size="sm" py={4}>
        Profile Information
      </Heading>

      {!isEditing ? (
        <VStack align="stretch" gap={4}>
          <Box p={4} borderWidth="1px" borderRadius="md" borderColor="gray.200">
            <Stack direction={{ base: "column", md: "row" }} justify="space-between" align={{ base: "start", md: "center" }}>
              <VStack align="start" gap={3}>
                <Box>
                  <Text fontWeight="bold" fontSize="sm" color="gray.600">
                    Phone Number
                  </Text>
                  <Text fontSize="sm">
                    {currentProfile.phone_number || "Not provided"}
                  </Text>
                </Box>

                <Box>
                  <Text fontWeight="bold" fontSize="sm" color="gray.600">
                    Bio
                  </Text>
                  <Text fontSize="sm">
                    {currentProfile.bio || "Not provided"}
                  </Text>
                </Box>

                <Box>
                  <Text fontWeight="bold" fontSize="sm" color="gray.600">
                    Preferred Language
                  </Text>
                  <Text fontSize="sm">
                    {currentProfile.preferred_language === "en" ? "English" : "Spanish"}
                  </Text>
                </Box>
              </VStack>

              <Button
                colorScheme="blue"
                size="md"
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </Button>
            </Stack>
          </Box>
        </VStack>
      ) : (
        <Box
          p={6}
          borderWidth="1px"
          borderRadius="md"
          borderColor="gray.200"
          bg="gray.50"
        >
          <Heading size="sm" mb={4}>
            Edit Profile
          </Heading>
          <Box as="form" onSubmit={handleSubmit(onSubmit)} maxW="sm">
            <VStack gap={4}>
              <Field label="Phone Number">
                <Input
                  {...register("phone_number")}
                  placeholder="+1 (555) 123-4567"
                  size="md"
                />
              </Field>

              <Field label="Bio">
                <Box
                  as="textarea"
                  {...register("bio")}
                  p={2}
                  borderWidth="1px"
                  borderRadius="md"
                  w="full"
                  minH="100px"
                  fontFamily="inherit"
                />
              </Field>

              <Field label="Avatar URL">
                <Input
                  {...register("avatar_url")}
                  placeholder="https://example.com/avatar.jpg"
                  size="md"
                />
              </Field>

              <Field label="Preferred Language">
                <Box
                  as="select"
                  {...register("preferred_language")}
                  p={2}
                  borderWidth="1px"
                  borderRadius="md"
                  w="full"
                >
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                </Box>
              </Field>

              <Stack direction={{ base: "column", md: "row" }} gap={4} pt={2}>
                <Button
                  type="submit"
                  colorScheme="blue"
                  loading={updateMutation.isPending}
                >
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancel}
                >
                  Cancel
                </Button>
              </Stack>
            </VStack>
          </Box>
        </Box>
      )}
    </Container>
  )
}

export default UserProfile

