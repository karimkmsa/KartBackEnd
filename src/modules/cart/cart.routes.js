import express from 'express'
import * as cart from './cart.controller.js'
import { protectRoutes } from '../auth/auth.controller.js'

const cartRouter = express.Router()

cartRouter.use(protectRoutes)

cartRouter.route('/').post(cart.createCart).get(cart.getCart).delete(cart.clearCart)
// /item is declared before /:code so it is not read as a coupon code
cartRouter.put('/item', cart.updateCart)
cartRouter.route('/:id').delete(cart.removeCartItem)
cartRouter.put('/:code', cart.applyCoupon)

export default cartRouter
