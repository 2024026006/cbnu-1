'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Users, ArrowRight, CheckCircle, Clock, XCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button, buttonVariants } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Club, ClubMember, ClubRole } from '@/types'

const CATEGORY_COLORS: Record<string, string> = {
  '학술': 'bg-blue-100 text-blue-700', '체육': 'bg-green-100 text-green-700',
  '문화/예술': 'bg-purple-100 text-purple-700', '봉사': 'bg-orange-100 text-orange-700', '기타': 'bg-gray-100 text-gray-700',
}

export default function ClubDetailClient({
  club, membership, myRequest, profile, userId,
}: {
  club: Club
  membership: { role: ClubRole } | null
  myRequest: { status: string } | null
  profile: { name: string; phone: string; department: string; student_id: string } | null
  userId: string
}) {
  const router = useRouter()
  const [showJoinModal, setShowJoinModal] = useState(false)
  const [intro, setIntro] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [requestStatus, setRequestStatus] = useState(myRequest?.status ?? null)

  const handleJoin = async () => {
    setSubmitting(true)
    const supabase = createClient()
    const { error } = await supabase.from('join_requests').insert({
      club_id: club.id, user_id: userId, intro,
    })
    if (error) { toast.error('신청 중 오류가 발생했습니다.'); setSubmitting(false); return }
    setRequestStatus('pending')
    setShowJoinModal(false)
    toast.success('가입 신청이 완료되었습니다.')
    setSubmitting(false)
  }

  return (
    <div className="space-y-5">
      {club.cover_image_url && (
        <div className="w-full h-48 rounded-2xl overflow-hidden">
          <img src={club.cover_image_url} alt={club.name} className="w-full h-full object-cover" />
        </div>
      )}
      <div>
        <div className="flex items-start justify-between">
          <div>
            <Badge className={`text-xs mb-2 ${CATEGORY_COLORS[club.category] ?? ''}`} variant="secondary">
              {club.category}
            </Badge>
            <h1 className="text-2xl font-bold text-gray-900">{club.name}</h1>
          </div>
          <span className="text-sm text-gray-400 flex items-center gap-1 mt-1">
            <Users className="w-4 h-4" />{club.member_count ?? 0}명
          </span>
        </div>
        <p className="text-gray-600 mt-3 leading-relaxed">{club.description}</p>
        {club.join_condition && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 font-medium">가입 조건</p>
            <p className="text-sm text-gray-700 mt-0.5">{club.join_condition}</p>
          </div>
        )}
      </div>

      <div className="pt-2">
        {membership ? (
          <Link href={`/club/${club.id}/feed`} className={buttonVariants() + ' w-full bg-teal-600 hover:bg-teal-700 justify-center'}>
            동아리 방으로 이동 <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        ) : requestStatus === 'pending' ? (
          <div className="flex items-center justify-center gap-2 py-3 text-orange-500 bg-orange-50 rounded-xl">
            <Clock className="w-4 h-4" /><span className="text-sm font-medium">가입 신청 검토 중</span>
          </div>
        ) : requestStatus === 'rejected' ? (
          <div className="flex items-center justify-center gap-2 py-3 text-red-500 bg-red-50 rounded-xl">
            <XCircle className="w-4 h-4" /><span className="text-sm font-medium">가입이 거절되었습니다.</span>
          </div>
        ) : (
          <Button className="w-full bg-teal-600 hover:bg-teal-700" onClick={() => setShowJoinModal(true)}>
            가입 신청하기
          </Button>
        )}
      </div>

      <Dialog open={showJoinModal} onOpenChange={setShowJoinModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{club.name} 가입 신청</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[['이름', profile?.name], ['학과', profile?.department], ['학번', profile?.student_id], ['연락처', profile?.phone]].map(([label, value]) => (
                <div key={label} className="bg-gray-50 rounded-lg p-2.5">
                  <p className="text-xs text-gray-400">{label}</p>
                  <p className="font-medium text-gray-800 mt-0.5">{value}</p>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">자기소개 (선택)</label>
              <Textarea
                placeholder="동아리에 지원하는 이유나 자기소개를 적어주세요."
                rows={3}
                value={intro}
                onChange={e => setIntro(e.target.value)}
              />
            </div>
            <Button className="w-full bg-teal-600 hover:bg-teal-700" onClick={handleJoin} disabled={submitting}>
              {submitting ? '신청 중...' : '신청하기'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
