import mongoose from 'mongoose'
import fileUrl from '../../src/utils/fileUrl.js'

const brandSchema = mongoose.Schema(
  {
    name: {
      type: String,
      unique: [true, 'name is required'],
      trim: true,
      required: true,
      minLength: [1, 'too short brand name'],
    },
    slug: {
      type: String,
      lowercase: true,
      required: true,
    },
    logo: String,
  },
  { timestamps: true }
)

brandSchema.post('init', (doc) => {
  doc.logo = fileUrl('brand', doc.logo)
})

export const brandModel = mongoose.model('brand', brandSchema)
