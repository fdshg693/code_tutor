// server/api/admin/users/[id].put.ts
import { getRouterParam, readBody, createError } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { defineAdminEventHandler } from '~/server/utils/auth/handler'

export default defineAdminEventHandler(async (event) => {
  try {
    const userId = parseInt(getRouterParam(event, 'id') || '')
    if (!userId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid user ID',
      })
    }

    const body = await readBody(event)
    const { username, is_admin } = body

    // Check if user exists
    const userToUpdate = await database.getUserById(userId)
    if (!userToUpdate) {
      throw createError({
        statusCode: 404,
        statusMessage: 'User not found',
      })
    }

    // Update user
    const updateData: any = {}
    if (username !== undefined) updateData.username = username
    if (is_admin !== undefined) updateData.is_admin = is_admin

    const success = await database.updateUser(userId, updateData)

    if (!success) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Failed to update user',
      })
    }

    // Return updated user
    const updatedUser = await database.getUserById(userId)
    return {
      id: updatedUser!.id,
      email: updatedUser!.email,
      username: updatedUser!.username,
      is_admin: updatedUser!.is_admin,
      created_at: updatedUser!.created_at,
      updated_at: updatedUser!.updated_at,
    }
  }
  catch (error: any) {
    if (error.statusCode) {
      throw error
    }

    console.error('Admin user update error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal server error',
    })
  }
})
