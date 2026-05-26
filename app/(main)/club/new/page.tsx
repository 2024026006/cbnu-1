'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ClubCategory } from '@/types'

const CATEGORIES: ClubCategory[] = ['학술', '체육', '문화/예술', '봉사', '기타']

const schema = z.object({
  name: z.string().min(2, '동아리명은 2자 이상이어야 합니다'),
  category: z.enum(['학술', '체육', '문화/예술', '봉사', '기타']),
  description: z.string().min(10, '소개글은 10자 이상이어야 합니다'),
  join_condition: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export default function NewClubPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [category, setCategory] = useState<ClubCategory | ''>('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    let cover_image_url: string | null = null

    if (imageFile) {
      const ext = imageFile.name.split('.').pop()
      const path = `clubs/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('club-images')
        .upload(path, imageFile)
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('club-images').getPublicUrl(path)
        cover_image_url = urlData.publicUrl
      }
    }

    const { data: club, error } = await supabase
      .from('clubs')
      .insert({ ...data, owner_id: user.id, cover_image_url })
      .select()
      .single()

    if (error) {
      toast.error('동아리 개설 중 오류가 발생했습니다.')
      setLoading(false)
      return
    }

    await supabase.from('club_members').insert({
      club_id: club.id,
      user_id: user.id,
      role: 'president',
    })

    toast.success('동아리가 개설되었습니다!')
    router.push(`/club/${club.id}/feed`)
  }

  return (
    <div className="max-w-lg mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>동아리 개설</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-5">
            <div className="space-y-1">
              <Label>동아리명</Label>
              <Input placeholder="동아리 이름을 입력하세요" {...register('name')} />
              {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
            </div>

            <div className="space-y-1">
              <Label>카테고리</Label>
              <Select value={category} onValueChange={v => { if (v) { setCategory(v as ClubCategory); setValue('category', v as ClubCategory) } }}>
                <SelectTrigger><SelectValue placeholder="카테고리 선택" /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.category && <p className="text-xs text-red-500">{errors.category.message}</p>}
            </div>

            <div className="space-y-1">
              <Label>소개글</Label>
              <Textarea placeholder="동아리를 소개해 주세요 (10자 이상)" rows={4} {...register('description')} />
              {errors.description && <p className="text-xs text-red-500">{errors.description.message}</p>}
            </div>

            <div className="space-y-1">
              <Label>가입 조건 (선택)</Label>
              <Input placeholder="예: 충북대 재학생 누구나" {...register('join_condition')} />
            </div>

            <div className="space-y-2">
              <Label>대표 이미지 (선택)</Label>
              <input type="file" accept="image/*" onChange={handleImage} className="text-sm" />
              {imagePreview && (
                <img src={imagePreview} alt="preview" className="w-full h-40 object-cover rounded-lg" />
              )}
            </div>

            <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading}>
              {loading ? '개설 중...' : '동아리 개설하기'}
            </Button>
          </CardContent>
        </form>
      </Card>
    </div>
  )
}
