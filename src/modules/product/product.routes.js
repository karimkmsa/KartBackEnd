import express from 'express'
import * as productController from './product.controller.js'
import { uploadMixFiles } from '../../utils/middleware/fileUploads.js'
import { allowTo, protectRoutes } from '../auth/auth.controller.js'

const productRouter = express.Router()

const productImages = uploadMixFiles('product', [
  { name: 'imgCover', maxCount: 1 },
  { name: 'images', maxCount: 8 },
])

productRouter
  .route('/')
  .get(productController.getAllProduct)
  .post(protectRoutes, allowTo('admin'), productImages, productController.createProduct)

productRouter
  .route('/:id')
  .get(productController.getProductById)
  .put(protectRoutes, allowTo('admin'), productImages, productController.updateProduct)
  .delete(protectRoutes, allowTo('admin'), productController.deleteProduct)

export default productRouter
