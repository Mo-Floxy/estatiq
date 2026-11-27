import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js'
import {
  approvalValidation,
  featuredValidation,
  propertyCreateValidation,
  propertyQueryValidation,
  propertyUpdateValidation,
  validate,
} from '../middleware/validation.js'
import * as controller from '../controllers/propertyController.js'

const router = Router()

router.get('/', propertyQueryValidation, validate, optionalAuthenticate, asyncHandler(controller.list))
router.get('/:id', optionalAuthenticate, asyncHandler(controller.get))

router.post(
  '/',
  authenticate,
  authorize('agent', 'admin'),
  propertyCreateValidation,
  validate,
  asyncHandler(controller.create),
)
router.put(
  '/:id',
  authenticate,
  authorize('agent', 'admin'),
  propertyUpdateValidation,
  validate,
  asyncHandler(controller.update),
)
router.delete('/:id', authenticate, authorize('agent', 'admin'), asyncHandler(controller.remove))

router.patch(
  '/:id/approval',
  authenticate,
  authorize('admin'),
  approvalValidation,
  validate,
  asyncHandler(controller.approve),
)
router.patch(
  '/:id/featured',
  authenticate,
  authorize('admin'),
  featuredValidation,
  validate,
  asyncHandler(controller.setFeatured),
)

export default router
