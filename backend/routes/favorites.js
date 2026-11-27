import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate } from '../middleware/auth.js'
import * as controller from '../controllers/favoriteController.js'

const router = Router()

router.get('/favorites', authenticate, asyncHandler(controller.list))
router.post('/favorites/:propertyId', authenticate, asyncHandler(controller.add))
router.delete('/favorites/:propertyId', authenticate, asyncHandler(controller.remove))

// Alias requested by the API spec: POST /api/properties/:propertyId/favorite
router.post('/properties/:propertyId/favorite', authenticate, asyncHandler(controller.add))

export default router
