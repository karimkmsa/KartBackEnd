import express from 'express'
import * as categoryController from './categories.controller.js'
import subCategoryRouter from '../subcategories/subCategories.routes.js'
import { validation } from '../../utils/middleware/validation.js'
import { createCategorySchema, getCategoryByIdSchema } from './categories.validator.js'
import { uploadSingleFile } from '../../utils/middleware/fileUploads.js'
import { allowTo, protectRoutes } from '../auth/auth.controller.js'

const categoryRouter = express.Router()

categoryRouter.use('/:id/subCategory', subCategoryRouter)

categoryRouter
  .route('/')
  .get(categoryController.getAllCategories)
  .post(
    protectRoutes,
    allowTo('admin'),
    uploadSingleFile('category', 'image'),
    validation(createCategorySchema),
    categoryController.createCategory
  )

categoryRouter
  .route('/:id')
  .get(validation(getCategoryByIdSchema), categoryController.getCategoryById)
  .put(
    protectRoutes,
    allowTo('admin'),
    uploadSingleFile('category', 'image'),
    categoryController.updateCategory
  )
  .delete(protectRoutes, allowTo('admin'), categoryController.deleteCategory)

export default categoryRouter
