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
  SimpleGrid,
} from "@chakra-ui/react"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import {
  MdCreditCard,
  MdCheckCircle,
  MdError,
  MdHourglassEmpty,
  MdArrowUpward,
  MdArrowDownward,
  MdDownload,
} from "react-icons/md"

export const Route = createFileRoute("/_layout/payments")({
  component: Payments,
})

interface Transaction {
  id: string
  type: "credit" | "debit"
  amount: number
  method: "credit_card" | "debit_card" | "paypal" | "bank_transfer"
  status: "completed" | "pending" | "failed"
  date: string
  description: string
  orderNumber?: string
}

const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: "1",
    type: "debit",
    amount: 249.99,
    method: "credit_card",
    status: "completed",
    date: "2025-11-20",
    description: "Purchase - Wireless Headphones & Cable",
    orderNumber: "ORD-001",
  },
  {
    id: "2",
    type: "debit",
    amount: 329.98,
    method: "credit_card",
    status: "completed",
    date: "2025-11-18",
    description: "Purchase - Smart Watch & Screen Protector",
    orderNumber: "ORD-002",
  },
  {
    id: "3",
    type: "debit",
    amount: 79.99,
    method: "paypal",
    status: "pending",
    date: "2025-11-15",
    description: "Purchase - Bluetooth Speaker",
    orderNumber: "ORD-003",
  },
  {
    id: "4",
    type: "credit",
    amount: 50.0,
    method: "credit_card",
    status: "completed",
    date: "2025-11-12",
    description: "Refund - Returned Item",
  },
  {
    id: "5",
    type: "debit",
    amount: 149.98,
    method: "debit_card",
    status: "completed",
    date: "2025-11-10",
    description: "Purchase - Portable Charger & Laptop Stand",
    orderNumber: "ORD-004",
  },
  {
    id: "6",
    type: "debit",
    amount: 119.99,
    method: "bank_transfer",
    status: "failed",
    date: "2025-11-08",
    description: "Payment - Subscription",
  },
]

const getPaymentMethodIcon = (method: Transaction["method"]) => {
  switch (method) {
    case "credit_card":
      return "💳 Credit Card"
    case "debit_card":
      return "💳 Debit Card"
    case "paypal":
      return "🅿️ PayPal"
    case "bank_transfer":
      return "🏦 Bank Transfer"
    default:
      return "💳 Payment"
  }
}

const getStatusColor = (status: Transaction["status"]) => {
  switch (status) {
    case "completed":
      return "green"
    case "pending":
      return "yellow"
    case "failed":
      return "red"
    default:
      return "gray"
  }
}

const getStatusIcon = (status: Transaction["status"]) => {
  switch (status) {
    case "completed":
      return <MdCheckCircle />
    case "pending":
      return <MdHourglassEmpty />
    case "failed":
      return <MdError />
    default:
      return null
  }
}

const TransactionCard = ({ transaction }: { transaction: Transaction }) => {
  return (
    <Card.Root variant="outline">
      <Card.Body>
        <HStack justify="space-between" align="center">
          {/* Left - Icon and Details */}
          <HStack flex={1} gap={4}>
            <Box
              p={3}
              borderRadius="lg"
              bg={transaction.type === "debit" ? "red.50" : "green.50"}
            >
              {transaction.type === "debit" ? (
                <MdArrowUpward color="#F56565" size={24} />
              ) : (
                <MdArrowDownward color="#48BB78" size={24} />
              )}
            </Box>

            <VStack align="start" flex={1} gap={1}>
              <HStack gap={2}>
                <Text fontWeight="bold" fontSize="sm">
                  {transaction.description}
                </Text>
                {transaction.orderNumber && (
                  <Badge colorScheme="blue" variant="subtle" fontSize="xs">
                    {transaction.orderNumber}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="gray.600">
                {getPaymentMethodIcon(transaction.method)} •{" "}
                {new Date(transaction.date).toLocaleDateString()}
              </Text>
            </VStack>
          </HStack>

          {/* Right - Amount and Status */}
          <VStack align="end" gap={1}>
            <Heading
              size="sm"
              color={transaction.type === "debit" ? "red.600" : "green.600"}
            >
              {transaction.type === "debit" ? "-" : "+"}${transaction.amount.toFixed(2)}
            </Heading>
            <HStack gap={1}>
              <Box color={`${getStatusColor(transaction.status)}.500`}>
                {getStatusIcon(transaction.status)}
              </Box>
              <Badge
                colorScheme={getStatusColor(transaction.status)}
                variant="subtle"
                fontSize="xs"
              >
                {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
              </Badge>
            </HStack>
          </VStack>
        </HStack>
      </Card.Body>
    </Card.Root>
  )
}

function Payments() {
  const [filterType, setFilterType] = useState("All")
  const [filterStatus, setFilterStatus] = useState("All")
  const [searchTerm, setSearchTerm] = useState("")
  const [dateRange, setDateRange] = useState("all")

  const filteredTransactions = MOCK_TRANSACTIONS.filter((tx) => {
    const matchesType = filterType === "All" || tx.type === filterType.toLowerCase()
    const matchesStatus = filterStatus === "All" || tx.status === filterStatus.toLowerCase()
    const matchesSearch =
      tx.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase())

    return matchesType && matchesStatus && matchesSearch
  })

  // Calculate stats
  const totalDebits = MOCK_TRANSACTIONS.filter((t) => t.type === "debit").reduce(
    (sum, t) => sum + t.amount,
    0
  )
  const totalCredits = MOCK_TRANSACTIONS.filter((t) => t.type === "credit").reduce(
    (sum, t) => sum + t.amount,
    0
  )
  const pendingAmount = MOCK_TRANSACTIONS.filter((t) => t.status === "pending").reduce(
    (sum, t) => sum + t.amount,
    0
  )

  const stats = [
    {
      label: "Total Spent",
      value: `$${totalDebits.toFixed(2)}`,
      icon: <MdArrowUpward />,
      color: "red",
    },
    {
      label: "Total Refunded",
      value: `$${totalCredits.toFixed(2)}`,
      icon: <MdArrowDownward />,
      color: "green",
    },
    {
      label: "Pending",
      value: `$${pendingAmount.toFixed(2)}`,
      icon: <MdHourglassEmpty />,
      color: "yellow",
    },
    {
      label: "Total Transactions",
      value: MOCK_TRANSACTIONS.length,
      icon: <MdCreditCard />,
      color: "blue",
    },
  ]

  return (
    <Container maxW="100%" py={8}>
      <VStack align="stretch" gap={8}>
        {/* Header */}
        <VStack align="start" gap={2}>
          <Heading size="lg">Payment History</Heading>
          <Text color="gray.600">View and manage all your transactions</Text>
        </VStack>

        {/* Stats */}
        <SimpleGrid columns={{ base: 1, sm: 2, md: 4 }} gap={4}>
          {stats.map((stat) => (
            <Card.Root key={stat.label} variant="outline">
              <Card.Body>
                <VStack align="start" gap={3}>
                  <Box color={`${stat.color}.500`} fontSize="24px">
                    {stat.icon}
                  </Box>
                  <VStack align="start" gap={1}>
                    <Text fontSize="xs" color="gray.600" fontWeight="medium">
                      {stat.label}
                    </Text>
                    <Heading size="md">{stat.value}</Heading>
                  </VStack>
                </VStack>
              </Card.Body>
            </Card.Root>
          ))}
        </SimpleGrid>

        {/* Filters */}
        <Stack direction={{ base: "column", md: "row" }} gap={4}>
          <Box flex={1} position="relative">
            <Input
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              borderRadius="md"
            />
          </Box>

          <Box position="relative" maxW="120px">
            <select 
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "6px",
                borderWidth: "1px",
                fontSize: "14px",
                width: "100%",
                cursor: "pointer"
              }}
            >
              <option value="All">All Types</option>
              <option value="debit">Expenses</option>
              <option value="credit">Refunds</option>
            </select>
          </Box>

          <Box position="relative" maxW="130px">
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
              <option value="All">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </Box>

          <Box position="relative" maxW="130px">
            <select 
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "6px",
                borderWidth: "1px",
                fontSize: "14px",
                width: "100%",
                cursor: "pointer"
              }}
            >
              <option value="all">All Time</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
              <option value="year">This Year</option>
            </select>
          </Box>
        </Stack>

        {/* Download Button */}
        <HStack justify="flex-end">
          <Button
            variant="outline"
            colorScheme="blue"
            onClick={() => {
              alert("Export to CSV functionality would be implemented here")
            }}
          >
            <MdDownload /> Export Statement
          </Button>
        </HStack>

        {/* Transactions List */}
        {filteredTransactions.length > 0 ? (
          <VStack align="stretch" gap={3}>
            {filteredTransactions.map((transaction) => (
              <TransactionCard key={transaction.id} transaction={transaction} />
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
              No transactions found
            </Text>
            <Text color="gray.400" fontSize="sm" mt={2}>
              Adjust your filters to find transactions
            </Text>
          </Box>
        )}
      </VStack>
    </Container>
  )
}
