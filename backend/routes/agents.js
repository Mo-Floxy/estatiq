import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { agentCreateValidation, agentUpdateValidation, validate } from '../middleware/validation.js'
import * as controller from '../controllers/agentController.js'

const router = Router()

router.get('/', asyncHandler(controller.list))
router.get('/:id', asyncHandler(controller.get))

router.post('/', authenticate, authorize('admin'), agentCreateValidation, validate, asyncHandler(controller.create))
router.put(
  '/:id',
  authenticate,
  authorize('agent', 'admin'),
  agentUpdateValidation,
  validate,
  asyncHandler(controller.update),
)
router.delete('/:id', authenticate, authorize('admin'), asyncHandler(controller.remove))

export default router
