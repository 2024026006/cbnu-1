import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SubgroupsClient from './SubgroupsClient'

export default async function SubgroupsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('club_members').select('role').eq('club_id', id).eq('user_id', user.id).single()

  const { data: subgroups } = await supabase
    .from('subgroups')
    .select('*, subgroup_members(count)')
    .eq('club_id', id)
    .order('created_at', { ascending: false })

  const { data: myMemberships } = await supabase
    .from('subgroup_members')
    .select('subgroup_id')
    .eq('user_id', user.id)

  const mySet = new Set((myMemberships ?? []).map(m => m.subgroup_id))

  const enriched = (subgroups ?? []).map(sg => ({
    ...sg,
    member_count: Array.isArray(sg.subgroup_members) ? sg.subgroup_members[0]?.count ?? 0 : 0,
    is_member: mySet.has(sg.id),
    subgroup_members: undefined,
  }))

  return (
    <SubgroupsClient
      clubId={id}
      subgroups={enriched}
      role={membership?.role ?? null}
      userId={user.id}
    />
  )
}
