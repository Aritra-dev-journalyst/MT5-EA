import crypto from 'crypto'

/**
 * Quick single request test
 * 
 * Usage: npx tsx scripts/quick-test.ts
 */

const API_URL = 'http://localhost:4000/api/mt5/webhook'
const USER_SECRET = 'user-secret-placeholder'

const payload = {
    user_id: 'user-001',
    plan_tier: 'Tier 1',
    account: '12345678',
    broker: 'ICMarkets',
    events: [
        {
            ticket: Date.now(),
            symbol: 'EURUSD',
            type: 0,
            volume: 0.10,
            price: 1.08543,
            profit: 25.50,
            time: Math.floor(Date.now() / 1000)
        }
    ]
}

const body = JSON.stringify(payload)
const signature = crypto.createHmac('sha256', USER_SECRET).update(body).digest('hex')

console.log('🚀 Sending test request...')
console.log('Payload:', JSON.stringify(payload, null, 2))

fetch(API_URL, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'x-user-id': payload.user_id,
        'x-signature': signature
    },
    body
})
    .then(res => res.json().then(data => ({ status: res.status, data })))
    .then(({ status, data }) => {
        console.log(`\nResponse (${status}):`, data)
    })
    .catch(err => {
        console.error('Error:', err.message)
    })
