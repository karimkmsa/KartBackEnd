const globalError = (err, req, res, next) => {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Something went wrong'

  if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid value for ${err.path}`
  }
  if (err.code === 11000) {
    statusCode = 409
    message = `Already exists: ${Object.keys(err.keyValue || {}).join(', ')}`
  }
  if (err.name === 'ValidationError') {
    statusCode = 400
    message = Object.values(err.errors || {})
      .map((item) => item.message)
      .join(', ')
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Invalid or expired token, please sign in again'
  }
  if (err.type === 'entity.parse.failed') {
    statusCode = 400
    message = 'Invalid JSON body'
  }
  if (typeof err.code === 'string' && err.code.startsWith('LIMIT_')) {
    statusCode = 400
    message = 'File upload rejected: too large or too many files'
  }

  // Full detail stays in the server log, never in the response.
  if (process.env.NODE_ENV !== 'production') console.error(err)

  res.status(statusCode).json({ message })
}

export default globalError
