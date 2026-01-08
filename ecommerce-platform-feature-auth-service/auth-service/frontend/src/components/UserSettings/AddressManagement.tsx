import {
  Box,
  Button,
  Container,
  Heading,
  Input,
  Text,
  VStack,
  Stack,
  Badge,
  Card,
} from "@chakra-ui/react"
import { useMutation } from "@tanstack/react-query"
import { useState } from "react"
import { type SubmitHandler, useForm } from "react-hook-form"

import type { ApiError } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"
import { Field } from "../ui/field"

interface AddressCreate {
  address_type?: string
  street_address?: string
  city?: string
  state?: string
  postal_code?: string
  country?: string
  is_default?: boolean
}

interface AddressWithEdit extends AddressCreate {
  id?: string
}

const AddressManagement = () => {
  const { showSuccessToast } = useCustomToast()
  const [addresses, setAddresses] = useState<AddressWithEdit[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
  } = useForm<AddressCreate>({
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      address_type: "home",
      street_address: "",
      city: "",
      state: "",
      postal_code: "",
      country: "",
      is_default: false,
    },
  })

  const addMutation = useMutation({
    mutationFn: (data: AddressCreate) => {
      return Promise.resolve(data)
    },
    onSuccess: () => {
      showSuccessToast("Address added successfully.")
      reset()
      setShowForm(false)
    },
    onError: (err: ApiError) => {
      handleError(err)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      return Promise.resolve(id)
    },
    onSuccess: () => {
      showSuccessToast("Address deleted successfully.")
      setAddresses(addresses.filter(a => a.id !== editingId))
    },
    onError: (err: ApiError) => {
      handleError(err)
    },
  })

  const onSubmit: SubmitHandler<AddressCreate> = async (data) => {
    addMutation.mutate(data)
  }

  const handleDelete = (id: string) => {
    setEditingId(id)
    deleteMutation.mutate(id)
  }

  const handleEdit = (address: AddressWithEdit) => {
    setEditingId(address.id || null)
    reset(address)
    setShowForm(true)
  }

  const handleCancel = () => {
    reset()
    setShowForm(false)
    setEditingId(null)
  }

  return (
    <Container maxW="full">
      <Heading size="sm" py={4}>
        Saved Addresses
      </Heading>

      <VStack align="stretch" gap={4}>
        {addresses.length > 0 ? (
          addresses.map((address) => (
            <Card.Root key={address.id} variant="outline">
              <Card.Body>
                <Box mb={4}>
                  <Stack direction={{ base: "column", md: "row" }} gap={2} mb={2}>
                    <Text fontWeight="bold" fontSize="sm">
                      {address.address_type?.toUpperCase()}
                    </Text>
                    {address.is_default && (
                      <Badge colorScheme="blue" fontSize="xs">
                        Default
                      </Badge>
                    )}
                  </Stack>
                  <Text fontSize="sm" color="gray.600">
                    {address.street_address}
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    {address.city}, {address.state} {address.postal_code}
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    {address.country}
                  </Text>
                </Box>
                <Stack direction={{ base: "column", md: "row" }} gap={2}>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(address)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    colorScheme="red"
                    onClick={() => handleDelete(address.id || "")}
                    loading={deleteMutation.isPending && editingId === address.id}
                  >
                    Delete
                  </Button>
                </Stack>
              </Card.Body>
            </Card.Root>
          ))
        ) : (
          <Text color="gray.500" fontSize="sm">
            No addresses saved yet.
          </Text>
        )}
      </VStack>

      <Button
        mt={4}
        colorScheme="blue"
        size="md"
        onClick={() => setShowForm(true)}
      >
        Add New Address
      </Button>

      {showForm && (
        <Box
          mt={6}
          p={6}
          borderWidth="1px"
          borderRadius="md"
          borderColor="gray.200"
          bg="gray.50"
        >
          <Heading size="sm" mb={4}>
            {editingId ? "Edit Address" : "Add New Address"}
          </Heading>
          <Box
            as="form"
            onSubmit={handleSubmit(onSubmit)}
            maxW="sm"
          >
            <VStack gap={4}>
              <Field label="Address Type">
                <Box as="select" {...register("address_type")} p={2} borderWidth="1px" borderRadius="md" w="full">
                  <option value="home">Home</option>
                  <option value="work">Work</option>
                  <option value="other">Other</option>
                </Box>
              </Field>

              <Field label="Street Address">
                <Input
                  {...register("street_address", { required: "Street address is required" })}
                  placeholder="123 Main St, Apt 4B"
                  size="md"
                />
              </Field>

              <Field label="City">
                <Input
                  {...register("city", { required: "City is required" })}
                  placeholder="New York"
                  size="md"
                />
              </Field>

              <Field label="State">
                <Input
                  {...register("state")}
                  placeholder="NY"
                  size="md"
                />
              </Field>

              <Field label="Postal Code">
                <Input
                  {...register("postal_code", { required: "Postal code is required" })}
                  placeholder="10001"
                  size="md"
                />
              </Field>

              <Field label="Country">
                <Input
                  {...register("country", { required: "Country is required" })}
                  placeholder="United States"
                  size="md"
                />
              </Field>

              <Stack direction={{ base: "column", md: "row" }} gap={4} pt={2}>
                <Button
                  type="submit"
                  colorScheme="blue"
                  loading={addMutation.isPending}
                >
                  Save Address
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

export default AddressManagement


