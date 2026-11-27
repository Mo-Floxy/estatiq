import { Router } from 'express'
import { success } from '../utils/http.js'

import authRoutes from './auth.js'
import propertyRoutes from './properties.js'
import taxonomyRoutes from './taxonomy.js'
import agentRoutes from './agents.js'
import favoriteRoutes from './favorites.js'
import comparisonRoutes from './comparison.js'
import inquiryRoutes from './inquiries.js'
import appointmentRoutes from './appointments.js'
import adminRoutes from './admin.js'
import uploadRoutes from './upload.js'

const router = Router()

router.get('/health', (_req, res) =>
  success(res, { status: 'ok', timestamp: new Date().toISOString() }),
)

router.use('/auth', authRoutes)
router.use('/properties', propertyRoutes)
router.use(taxonomyRoutes)
router.use('/agents', agentRoutes)
router.use(favoriteRoutes)
router.use(comparisonRoutes)
router.use(inquiryRoutes)
router.use(appointmentRoutes)
router.use('/admin', adminRoutes)
router.use(uploadRoutes)

export default router
