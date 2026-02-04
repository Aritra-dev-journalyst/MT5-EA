import { Request, Response, NextFunction } from 'express'
import { generateHmac } from '../utils/hmac'

export function verifySignature(req: Request, res: Response, next: NextFunction) {
    const signature = req.header('x-signature')
    const userId = req.header('x-user-id')

    if (!signature || !userId) {
        return res.status(401).json({ error: 'Missing authentication headers' })
    }

    // Use raw body for HMAC verification to ensure byte-perfect match
    // Note: This requires express.json({ verify: ... }) in app.ts to capture rawBody
    const rawBody = (req as any).rawBody

    if (!rawBody) {
        console.error('⚠️ rawBody missing - check app.ts configuration')
        return res.status(500).json({ error: 'Server configuration error' })
    }

    const secret = getUserSecretFromStore(userId) // abstracted
    const computed = generateHmac(secret, rawBody)

    console.log('--- HMAC DEBUG ---')
    console.log('User ID:', userId)
    console.log('Received Signature:', signature)
    console.log('Computed Signature:', computed)
    console.log('Payload:', rawBody.toString())
    console.log('------------------')

    if (computed !== signature) {
        return res.status(401).json({ error: 'Invalid signature', expected: computed, received: signature })
    }

    next()
}

// Replace with DB/secure store later
function getUserSecretFromStore(userId: string): string {
    // TODO: Implement actual secret retrieval from database
    return 'sk_live_xyz789'
}
