import Stripe from 'stripe'
import AppError from '../../utils/services/AppError.js'
import catchAsyncError from '../../utils/middleware/catchAyncError.js'
import { orderModel } from '../../../databases/models/order.model.js'
import { cartModel } from '../../../databases/models/cart.model.js'
import { productModel } from '../../../databases/models/product.model.js'

const stripeClient = () => {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new AppError('Stripe is not configured on this server', 500)
  return new Stripe(key)
}

// Loads the cart only if it belongs to the signed-in user.
const loadOwnedCart = async (req) => {
  const cart = await cartModel.findOne({ _id: req.params.id, user: req.user._id })
  if (!cart) throw new AppError('Cart not found', 404)
  if (!cart.cartItems.length) throw new AppError('Your cart is empty', 400)
  return cart
}

// Decreases stock only when enough is left, and puts back anything it took
// if a later item fails. This is what stops two orders selling the same unit.
const decreaseStock = async (cartItems) => {
  const applied = []
  for (const item of cartItems) {
    const result = await productModel.updateOne(
      { _id: item.product, quantity: { $gte: item.quantity } },
      { $inc: { quantity: -item.quantity, sold: item.quantity } }
    )
    if (result.modifiedCount !== 1) {
      for (const done of applied) {
        await productModel.updateOne(
          { _id: done.product },
          { $inc: { quantity: done.quantity, sold: -done.quantity } }
        )
      }
      throw new AppError('One of these products just went out of stock', 409)
    }
    applied.push(item)
  }
}

const createCashOrder = catchAsyncError(async (req, res, next) => {
  const cart = await loadOwnedCart(req)
  const totalOrderPrice = cart.totalPriceAfterDiscount ?? cart.totalPrice

  const order = await orderModel.create({
    user: req.user._id,
    cartItems: cart.cartItems,
    totalOrderPrice,
    discount: cart.discount,
    shippingAddress: req.body.shippingAddress,
    paymentMethod: 'cash',
  })

  await decreaseStock(cart.cartItems)
  await cartModel.findByIdAndDelete(cart._id)

  res.status(201).json({ message: 'Done', order })
})

const onlinePayment = catchAsyncError(async (req, res, next) => {
  const cart = await loadOwnedCart(req)
  const total = cart.totalPriceAfterDiscount ?? cart.totalPrice

  if (!total || total <= 0) return next(new AppError('Cart total is invalid', 400))

  const frontend = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/$/, '')

  const session = await stripeClient().checkout.sessions.create({
    line_items: [
      {
        price_data: {
          currency: 'egp',
          // Stripe only accepts whole numbers of piastres
          unit_amount: Math.round(total * 100),
          product_data: { name: `Order ${cart._id}` },
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: `${frontend}/orders?paid=1&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${frontend}/cart?canceled=1`,
    customer_email: req.user.email,
    client_reference_id: String(cart._id),
    // metadata values must be plain strings, never an object
    metadata: {
      cartId: String(cart._id),
      userId: String(req.user._id),
      city: req.body.shippingAddress?.city || '',
      street: req.body.shippingAddress?.street || '',
      phone: req.body.shippingAddress?.phone || '',
    },
  })

  res.json({ message: 'Done', session })
})

const recordPaidOrder = async (session) => {
  // Stripe can send the same event more than once
  const existing = await orderModel.findOne({ stripeSessionId: session.id })
  if (existing) return existing

  const cart = await cartModel.findById(session.client_reference_id)
  if (!cart) return null

  const total = cart.totalPriceAfterDiscount ?? cart.totalPrice

  await decreaseStock(cart.cartItems)

  const order = await orderModel.create({
    user: session.metadata.userId,
    cartItems: cart.cartItems,
    totalOrderPrice: total,
    discount: cart.discount,
    shippingAddress: {
      city: session.metadata.city,
      street: session.metadata.street,
      phone: session.metadata.phone,
    },
    paymentMethod: 'card',
    isPaid: true,
    paidAt: new Date(),
    stripeSessionId: session.id,
  })

  await cartModel.findByIdAndDelete(cart._id)
  return order
}

export const stripeWebhook = async (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) return res.status(500).json({ message: 'Webhook secret is not configured' })

  let event
  try {
    event = stripeClient().webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      secret
    )
  } catch (err) {
    return res.status(400).json({ message: 'Webhook signature check failed' })
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object
      if (session.payment_status === 'paid') await recordPaidOrder(session)
    }
    res.json({ received: true })
  } catch (err) {
    console.error('Webhook handling failed:', err.message)
    res.status(500).json({ received: false })
  }
}

const getOrder = catchAsyncError(async (req, res, next) => {
  const orders = await orderModel
    .find({ user: req.user._id })
    .sort('-createdAt')
    .populate('cartItems.product')
  res.json({ message: 'Done', count: orders.length, orders })
})

const getOrderById = catchAsyncError(async (req, res, next) => {
  const order = await orderModel
    .findOne({ _id: req.params.id, user: req.user._id })
    .populate('cartItems.product')
  if (!order) return next(new AppError('Order not found', 404))
  res.json({ message: 'Done', order })
})

const getAllOrder = catchAsyncError(async (req, res, next) => {
  const orders = await orderModel
    .find()
    .sort('-createdAt')
    .populate('user', 'name email')
    .populate('cartItems.product', 'title imgCover')
  res.json({ message: 'Done', count: orders.length, orders })
})

export { createCashOrder, onlinePayment, getOrder, getOrderById, getAllOrder }
