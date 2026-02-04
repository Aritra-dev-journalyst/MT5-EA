import { Router } from 'express'
import { handleMT5Webhook } from '../controllers/mt5.controller'
import { verifySignature } from '../middleware/verifySignature'
import { validateSubscription } from '../middleware/validateSubscription'

const router = Router()

// POST /api/mt5/webhook
// Middleware chain: verifySignature -> validateSubscription -> handleMT5Webhook
router.post(
    '/mt5/webhook',
    verifySignature,
    validateSubscription,
    handleMT5Webhook
)

export default router
