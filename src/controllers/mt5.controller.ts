import { Request, Response } from 'express'
import { checkBrokerLimit } from '../services/brokerLimit.service'
import { forwardTradesToPipeline } from '../services/tradeForward.service'
import { MT5WebhookPayload } from '../types/mt5.types'

export async function handleMT5Webhook(req: Request, res: Response): Promise<void> {
    const { user_id, account, plan_tier, events } = req.body as MT5WebhookPayload

    try {
        // Check and enforce broker limits
        await checkBrokerLimit(user_id, account, plan_tier)

        // Forward trades to journaling pipeline
        await forwardTradesToPipeline(user_id, events)

        res.json({ success: true, synced: events.length })
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        res.status(400).json({ error: message })
    }
}
