'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Rss, Calendar, Wallet, Archive, Users2, MessageCircle, Users } from 'lucide-react'
import type { ClubRole } from '@/types'

const TABS = [
  { key: 'feed',      label: '피드',    icon: Rss },
  { key: 'events',    label: '행사',    icon: Calendar },
  { key: 'fees',      label: '회비',    icon: Wallet },
  { key: 'archive',   label: '아카이브', icon: Archive },
  { key: 'subgroups', label: '소모임',  icon: Users2 },
  { key: 'chat',      label: '채팅',    icon: MessageCircle },
  { key: 'members',   label: '멤버',    icon: Users },
]

const HIDDEN_FOR: Partial<Record<ClubRole, string[]>> = {
  graduate: ['fees', 'subgroups'],
  on_leave: ['subgroups'],
}

export default function ClubTabNav({ clubId, role }: { clubId: string; role: ClubRole | null }) {
  const pathname = usePathname()
  const hiddenTabs = role ? (HIDDEN_FOR[role] ?? []) : []
  const visibleTabs = TABS.filter(t => !hiddenTabs.includes(t.key))

  return (
    <div className="sticky top-14 z-40 bg-white border-b border-gray-200 shadow-sm">
      <div className="flex overflow-x-auto scrollbar-hide">
        {visibleTabs.map(tab => {
          const href = `/club/${clubId}/${tab.key}`
          const active = pathname === href
          const Icon = tab.icon
          return (
            <Link
              key={tab.key}
              href={href}
              className={`flex-shrink-0 flex flex-col items-center gap-0.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                active
                  ? 'border-teal-600 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
