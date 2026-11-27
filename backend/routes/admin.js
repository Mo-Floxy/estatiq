import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { adminRoleValidation, validate } from '../middleware/validation.js'
import * as controller from '../controllers/adminController.js'

const router = Router()

router.use(authenticate, authorize('admin'))

router.get('/stats', asyncHandler(controller.stats))
router.get('/users', asyncHandler(controller.listUsers))
router.patch('/users/:id/role', adminRoleValidation, validate, asyncHandler(controller.updateUserRole))
router.delete('/users/:id', asyncHandler(controller.deleteUser))
router.get('/properties/pending', asyncHandler(controller.pendingProperties))
router.get('/inquiries', asyncHandler(controller.inquiries))

export default router
