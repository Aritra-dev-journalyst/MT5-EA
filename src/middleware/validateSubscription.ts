import { Request, Response, NextFunction } from 'express'
import { getUserSubscription } from '../services/subscription.service'

export async function validateSubscription(req: Request, res: Response, next: NextFunction) {
    const { user_id, plan_tier } = req.body

    const actualPlan = await getUserSubscription(user_id)

    if (!actualPlan) {
        return res.status(404).json({ error: 'User not found' })
    }

    if (actualPlan !== plan_tier) {
        return res.status(403).json({
            error: 'Plan mismatch. Please re-download EA from dashboard.'
        })
    }

    next()
}
