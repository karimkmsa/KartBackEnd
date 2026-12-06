import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import deleteOne from '../../utils/handlers/refactor.handler.js'
import ApiFeatures from '../../utils/APIFeatures.js'
import { couponModel } from '../../../databases/models/coupon.model.js'
import QRCode from 'qrcode'

const createCoupon = catchAsyncError(async (req, res, next) => {
  const added = await couponModel.create({
    code: req.body.code,
    discount: req.body.discount,
    expires: req.body.expires,
  })
  res.status(201).json({ message: 'added', added })
})

const getAllCoupons = catchAsyncError(async (req, res, next) => {
  const apiFeature = new ApiFeatures(couponModel.find(), req.query, ['code'])
    .filter()
    .search()
    .sort()
    .fields()
    .pagination()

  const results = await apiFeature.mongooseQuery
  const meta = await apiFeature.meta()
  res.json({ message: 'Done', ...meta, results })
})

const getCouponById = catchAsyncError(async (req, res, next) => {
  const results = await couponModel.findOne({ _id: req.params.id })
  if (!results) return next(new AppError('Coupon not found', 404))
  const url = await QRCode.toDataURL(results.code)
  res.json({ message: 'Done', results, url })
})

const updateCoupon = catchAsyncError(async (req, res, next) => {
  const updates = {}
  if (req.body.code !== undefined) updates.code = req.body.code
  if (req.body.discount !== undefined) updates.discount = req.body.discount
  if (req.body.expires !== undefined) updates.expires = req.body.expires

  const results = await couponModel.findOneAndUpdate({ _id: req.params.id }, updates, {
    new: true,
    runValidators: true,
  })
  if (!results) return next(new AppError('Coupon not found', 404))
  res.json({ message: 'Done', results })
})

const deleteCoupon = deleteOne(couponModel)

export { createCoupon, getAllCoupons, getCouponById, updateCoupon, deleteCoupon }
