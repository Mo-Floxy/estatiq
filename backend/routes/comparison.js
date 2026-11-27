import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate } from '../middleware/auth.js'
import * as controller from '../controllers/comparisonController.js'

const router = Router()

router.get('/comparison', authenticate, asyncHandler(controller.list))
router.post('/comparison/:propertyId', authenticate, asyncHandler(controller.add))
router.delete('/comparison/:propertyId', authenticate, asyncHandler(controller.remove))
router.delete('/comparison', authenticate, asyncHandler(controller.clear))

export default router
