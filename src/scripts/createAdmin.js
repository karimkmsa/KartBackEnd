// Creates the first admin, or promotes an existing account.
// Usage: npm run create-admin -- email@example.com "strong-password" "Karim"
import 'dotenv/config'
import mongoose from 'mongoose'
import dbConnection from '../databases/dbConnection.js'
import { userModel } from '../databases/models/user.model.js'

const [email, password, name] = process.argv.slice(2)

if (!email || !password) {
  console.error('Usage: npm run create-admin -- <email> <password> ["Name"]')
  process.exit(1)
}

const run = async () => {
  await dbConnection()

  const existing = await userModel.findOne({ email })
  if (existing) {
    existing.role = 'admin'
    existing.isActive = true
    if (password) {
      existing.password = password
      existing.changePasswordAt = new Date()
    }
    await existing.save()
    console.log(`${email} is now an admin`)
  } else {
    await userModel.create({ name: name || 'Admin', email, password, role: 'admin' })
    console.log(`Created admin ${email}`)
  }

  await mongoose.disconnect()
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
