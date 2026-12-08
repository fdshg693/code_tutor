// server/utils/db/interfaces.ts
import type { UserData, UserProgressData, UserBookmarkData, UserMistakeData, EmailVerificationTokenData } from './types'

/**
 * 低レベルクエリ実行結果インターフェース
 */
export interface QueryResult {
  rowsAffected: number
  lastInsertRowid?: number | bigint
}

/**
 * ユーザー情報の永続化インターフェース
 */
export interface IUserRepository {
  createUser(email: string, username: string, passwordHash?: string, isAdmin?: boolean, emailVerified?: boolean): Promise<UserData>
  getUserByEmail(email: string): Promise<UserData | null>
  getUserById(id: number): Promise<UserData | null>
  getUserByStripeCustomerId(customerId: string): Promise<UserData | null>
  getAllUsers(): Promise<UserData[]>
  updateUser(id: number, data: Partial<UserData>): Promise<boolean>
  consumeAiQuotaAtomically(userId: number, limit: number, nowMs: number, nextResetAtMs: number): Promise<boolean>
  deleteUser(id: number): Promise<boolean>
}

/**
 * 学習進捗の永続化インターフェース
 */
export interface IProgressRepository {
  saveProgress(userId: number, questionId: number, genre?: string, subgenre?: string, level?: number): Promise<void>
  getUserProgress(userId: number): Promise<UserProgressData[]>
  clearUserProgress(userId: number): Promise<boolean>
}

/**
 * ブックマークの永続化インターフェース
 */
export interface IBookmarkRepository {
  addBookmark(userId: number, questionId: number): Promise<void>
  removeBookmark(userId: number, questionId: number): Promise<boolean>
  getUserBookmarks(userId: number): Promise<UserBookmarkData[]>
  isBookmarked(userId: number, questionId: number): Promise<boolean>
  clearUserBookmarks(userId: number): Promise<boolean>
}

/**
 * 弱点・不正解履歴の永続化インターフェース
 */
export interface IMistakeRepository {
  recordMistake(userId: number, questionId: number, genre?: string, subgenre?: string, level?: number): Promise<void>
  resolveMistake(userId: number, questionId: number): Promise<boolean>
  getUserMistakes(userId: number): Promise<UserMistakeData[]>
  clearUserMistakes(userId: number): Promise<boolean>
}

/**
 * セッションの永続化インターフェース
 */
export interface ISessionRepository {
  createSession(sessionId: string, userId: number): Promise<void>
  getSession(sessionId: string): Promise<{ user_id: number } | null>
  deleteSession(sessionId: string): Promise<boolean>
}

/**
 * メールアドレス検証トークンの永続化インターフェース
 */
export interface IEmailVerificationRepository {
  createVerificationToken(userId: number, tokenHash: string, expiresAt: string): Promise<EmailVerificationTokenData>
  getVerificationTokenByHash(tokenHash: string): Promise<EmailVerificationTokenData | null>
  deleteVerificationTokensByUserId(userId: number): Promise<boolean>
  deleteExpiredVerificationTokens(): Promise<number>
  verifyUserEmail(userId: number): Promise<boolean>
}

/**
 * Stripe Webhook イベント処理履歴の永続化インターフェース（冪等性保証）
 */
export interface IStripeEventRepository {
  isStripeEventProcessed(eventId: string): Promise<boolean>
  markStripeEventProcessed(eventId: string, eventType: string): Promise<void>
}

/**
 * 統合データベースアダプターインターフェース
 */
export interface IDatabaseAdapter extends IUserRepository, IProgressRepository, IBookmarkRepository, IMistakeRepository, ISessionRepository, IEmailVerificationRepository, IStripeEventRepository {
  close(): void
}

// 既存のコードとの互換性のための型エイリアス
export type DatabaseAdapter = IDatabaseAdapter
