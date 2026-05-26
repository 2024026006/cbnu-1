'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, LogOut, Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import type { User as UserType } from '@/types'
import { buttonVariants } from '@/components/ui/button'

export default function MainHeader({ user }: { user: UserType | null }) {
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/clubs" className="text-xl font-bold text-teal-700">
          개신클럽
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/notifications"
            className={buttonVariants({ variant: 'ghost', size: 'icon' })}
          >
            <Bell className="w-5 h-5 text-gray-600" />
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-full p-0.5 hover:bg-gray-100 transition-colors">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-teal-100 text-teal-700 text-sm">
                  {user?.name?.[0] ?? 'U'}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {user && (
                <div className="px-2 py-1.5 text-sm">
                  <p className="font-medium">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.department}</p>
                </div>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/club/new')} className="flex items-center gap-2 cursor-pointer">
                <Plus className="w-4 h-4" /> 동아리 개설
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-red-500 flex items-center gap-2 cursor-pointer">
                <LogOut className="w-4 h-4" /> 로그아웃
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
