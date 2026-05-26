'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Plus, Users2, MessageCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Subgroup, ClubRole } from '@/types'

const isStaff = (r: ClubRole | null) => r === 'president' || r === 'executive' || r === 'treasurer'

export default function SubgroupsClient({
  clubId, subgroups: initialSubgroups, role, userId,
}: {
  clubId: string
  subgroups: Subgroup[]
  role: ClubRole | null
  userId: string
}) {
  const [subgroups, setSubgroups] = useState(initialSubgroups)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    if (!name.trim()) return
    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('subgroups')
      .insert({ club_id: clubId, name, description, owner_id: userId })
      .select()
      .single()

    if (error) { toast.error('소모임 생성 실패'); setLoading(false); return }

    await supabase.from('subgroup_members').insert({ subgroup_id: data.id, user_id: userId })
    setSubgroups(prev => [{ ...data, member_count: 1, is_member: true }, ...prev])
    setName(''); setDescription(''); setShowForm(false)
    toast.success('소모임이 생성되었습니다.')
    setLoading(false)
  }

  const handleJoin = async (sgId: string) => {
    const supabase = createClient()
    await supabase.from('subgroup_members').insert({ subgroup_id: sgId, user_id: userId })
    setSubgroups(prev => prev.map(sg =>
      sg.id === sgId ? { ...sg, is_member: true, member_count: (sg.member_count ?? 0) + 1 } : sg
    ))
    toast.success('소모임에 가입했습니다.')
  }

  const handleLeave = async (sgId: string) => {
    const supabase = createClient()
    await supabase.from('subgroup_members').delete().eq('subgroup_id', sgId).eq('user_id', userId)
    setSubgroups(prev => prev.map(sg =>
      sg.id === sgId ? { ...sg, is_member: false, member_count: (sg.member_count ?? 1) - 1 } : sg
    ))
    toast.success('소모임에서 나왔습니다.')
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-700">소모임 / TF</h3>
        {isStaff(role) && (
          <Button size="sm" className="bg-teal-600 hover:bg-teal-700" onClick={() => setShowForm(v => !v)}>
            <Plus className="w-4 h-4 mr-1" /> 소모임 만들기
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <div className="space-y-1">
              <Label>소모임 이름</Label>
              <Input placeholder="소모임 이름" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>소개</Label>
              <Textarea placeholder="소모임 소개" rows={2} value={description} onChange={e => setDescription(e.target.value)} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>취소</Button>
              <Button size="sm" className="bg-teal-600 hover:bg-teal-700" onClick={handleCreate} disabled={loading}>만들기</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {subgroups.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Users2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">등록된 소모임이 없습니다.</p>
        </div>
      ) : subgroups.map(sg => (
        <Card key={sg.id}>
          <CardContent className="pt-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-gray-800">{sg.name}</h4>
                  {sg.is_member && <Badge className="text-xs bg-teal-100 text-teal-700" variant="secondary">참여중</Badge>}
                </div>
                {sg.description && <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{sg.description}</p>}
                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                  <Users2 className="w-3 h-3" />{sg.member_count ?? 0}명
                </p>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                {sg.is_member && (
                  <Link
                    href={`/club/${clubId}/subgroups/${sg.id}/chat`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' }) + ' h-7 text-xs'}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </Link>
                )}
                {sg.is_member ? (
                  <Button variant="outline" size="sm" className="h-7 text-xs text-gray-500" onClick={() => handleLeave(sg.id)}>
                    나가기
                  </Button>
                ) : (
                  <Button size="sm" className="h-7 text-xs bg-teal-600 hover:bg-teal-700" onClick={() => handleJoin(sg.id)}>
                    참여
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
