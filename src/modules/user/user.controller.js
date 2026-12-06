import slugify from 'slugify'
import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import ApiFeatures from '../../utils/APIFeatures.js'
import { userModel } from '../../../databases/models/user.model.js'

const isAdmin = (req) => req.user.role === 'admin'

// An admin can touch any account, a normal user only their own.
const assertSelfOrAdmin = (req, id) => {
  if (isAdmin(req)) return true
  return String(req.user._id) === String(id)
}

const createUser = catchAsyncError(async (req, res, next) => {
  const { name, email, password, phone, role } = req.body
  const exists = await userModel.findOne({ email })
  if (exists) return next(new AppError('Email already exists', 409))

  const added = await userModel.create({
    name,
    email,
    password,
    phone,
    role: role === 'admin' ? 'admin' : 'user',
  })
  res.status(201).json({ message: 'added', added })
})

const getAllUser = catchAsyncError(async (req, res, next) => {
  const apiFeature = new ApiFeatures(userModel.find(), req.query, ['name', 'email'])
    .filter()
    .search()
    .sort()
    .fields()
    .pagination()

  const results = await apiFeature.mongooseQuery
  const meta = await apiFeature.meta()
  res.json({ message: 'Done', ...meta, results })
})

const getUserById = catchAsyncError(async (req, res, next) => {
  const { id } = req.params
  if (!assertSelfOrAdmin(req, id)) {
    return next(new AppError('You can only view your own account', 403))
  }
  const results = await userModel.findById(id)
  if (!results) return next(new AppError('User not found', 404))
  res.json({ message: 'Done', results })
})

const updateUser = catchAsyncError(async (req, res, next) => {
  const { id } = req.params
  if (!assertSelfOrAdmin(req, id)) {
    return next(new AppError('You can only edit your own account', 403))
  }

  const allowed = ['name', 'email', 'phone', 'profilePic', 'address']
  const updates = {}
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field]
  })
  if (updates.name) updates.slug = slugify(updates.name)
  if (req.file) updates.profilePic = req.file.filename

  // A password sent here is hashed by the model's findOneAndUpdate hook, and
  // changePasswordAt signs the user out everywhere else.
  if (req.body.password !== undefined) {
    if (String(req.body.password).length < 6) {
      return next(new AppError('Password must be at least 6 characters', 400))
    }
    updates.password = req.body.password
    updates.changePasswordAt = new Date()
  }

  // Only an admin may change a role or re-enable a disabled account.
  if (isAdmin(req)) {
    if (req.body.role !== undefined) updates.role = req.body.role
    if (req.body.isActive !== undefined) updates.isActive = req.body.isActive
  }

  const results = await userModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  })
  if (!results) return next(new AppError('User not found', 404))
  res.json({ message: 'Done', results })
})

const deleteUser = catchAsyncError(async (req, res, next) => {
  const { id } = req.params
  if (String(req.user._id) === String(id)) {
    return next(new AppError('You cannot delete your own account here', 400))
  }
  const results = await userModel.findByIdAndDelete(id)
  if (!results) return next(new AppError('User not found', 404))
  res.json({ message: 'Done', results })
})

const changePassword = catchAsyncError(async (req, res, next) => {
  const { id } = req.params
  if (!assertSelfOrAdmin(req, id)) {
    return next(new AppError('You can only change your own password', 403))
  }

  const { password } = req.body
  if (!password || String(password).length < 6) {
    return next(new AppError('Password must be at least 6 characters', 400))
  }

  // findByIdAndUpdate runs the hashing hook in user.model.js
  const results = await userModel.findByIdAndUpdate(
    id,
    { password, changePasswordAt: new Date() },
    { new: true }
  )
  if (!results) return next(new AppError('User not found', 404))
  res.json({ message: 'Done', results })
})

export { createUser, getAllUser, getUserById, updateUser, deleteUser, changePassword }
