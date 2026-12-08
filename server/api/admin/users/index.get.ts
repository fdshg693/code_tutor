// server/api/admin/users/index.get.ts
import { createError } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { defineAdminEventHandler } from '~/server/utils/auth/handler'

export default defineAdminEventHandler(async () => {
  try {
    const users = await database.getAllUsers()

    // Remove sensitive information
    const safeUsers = users.map(user => ({
      id: user.id,
      email: user.email,
      username: user.username,
      is_admin: user.is_admin,
      created_at: user.created_at,
      updated_at: user.updated_at,
    }))

    return safeUsers
  }
  catch (error: any) {
    if (error.statusCode) {
      throw error
    }

    console.error('Admin users list error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal server error',
    })
  }
})
