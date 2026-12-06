import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import ApiFeatures from '../../utils/APIFeatures.js'
import { reviewModel } from '../../../databases/models/review.model.js'

const createReview = catchAsyncError(async (req, res, next) => {
  const isReview = await reviewModel.findOne({ user: req.user._id, product: req.body.product })
  if (isReview) return next(new AppError('You already reviewed this product', 409))

  const added = await reviewModel.create({
    comment: req.body.comment,
    rating: req.body.rating,
    product: req.body.product,
    user: req.user._id,
  })
  res.status(201).json({ message: 'added', added })
})

const getAllReview = catchAsyncError(async (req, res, next) => {
  const apiFeature = new ApiFeatures(reviewModel.find(), req.query, ['comment'])
    .filter()
    .search()
    .sort()
    .fields()
    .pagination()

  const results = await apiFeature.mongooseQuery
  const meta = await apiFeature.meta()
  res.json({ message: 'Done', ...meta, results })
})

const getReviewById = catchAsyncError(async (req, res, next) => {
  const results = await reviewModel.findOne({ _id: req.params.id })
  if (!results) return next(new AppError('Review not found', 404))
  res.json({ message: 'Done', results })
})

const updateReview = catchAsyncError(async (req, res, next) => {
  const results = await reviewModel.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { comment: req.body.comment, rating: req.body.rating },
    { new: true, runValidators: true }
  )
  if (!results) return next(new AppError('Review not found', 404))
  res.json({ message: 'Done', results })
})

const deleteReview = catchAsyncError(async (req, res, next) => {
  const review = await reviewModel.findById(req.params.id)
  if (!review) return next(new AppError('Review not found', 404))

  // the model populates user, so it may be a document rather than an id
  const ownerId = review.user?._id ?? review.user
  const isOwner = String(ownerId) === String(req.user._id)
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('You can only delete your own review', 403))
  }

  await review.deleteOne()
  res.json({ message: 'Done' })
})

export { createReview, getAllReview, getReviewById, updateReview, deleteReview }
