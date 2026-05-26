'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Upload, Download, Folder, FileText, Image, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import type { Archive, ClubRole } from '@/types'
import { format } from 'date-fns'

const canUpload = (r: ClubRole | null) => r && !['on_leave', 'graduate'].includes(r)

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`
}

const FILE_ICON: Record<string, React.ReactNode> = {
  image: <Image className="w-4 h-4 text-blue-400" />,
  default: <FileText className="w-4 h-4 text-gray-400" />,
}

export default function ArchiveClient({
  clubId, files: initialFiles, role, userId,
}: {
  clubId: string
  files: Archive[]
  role: ClubRole | null
  userId: string
}) {
  const [files, setFiles] = useState(initialFiles)
  const [query, setQuery] = useState('')
  const [folder, setFolder] = useState('전체')
  const [uploading, setUploading] = useState(false)

  const folders = ['전체', ...Array.from(new Set(files.map(f => f.folder)))]

  const filtered = files.filter(f => {
    const matchesFolder = folder === '전체' || f.folder === folder
    const matchesQuery = f.file_name.toLowerCase().includes(query.toLowerCase())
    return matchesFolder && matchesQuery
  })

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const supabase = createClient()
    const ext = file.name.split('.').pop()
    const path = `${clubId}/${Date.now()}.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('archives')
      .upload(path, file)

    if (uploadError) { toast.error('업로드 실패'); setUploading(false); return }

    const { data: { publicUrl } } = supabase.storage.from('archives').getPublicUrl(path)

    const fileType = file.type.startsWith('image/') ? 'image' : 'document'
    const { data, error } = await supabase
      .from('archives')
      .insert({
        club_id: clubId,
        folder: '기본',
        file_name: file.name,
        file_url: publicUrl,
        file_size: file.size,
        uploaded_by: userId,
      })
      .select('*, uploader:users(name)')
      .single()

    if (error) { toast.error('저장 실패'); setUploading(false); return }
    setFiles(prev => [data, ...prev])
    toast.success('파일이 업로드되었습니다.')
    setUploading(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input className="pl-9" placeholder="파일명 검색" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        {canUpload(role) && (
          <label className={`flex items-center gap-1 px-3 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium cursor-pointer hover:bg-teal-700 ${uploading ? 'opacity-50' : ''}`}>
            <Upload className="w-4 h-4" />
            {uploading ? '업로드 중...' : '업로드'}
            <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {folders.map(f => (
          <button
            key={f}
            onClick={() => setFolder(f)}
            className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${folder === f ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            <Folder className="w-3.5 h-3.5" />{f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">파일이 없습니다.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(file => {
            const uploader = file.uploader as { name: string } | undefined
            const isImage = file.file_url?.match(/\.(png|jpg|jpeg|gif|webp)$/i)
            return (
              <div key={file.id} className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  {isImage ? FILE_ICON.image : FILE_ICON.default}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{file.file_name}</p>
                  <p className="text-xs text-gray-400">
                    {uploader?.name} · {formatBytes(file.file_size)} · {format(new Date(file.created_at), 'M/d')}
                  </p>
                </div>
                <Badge variant="secondary" className="text-xs hidden sm:block">{file.folder}</Badge>
                <a href={file.file_url} download target="_blank" rel="noreferrer">
                  <Button variant="ghost" size="icon" className="w-8 h-8">
                    <Download className="w-4 h-4 text-gray-500" />
                  </Button>
                </a>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
