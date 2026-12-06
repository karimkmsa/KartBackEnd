import slugify from 'slugify'
import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import { subCategoryModel } from '../../../databases/models/subcategory.model.js'
import deleteOne from '../../utils/handlers/refactor.handler.js'
import ApiFeatures from '../../utils/APIFeatures.js'

const createSubCategory = catchAsyncError(async (req, res, next) => {
  const { name, categoryId } = req.body
  // when the route is nested under a category, use that id
  const category = categoryId || req.params.id
  if (!category) return next(new AppError('categoryId is required', 400))

  const added = await subCategoryModel.create({ name, slug: slugify(name || ''), category })
  res.status(201).json({ message: 'added', added })
})

const getAllSubCategories = catchAsyncError(async (req, res, next) => {
  // the filter was built and then never used, so this returned every
  // subcategory no matter which category it was asked for
  const filter = req.params && req.params.id ? { category: req.params.id } : {}

  const apiFeature = new ApiFeatures(subCategoryModel.find(filter), req.query, ['name'])
    .search()
    .sort()
    .fields()
    .pagination()

  const results = await apiFeature.mongooseQuery
  const meta = await apiFeature.meta()
  res.json({ message: 'Done', ...meta, results })
})

const getSubCategoryById = catchAsyncError(async (req, res, next) => {
  const results = await subCategoryModel.findById(req.params.id)
  if (!results) return next(new AppError('Subcategory not found', 404))
  res.json({ message: 'Done', results })
})

const updateSubCategory = catchAsyncError(async (req, res, next) => {
  const { id } = req.params
  const { name, categoryId } = req.body

  const updates = {}
  if (name) {
    updates.name = name
    updates.slug = slugify(name)
  }
  if (categoryId) updates.category = categoryId

  const results = await subCategoryModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  })
  if (!results) return next(new AppError('Subcategory not found', 404))
  res.json({ message: 'Done', results })
})

const deleteSubCategory = deleteOne(subCategoryModel)

export {
  createSubCategory,
  getAllSubCategories,
  getSubCategoryById,
  updateSubCategory,
  deleteSubCategory,
}
