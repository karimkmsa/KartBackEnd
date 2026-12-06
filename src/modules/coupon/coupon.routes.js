import express from 'express'
import * as couponController from './coupon.controller.js'
import { allowTo, protectRoutes } from '../auth/auth.controller.js'

const couponRouter = express.Router()

couponRouter
  .route('/')
  .get(couponController.getAllCoupons)
  .post(protectRoutes, allowTo('admin'), couponController.createCoupon)

couponRouter
  .route('/:id')
  .get(couponController.getCouponById)
  .put(protectRoutes, allowTo('admin'), couponController.updateCoupon)
  .delete(protectRoutes, allowTo('admin'), couponController.deleteCoupon)

export default couponRouter
