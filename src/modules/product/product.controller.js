import slugify from 'slugify'
import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import deleteOne from '../../utils/handlers/refactor.handler.js'
import { productModel } from '../../../databases/models/product.model.js'
import ApiFeatures from '../../utils/APIFeatures.js'

const createProduct = catchAsyncError(async (req, res, next) => {
  const { title, description, price, priceAfterDiscount, quantity, category, subCategory, brand } =
    req.body

  if (!req.files || !req.files.imgCover || !req.files.imgCover[0]) {
    return next(new AppError('imgCover image is required', 400))
  }

  const payload = {
    title,
    slug: slugify(title || ''),
    description,
    price,
    priceAfterDiscount,
    quantity,
    category,
    subCategory,
    brand,
    imgCover: req.files.imgCover[0].filename,
    images: (req.files.images || []).map((file) => file.filename),
  }

  const added = await productModel.create(payload)
  res.status(201).json({ message: 'added', added })
})

const getAllProduct = catchAsyncError(async (req, res, next) => {
  const apiFeature = new ApiFeatures(productModel.find(), req.query, ['title', 'description'])
    .filter()
    .search()
    .sort()
    .fields()
    .pagination()

  const results = await apiFeature.mongooseQuery
  const meta = await apiFeature.meta()
  res.json({ message: 'Done', ...meta, results })
})

const getProductById = catchAsyncError(async (req, res, next) => {
  const results = await productModel.findById(req.params.id)
  if (!results) return next(new AppError('Product not found', 404))
  res.json({ message: 'Done', results })
})

const updateProduct = catchAsyncError(async (req, res, next) => {
  const { id } = req.params
  const allowed = [
    'title',
    'description',
    'price',
    'priceAfterDiscount',
    'quantity',
    'category',
    'subCategory',
    'brand',
  ]

  const updates = {}
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field]
  })
  if (updates.title) updates.slug = slugify(updates.title)

  if (req.files && req.files.imgCover && req.files.imgCover[0]) {
    updates.imgCover = req.files.imgCover[0].filename
  }
  if (req.files && req.files.images && req.files.images.length) {
    updates.images = req.files.images.map((file) => file.filename)
  }

  const results = await productModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  })
  if (!results) return next(new AppError('Product not found', 404))
  res.json({ message: 'Done', results })
})

const deleteProduct = deleteOne(productModel)

export { createProduct, getAllProduct, getProductById, updateProduct, deleteProduct }
