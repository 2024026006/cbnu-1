'use client'

import { Bell, CheckCircle, XCircle, Megaphone, Users, UserCheck } from 'lucide-react'
import type { Notification } from '@/types'
import { formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'

const NOTIF_META: Record<string, { icon: React.ReactNode; label: string }> = {
  new_notice: { icon: <Megaphone className="w-4 h-4 text-orange-500" />, label: '새 공지사항' },
  join_approved: { icon: <CheckCircle className="w-4 h-4 text-green-500" />, label: '가입 승인' },
  join_rejected: { icon: <XCircle className="w-4 h-4 text-red-500" />, label: '가입 거절' },
  new_join_request: { icon: <Users className="w-4 h-4 text-blue-500" />, label: '새 가입 신청' },
  role_changed: { icon: <UserCheck className="w-4 h-4 text-purple-500" />, label: '역할 변경' },
  fee_unpaid: { icon: <Bell className="w-4 h-4 text-red-400" />, label: '회비 미납 알림' },
}

function getMessage(n: Notification) {
  const payload = n.payload as Record<string, string>
  switch (n.type) {
    case 'new_notice': return `새 공지: ${payload.title ?? ''}`
    case 'join_approved': return '동아리 가입이 승인되었습니다.'
    case 'join_rejected': return '동아리 가입이 거절되었습니다.'
    case 'new_join_request': return '새로운 가입 신청이 있습니다.'
    case 'role_changed': return `역할이 변경되었습니다: ${payload.new_role ?? ''}`
    case 'fee_unpaid': return `회비 미납 알림: ${payload.message ?? '납부 기한이 다가왔습니다.'}`
    default: return '새 알림이 있습니다.'
  }
}

export default function NotificationsClient({ notifications }: { notifications: Notification[] }) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">알림</h2>
      {notifications.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">알림이 없습니다.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => {
            const meta = NOTIF_META[n.type] ?? { icon: <Bell className="w-4 h-4 text-gray-400" />, label: '알림' }
            return (
              <div key={n.id} className={`bg-white rounded-xl border p-4 flex items-start gap-3 transition-colors ${!n.is_read ? 'border-teal-200 bg-teal-50/40' : 'border-gray-200'}`}>
                <div className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center flex-shrink-0 shadow-sm">
                  {meta.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-gray-500 mb-0.5">{meta.label}</p>
                  <p className="text-sm text-gray-800">{getMessage(n)}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: ko })}
                  </p>
                </div>
                {!n.is_read && (
                  <div className="w-2 h-2 rounded-full bg-teal-500 mt-1.5 flex-shrink-0" />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
