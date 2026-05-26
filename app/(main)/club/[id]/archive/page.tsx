import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ArchiveClient from './ArchiveClient'

export default async function ArchivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('club_members').select('role').eq('club_id', id).eq('user_id', user.id).single()

  const { data: files } = await supabase
    .from('archives')
    .select('*, uploader:users(name)')
    .eq('club_id', id)
    .order('created_at', { ascending: false })

  return (
    <ArchiveClient
      clubId={id}
      files={files ?? []}
      role={membership?.role ?? null}
      userId={user.id}
    />
  )
}
