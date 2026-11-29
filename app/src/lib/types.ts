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
}

export type SchoolWithEmails = School & { school_emails: SchoolEmail[] }

export type SchoolInput = Omit<School, 'id' | 'created_at'>
