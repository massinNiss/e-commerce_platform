import {
  Box,
  Container,
  Heading,
  Text,
  Badge,
  VStack,
  Stack,
  Button,
  Code,
} from "@chakra-ui/react"
import { useState } from "react"

import useAuth from "@/hooks/useAuth"

interface AdminLogEntry {
  id: string
  admin_user_id: string
  admin_name?: string
  action: string
  entity_type: string
  entity_id: string
  changes: Record<string, any>
  timestamp: string
  ip_address: string
}

const AdminLogViewer = () => {
  const { user } = useAuth()
  const [selectedLog, setSelectedLog] = useState<AdminLogEntry | null>(null)
  const [actionFilter, setActionFilter] = useState<string>("")

  // Mock data for now
  const mockLogs: AdminLogEntry[] = [
    {
      id: "1",
      admin_user_id: user?.id || "",
      admin_name: user?.full_name || "Admin",
      action: "create",
      entity_type: "Product",
      entity_id: "prod-123",
      changes: { name: "New Product", price: 99.99 },
      timestamp: new Date().toISOString(),
      ip_address: "192.168.1.1",
    },
    {
      id: "2",
      admin_user_id: user?.id || "",
      admin_name: user?.full_name || "Admin",
      action: "update",
      entity_type: "User",
      entity_id: "user-456",
      changes: { is_active: false },
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      ip_address: "192.168.1.1",
    },
  ]

  const logs = mockLogs || []

  const filteredLogs = logs.filter((log) => {
    const matchAction = !actionFilter || log.action === actionFilter
    return matchAction
  })

  const getActionColor = (action: string) => {
    switch (action) {
      case "create":
        return "green"
      case "update":
        return "blue"
      case "delete":
        return "red"
      default:
        return "gray"
    }
  }

  const getActionLabel = (action: string) => {
    return action.charAt(0).toUpperCase() + action.slice(1)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  return (
    <Container maxW="full">
      <Heading size="sm" py={4}>
        Admin Activity Log
      </Heading>

      {!user?.is_superuser && (
        <Box
          bg="yellow.50"
          borderWidth="1px"
          borderColor="yellow.200"
          p={4}
          borderRadius="md"
          mb={4}
        >
          <Text color="yellow.800" fontSize="sm">
            You have limited access to admin logs. Only superusers can view all activities.
          </Text>
        </Box>
      )}

      <VStack align="stretch" gap={4}>
        {/* Filters */}
        <Stack direction={{ base: "column", md: "row" }} gap={4}>
          <Box as="select" defaultValue={actionFilter} onChange={(e) => setActionFilter((e.target as HTMLSelectElement).value)} p={2} borderWidth="1px" borderRadius="md" maxW="150px">
            <option value="">All Actions</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="delete">Delete</option>
          </Box>

          {actionFilter && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActionFilter("")}
            >
              Clear Filters
            </Button>
          )}
        </Stack>

        {/* Logs List */}
        {filteredLogs.length > 0 ? (
          <VStack align="stretch" gap={2}>
            {filteredLogs.map((log) => (
              <Box
                key={log.id}
                p={4}
                borderWidth="1px"
                borderRadius="md"
                borderColor="gray.200"
                _hover={{ bg: "gray.50" }}
                cursor="pointer"
                onClick={() => setSelectedLog(log)}
              >
                <Stack direction={{ base: "column", md: "row" }} justify="space-between" align={{ base: "start", md: "center" }} gap={2} mb={2}>
                  <Badge colorScheme={getActionColor(log.action)}>
                    {getActionLabel(log.action)}
                  </Badge>
                  <Text fontSize="sm" color="gray.600">
                    {log.entity_type}: {log.entity_id}
                  </Text>
                  <Text fontSize="xs" color="gray.500">
                    {formatDate(log.timestamp)}
                  </Text>
                </Stack>
                <Text fontSize="xs" color="gray.600">
                  Admin: {log.admin_name || "Unknown"} | IP: {log.ip_address}
                </Text>
              </Box>
            ))}
          </VStack>
        ) : (
          <VStack py={8} gap={2}>
            <Text color="gray.500" fontSize="sm">
              No admin logs found.
            </Text>
          </VStack>
        )}

        {/* Details Section */}
        {selectedLog && (
          <Box
            p={6}
            borderWidth="1px"
            borderRadius="md"
            borderColor="gray.200"
            bg="gray.50"
          >
            <Stack direction={{ base: "column", md: "row" }} justify="space-between" align="start" mb={4}>
              <Heading size="sm">Activity Details</Heading>
              <Button size="sm" variant="outline" onClick={() => setSelectedLog(null)}>
                Close
              </Button>
            </Stack>

            <VStack align="start" gap={4}>
              <Box>
                <Text fontWeight="bold" fontSize="sm" color="gray.600">
                  Action
                </Text>
                <Badge colorScheme={getActionColor(selectedLog.action)}>
                  {getActionLabel(selectedLog.action)}
                </Badge>
              </Box>

              <Box>
                <Text fontWeight="bold" fontSize="sm" color="gray.600">
                  Entity Type
                </Text>
                <Text fontSize="sm">{selectedLog.entity_type}</Text>
              </Box>

              <Box w="full">
                <Text fontWeight="bold" fontSize="sm" color="gray.600">
                  Entity ID
                </Text>
                <Code p={2} borderRadius="md" bg="gray.100" w="full">
                  {selectedLog.entity_id}
                </Code>
              </Box>

              <Box>
                <Text fontWeight="bold" fontSize="sm" color="gray.600">
                  Admin User
                </Text>
                <Text fontSize="sm">{selectedLog.admin_name || "Unknown"}</Text>
              </Box>

              <Box>
                <Text fontWeight="bold" fontSize="sm" color="gray.600">
                  Timestamp
                </Text>
                <Text fontSize="sm">{formatDate(selectedLog.timestamp)}</Text>
              </Box>

              <Box w="full">
                <Text fontWeight="bold" fontSize="sm" color="gray.600">
                  IP Address
                </Text>
                <Code p={2} borderRadius="md" bg="gray.100" w="full">
                  {selectedLog.ip_address}
                </Code>
              </Box>

              {selectedLog.changes && (
                <Box w="full">
                  <Text fontWeight="bold" fontSize="sm" color="gray.600" mb={2}>
                    Changes
                  </Text>
                  <Code p={4} borderRadius="md" bg="gray.100" w="full" overflow="auto" fontSize="xs">
                    {JSON.stringify(selectedLog.changes, null, 2)}
                  </Code>
                </Box>
              )}
            </VStack>
          </Box>
        )}
      </VStack>
    </Container>
  )
}

export default AdminLogViewer
