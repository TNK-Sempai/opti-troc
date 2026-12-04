'use client'

import { LogOut } from "lucide-react"
import { logout } from "@/app/[locale]/(auth)/login/actions"
import { useCopy } from "@/i18n/use-copy"

export function LogoutButton() {
  const { headerCopy } = useCopy("common")
  const handleLogout = async () => {
    await logout()
  }

  return (
    <button 
      onClick={handleLogout}
      className="w-full flex items-center text-red-600 px-2 py-1.5 text-sm rounded-sm hover:bg-accent transition-colors"
    >
      <LogOut className="w-4 h-4 mr-2" />
      {headerCopy.account.logout}
    </button>
  )
}