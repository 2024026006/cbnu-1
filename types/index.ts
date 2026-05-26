export type ClubRole = 'president' | 'executive' | 'treasurer' | 'member' | 'on_leave' | 'graduate'

export type JoinRequestStatus = 'pending' | 'approved' | 'rejected'

export type PostType = 'notice' | 'post'

export type FeeType = 'income' | 'expense'

export type PaymentStatus = 'pending' | 'paid'

export type ClubCategory = '학술' | '체육' | '문화/예술' | '봉사' | '기타'

export interface User {
  id: string
  email: string
  name: string
  department: string
  student_id: string
  phone: string
  created_at: string
}

export interface Club {
  id: string
  name: string
  category: ClubCategory
  description: string
  cover_image_url: string | null
  owner_id: string
  join_condition: string | null
  created_at: string
  member_count?: number
}

export interface ClubMember {
  id: string
  club_id: string
  user_id: string
  role: ClubRole
  position: string | null
  joined_at: string
  user?: User
}

export interface JoinRequest {
  id: string
  club_id: string
  user_id: string
  intro: string
  status: JoinRequestStatus
  reject_reason: string | null
  created_at: string
  user?: User
}

export interface Post {
  id: string
  club_id: string
  subgroup_id: string | null
  author_id: string
  type: PostType
  title: string
  content: string
  created_at: string
  author?: User
  attachments?: PostAttachment[]
  like_count?: number
  comment_count?: number
  is_liked?: boolean
}

export interface PostAttachment {
  id: string
  post_id: string
  file_name: string
  file_url: string
  file_type: string
}

export interface Comment {
  id: string
  post_id: string
  author_id: string
  content: string
  created_at: string
  author?: User
}

export interface ClubEvent {
  id: string
  club_id: string
  author_id: string
  title: string
  description: string
  deadline: string
  is_closed: boolean
  created_at: string
  options?: EventOption[]
  response_count?: number
}

export interface EventOption {
  id: string
  event_id: string
  label: string
  response_count?: number
  is_selected?: boolean
}

export interface Fee {
  id: string
  club_id: string
  type: FeeType
  amount: number
  description: string
  receipt_url: string | null
  recorded_by: string
  created_at: string
  recorder?: User
}

export interface FeePayment {
  id: string
  club_id: string
  user_id: string
  amount: number
  due_date: string
  paid_at: string | null
  status: PaymentStatus
  user?: User
}

export interface Archive {
  id: string
  club_id: string
  folder: string
  file_name: string
  file_url: string
  file_size: number
  uploaded_by: string
  created_at: string
  uploader?: User
}

export interface Subgroup {
  id: string
  club_id: string
  name: string
  description: string
  owner_id: string
  created_at: string
  member_count?: number
  is_member?: boolean
}

export interface Message {
  id: string
  room_id: string
  room_type: 'club' | 'subgroup'
  sender_id: string
  content: string
  image_url: string | null
  created_at: string
  sender?: User
}

export interface Notification {
  id: string
  user_id: string
  type: string
  payload: Record<string, unknown>
  is_read: boolean
  created_at: string
}
