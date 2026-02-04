import crypto from 'crypto'

export function generateHmac(secret: string, payload: string): string {
    return crypto
        .createHmac('sha256', secret)
        .update(payload)
        .digest('hex')
}
