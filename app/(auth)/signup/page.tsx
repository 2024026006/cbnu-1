'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const DEPARTMENTS = [
  '컴퓨터공학과','소프트웨어학과','전기공학부','기계공학부','화학공학과',
  '경영학부','경제학과','영어영문학과','국어국문학과','수학과','물리학과',
  '화학과','생명과학과','행정학과','법학과','의학과','간호학과','기타',
]

const schema = z.object({
  name: z.string().min(2, '이름은 2자 이상이어야 합니다'),
  email: z.string().email().refine(v => v.endsWith('@chungbuk.ac.kr'), {
    message: '충북대 이메일(@chungbuk.ac.kr)만 허용됩니다',
  }),
  password: z.string().min(8, '비밀번호는 8자 이상이어야 합니다'),
  department: z.string().min(1, '학과를 선택하세요'),
  student_id: z.string().min(7, '올바른 학번을 입력하세요'),
  phone: z.string().min(10, '올바른 연락처를 입력하세요'),
  is_president: z.boolean(),
})

type FormData = z.infer<typeof schema>

export default function SignupPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [department, setDepartment] = useState('')
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { is_president: false },
  })

  const isPresident = watch('is_president')

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    const supabase = createClient()

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { name: data.name },
      },
    })

    if (authError) {
      toast.error(authError.message)
      setLoading(false)
      return
    }

    if (authData.user) {
      const { error: profileError } = await supabase.from('users').insert({
        id: authData.user.id,
        email: data.email,
        name: data.name,
        department: data.department,
        student_id: data.student_id,
        phone: data.phone,
      })
      if (profileError) {
        toast.error('프로필 저장 중 오류가 발생했습니다.')
        setLoading(false)
        return
      }
    }

    setLoading(false)
    toast.success('인증 메일을 발송했습니다. 이메일을 확인해 주세요.')

    if (data.is_president) {
      router.push('/club/new')
    } else {
      router.push('/clubs')
    }
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl text-center">회원가입</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label>이름</Label>
            <Input placeholder="홍길동" {...register('name')} />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>
          <div className="space-y-1">
            <Label>학교 이메일</Label>
            <Input type="email" placeholder="example@chungbuk.ac.kr" {...register('email')} />
            {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
          </div>
          <div className="space-y-1">
            <Label>비밀번호</Label>
            <Input type="password" placeholder="8자 이상" {...register('password')} />
            {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
          </div>
          <div className="space-y-1">
            <Label>학과</Label>
            <Select value={department} onValueChange={(v) => { if (v) { setDepartment(v); setValue('department', v) } }}>
              <SelectTrigger>
                <SelectValue placeholder="학과 선택" />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.department && <p className="text-xs text-red-500">{errors.department.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>학번</Label>
              <Input placeholder="2024XXXXXXX" {...register('student_id')} />
              {errors.student_id && <p className="text-xs text-red-500">{errors.student_id.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>연락처</Label>
              <Input placeholder="010-0000-0000" {...register('phone')} />
              {errors.phone && <p className="text-xs text-red-500">{errors.phone.message}</p>}
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer select-none p-3 rounded-lg border border-teal-200 bg-teal-50">
            <input
              type="checkbox"
              className="w-4 h-4 accent-teal-600"
              {...register('is_president')}
            />
            <span className="text-sm font-medium text-teal-800">저는 동아리 회장입니다</span>
          </label>
          {isPresident && (
            <p className="text-xs text-teal-600 bg-teal-50 p-2 rounded">
              가입 후 동아리 개설 페이지로 이동합니다.
            </p>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading}>
            {loading ? '가입 중...' : '회원가입'}
          </Button>
          <p className="text-sm text-center text-gray-500">
            이미 계정이 있으신가요?{' '}
            <Link href="/login" className="text-teal-600 hover:underline font-medium">로그인</Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
