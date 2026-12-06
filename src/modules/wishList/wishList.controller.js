import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import { userModel } from '../../../databases/models/user.model.js'

const addToWishList = catchAsyncError(async (req, res, next) => {
  const { product } = req.body
  if (!product) return next(new AppError('product is required', 400))

  const results = await userModel
    .findByIdAndUpdate(req.user._id, { $addToSet: { wishList: product } }, { new: true })
    .populate('wishList', 'title price imgCover')
  if (!results) return next(new AppError('User not found', 404))
  res.json({ message: 'Done', wishList: results.wishList })
})

const removeFromWishList = catchAsyncError(async (req, res, next) => {
  const { product } = req.body
  if (!product) return next(new AppError('product is required', 400))

  const results = await userModel
    .findByIdAndUpdate(req.user._id, { $pull: { wishList: product } }, { new: true })
    .populate('wishList', 'title price imgCover')
  if (!results) return next(new AppError('User not found', 404))
  res.json({ message: 'Done', wishList: results.wishList })
})

const getAllWishList = catchAsyncError(async (req, res, next) => {
  const results = await userModel
    .findById(req.user._id)
    .populate('wishList', 'title price priceAfterDiscount imgCover ratingAvg')
  if (!results) return next(new AppError('User not found', 404))
  res.json({ message: 'Done', results: results.wishList })
})

export { addToWishList, removeFromWishList, getAllWishList }
