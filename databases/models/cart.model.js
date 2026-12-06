import mongoose from 'mongoose'

const cartSchema = mongoose.Schema(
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
          required: true,
        },
        quantity: {
          type: Number,
          default: 1,
          min: 1,
        },
        price: Number,
      },
    ],
    totalPrice: Number,
    discount: Number,
    totalPriceAfterDiscount: Number,
    coupon: String,
  },
  { timestamps: true }
)

export const cartModel = mongoose.model('cart', cartSchema)
