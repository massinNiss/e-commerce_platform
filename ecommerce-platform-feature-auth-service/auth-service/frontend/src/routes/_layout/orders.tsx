import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  HStack,
  Stack,
  Badge,
  Button,
  Input,
  Card,
  Grid,
} from "@chakra-ui/react"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { MdArrowForward, MdShoppingBag, MdTrendingUp } from "react-icons/md"

export const Route = createFileRoute("/_layout/orders")({
  component: Orders,
})

interface OrderItem {
  id: string
  name: string
  quantity: number
  price: number
}

interface Order {
  id: string
  orderNumber: string
  date: string
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled"
  total: number
  items: OrderItem[]
  estimatedDelivery?: string
}

const MOCK_ORDERS: Order[] = [
  {
    id: "1",
    orderNumber: "ORD-001",
    date: "2025-11-20",
    status: "delivered",
    total: 249.99,
    estimatedDelivery: "2025-11-23",
    items: [
      { id: "1", name: "Wireless Headphones", quantity: 1, price: 199.99 },
      { id: "2", name: "USB-C Cable", quantity: 1, price: 19.99 },
    ],
  },
  {
    id: "2",
    orderNumber: "ORD-002",
    date: "2025-11-18",
    status: "shipped",
    total: 329.98,
    estimatedDelivery: "2025-11-25",
    items: [
      { id: "1", name: "Smart Watch", quantity: 1, price: 299.99 },
      { id: "3", name: "Screen Protector", quantity: 1, price: 9.99 },
    ],
  },
  {
    id: "3",
    orderNumber: "ORD-003",
    date: "2025-11-15",
    status: "processing",
    total: 79.99,
    estimatedDelivery: "2025-11-22",
    items: [{ id: "4", name: "Bluetooth Speaker", quantity: 1, price: 79.99 }],
  },
  {
    id: "4",
    orderNumber: "ORD-004",
    date: "2025-11-10",
    status: "delivered",
    total: 149.98,
    estimatedDelivery: "2025-11-17",
    items: [
      { id: "1", name: "Portable Charger", quantity: 1, price: 49.99 },
      { id: "2", name: "Laptop Stand", quantity: 1, price: 39.99 },
    ],
  },
  {
    id: "5",
    orderNumber: "ORD-005",
    date: "2025-11-05",
    status: "cancelled",
    total: 199.99,
    items: [{ id: "1", name: "Phone Case", quantity: 2, price: 59.98 }],
  },
]

const getStatusColor = (status: Order["status"]) => {
  switch (status) {
    case "delivered":
      return "green"
    case "shipped":
      return "blue"
    case "processing":
      return "yellow"
    case "pending":
      return "orange"
    case "cancelled":
      return "red"
    default:
      return "gray"
  }
}

const OrderCard = ({ order }: { order: Order }) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card.Root
      variant="outline"
      mb={4}
      transition="all 0.3s"
      _hover={{ boxShadow: "md" }}
    >
      <Card.Body>
        <VStack align="stretch" gap={4}>
          {/* Header */}
          <HStack justify="space-between" align="start">
            <VStack align="start" gap={2}>
              <Heading size="sm">{order.orderNumber}</Heading>
              <HStack gap={3} fontSize="sm" color="gray.600">
                <HStack gap={1}>
                  <Text fontSize="xs">📅</Text>
                  <Text>{new Date(order.date).toLocaleDateString()}</Text>
                </HStack>
                {order.estimatedDelivery && (
                  <HStack gap={1}>
                    <MdArrowForward size={14} />
                    <Text>Est. {new Date(order.estimatedDelivery).toLocaleDateString()}</Text>
                  </HStack>
                )}
              </HStack>
            </VStack>

            <Badge colorScheme={getStatusColor(order.status)} variant="solid">
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </Badge>
          </HStack>

          <Box borderTopWidth="1px" />

          {/* Items Summary */}
          <HStack justify="space-between">
            <HStack gap={2}>
              <MdShoppingBag color="#4299E1" />
              <Text fontSize="sm">
                {order.items.length} item{order.items.length > 1 ? "s" : ""}
              </Text>
            </HStack>
            <Heading size="sm" color="teal.600">
              ${order.total.toFixed(2)}
            </Heading>
          </HStack>

          {/* Expanded Items List */}
          {expanded && (
            <>
              <Box borderTopWidth="1px" />
              <VStack align="stretch" gap={2}>
                {order.items.map((item) => (
                  <HStack key={item.id} justify="space-between" fontSize="sm">
                    <Text>
                      {item.name} <Badge ml={2}>{item.quantity}x</Badge>
                    </Text>
                    <Text fontWeight="medium">${(item.price * item.quantity).toFixed(2)}</Text>
                  </HStack>
                ))}
              </VStack>

              {/* Action Buttons */}
              <Box borderTopWidth="1px" />
              <HStack justify="flex-end" gap={2}>
                <Button variant="outline" size="sm">
                  Download Invoice
                </Button>
                {order.status === "delivered" && (
                  <Button colorScheme="blue" variant="outline" size="sm">
                    Leave Review
                  </Button>
                )}
                {order.status !== "cancelled" && order.status !== "delivered" && (
                  <Button colorScheme="red" variant="outline" size="sm">
                    Cancel Order
                  </Button>
                )}
              </HStack>
            </>
          )}

          {/* Expand Button */}
          <Button
            width="full"
            variant="ghost"
            onClick={() => setExpanded(!expanded)}
            justifyContent="center"
          >
            {expanded ? "Show Less" : "View Details"}
          </Button>
        </VStack>
      </Card.Body>
    </Card.Root>
  )
}

function Orders() {
  const [filterStatus, setFilterStatus] = useState("All")
  const [searchTerm, setSearchTerm] = useState("")

  const statuses = ["All", "pending", "processing", "shipped", "delivered", "cancelled"]

  const filteredOrders = MOCK_ORDERS.filter((order) => {
    const matchesStatus = filterStatus === "All" || order.status === filterStatus.toLowerCase()
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesStatus && matchesSearch
  })

  const stats = [
    {
      label: "Total Orders",
      value: MOCK_ORDERS.length,
      icon: <MdShoppingBag />,
      color: "blue",
    },
    {
      label: "In Progress",
      value: MOCK_ORDERS.filter((o) => o.status !== "delivered" && o.status !== "cancelled")
        .length,
      icon: <MdTrendingUp />,
      color: "orange",
    },
    {
      label: "Delivered",
      value: MOCK_ORDERS.filter((o) => o.status === "delivered").length,
      icon: <MdArrowForward />,
      color: "green",
    },
  ]

  return (
    <Container maxW="100%" py={8}>
      <VStack align="stretch" gap={8}>
        {/* Header */}
        <VStack align="start" gap={2}>
          <Heading size="lg">My Orders</Heading>
          <Text color="gray.600">Track and manage your orders</Text>
        </VStack>

        {/* Stats */}
        <Grid templateColumns={{ base: "1fr", md: "repeat(3, 1fr)" }} gap={4}>
          {stats.map((stat) => (
            <Card.Root key={stat.label} variant="outline">
              <Card.Body>
                <VStack align="start" gap={3}>
                  <Box color={`${stat.color}.500`} fontSize="24px">
                    {stat.icon}
                  </Box>
                  <VStack align="start" gap={1}>
                    <Text fontSize="sm" color="gray.600">
                      {stat.label}
                    </Text>
                    <Heading size="md">{stat.value}</Heading>
                  </VStack>
                </VStack>
              </Card.Body>
            </Card.Root>
          ))}
        </Grid>

        {/* Filters */}
        <Stack direction={{ base: "column", md: "row" }} gap={4}>
          <Box flex={1} position="relative">
            <Input
              placeholder="Search by order number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              borderRadius="md"
            />
          </Box>

          <Box position="relative" maxW="150px">
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "6px",
                borderWidth: "1px",
                fontSize: "14px",
                width: "100%",
                cursor: "pointer"
              }}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status === "All" ? "All Status" : status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </Box>
        </Stack>

        {/* Orders List */}
        {filteredOrders.length > 0 ? (
          <VStack align="stretch" gap={0}>
            {filteredOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </VStack>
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
              No orders found
            </Text>
            <Text color="gray.400" fontSize="sm" mt={2}>
              Try adjusting your filters
            </Text>
          </Box>
        )}
      </VStack>
    </Container>
  )
}
