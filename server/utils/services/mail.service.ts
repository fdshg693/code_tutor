// server/utils/services/mail.service.ts
import { Resend } from 'resend'

export interface SendVerificationEmailOptions {
  to: string
  username: string
  verificationUrl: string
}

export interface MailSendResult {
  success: boolean
  id?: string
  mocked?: boolean
  error?: string
}

export class MailService {
  private resendClient: Resend | null = null
  private apiKey: string | undefined
  private emailFrom: string = 'Code Tutor <onboarding@resend.dev>'
  private appUrl: string = 'http://localhost:3000'

  constructor() {
    this.initFromEnv()
  }

  private initFromEnv() {
    this.apiKey = process.env.RESEND_API_KEY
    this.emailFrom = process.env.EMAIL_FROM || 'Code Tutor <onboarding@resend.dev>'
    this.appUrl = process.env.APP_URL || 'http://localhost:3000'

    if (this.apiKey) {
      this.resendClient = new Resend(this.apiKey)
    }
  }

  /**
   * クライアントのオンデマンド解決（RuntimeConfig等の更新に対応）
   */
  private getClient(): Resend | null {
    if (!this.resendClient && process.env.RESEND_API_KEY) {
      this.initFromEnv()
    }
    return this.resendClient
  }

  /**
   * アプリケーションのベースURLを取得
   */
  getAppUrl(): string {
    return process.env.APP_URL || this.appUrl || 'http://localhost:3000'
  }

  /**
   * メール検証メールを送信
   */
  async sendVerificationEmail(options: SendVerificationEmailOptions): Promise<MailSendResult> {
    const { to, username, verificationUrl } = options
    const client = this.getClient()

    // 1. APIキー未設定時のモックフォールバック（開発・テスト用）
    if (!client) {
      console.log('====================================================')
      console.log('📧 [MOCK EMAIL SERVICE] Verification Email Generated')
      console.log(`To: ${to} (${username})`)
      console.log(`Verification URL: ${verificationUrl}`)
      console.log('====================================================')
      return {
        success: true,
        id: `mock-${Date.now()}`,
        mocked: true,
      }
    }

    // 2. 本番送信
    try {
      const emailHtml = this.generateVerificationHtml(username, verificationUrl)
      const emailText = this.generateVerificationText(username, verificationUrl)

      const response = await client.emails.send({
        from: this.emailFrom,
        to: [to],
        subject: '【Code Tutor】メールアドレスの確認をお願いします',
        html: emailHtml,
        text: emailText,
      })

      if (response.error) {
        console.error('Resend API error:', response.error)
        return {
          success: false,
          error: response.error.message,
        }
      }

      return {
        success: true,
        id: response.data?.id,
        mocked: false,
      }
    }
    catch (error: unknown) {
      console.error('Failed to send verification email via Resend:', error)
      const message = error instanceof Error ? error.message : 'メール送信に失敗しました'
      return {
        success: false,
        error: message,
      }
    }
  }

  /**
   * 認証メール用 HTML テンプレート
   */
  private generateVerificationHtml(username: string, verificationUrl: string): string {
    return `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>メールアドレスの確認</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; padding: 36px 32px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <!-- Header Logo -->
          <tr>
            <td align="center" style="padding-bottom: 24px;">
              <div style="display: inline-block; background-color: #4f46e5; color: #ffffff; width: 48px; height: 48px; line-height: 48px; border-radius: 12px; font-weight: bold; font-size: 20px; text-align: center;">
                CT
              </div>
              <h1 style="margin: 16px 0 0; font-size: 20px; font-weight: 800; color: #0f172a;">Code Tutor へようこそ</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="color: #334155; font-size: 14px; line-height: 1.6; padding-bottom: 28px;">
              <p style="margin: 0 0 16px;"><strong>${username}</strong> 様</p>
              <p style="margin: 0 0 16px;">Code Tutor へのご登録ありがとうございます。アカウントの登録を完了するために、下記のボタンをクリックしてメールアドレスを認証してください。</p>
              <p style="margin: 0; color: #64748b; font-size: 13px;">※このリンクの有効期限は<strong>24時間</strong>です。</p>
            </td>
          </tr>

          <!-- CTA Button -->
          <tr>
            <td align="center" style="padding-bottom: 28px;">
              <a href="${verificationUrl}" target="_blank" style="display: inline-block; background-color: #4f46e5; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 10px; box-shadow: 0 2px 4px rgba(79, 70, 229, 0.2);">
                メールアドレスを認証する
              </a>
            </td>
          </tr>

          <!-- Link fallback -->
          <tr>
            <td style="border-top: 1px solid #f1f5f9; padding-top: 20px; color: #64748b; font-size: 12px; line-height: 1.5;">
              <p style="margin: 0 0 8px;">ボタンが正しく動作しない場合は、以下のURLをブラウザのアドレスバーに貼り付けてアクセスしてください：</p>
              <p style="margin: 0; word-break: break-all;"><a href="${verificationUrl}" style="color: #4f46e5; text-decoration: underline;">${verificationUrl}</a></p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding-top: 24px; text-align: center; color: #94a3b8; font-size: 11px;">
              <p style="margin: 0;">※本メールにお心当たりがない場合は、お手数ですが破棄してください。</p>
              <p style="margin: 6px 0 0;">&copy; Code Tutor All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `.trim()
  }

  /**
   * 認証メール用 プレーンテキスト テンプレート
   */
  private generateVerificationText(username: string, verificationUrl: string): string {
    return `
${username} 様

Code Tutor へのご登録ありがとうございます。
アカウント登録を完了するために、下記の認証リンクにアクセスしてください。

▼ メールアドレス認証リンク (有効期限: 24時間)
${verificationUrl}

※本メールにお心当たりがない場合は破棄してください。
----------------------------------------
Code Tutor
`.trim()
  }
}

export const mailService = new MailService()
