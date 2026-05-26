import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MembersClient from './MembersClient'

export default async function MembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: members } = await supabase
    .from('club_members')
    .select('*, user:users(id, name, department, student_id, phone)')
    .eq('club_id', id)
    .order('joined_at')

  const { data: membership } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .single()

  const { data: requests } = membership?.role === 'president' || membership?.role === 'executive' || membership?.role === 'treasurer'
    ? await supabase
        .from('join_requests')
        .select('*, user:users(id, name, department, student_id, phone)')
        .eq('club_id', id)
        .eq('status', 'pending')
        .order('created_at')
    : { data: [] }

  return (
    <MembersClient
      clubId={id}
      members={members ?? []}
      requests={requests ?? []}
      role={membership?.role ?? null}
      userId={user.id}
    />
  )
}
