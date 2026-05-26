import { createClient } from '@/lib/supabase/server'
import ClubsClient from './ClubsClient'

export default async function ClubsPage() {
  const supabase = await createClient()
  const { data: clubs } = await supabase
    .from('clubs')
    .select('*, club_members(count)')
    .order('created_at', { ascending: false })

  const clubsWithCount = (clubs ?? []).map(c => ({
    ...c,
    member_count: Array.isArray(c.club_members) ? c.club_members[0]?.count ?? 0 : 0,
    club_members: undefined,
  }))

  return <ClubsClient initialClubs={clubsWithCount} />
}
