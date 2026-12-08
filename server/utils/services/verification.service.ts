// server/utils/services/verification.service.ts
import crypto from 'node:crypto'
import { database } from '../db/database-factory'
import type { UserData } from '../db/types'

export class VerificationService {
  /**
   * 暗号学的に安全なランダムトークン（64文字 hex = 256bit）を生成
   */
  generateRawToken(): string {
    return crypto.randomBytes(32).toString('hex')
  }

  /**
   * トークンを SHA-256 でハッシュ化
   */
  hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex')
  }

  /**
   * 指定ユーザーのメール検証トークンを発行して DB に保存
   * @param userId ユーザーID
   * @param hoursValid 有効期限（時間、デフォルト: 24時間）
   * @returns 生のトークン文字列（メール送信用）と有効期限
   */
  async createToken(userId: number, hoursValid = 24): Promise<{ rawToken: string, expiresAt: string }> {
    const rawToken = this.generateRawToken()
    const tokenHash = this.hashToken(rawToken)

    const expiresAtDate = new Date(Date.now() + hoursValid * 60 * 60 * 1000)
    const expiresAt = expiresAtDate.toISOString()

    await database.createVerificationToken(userId, tokenHash, expiresAt)

    return {
      rawToken,
      expiresAt,
    }
  }

  /**
   * 生トークンを検証し、該当ユーザーのメールアドレスを検証済みに更新
   * @param rawToken メール内の生トークン
   * @returns 検証成功時はユーザー情報、無効/期限切れ時は null
   */
  async verifyToken(rawToken: string): Promise<{ success: boolean, user?: UserData, message?: string }> {
    if (!rawToken || typeof rawToken !== 'string' || rawToken.trim().length === 0) {
      return { success: false, message: '検証トークンが無効です' }
    }

    const tokenHash = this.hashToken(rawToken.trim())
    const tokenRecord = await database.getVerificationTokenByHash(tokenHash)

    if (!tokenRecord) {
      return { success: false, message: '無効な検証リンクか、すでに使用されています' }
    }

    const now = new Date()
    const expiresAt = new Date(tokenRecord.expires_at)

    if (now > expiresAt) {
      // 期限切れトークンの削除
      await database.deleteVerificationTokensByUserId(tokenRecord.user_id)
      return { success: false, message: '検証リンクの有効期限（24時間）が切れています。再送信してください' }
    }

    // ユーザー情報の取得
    const user = await database.getUserById(tokenRecord.user_id)
    if (!user) {
      return { success: false, message: 'ユーザーが見つかりません' }
    }

    // メール検証完了に更新（トークンも自動削除される）
    await database.verifyUserEmail(user.id)

    const updatedUser = await database.getUserById(user.id)

    return {
      success: true,
      user: updatedUser || user,
    }
  }

  /**
   * 期限切れトークンの一括クリーンアップ
   */
  async cleanupExpiredTokens(): Promise<number> {
    return await database.deleteExpiredVerificationTokens()
  }
}

export const verificationService = new VerificationService()
