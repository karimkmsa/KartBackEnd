import catchAsyncError from '../middleware/catchAyncError.js'
import AppError from '../services/AppError.js'

const deleteOne = (model) => {
  return catchAsyncError(async (req, res, next) => {
    const { id } = req.params
    const results = await model.findByIdAndDelete(id)
    if (!results) return next(new AppError('Not found', 404))
    res.json({ message: 'Done', results })
  })
}

export default deleteOne
