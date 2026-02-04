import crypto from 'crypto'

/**
 * HMAC Generator Tool
 * 
 * Generates HMAC signatures for testing with external tools (Postman, curl)
 * 
 * Usage: npx tsx scripts/generate-hmac.ts '{"user_id":"user-001",...}'
 */

const SECRET = 'user-secret-placeholder'

// Get payload from command line or use default
const payload = process.argv[2] || JSON.stringify({
    user_id: 'user-001',
    plan_tier: 'Tier 1',
    account: '12345678',
    broker: 'ICMarkets',
    events: [
        {
            ticket: 1001,
            symbol: 'EURUSD',
            type: 0,
            volume: 0.10,
            price: 1.08543,
            profit: 25.50,
            time: Math.floor(Date.now() / 1000)
        }
    ]
})

const signature = crypto
    .createHmac('sha256', SECRET)
    .update(payload)
    .digest('hex')

console.log('='.repeat(60))
console.log('HMAC Signature Generator')
console.log('='.repeat(60))
console.log('\n📝 Payload:')
console.log(payload)
console.log('\n🔐 Signature:')
console.log(signature)
console.log('\n📋 Headers for testing:')
console.log(`x-user-id: user-001`)
console.log(`x-signature: ${signature}`)
console.log('\n🧪 curl command:')
console.log(`curl -X POST http://localhost:4000/api/mt5/webhook \\
  -H "Content-Type: application/json" \\
  -H "x-user-id: user-001" \\
  -H "x-signature: ${signature}" \\
  -d '${payload}'`)
