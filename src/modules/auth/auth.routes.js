import express from 'express'
import rateLimit from 'express-rate-limit'
import * as authController from './auth.controller.js'
import { validation } from '../../utils/middleware/validation.js'
import { signInSchema, signUpSchema } from './auth.validation.js'

const authRouter = express.Router()

// Slows down password guessing. 20 attempts per IP per 15 minutes.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later' },
})

authRouter.post('/signup', authLimiter, validation(signUpSchema), authController.signUp)
authRouter.post('/signIn', authLimiter, validation(signInSchema), authController.signIn)
authRouter.post('/signOut', authController.signOut)

export default authRouter
