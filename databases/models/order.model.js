import mongoose from 'mongoose'

const orderSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Types.ObjectId,
      ref: 'user',
      required: true,
    },
    cartItems: [
      {
        product: {
          type: mongoose.Types.ObjectId,
          ref: 'product',
        },
        quantity: {
          type: Number,
          default: 1,
        },
        price: Number,
      },
    ],
    totalOrderPrice: Number,
    discount: Number,
    totalOrderAfterDiscount: Number,
    paymentMethod: {
      type: String,
      // "enums" was a typo, so this was never enforced
      enum: ['cash', 'card'],
      default: 'cash',
    },
    shippingAddress: {
      city: String,
      street: String,
      phone: String,
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    paidAt: Date,
    isDelivered: {
      type: Boolean,
      default: false,
    },
    deliveredAt: Date,
    stripeSessionId: {
      type: String,
      index: true,
    },
  },
  { timestamps: true }
)

export const orderModel = mongoose.model('order', orderSchema)
