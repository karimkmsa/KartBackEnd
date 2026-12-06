import mongoose from 'mongoose'
import fileUrl from '../../src/utils/fileUrl.js'

const categorySchema = mongoose.Schema(
  {
    name: {
      type: String,
      unique: [true, 'name is required'],
      trim: true,
      required: true,
      minLength: [2, 'too short category name'],
    },
    slug: {
      type: String,
      lowercase: true,
      required: true,
    },
    image: String,
  },
  { timestamps: true }
)

categorySchema.post('init', (doc) => {
  doc.image = fileUrl('category', doc.image)
})

export const categoryModel = mongoose.model('category', categorySchema)
