import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import ClubTabNav from '@/components/ClubTabNav'
import type { ClubRole } from '@/types'

export default async function ClubLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: club } = await supabase
    .from('clubs')
    .select('id, name, category, cover_image_url')
    .eq('id', id)
    .single()

  if (!club) notFound()

  const { data: membership } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .single()

  const role: ClubRole | null = membership?.role ?? null

  return (
    <div className="space-y-0 -mt-6 -mx-4">
      {/* 동아리 헤더 배너 */}
      <div className="relative bg-gradient-to-r from-teal-600 to-cyan-500 px-4 pt-6 pb-14">
        {club.cover_image_url && (
          <div className="absolute inset-0 opacity-20">
            <img src={club.cover_image_url} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div className="relative">
          <p className="text-teal-100 text-xs">{club.category}</p>
          <h1 className="text-2xl font-bold text-white mt-0.5">{club.name}</h1>
          {role && (
            <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full mt-1 inline-block">
              {roleLabel(role)}
            </span>
          )}
        </div>
      </div>

      {/* 탭 내비게이션 */}
      <ClubTabNav clubId={id} role={role} />

      {/* 페이지 콘텐츠 */}
      <div className="px-4 pt-4 pb-8">{children}</div>
    </div>
  )
}

function roleLabel(role: ClubRole) {
  const map: Record<ClubRole, string> = {
    president: '회장', executive: '임원', treasurer: '총무',
    member: '부원', on_leave: '휴학생', graduate: '졸업생',
  }
  return map[role]
}
