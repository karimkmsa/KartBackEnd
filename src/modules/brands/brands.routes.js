import express from 'express'
import * as brandController from './brands.controller.js'
import { validation } from '../../utils/middleware/validation.js'
import { createBrandSchema, updateBrandSchema } from './brand.validation.js'
import { uploadSingleFile } from '../../utils/middleware/fileUploads.js'
import { allowTo, protectRoutes } from '../auth/auth.controller.js'

const brandRouter = express.Router()

brandRouter
  .route('/')
  .get(brandController.getAllBrand)
  .post(
    protectRoutes,
    allowTo('admin'),
    uploadSingleFile('brand', 'logo'),
    validation(createBrandSchema),
    brandController.createBrand
  )

brandRouter
  .route('/:id')
  .get(brandController.getBrandById)
  .put(
    protectRoutes,
    allowTo('admin'),
    uploadSingleFile('brand', 'logo'),
    validation(updateBrandSchema),
    brandController.updateBrand
  )
  .delete(protectRoutes, allowTo('admin'), brandController.deleteBrand)

export default brandRouter
