'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Heart, MessageCircle, Paperclip, Megaphone, Plus, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import type { Post, ClubRole } from '@/types'
import { formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'

const isStaff = (role: ClubRole | null) =>
  role === 'president' || role === 'executive' || role === 'treasurer'

export default function FeedClient({
  clubId, posts: initialPosts, role, userId,
}: {
  clubId: string
  posts: Post[]
  role: ClubRole | null
  userId: string
}) {
  const router = useRouter()
  const [posts, setPosts] = useState(initialPosts)
  const [showForm, setShowForm] = useState(false)
  const [isNotice, setIsNotice] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  const notices = posts.filter(p => p.type === 'notice')
  const general = posts.filter(p => p.type === 'post')

  const handleSubmit = async () => {
    if (!content.trim()) return
    setLoading(true)
    const supabase = createClient()

    const { data, error } = await supabase
      .from('posts')
      .insert({
        club_id: clubId,
        author_id: userId,
        type: isNotice ? 'notice' : 'post',
        title: isNotice ? title : '',
        content,
      })
      .select(`*, author:users(id, name, department)`)
      .single()

    if (error) { toast.error('게시글 작성 실패'); setLoading(false); return }

    if (isNotice) {
      await supabase.from('notifications').insert({
        user_id: userId,
        type: 'new_notice',
        payload: { club_id: clubId, post_id: data.id, title },
      })
    }

    setPosts(prev => [{ ...data, like_count: 0, comment_count: 0, is_liked: false }, ...prev])
    setContent(''); setTitle(''); setShowForm(false)
    toast.success('게시글이 작성되었습니다.')
    setLoading(false)
  }

  const handleLike = async (postId: string, isLiked: boolean) => {
    const supabase = createClient()
    if (isLiked) {
      await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId)
    } else {
      await supabase.from('post_likes').insert({ post_id: postId, user_id: userId })
    }
    setPosts(prev => prev.map(p =>
      p.id === postId
        ? { ...p, is_liked: !isLiked, like_count: (p.like_count ?? 0) + (isLiked ? -1 : 1) }
        : p
    ))
  }

  return (
    <div className="space-y-4">
      {/* 공지 고정 영역 */}
      {notices.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
            <Megaphone className="w-3.5 h-3.5" /> 공지사항
          </h3>
          {notices.map(post => (
            <PostCard key={post.id} post={post} userId={userId} onLike={handleLike} isNotice />
          ))}
        </div>
      )}

      {/* 글쓰기 버튼 */}
      {role && !['on_leave', 'graduate'].includes(role) && (
        <div>
          {!showForm ? (
            <button
              onClick={() => setShowForm(true)}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-white border border-gray-200 text-gray-400 hover:border-teal-300 hover:text-teal-500 transition-colors"
            >
              <Avatar className="w-8 h-8"><AvatarFallback className="text-xs bg-teal-50 text-teal-600">나</AvatarFallback></Avatar>
              <span className="text-sm">무엇이든 공유하세요...</span>
            </button>
          ) : (
            <div className="bg-white rounded-xl border border-teal-200 p-4 space-y-3">
              {isStaff(role) && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setIsNotice(false)}
                    className={`px-3 py-1 rounded-full text-xs font-medium ${!isNotice ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                  >일반 게시글</button>
                  <button
                    onClick={() => setIsNotice(true)}
                    className={`px-3 py-1 rounded-full text-xs font-medium ${isNotice ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}
                  >📢 공지사항</button>
                </div>
              )}
              {isNotice && (
                <Input placeholder="공지 제목" value={title} onChange={e => setTitle(e.target.value)} />
              )}
              <Textarea
                placeholder="내용을 입력하세요..."
                rows={4}
                value={content}
                onChange={e => setContent(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => { setShowForm(false); setContent(''); setTitle('') }}>
                  <X className="w-3.5 h-3.5" />
                </Button>
                <Button size="sm" className="bg-teal-600 hover:bg-teal-700" onClick={handleSubmit} disabled={loading}>
                  {loading ? '작성 중...' : '게시'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 일반 게시글 */}
      <div className="space-y-3">
        {general.map(post => (
          <PostCard key={post.id} post={post} userId={userId} onLike={handleLike} />
        ))}
        {general.length === 0 && notices.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-sm">아직 게시글이 없습니다.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function PostCard({ post, userId, onLike, isNotice = false }: {
  post: Post
  userId: string
  onLike: (id: string, liked: boolean) => void
  isNotice?: boolean
}) {
  const author = post.author as { name: string; department: string } | undefined

  return (
    <div className={`bg-white rounded-xl border p-4 space-y-3 ${isNotice ? 'border-orange-200 bg-orange-50' : 'border-gray-200'}`}>
      <div className="flex items-center gap-2">
        <Avatar className="w-8 h-8">
          <AvatarFallback className="text-xs bg-teal-50 text-teal-600">
            {author?.name?.[0] ?? 'U'}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium">{author?.name}</p>
          <p className="text-xs text-gray-400">
            {author?.department} · {formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: ko })}
          </p>
        </div>
        {isNotice && <Badge className="ml-auto bg-orange-100 text-orange-700 text-xs">공지</Badge>}
      </div>
      {post.title && <h3 className="font-semibold text-gray-800">{post.title}</h3>}
      <p className="text-sm text-gray-700 whitespace-pre-wrap">{post.content}</p>
      <div className="flex items-center gap-4 pt-1 border-t border-gray-100">
        <button
          onClick={() => onLike(post.id, !!post.is_liked)}
          className={`flex items-center gap-1 text-xs transition-colors ${post.is_liked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'}`}
        >
          <Heart className={`w-4 h-4 ${post.is_liked ? 'fill-current' : ''}`} />
          {post.like_count ?? 0}
        </button>
        <span className="flex items-center gap-1 text-xs text-gray-400">
          <MessageCircle className="w-4 h-4" />
          {post.comment_count ?? 0}
        </span>
      </div>
    </div>
  )
}
