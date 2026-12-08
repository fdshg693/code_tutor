// server/utils/db/types.ts

export interface UserData {
  id: number
  email: string
  username: string
  password_hash?: string
  is_admin: boolean
  created_at: string
  updated_at: string
  stripe_customer_id?: string
  subscription_status?: string
  subscription_id?: string
  subscription_tier?: 'free' | 'basic' | string
  ai_usage_count?: number
  ai_usage_reset_at?: number
  current_period_end?: number
  cancel_at_period_end?: boolean
  email_verified?: boolean
  email_verified_at?: string
}

export interface EmailVerificationTokenData {
  id: number
  user_id: number
  token_hash: string
  expires_at: string
  created_at: string
}

export interface UserProgressData {
  id: number
  user_id: number
  question_id: number
  answered_at: string
  genre?: string | null
  subgenre?: string | null
  level?: number | null
}

export interface UserBookmarkData {
  id: number
  user_id: number
  question_id: number
  created_at: string
}

export interface UserMistakeData {
  id: number
  user_id: number
  question_id: number
  mistake_count: number
  last_failed_at: string
  is_resolved: boolean
  resolved_at?: string | null
  genre?: string | null
  subgenre?: string | null
  level?: number | null
}

export interface SessionRecord {
  session_id: string
  user_id: number
  created_at: string
  last_activity: string
}

export interface SessionData {
  userId: number
  email: string
  username: string
  createdAt: Date
  lastActivity: Date
}
