// server/api/admin/users/[id].delete.ts
import { getRouterParam, createError } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { defineAdminEventHandler } from '~/server/utils/auth/handler'

export default defineAdminEventHandler(async (event, currentUser) => {
  try {
    const userId = parseInt(getRouterParam(event, 'id') || '')
    if (!userId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid user ID',
      })
    }

    // Check if user exists
    const userToDelete = await database.getUserById(userId)
    if (!userToDelete) {
      throw createError({
        statusCode: 404,
        statusMessage: 'User not found',
      })
    }

    // Prevent deleting the current admin user
    if (userId === currentUser.id) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Cannot delete your own account',
      })
    }

    // Delete user
    const success = await database.deleteUser(userId)

    if (!success) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Failed to delete user',
      })
    }

    return { success: true, message: 'User deleted successfully' }
  }
  catch (error: any) {
    if (error.statusCode) {
      throw error
    }

    console.error('Admin user deletion error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal server error',
    })
  }
})
