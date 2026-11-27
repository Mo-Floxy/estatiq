import { Router } from 'express'
import { asyncHandler } from '../utils/http.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { uploadImages } from '../middleware/upload.js'
import * as controller from '../controllers/uploadController.js'

const router = Router()

router.post('/upload', authenticate, authorize('agent', 'admin'), uploadImages, asyncHandler(controller.storeImages))

export default router
