'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Plus, TrendingUp, TrendingDown, Receipt, CheckCircle, Clock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Fee, FeePayment, ClubRole } from '@/types'
import { format } from 'date-fns'

const isTreasurer = (r: ClubRole | null) => r === 'president' || r === 'treasurer'

export default function FeesClient({
  clubId, fees: initialFees, payments: initialPayments, total: initialTotal, role, userId,
}: {
  clubId: string
  fees: Fee[]
  payments: FeePayment[]
  total: number
  role: ClubRole | null
  userId: string
}) {
  const [fees, setFees] = useState(initialFees)
  const [payments, setPayments] = useState(initialPayments)
  const [total, setTotal] = useState(initialTotal)
  const [showFeeForm, setShowFeeForm] = useState(false)
  const [feeType, setFeeType] = useState<'income' | 'expense'>('income')
  const [amount, setAmount] = useState('')
  const [desc, setDesc] = useState('')
  const [loading, setLoading] = useState(false)

  const handleAddFee = async () => {
    if (!amount || !desc) return
    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('fees')
      .insert({ club_id: clubId, type: feeType, amount: parseInt(amount), description: desc, recorded_by: userId })
      .select('*, recorder:users(name)')
      .single()
    if (error) { toast.error('저장 실패'); setLoading(false); return }
    setFees(prev => [data, ...prev])
    setTotal(prev => prev + (feeType === 'income' ? parseInt(amount) : -parseInt(amount)))
    setAmount(''); setDesc(''); setShowFeeForm(false)
    toast.success('회비 내역이 추가되었습니다.')
    setLoading(false)
  }

  const handlePaymentConfirm = async (paymentId: string) => {
    const supabase = createClient()
    await supabase.from('fee_payments')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('id', paymentId)
    setPayments(prev => prev.map(p => p.id === paymentId ? { ...p, status: 'paid', paid_at: new Date().toISOString() } : p))
    toast.success('납부 완료 처리했습니다.')
  }

  return (
    <div className="space-y-4">
      {/* 잔액 요약 */}
      <div className="bg-gradient-to-r from-teal-500 to-cyan-500 rounded-2xl p-5 text-white">
        <p className="text-sm opacity-80">현재 잔액</p>
        <p className="text-3xl font-bold mt-1">{total.toLocaleString()}원</p>
        <div className="flex gap-4 mt-3 text-sm">
          <span className="flex items-center gap-1">
            <TrendingUp className="w-4 h-4" />
            수입 {fees.filter(f => f.type === 'income').reduce((a, f) => a + f.amount, 0).toLocaleString()}원
          </span>
          <span className="flex items-center gap-1">
            <TrendingDown className="w-4 h-4" />
            지출 {fees.filter(f => f.type === 'expense').reduce((a, f) => a + f.amount, 0).toLocaleString()}원
          </span>
        </div>
      </div>

      <Tabs defaultValue="history">
        <TabsList className="w-full">
          <TabsTrigger value="history" className="flex-1">수입/지출 내역</TabsTrigger>
          <TabsTrigger value="payments" className="flex-1">납부 현황</TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="mt-4 space-y-3">
          {isTreasurer(role) && (
            <div>
              {!showFeeForm ? (
                <Button size="sm" className="bg-teal-600 hover:bg-teal-700" onClick={() => setShowFeeForm(true)}>
                  <Plus className="w-4 h-4 mr-1" /> 내역 추가
                </Button>
              ) : (
                <Card>
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex gap-2">
                      <button onClick={() => setFeeType('income')}
                        className={`flex-1 py-1.5 rounded text-sm font-medium ${feeType === 'income' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                        수입
                      </button>
                      <button onClick={() => setFeeType('expense')}
                        className={`flex-1 py-1.5 rounded text-sm font-medium ${feeType === 'expense' ? 'bg-red-400 text-white' : 'bg-gray-100 text-gray-600'}`}>
                        지출
                      </button>
                    </div>
                    <div className="space-y-1">
                      <Label>금액 (원)</Label>
                      <Input type="number" placeholder="50000" value={amount} onChange={e => setAmount(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <Label>항목</Label>
                      <Input placeholder="예: 1학기 회비 수납" value={desc} onChange={e => setDesc(e.target.value)} />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button variant="outline" size="sm" onClick={() => setShowFeeForm(false)}>취소</Button>
                      <Button size="sm" className="bg-teal-600 hover:bg-teal-700" onClick={handleAddFee} disabled={loading}>저장</Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
          {fees.map(fee => {
            const recorder = fee.recorder as { name: string } | undefined
            return (
              <div key={fee.id} className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${fee.type === 'income' ? 'bg-green-100' : 'bg-red-100'}`}>
                  {fee.type === 'income' ? <TrendingUp className="w-4 h-4 text-green-600" /> : <TrendingDown className="w-4 h-4 text-red-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{fee.description}</p>
                  <p className="text-xs text-gray-400">{recorder?.name} · {format(new Date(fee.created_at), 'M/d')}</p>
                </div>
                <span className={`font-semibold text-sm ${fee.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                  {fee.type === 'income' ? '+' : '-'}{fee.amount.toLocaleString()}원
                </span>
              </div>
            )
          })}
          {fees.length === 0 && (
            <p className="text-center text-gray-400 py-8 text-sm">내역이 없습니다.</p>
          )}
        </TabsContent>

        <TabsContent value="payments" className="mt-4 space-y-2">
          {payments.length === 0 ? (
            <p className="text-center text-gray-400 py-8 text-sm">등록된 납부 항목이 없습니다.</p>
          ) : payments.map(p => {
            const u = p.user as { name: string; department: string } | undefined
            const isPaid = p.status === 'paid'
            return (
              <div key={p.id} className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isPaid ? 'bg-green-100' : 'bg-orange-100'}`}>
                  {isPaid ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Clock className="w-4 h-4 text-orange-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{u?.name}</p>
                  <p className="text-xs text-gray-400">{u?.department} · {p.amount.toLocaleString()}원</p>
                </div>
                {isPaid ? (
                  <Badge className="bg-green-100 text-green-700 text-xs" variant="secondary">납부완료</Badge>
                ) : isTreasurer(role) ? (
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handlePaymentConfirm(p.id)}>
                    완료 처리
                  </Button>
                ) : (
                  <Badge className="bg-orange-100 text-orange-700 text-xs" variant="secondary">미납</Badge>
                )}
              </div>
            )
          })}
        </TabsContent>
      </Tabs>
    </div>
  )
}
