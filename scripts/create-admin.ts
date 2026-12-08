import bcrypt from 'bcrypt'

/**
 * 管理者ユーザーを作成、または既存ユーザーに管理者権限を付与するスクリプト
 *
 * Usage:
 *   pnpm create:admin <email> [password] [username]
 *
 * Examples:
 *   pnpm create:admin admin@example.com secret123 "Admin User"
 *   pnpm create:admin existing@example.com
 */
async function createAdminUser() {
  const args = process.argv.slice(2)
  const email = args[0]
  const password = args[1]
  const username = args[2] || 'Admin User'

  if (!email || email === '--help' || email === '-h') {
    console.log('Usage: pnpm create:admin <email> [password] [username]')
    console.log('Example (create new): pnpm create:admin admin@example.com <password> "Admin User"')
    console.log('Example (promote existing): pnpm create:admin existing@example.com')
    process.exit(email ? 0 : 1)
  }

  const { database } = await import('../server/utils/db/database-factory')

  try {
    const existingUser = await database.getUserByEmail(email)

    if (existingUser) {
      await database.updateUser(existingUser.id, { is_admin: true })
      if (!existingUser.email_verified) {
        await database.verifyUserEmail(existingUser.id)
      }
      console.log(`User ${email} (ID: ${existingUser.id}) has been granted admin privileges.`)
      return
    }

    if (!password) {
      console.error('Error: Password is required when creating a new admin user.')
      console.log('Usage: pnpm create:admin <email> <password> [username]')
      process.exitCode = 1
      return
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const created = await database.createUser(email, username, passwordHash, true, true)

    console.log('Admin user created successfully!')
    console.log(`  ID: ${created.id}`)
    console.log(`  Email: ${created.email}`)
    console.log(`  Username: ${created.username}`)
  }
  catch (error) {
    console.error('Error creating admin user:', error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
  finally {
    database.close()
  }
}

await createAdminUser()
