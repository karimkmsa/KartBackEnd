import Joi from 'joi'

export const signUpSchema = Joi.object({
  name: Joi.string().min(2).max(60).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(72).required(),
  phone: Joi.string().allow('', null),
})

export const signInSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
})
