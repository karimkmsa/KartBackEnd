import mongoose from 'mongoose'

const couponSchema = mongoose.Schema(
  {
    code: {
      type: String,
      trim: true,
      uppercase: true,
      required: [true, 'coupon code required'],
      unique: true,
    },
    discount: {
      type: Number,
      min: [0, 'discount cannot be negative'],
      max: [100, 'discount cannot exceed 100'],
      required: [true, 'coupon discount required'],
    },
    expires: {
      // a real Date, so it can actually be compared
      type: Date,
      required: [true, 'coupon date required'],
    },
  },
  { timestamps: true }
)

export const couponModel = mongoose.model('coupon', couponSchema)
