import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ChatClient from './ChatClient'

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('club_members').select('role').eq('club_id', id).eq('user_id', user.id).single()

  const { data: messages } = await supabase
    .from('messages')
    .select('*, sender:users(id, name, department)')
    .eq('room_id', id)
    .eq('room_type', 'club')
    .order('created_at', { ascending: true })
    .limit(100)

  return (
    <ChatClient
      roomId={id}
      roomType="club"
      messages={messages ?? []}
      role={membership?.role ?? null}
      userId={user.id}
    />
  )
}
