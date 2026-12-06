import express from 'express'
import * as subCategoryController from './subCategories.controller.js'
import { allowTo, protectRoutes } from '../auth/auth.controller.js'

const subCategoryRouter = express.Router({ mergeParams: true })

subCategoryRouter
  .route('/')
  .get(subCategoryController.getAllSubCategories)
  .post(protectRoutes, allowTo('admin'), subCategoryController.createSubCategory)

subCategoryRouter
  .route('/:id')
  .get(subCategoryController.getSubCategoryById)
  .put(protectRoutes, allowTo('admin'), subCategoryController.updateSubCategory)
  .delete(protectRoutes, allowTo('admin'), subCategoryController.deleteSubCategory)

export default subCategoryRouter
