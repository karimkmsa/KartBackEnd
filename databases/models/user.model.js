import mongoose from 'mongoose'
import bcrypt from 'bcrypt'

const SALT_ROUNDS = 10

const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      required: [true, 'user name required'],
      minLength: [2, 'too short user name'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      required: [true, 'email required'],
      unique: [true, 'email must be unique'],
    },
    password: {
      type: String,
      required: [true, 'password required'],
      minLength: [6, 'password must be at least 6 characters'],
      // never returned by a query unless the query asks for it with .select('+password')
      select: false,
    },
    phone: String,
    profilePic: String,
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    changePasswordAt: Date,
    isActive: {
      type: Boolean,
      default: true,
    },
    wishList: [
      {
        type: mongoose.SchemaTypes.ObjectId,
        ref: 'product',
      },
    ],
    address: [
      {
        city: String,
        street: String,
        phone: String,
      },
    ],
    verified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
)

// Hash only when the password actually changed. Without this guard every
// save() re-hashes the existing hash and locks the user out.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS)
})

// findOneAndUpdate / findByIdAndUpdate skip the save hooks above, so a password
// sent to updateUser or changePassword would be stored in plain text.
userSchema.pre('findOneAndUpdate', async function () {
  // The timestamps plugin wraps the update, so the password can sit either at
  // the top level or inside $set. Both are checked.
  const update = this.getUpdate() || {}
  const alreadyHashed = (value) => /^\$2[aby]\$\d{2}\$/.test(String(value))

  const hashIn = async (target) => {
    if (!target || typeof target.password !== 'string' || !target.password.length) return
    if (alreadyHashed(target.password)) return
    target.password = await bcrypt.hash(target.password, SALT_ROUNDS)
  }

  await hashIn(update)
  await hashIn(update.$set)
})

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password)
}

// Belt and braces: strip the hash from anything sent back as JSON.
const stripPassword = (doc, ret) => {
  delete ret.password
  delete ret.__v
  return ret
}
userSchema.set('toJSON', { transform: stripPassword })
userSchema.set('toObject', { transform: stripPassword })

export const userModel = mongoose.model('user', userSchema)
