import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import { cartModel } from '../../../databases/models/cart.model.js'
import { productModel } from '../../../databases/models/product.model.js'
import { couponModel } from '../../../databases/models/coupon.model.js'

const calcPrice = (cart) => {
  cart.totalPrice = cart.cartItems.reduce((sum, item) => sum + item.quantity * item.price, 0)
  if (cart.discount) {
    cart.totalPriceAfterDiscount = cart.totalPrice - (cart.totalPrice * cart.discount) / 100
  } else {
    cart.totalPriceAfterDiscount = undefined
  }
}

const createCart = catchAsyncError(async (req, res, next) => {
  const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1)

  const product = await productModel.findById(req.body.product).select('price quantity title')
  if (!product) return next(new AppError('Product not found', 404))
  if (product.quantity < quantity) {
    return next(new AppError(`Only ${product.quantity} left of ${product.title}`, 400))
  }

  const newItem = { product: product._id, quantity, price: product.price }
  const isCartExist = await cartModel.findOne({ user: req.user._id })

  if (!isCartExist) {
    const cart = new cartModel({ user: req.user._id, cartItems: [newItem] })
    calcPrice(cart)
    await cart.save()
    return res.status(201).json({ message: 'created', cart })
  }

  const item = isCartExist.cartItems.find((ele) => String(ele.product) === String(product._id))
  if (item) {
    item.quantity += quantity
  } else {
    isCartExist.cartItems.push(newItem)
  }

  calcPrice(isCartExist)
  await isCartExist.save()
  res.json({ message: 'Done', cart: isCartExist })
})

const getCart = catchAsyncError(async (req, res, next) => {
  const cart = await cartModel.findOne({ user: req.user._id }).populate('cartItems.product')
  res.json({ message: 'Done', cart })
})

const updateCart = catchAsyncError(async (req, res, next) => {
  const quantity = parseInt(req.body.quantity, 10)
  if (!quantity || quantity < 1) return next(new AppError('quantity must be 1 or more', 400))

  const product = await productModel.findById(req.body.product).select('price quantity title')
  if (!product) return next(new AppError('Product not found', 404))
  if (product.quantity < quantity) {
    return next(new AppError(`Only ${product.quantity} left of ${product.title}`, 400))
  }

  const cart = await cartModel.findOne({ user: req.user._id })
  if (!cart) return next(new AppError('Cart not found', 404))

  const item = cart.cartItems.find((ele) => String(ele.product) === String(product._id))
  if (!item) return next(new AppError('This product is not in your cart', 404))

  item.quantity = quantity
  item.price = product.price
  calcPrice(cart)
  await cart.save()
  res.json({ message: 'Done', cart })
})

const removeCartItem = catchAsyncError(async (req, res, next) => {
  const cart = await cartModel.findOne({ user: req.user._id })
  if (!cart) return next(new AppError('Cart not found', 404))

  cart.cartItems = cart.cartItems.filter((ele) => String(ele._id) !== String(req.params.id))
  calcPrice(cart)
  // without this save the price was recalculated and then thrown away
  await cart.save()
  res.json({ message: 'deleted', cart })
})

const applyCoupon = catchAsyncError(async (req, res, next) => {
  const code = String(req.params.code || '').toUpperCase()

  const coupon = await couponModel.findOne({ code })
  if (!coupon) return next(new AppError('This coupon does not exist', 404))
  if (coupon.expires && new Date(coupon.expires) < new Date()) {
    return next(new AppError('This coupon has expired', 400))
  }

  const cart = await cartModel.findOne({ user: req.user._id })
  if (!cart) return next(new AppError('Cart not found', 404))
  if (!cart.cartItems.length) return next(new AppError('Your cart is empty', 400))

  cart.discount = coupon.discount
  cart.coupon = coupon.code
  calcPrice(cart)
  await cart.save()
  res.json({ message: 'Done', cart })
})

const clearCart = catchAsyncError(async (req, res, next) => {
  await cartModel.findOneAndDelete({ user: req.user._id })
  res.json({ message: 'Done' })
})

export { createCart, getCart, updateCart, removeCartItem, applyCoupon, clearCart }
