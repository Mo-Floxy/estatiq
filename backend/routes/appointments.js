import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js'
import { appointmentValidation, statusValidation, validate } from '../middleware/validation.js'
import * as controller from '../controllers/appointmentController.js'

const router = Router()

router.post('/appointments', optionalAuthenticate, appointmentValidation, validate, asyncHandler(controller.create))
router.get('/appointments', authenticate, asyncHandler(controller.list))
router.patch(
  '/appointments/:id/status',
  authenticate,
  authorize('admin', 'agent'),
  statusValidation,
  validate,
  asyncHandler(controller.updateStatus),
)

export default router
