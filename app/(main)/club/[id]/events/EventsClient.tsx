'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, Calendar } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import type { ClubEvent, ClubRole } from '@/types'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

const isStaff = (r: ClubRole | null) => r === 'president' || r === 'executive' || r === 'treasurer'
const canRespond = (r: ClubRole | null) => r && !['graduate'].includes(r)

export default function EventsClient({
  clubId, events: initialEvents, myResponses, allResponses, role, userId,
}: {
  clubId: string
  events: ClubEvent[]
  myResponses: { event_id: string; option_id: string }[]
  allResponses: { event_id: string; option_id: string }[]
  role: ClubRole | null
  userId: string
}) {
  const [events, setEvents] = useState(initialEvents)
  const [responses, setResponses] = useState(myResponses)
  const [allResp, setAllResp] = useState(allResponses)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [loading, setLoading] = useState(false)

  const handleAddEvent = async () => {
    const validOptions = options.filter(o => o.trim())
    if (!title.trim() || validOptions.length < 2 || !deadline) {
      toast.error('제목, 날짜 옵션(최소 2개), 마감일을 입력하세요.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { data: event, error } = await supabase
      .from('events')
      .insert({ club_id: clubId, author_id: userId, title, description, deadline })
      .select().single()

    if (error) { toast.error('행사 생성 실패'); setLoading(false); return }

    const { data: opts } = await supabase
      .from('event_options')
      .insert(validOptions.map(label => ({ event_id: event.id, label })))
      .select()

    setEvents(prev => [{ ...event, options: opts ?? [] }, ...prev])
    setTitle(''); setDescription(''); setDeadline(''); setOptions(['', '']); setShowForm(false)
    toast.success('행사 수요조사가 등록되었습니다.')
    setLoading(false)
  }

  const handleResponse = async (eventId: string, optionId: string) => {
    const supabase = createClient()
    const existing = responses.find(r => r.event_id === eventId && r.option_id === optionId)
    if (existing) {
      await supabase.from('event_responses').delete()
        .eq('event_id', eventId).eq('user_id', userId).eq('option_id', optionId)
      setResponses(prev => prev.filter(r => !(r.event_id === eventId && r.option_id === optionId)))
      setAllResp(prev => prev.filter(r => !(r.event_id === eventId && r.option_id === optionId && true)))
    } else {
      await supabase.from('event_responses').insert({ event_id: eventId, user_id: userId, option_id: optionId })
      setResponses(prev => [...prev, { event_id: eventId, option_id: optionId }])
      setAllResp(prev => [...prev, { event_id: eventId, option_id: optionId }])
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-700">행사 수요조사</h3>
        {isStaff(role) && (
          <Button size="sm" className="bg-teal-600 hover:bg-teal-700" onClick={() => setShowForm(v => !v)}>
            <Plus className="w-4 h-4 mr-1" />수요조사 만들기
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <div className="space-y-1">
              <Label>제목</Label>
              <Input placeholder="행사명 또는 일정 제목" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>설명 (선택)</Label>
              <Textarea placeholder="행사에 대한 설명" rows={2} value={description} onChange={e => setDescription(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>날짜 옵션</Label>
              {options.map((opt, i) => (
                <div key={i} className="flex gap-2">
                  <Input placeholder={`옵션 ${i + 1}`} value={opt} onChange={e => setOptions(prev => prev.map((o, j) => j === i ? e.target.value : o))} />
                  {i >= 2 && (
                    <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setOptions(prev => prev.filter((_, j) => j !== i))}>
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </Button>
                  )}
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => setOptions(prev => [...prev, ''])}>
                + 옵션 추가
              </Button>
            </div>
            <div className="space-y-1">
              <Label>마감일</Label>
              <Input type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>취소</Button>
              <Button size="sm" className="bg-teal-600 hover:bg-teal-700" onClick={handleAddEvent} disabled={loading}>등록</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {events.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">등록된 행사가 없습니다.</p>
        </div>
      ) : events.map(event => {
        const isClosed = event.is_closed || new Date(event.deadline) < new Date()
        const totalForEvent = allResp.filter(r => r.event_id === event.id).length
        return (
          <Card key={event.id}>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold">{event.title}</h4>
                  {event.description && <p className="text-xs text-gray-500 mt-0.5">{event.description}</p>}
                  <p className="text-xs text-gray-400 mt-1">
                    마감: {format(new Date(event.deadline), 'M월 d일 HH:mm', { locale: ko })}
                    {isClosed && <span className="ml-2 text-red-400">마감됨</span>}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                {(event.options ?? []).map(opt => {
                  const count = allResp.filter(r => r.event_id === event.id && r.option_id === opt.id).length
                  const isSelected = responses.some(r => r.event_id === event.id && r.option_id === opt.id)
                  const pct = totalForEvent > 0 ? Math.round((count / totalForEvent) * 100) : 0
                  return (
                    <button
                      key={opt.id}
                      disabled={isClosed || !canRespond(role)}
                      onClick={() => handleResponse(event.id, opt.id)}
                      className={`w-full text-left p-2.5 rounded-lg border text-sm transition-colors ${isSelected ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-teal-300'} ${isClosed ? 'cursor-default' : ''}`}
                    >
                      <div className="flex justify-between mb-1">
                        <span className={isSelected ? 'text-teal-700 font-medium' : 'text-gray-700'}>{opt.label}</span>
                        <span className="text-xs text-gray-400">{count}명 ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-teal-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
