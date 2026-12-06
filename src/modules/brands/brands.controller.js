import slugify from 'slugify'
import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import { brandModel } from '../../../databases/models/brand.model.js'
import deleteOne from '../../utils/handlers/refactor.handler.js'
import ApiFeatures from '../../utils/APIFeatures.js'

const createBrand = catchAsyncError(async (req, res, next) => {
  if (!req.file) return next(new AppError('Brand logo is required', 400))

  const added = await brandModel.create({
    name: req.body.name,
    slug: slugify(req.body.name || ''),
    logo: req.file.filename,
  })
  res.status(201).json({ message: 'added', added })
})

const getAllBrand = catchAsyncError(async (req, res, next) => {
  const apiFeature = new ApiFeatures(brandModel.find(), req.query, ['name'])
    .filter()
    .search()
    .sort()
    .fields()
    .pagination()

  const results = await apiFeature.mongooseQuery
  const meta = await apiFeature.meta()
  res.json({ message: 'Done', ...meta, results })
})

const getBrandById = catchAsyncError(async (req, res, next) => {
  const results = await brandModel.findById(req.params.id)
  if (!results) return next(new AppError('Brand not found', 404))
  res.json({ message: 'Done', results })
})

const updateBrand = catchAsyncError(async (req, res, next) => {
  const { id } = req.params
  const updates = {}
  if (req.body.name) {
    updates.name = req.body.name
    updates.slug = slugify(req.body.name)
  }
  if (req.file) updates.logo = req.file.filename

  const results = await brandModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  })
  if (!results) return next(new AppError('Brand not found', 404))
  res.json({ message: 'Done', results })
})

const deleteBrand = deleteOne(brandModel)

export { createBrand, getAllBrand, getBrandById, updateBrand, deleteBrand }
