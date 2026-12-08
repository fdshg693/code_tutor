// server/utils/services/auth.service.ts
import bcrypt from 'bcrypt'
import type { IUserRepository } from '../db/interfaces'
import type { UserData } from '../db/types'
import { database } from '../db/database-factory'

export class AuthService {
  private saltRounds = 10

  constructor(private userRepo: IUserRepository) {}

  /**
   * パスワードをハッシュ化
   */
  async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, this.saltRounds)
  }

  /**
   * パスワードを照合
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash)
  }

  /**
   * 認証（emailとパスワードで検証し、成功すればUserDataを返す）
   */
  async authenticate(email: string, password: string): Promise<UserData | null> {
    const user = await this.userRepo.getUserByEmail(email)
    if (!user || !user.password_hash) {
      return null
    }

    const isValid = await this.verifyPassword(password, user.password_hash)
    if (!isValid) {
      return null
    }

    return user
  }
}

export const authService = new AuthService(database)
