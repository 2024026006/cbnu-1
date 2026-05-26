import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import ClubDetailClient from './ClubDetailClient'

export default async function ClubDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: club } = await supabase
    .from('clubs')
    .select('*, club_members(count)')
    .eq('id', id)
    .single()

  if (!club) notFound()

  const { data: membership } = await supabase
    .from('club_members').select('role').eq('club_id', id).eq('user_id', user.id).single()

  const { data: myRequest } = await supabase
    .from('join_requests')
    .select('status')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  const { data: profile } = await supabase
    .from('users').select('name, phone, department, student_id').eq('id', user.id).single()

  return (
    <ClubDetailClient
      club={{ ...club, member_count: Array.isArray(club.club_members) ? club.club_members[0]?.count ?? 0 : 0, club_members: undefined }}
      membership={membership}
      myRequest={myRequest}
      profile={profile}
      userId={user.id}
    />
  )
}
