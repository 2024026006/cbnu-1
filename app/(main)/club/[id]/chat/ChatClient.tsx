'use client'

import { useEffect, useRef, useState } from 'react'
import { Send, Image as ImageIcon } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import type { Message, ClubRole } from '@/types'
import { format } from 'date-fns'

const canSend = (r: ClubRole | null) => r && !['on_leave', 'graduate'].includes(r)

export default function ChatClient({
  roomId, roomType, messages: initialMessages, role, userId,
}: {
  roomId: string
  roomType: 'club' | 'subgroup'
  messages: Message[]
  role: ClubRole | null
  userId: string
}) {
  const [messages, setMessages] = useState(initialMessages)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    const channel = supabase
      .channel(`chat:${roomId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `room_id=eq.${roomId}`,
      }, async payload => {
        const newMsg = payload.new as Message
        if (newMsg.sender_id === userId) return
        const { data: sender } = await supabase.from('users').select('id,name,department').eq('id', newMsg.sender_id).single()
        setMessages(prev => [...prev, { ...newMsg, sender: sender ?? undefined }] as Message[])
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [roomId])

  const handleSend = async () => {
    if (!input.trim() || sending) return
    setSending(true)
    const optimistic: Message = {
      id: `tmp-${Date.now()}`,
      room_id: roomId,
      room_type: roomType,
      sender_id: userId,
      content: input,
      image_url: null,
      created_at: new Date().toISOString(),
      sender: undefined,
    }
    setMessages(prev => [...prev, optimistic])
    setInput('')

    await supabase.from('messages').insert({
      room_id: roomId,
      room_type: roomType,
      sender_id: userId,
      content: optimistic.content,
    })
    setSending(false)
  }

  const grouped = messages.reduce<{ date: string; msgs: Message[] }[]>((acc, msg) => {
    const d = format(new Date(msg.created_at), 'yyyy년 M월 d일')
    if (!acc.length || acc[acc.length - 1].date !== d) acc.push({ date: d, msgs: [] })
    acc[acc.length - 1].msgs.push(msg)
    return acc
  }, [])

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      <div className="flex-1 overflow-y-auto space-y-1 pb-2">
        {grouped.map(({ date, msgs }) => (
          <div key={date}>
            <div className="flex items-center gap-2 my-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-400">{date}</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
            {msgs.map((msg, i) => {
              const isMine = msg.sender_id === userId
              const sender = msg.sender as { name: string } | undefined
              const prevMsg = msgs[i - 1]
              const showAvatar = !isMine && (!prevMsg || prevMsg.sender_id !== msg.sender_id)
              return (
                <div key={msg.id} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
                  <div className="w-8 flex-shrink-0">
                    {showAvatar && !isMine && (
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="text-xs bg-teal-50 text-teal-600">{sender?.name?.[0]}</AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                  <div className={`max-w-[70%] ${isMine ? 'items-end' : 'items-start'} flex flex-col`}>
                    {showAvatar && !isMine && <p className="text-xs text-gray-500 mb-0.5 ml-1">{sender?.name}</p>}
                    <div className={`px-3 py-2 rounded-2xl text-sm ${isMine ? 'bg-teal-500 text-white rounded-br-sm' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'}`}>
                      {msg.content}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5 mx-1">
                      {format(new Date(msg.created_at), 'HH:mm')}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {canSend(role) ? (
        <div className="flex gap-2 pt-3 border-t border-gray-200">
          <input
            className="flex-1 px-4 py-2.5 rounded-full border border-gray-200 text-sm outline-none focus:border-teal-400 bg-white"
            placeholder="메시지를 입력하세요..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
          />
          <Button
            size="icon"
            className="rounded-full bg-teal-500 hover:bg-teal-600 w-10 h-10 flex-shrink-0"
            onClick={handleSend}
            disabled={!input.trim() || sending}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      ) : (
        <div className="pt-3 border-t border-gray-200 text-center text-xs text-gray-400 py-3">
          읽기 전용 모드입니다.
        </div>
      )}
    </div>
  )
}
