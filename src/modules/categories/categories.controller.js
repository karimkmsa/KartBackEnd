import slugify from 'slugify'
import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import deleteOne from '../../utils/handlers/refactor.handler.js'
import { categoryModel } from '../../../databases/models/category.model.js'
import ApiFeatures from '../../utils/APIFeatures.js'

const createCategory = catchAsyncError(async (req, res, next) => {
  if (!req.file) return next(new AppError('Category image is required', 400))

  const added = await categoryModel.create({
    name: req.body.name,
    slug: slugify(req.body.name || ''),
    image: req.file.filename,
  })
  res.status(201).json({ message: 'added', added })
})

const getAllCategories = catchAsyncError(async (req, res, next) => {
  const apiFeature = new ApiFeatures(categoryModel.find(), req.query, ['name'])
    .filter()
    .search()
    .sort()
    .fields()
    .pagination()

  const results = await apiFeature.mongooseQuery
  const meta = await apiFeature.meta()
  res.json({ message: 'Done', ...meta, results })
})

const getCategoryById = catchAsyncError(async (req, res, next) => {
  const results = await categoryModel.findById(req.params.id)
  if (!results) return next(new AppError('Category not found', 404))
  res.json({ message: 'Done', results })
})

const updateCategory = catchAsyncError(async (req, res, next) => {
  const { id } = req.params
  const updates = {}
  if (req.body.name) {
    updates.name = req.body.name
    updates.slug = slugify(req.body.name)
  }
  if (req.file) updates.image = req.file.filename

  const results = await categoryModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  })
  if (!results) return next(new AppError('Category not found', 404))
  res.json({ message: 'Done', results })
})

const deleteCategory = deleteOne(categoryModel)

export { createCategory, getAllCategories, getCategoryById, updateCategory, deleteCategory }
