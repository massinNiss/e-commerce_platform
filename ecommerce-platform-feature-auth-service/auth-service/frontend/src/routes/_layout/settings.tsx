import { Container, Heading, Tabs } from "@chakra-ui/react"
import { createFileRoute } from "@tanstack/react-router"

import Appearance from "@/components/UserSettings/Appearance"
import ChangePassword from "@/components/UserSettings/ChangePassword"
import DeleteAccount from "@/components/UserSettings/DeleteAccount"
import UserInformation from "@/components/UserSettings/UserInformation"
import UserProfile from "@/components/UserSettings/UserProfile"
import AddressManagement from "@/components/UserSettings/AddressManagement"
import AdminLogViewer from "@/components/UserSettings/AdminLogViewer"
import useAuth from "@/hooks/useAuth"

const tabsConfig = [
  { value: "my-profile", title: "My profile", component: UserInformation },
  { value: "profile-info", title: "Profile Info", component: UserProfile },
  { value: "addresses", title: "Addresses", component: AddressManagement },
  { value: "password", title: "Password", component: ChangePassword },
  { value: "appearance", title: "Appearance", component: Appearance },
  { value: "danger-zone", title: "Danger zone", component: DeleteAccount },
]

const adminTabs = [
  { value: "admin-logs", title: "Admin Logs", component: AdminLogViewer },
]

export const Route = createFileRoute("/_layout/settings")({
  component: UserSettings,
})

function UserSettings() {
  const { user: currentUser } = useAuth()
  
  let finalTabs = [
    tabsConfig[0], // My profile
    tabsConfig[1], // Profile Info
    tabsConfig[2], // Addresses
    tabsConfig[3], // Password
    tabsConfig[4], // Appearance
  ]

  if (currentUser?.is_superuser) {
    finalTabs = [
      ...finalTabs,
      ...adminTabs,
      tabsConfig[5], // Danger zone (only for superusers with admin)
    ]
  } else {
    finalTabs = [...finalTabs, tabsConfig[5]] // Add danger zone for regular users
  }

  if (!currentUser) {
    return null
  }

  return (
    <Container maxW="full">
      <Heading size="lg" textAlign={{ base: "center", md: "left" }} py={12}>
        User Settings
      </Heading>

      <Tabs.Root defaultValue="my-profile" variant="subtle">
        <Tabs.List>
          {finalTabs.map((tab) => (
            <Tabs.Trigger key={tab.value} value={tab.value}>
              {tab.title}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {finalTabs.map((tab) => (
          <Tabs.Content key={tab.value} value={tab.value}>
            <tab.component />
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </Container>
  )
}
