import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import FeesClient from './FeesClient'

export default async function FeesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('club_members').select('role').eq('club_id', id).eq('user_id', user.id).single()

  const { data: fees } = await supabase
    .from('fees')
    .select('*, recorder:users(name)')
    .eq('club_id', id)
    .order('created_at', { ascending: false })

  const { data: payments } = await supabase
    .from('fee_payments')
    .select('*, user:users(id, name, department)')
    .eq('club_id', id)
    .order('due_date')

  const total = (fees ?? []).reduce((acc, f) => acc + (f.type === 'income' ? f.amount : -f.amount), 0)

  return (
    <FeesClient
      clubId={id}
      fees={fees ?? []}
      payments={payments ?? []}
      total={total}
      role={membership?.role ?? null}
      userId={user.id}
    />
  )
}
