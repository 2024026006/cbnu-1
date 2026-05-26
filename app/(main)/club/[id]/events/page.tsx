import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import EventsClient from './EventsClient'

export default async function EventsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('club_members').select('role').eq('club_id', id).eq('user_id', user.id).single()

  const { data: events } = await supabase
    .from('events')
    .select('*, options:event_options(*)')
    .eq('club_id', id)
    .order('created_at', { ascending: false })

  const { data: myResponses } = await supabase
    .from('event_responses')
    .select('event_id, option_id')
    .eq('user_id', user.id)

  const { data: allResponses } = await supabase
    .from('event_responses')
    .select('event_id, option_id')

  return (
    <EventsClient
      clubId={id}
      events={events ?? []}
      myResponses={myResponses ?? []}
      allResponses={allResponses ?? []}
      role={membership?.role ?? null}
      userId={user.id}
    />
  )
}
