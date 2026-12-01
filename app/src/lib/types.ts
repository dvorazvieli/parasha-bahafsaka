// Types by the tables in supabase/migrations (see tables-plan.md).

export type School = {
  id: number
  name: string
  city: string
  contact_name: string
  phone: string
  start_date: string // yyyy-mm-dd
  end_date: string
  is_trial: boolean
  notes: string
  created_at: string
}

export type SchoolEmail = {
  id: number
  school_id: number
  email: string
  label: string
  is_active: boolean
}

export type SchoolWithEmails = School & { school_emails: SchoolEmail[] }

export type SchoolInput = Omit<School, 'id' | 'created_at'>

export const BOOKS = ['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים'] as const

export type Parasha = {
  id: number
  name: string
  book: string
  joined_with: number | null
}

export type Content = {
  id: number
  parasha_id: number
  kind: 'video' | 'image'
  file_path: string | null
  description: string
  duration: string
  uploaded_at: string
  is_active: boolean
}

export type LeadStatus = 'new' | 'back' | 'closed'

export type Lead = {
  id: number
  full_name: string
  school_name: string
  phone: string
  email: string
  message: string
  status: LeadStatus
  school_id: number | null
  created_at: string
}
