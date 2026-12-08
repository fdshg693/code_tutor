// server/utils/services/session.service.ts
import { randomBytes } from 'crypto'
import type { IDatabaseAdapter, ISessionRepository, IUserRepository } from '../db/interfaces'
import type { UserData, SessionData } from '../db/types'
import { database } from '../db/database-factory'

export class SessionService {
  constructor(
    private sessionRepo: ISessionRepository,
    private userRepo: IUserRepository,
  ) {}

  /**
   * 暗号学的に安全なセッションIDを生成
   */
  generateSessionId(): string {
    return randomBytes(32).toString('hex')
  }

  /**
   * ユーザーIDに基づいて新しいセッションを発行
   */
  async createSession(userId: number): Promise<string> {
    const sessionId = this.generateSessionId()
    await this.sessionRepo.createSession(sessionId, userId)
    return sessionId
  }

  /**
   * セッションIDからユーザー情報を解決
   */
  async getUserBySessionId(sessionId: string): Promise<UserData | null> {
    const session = await this.sessionRepo.getSession(sessionId)
    if (!session) {
      return null
    }
    return await this.userRepo.getUserById(session.user_id)
  }

  /**
   * セッションIDからセッション詳細情報を取得
   */
  async getSessionData(sessionId: string): Promise<SessionData | null> {
    const session = await this.sessionRepo.getSession(sessionId)
    if (!session) {
      return null
    }

    const user = await this.userRepo.getUserById(session.user_id)
    if (!user) {
      return null
    }

    return {
      userId: user.id,
      email: user.email,
      username: user.username,
      createdAt: new Date(user.created_at),
      lastActivity: new Date(),
    }
  }

  /**
   * セッションを削除（ログアウト等）
   */
  async destroySession(sessionId: string): Promise<boolean> {
    return await this.sessionRepo.deleteSession(sessionId)
  }

  /**
   * 【後方互換用】email / username からユーザーを検索・作成してセッションを発行
   * @deprecated 今後は createSession(userId) を使用してください
   */
  async createSessionLegacy(email: string, username: string): Promise<string> {
    let user = await this.userRepo.getUserByEmail(email)
    if (!user) {
      user = await this.userRepo.createUser(email, username)
    }
    else if (user.username !== username) {
      await this.userRepo.updateUser(user.id, { username })
      user = (await this.userRepo.getUserById(user.id))!
    }
    return this.createSession(user.id)
  }
}

// デフォルトのシングルトンインスタンス
export const sessionService = new SessionService(database, database)
