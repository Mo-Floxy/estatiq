import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import * as controller from '../controllers/propertyController.js'

const router = Router()

router.get('/categories', asyncHandler(controller.categories))
router.get('/locations', asyncHandler(controller.locations))

export default router
