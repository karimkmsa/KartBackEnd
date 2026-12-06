import AppError from '../services/AppError.js'

export const validation = (schema) => {
  return (req, res, next) => {
    const inputs = { ...req.body, ...req.params, ...req.query }
    const { error } = schema.validate(inputs, { abortEarly: false, convert: true })
    if (error) {
      const message = error.details.map((detail) => detail.message).join(', ')
      return next(new AppError(message, 400))
    }
    next()
  }
}
