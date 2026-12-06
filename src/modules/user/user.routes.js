import express from 'express'
import * as userController from './user.controller.js'
import { allowTo, protectRoutes } from '../auth/auth.controller.js'

const userRouter = express.Router()

// Every route here needs a signed-in user; the controller then checks whether
// that user is an admin or is acting on their own account.
userRouter.use(protectRoutes)

userRouter.route('/').get(allowTo('admin'), userController.getAllUser).post(allowTo('admin'), userController.createUser)

userRouter
  .route('/:id')
  .get(userController.getUserById)
  .put(userController.updateUser)
  .delete(allowTo('admin'), userController.deleteUser)

userRouter.patch('/changePassword/:id', userController.changePassword)

export default userRouter
