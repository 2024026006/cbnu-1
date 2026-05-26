'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { UserCheck, UserX, Shield, UserMinus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ClubMember, JoinRequest, ClubRole } from '@/types'

const ROLE_LABELS: Record<ClubRole, string> = {
  president: '회장', executive: '임원', treasurer: '총무',
  member: '부원', on_leave: '휴학생', graduate: '졸업생',
}
const ROLE_COLORS: Record<ClubRole, string> = {
  president: 'bg-yellow-100 text-yellow-700',
  executive: 'bg-blue-100 text-blue-700',
  treasurer: 'bg-green-100 text-green-700',
  member: 'bg-gray-100 text-gray-700',
  on_leave: 'bg-orange-100 text-orange-700',
  graduate: 'bg-purple-100 text-purple-700',
}

const isStaff = (r: ClubRole | null) => r === 'president' || r === 'executive' || r === 'treasurer'

export default function MembersClient({
  clubId, members: initialMembers, requests: initialRequests, role, userId,
}: {
  clubId: string
  members: ClubMember[]
  requests: JoinRequest[]
  role: ClubRole | null
  userId: string
}) {
  const [members, setMembers] = useState(initialMembers)
  const [requests, setRequests] = useState(initialRequests)

  const handleApprove = async (req: JoinRequest) => {
    const supabase = createClient()
    await supabase.from('club_members').insert({ club_id: clubId, user_id: req.user_id, role: 'member' })
    await supabase.from('join_requests').update({ status: 'approved' }).eq('id', req.id)
    await supabase.from('notifications').insert({
      user_id: req.user_id, type: 'join_approved', payload: { club_id: clubId },
    })
    setRequests(prev => prev.filter(r => r.id !== req.id))
    toast.success('승인했습니다.')
  }

  const handleReject = async (req: JoinRequest) => {
    const supabase = createClient()
    await supabase.from('join_requests').update({ status: 'rejected' }).eq('id', req.id)
    await supabase.from('notifications').insert({
      user_id: req.user_id, type: 'join_rejected', payload: { club_id: clubId },
    })
    setRequests(prev => prev.filter(r => r.id !== req.id))
    toast.success('거절했습니다.')
  }

  const handleRoleChange = async (memberId: string, newRole: ClubRole, memberUserId: string) => {
    const supabase = createClient()
    await supabase.from('club_members').update({ role: newRole }).eq('id', memberId)
    await supabase.from('notifications').insert({
      user_id: memberUserId, type: 'role_changed',
      payload: { club_id: clubId, new_role: newRole },
    })
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, role: newRole } : m))
    toast.success('역할이 변경되었습니다.')
  }

  const handleKick = async (memberId: string, memberUserId: string) => {
    if (!confirm('정말 강제 탈퇴시키겠습니까?')) return
    const supabase = createClient()
    await supabase.from('club_members').delete().eq('id', memberId)
    setMembers(prev => prev.filter(m => m.id !== memberId))
    toast.success('탈퇴 처리했습니다.')
  }

  return (
    <Tabs defaultValue="members">
      <TabsList className="w-full">
        <TabsTrigger value="members" className="flex-1">부원 목록 ({members.length})</TabsTrigger>
        {isStaff(role) && (
          <TabsTrigger value="requests" className="flex-1">
            가입 신청 {requests.length > 0 && `(${requests.length})`}
          </TabsTrigger>
        )}
      </TabsList>

      <TabsContent value="members" className="mt-4 space-y-2">
        {members.map(m => {
          const u = m.user as { name: string; department: string } | undefined
          const isMe = m.user_id === userId
          const canManage = role === 'president' && !isMe && m.role !== 'president'
          return (
            <div key={m.id} className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
              <Avatar className="w-9 h-9">
                <AvatarFallback className="bg-teal-50 text-teal-600 text-sm">{u?.name?.[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{u?.name}</span>
                  {isMe && <span className="text-xs text-teal-500">(나)</span>}
                </div>
                <p className="text-xs text-gray-400">{u?.department}</p>
              </div>
              {canManage ? (
                <Select value={m.role} onValueChange={v => { if (v) handleRoleChange(m.id, v as ClubRole, m.user_id) }}>
                  <SelectTrigger className="w-24 h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(ROLE_LABELS) as ClubRole[])
                      .filter(r => r !== 'president')
                      .map(r => (
                        <SelectItem key={r} value={r} className="text-xs">{ROLE_LABELS[r]}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              ) : (
                <Badge className={`text-xs ${ROLE_COLORS[m.role]}`} variant="secondary">
                  {ROLE_LABELS[m.role]}
                </Badge>
              )}
              {canManage && (
                <Button
                  variant="ghost" size="icon"
                  className="w-7 h-7 text-red-400 hover:text-red-600 hover:bg-red-50"
                  onClick={() => handleKick(m.id, m.user_id)}
                >
                  <UserMinus className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          )
        })}
      </TabsContent>

      {isStaff(role) && (
        <TabsContent value="requests" className="mt-4 space-y-2">
          {requests.length === 0 ? (
            <p className="text-center text-gray-400 py-8 text-sm">대기 중인 신청이 없습니다.</p>
          ) : requests.map(req => {
            const u = req.user as { name: string; department: string; student_id: string } | undefined
            return (
              <div key={req.id} className="bg-white rounded-xl border border-gray-200 p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <Avatar className="w-9 h-9">
                    <AvatarFallback className="bg-teal-50 text-teal-600 text-sm">{u?.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">{u?.name}</p>
                    <p className="text-xs text-gray-400">{u?.department} · {u?.student_id}</p>
                  </div>
                </div>
                {req.intro && <p className="text-sm text-gray-600 bg-gray-50 rounded p-2">{req.intro}</p>}
                <div className="flex gap-2 pt-1">
                  <Button size="sm" className="flex-1 bg-teal-600 hover:bg-teal-700 h-8" onClick={() => handleApprove(req)}>
                    <UserCheck className="w-3.5 h-3.5 mr-1" /> 승인
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1 h-8 text-red-500 border-red-200 hover:bg-red-50" onClick={() => handleReject(req)}>
                    <UserX className="w-3.5 h-3.5 mr-1" /> 거절
                  </Button>
                </div>
              </div>
            )
          })}
        </TabsContent>
      )}
    </Tabs>
  )
}
