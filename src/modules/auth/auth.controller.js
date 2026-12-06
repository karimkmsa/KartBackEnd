import jwt from 'jsonwebtoken'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import { userModel } from '../../../databases/models/user.model.js'
import AppError from '../../utils/services/AppError.js'

// pwdAt pins the token to the moment the password last changed. Comparing it
// exactly is what makes "change your password and every other session dies"
// work without relying on second-granularity token timestamps.
const passwordStamp = (user) =>
  user.changePasswordAt ? new Date(user.changePasswordAt).getTime() : 0

const signToken = (user) =>
  jwt.sign(
    { userId: user._id, role: user.role, pwdAt: passwordStamp(user) },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  )

export const signUp = catchAsyncError(async (req, res, next) => {
  const { name, email, password, phone } = req.body

  const isFound = await userModel.findOne({ email })
  if (isFound) return next(new AppError('Email already exists', 409))

  // Only these four fields are taken from the body. Anything else the client
  // sends, including role, is ignored, so nobody can sign up as an admin.
  const user = await userModel.create({ name, email, password, phone, role: 'user' })

  const token = signToken(user)
  res.status(201).json({ message: 'added', user, token })
})

export const signIn = catchAsyncError(async (req, res, next) => {
  const { email, password } = req.body

  const user = await userModel.findOne({ email }).select('+password')
  if (!user) return next(new AppError('Incorrect email or password', 401))
  if (!user.isActive) return next(new AppError('This account is disabled', 403))

  const match = await user.comparePassword(password)
  if (!match) return next(new AppError('Incorrect email or password', 401))

  const token = signToken(user)
  user.password = undefined
  res.json({ message: 'success', token, user })
})

export const signOut = catchAsyncError(async (req, res, next) => {
  // The token is stateless, so signing out only means the client drops it.
  // To cut a session off for real, change the password: changePasswordAt
  // invalidates every token issued before it.
  res.json({ message: 'Logged out successfully' })
})

export const protectRoutes = catchAsyncError(async (req, res, next) => {
  let token

  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim()
  } else if (req.headers.token) {
    // kept so the existing frontend does not break
    token = String(req.headers.token).trim()
  }

  if (!token) return next(new AppError('Please provide a token', 401))

  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch (err) {
    return next(new AppError('Invalid or expired token, please sign in again', 401))
  }

  const user = await userModel.findById(decoded.userId)
  if (!user) return next(new AppError('This account no longer exists', 401))
  if (!user.isActive) return next(new AppError('This account is disabled', 403))

  if ((decoded.pwdAt || 0) !== passwordStamp(user)) {
    return next(new AppError('Password changed, please sign in again', 401))
  }

  req.user = user
  next()
})

export const allowTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Not authenticated', 401))
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to do this', 403))
    }
    next()
  }
}
