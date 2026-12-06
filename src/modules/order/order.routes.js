import express from 'express'
import * as order from './order.controller.js'
import { allowTo, protectRoutes } from '../auth/auth.controller.js'

const orderRoute = express.Router()

// GET / keeps returning the signed-in user's own orders, so the existing
// frontend does not change. Admins get every order from GET /all.
orderRoute.route('/').get(protectRoutes, order.getOrder)
orderRoute.route('/all').get(protectRoutes, allowTo('admin'), order.getAllOrder)

// declared before /:id so "checkout" is never read as an order id
orderRoute.route('/checkout/:id').post(protectRoutes, order.onlinePayment)

orderRoute
  .route('/:id')
  .post(protectRoutes, order.createCashOrder)
  .get(protectRoutes, order.getOrderById)

export default orderRoute
