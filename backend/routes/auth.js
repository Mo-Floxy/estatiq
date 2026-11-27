import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate } from '../middleware/auth.js'
import {
  loginValidation,
  passwordValidation,
  profileValidation,
  registerValidation,
  validate,
} from '../middleware/validation.js'
import * as controller from '../controllers/authController.js'

const router = Router()

router.post('/register', registerValidation, validate, asyncHandler(controller.register))
router.post('/login', loginValidation, validate, asyncHandler(controller.login))
router.get('/me', authenticate, asyncHandler(controller.me))
router.put('/profile', authenticate, profileValidation, validate, asyncHandler(controller.updateProfile))
router.put('/password', authenticate, passwordValidation, validate, asyncHandler(controller.changePassword))

export default router
