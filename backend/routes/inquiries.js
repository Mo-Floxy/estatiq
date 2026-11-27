import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js'
import { inquiryValidation, statusValidation, validate } from '../middleware/validation.js'
import * as controller from '../controllers/inquiryController.js'

const router = Router()

router.post('/inquiries', optionalAuthenticate, inquiryValidation, validate, asyncHandler(controller.create))
router.get('/inquiries', authenticate, asyncHandler(controller.list))
router.patch(
  '/inquiries/:id/status',
  authenticate,
  authorize('admin', 'agent'),
  statusValidation,
  validate,
  asyncHandler(controller.updateStatus),
)

export default router
