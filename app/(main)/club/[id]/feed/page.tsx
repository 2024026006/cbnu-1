import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import FeedClient from './FeedClient'

export default async function FeedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .single()

  const { data: posts } = await supabase
    .from('posts')
    .select(`
      *,
      author:users(id, name, department),
      attachments:post_attachments(*),
      like_count:post_likes(count),
      comment_count:comments(count)
    `)
    .eq('club_id', id)
    .is('subgroup_id', null)
    .order('type', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(30)

  const { data: likedPosts } = await supabase
    .from('post_likes')
    .select('post_id')
    .eq('user_id', user.id)

  const likedSet = new Set((likedPosts ?? []).map(l => l.post_id))

  const enriched = (posts ?? []).map(p => ({
    ...p,
    like_count: Array.isArray(p.like_count) ? p.like_count[0]?.count ?? 0 : 0,
    comment_count: Array.isArray(p.comment_count) ? p.comment_count[0]?.count ?? 0 : 0,
    is_liked: likedSet.has(p.id),
  }))

  return (
    <FeedClient
      clubId={id}
      posts={enriched}
      role={membership?.role ?? null}
      userId={user.id}
    />
  )
}
