// server/utils/auth/handler.ts
import {
  defineEventHandler,
  type EventHandlerRequest,
  type EventHandlerResponse,
  type H3Event,
} from 'h3'
import { requireAdminUser, requireAuthUser, getOptionalAuthUser } from './guard'
import type { UserData } from '../db/types'

/**
 * 管理者権限が必要なイベントハンドラーのカスタムラッパー
 * 認証・管理者チェックを行い、ハンドラーに (event, user) を渡します。
 */
export function defineAdminEventHandler<
  Request extends EventHandlerRequest = EventHandlerRequest,
  Response = EventHandlerResponse,
>(
  handler: (event: H3Event<Request>, user: UserData) => Response,
) {
  return defineEventHandler<Request>(async (event) => {
    const user = await requireAdminUser(event)
    return handler(event, user)
  })
}

/**
 * ログイン認証が必要なイベントハンドラーのカスタムラッパー
 * 認証チェックを行い、ハンドラーに (event, user) を渡します。
 */
export function defineAuthEventHandler<
  Request extends EventHandlerRequest = EventHandlerRequest,
  Response = EventHandlerResponse,
>(
  handler: (event: H3Event<Request>, user: UserData) => Response,
) {
  return defineEventHandler<Request>(async (event) => {
    const user = await requireAuthUser(event)
    return handler(event, user)
  })
}

/**
 * オプショナル認証のイベントハンドラーのカスタムラッパー
 * ログイン中なら user、未ログインなら null をハンドラーに渡します。
 */
export function defineOptionalAuthEventHandler<
  Request extends EventHandlerRequest = EventHandlerRequest,
  Response = EventHandlerResponse,
>(
  handler: (event: H3Event<Request>, user: UserData | null) => Response,
) {
  return defineEventHandler<Request>(async (event) => {
    const user = await getOptionalAuthUser(event)
    return handler(event, user)
  })
}
