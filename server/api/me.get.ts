// server/api/me.get.ts
import { defineEventHandler } from 'h3'
import { requireAuthUser } from '~/server/utils/auth/guard'

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)

  return {
    user: {
      username: user.username,
      email: user.email,
      is_admin: user.is_admin,
      loginAt: user.updated_at,
    },
  }
})
