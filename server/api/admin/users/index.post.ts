// server/api/admin/users/index.post.ts
import { readBody, createError } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { authService } from '~/server/utils/services/auth.service'
import { defineAdminEventHandler } from '~/server/utils/auth/handler'

export default defineAdminEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { email, username, password, is_admin } = body

    // Validate input
    if (!email || !username || !password) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Email, username, and password are required',
      })
    }

    // Check if user already exists
    const existingUser = await database.getUserByEmail(email)
    if (existingUser) {
      throw createError({
        statusCode: 400,
        statusMessage: 'User with this email already exists',
      })
    }

    // Hash password
    const passwordHash = await authService.hashPassword(password)

    // Create user
    const newUser = await database.createUser(email, username, passwordHash, is_admin || false)

    // Return user without sensitive information
    return {
      id: newUser.id,
      email: newUser.email,
      username: newUser.username,
      is_admin: newUser.is_admin,
      created_at: newUser.created_at,
      updated_at: newUser.updated_at,
    }
  }
  catch (error: any) {
    if (error.statusCode) {
      throw error
    }

    console.error('Admin user creation error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal server error',
    })
  }
})
