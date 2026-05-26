'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const schema = z.object({
  email: z.string().email().refine(v => v.endsWith('@chungbuk.ac.kr'), {
    message: '충북대 이메일을 입력하세요',
  }),
})
type FormData = z.infer<typeof schema>

export default function ResetPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
    })
    setLoading(false)
    if (error) { toast.error(error.message); return }
    setSent(true)
    toast.success('비밀번호 재설정 메일을 발송했습니다.')
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl text-center">비밀번호 재설정</CardTitle>
      </CardHeader>
      {sent ? (
        <CardContent className="text-center py-6 space-y-3">
          <p className="text-gray-600">이메일을 확인해 주세요.</p>
          <Link href="/login" className="text-teal-600 hover:underline text-sm">로그인으로 돌아가기</Link>
        </CardContent>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>학교 이메일</Label>
              <Input type="email" placeholder="example@chungbuk.ac.kr" {...register('email')} />
              {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading}>
              {loading ? '전송 중...' : '재설정 메일 전송'}
            </Button>
            <Link href="/login" className="text-sm text-teal-600 hover:underline">로그인으로 돌아가기</Link>
          </CardFooter>
        </form>
      )}
    </Card>
  )
}
