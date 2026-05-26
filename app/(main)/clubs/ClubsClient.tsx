'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Search, Users, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { Club, ClubCategory } from '@/types'

const CATEGORIES: ClubCategory[] = ['학술', '체육', '문화/예술', '봉사', '기타']
const CATEGORY_COLORS: Record<ClubCategory, string> = {
  '학술': 'bg-blue-100 text-blue-700',
  '체육': 'bg-green-100 text-green-700',
  '문화/예술': 'bg-purple-100 text-purple-700',
  '봉사': 'bg-orange-100 text-orange-700',
  '기타': 'bg-gray-100 text-gray-700',
}

export default function ClubsClient({ initialClubs }: { initialClubs: Club[] }) {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<ClubCategory | 'all'>('all')

  const filtered = initialClubs.filter(club => {
    const matchesQuery = club.name.toLowerCase().includes(query.toLowerCase()) ||
      club.description.toLowerCase().includes(query.toLowerCase())
    const matchesCategory = activeCategory === 'all' || club.category === activeCategory
    return matchesQuery && matchesCategory
  })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">동아리 탐색</h2>
        <Link href="/club/new" className={buttonVariants({ size: 'sm' }) + ' bg-teal-600 hover:bg-teal-700'}>
          <Plus className="w-4 h-4 mr-1" />동아리 개설
        </Link>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          className="pl-9"
          placeholder="동아리 이름 또는 키워드 검색"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>

      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setActiveCategory('all')}
          className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${activeCategory === 'all' ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >전체</button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${activeCategory === cat ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >{cat}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>검색 결과가 없습니다.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map(club => (
            <Link key={club.id} href={`/club/${club.id}/feed`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">{club.name}</h3>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{club.description}</p>
                    </div>
                    {club.cover_image_url && (
                      <img src={club.cover_image_url} alt="" className="w-12 h-12 rounded-lg object-cover ml-3 flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge className={`text-xs ${CATEGORY_COLORS[club.category]}`} variant="secondary">
                      {club.category}
                    </Badge>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Users className="w-3 h-3" />{club.member_count ?? 0}명
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
