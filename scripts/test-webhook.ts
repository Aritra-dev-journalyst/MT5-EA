import crypto from 'crypto'

/**
 * MT5 Webhook Test Script
 * 
 * Tests the backend webhook endpoint with proper HMAC signatures
 * 
 * Usage: npx tsx scripts/test-webhook.ts
 */

const API_URL = 'http://localhost:4000/api/mt5/webhook'
const USER_SECRET = 'user-secret-placeholder' // Must match server

// Test user configuration
const TEST_USER = {
    user_id: 'user-001',
    plan_tier: 'Tier 1' as const,
    account: '12345678',
    broker: 'ICMarkets'
}

// Sample trade events
const SAMPLE_TRADES = [
    {
        ticket: 1001,
        symbol: 'EURUSD',
        type: 0, // Buy
        volume: 0.10,
        price: 1.08543,
        profit: 25.50,
        time: Math.floor(Date.now() / 1000)
    },
    {
        ticket: 1002,
        symbol: 'GBPUSD',
        type: 1, // Sell
        volume: 0.05,
        price: 1.26789,
        profit: -12.30,
        time: Math.floor(Date.now() / 1000)
    }
]

function generateHmac(secret: string, payload: string): string {
    return crypto
        .createHmac('sha256', secret)
        .update(payload)
        .digest('hex')
}

async function testWebhook(testName: string, payload: object, userId: string, secret: string): Promise<void> {
    console.log(`\n${'='.repeat(60)}`)
    console.log(`TEST: ${testName}`)
    console.log('='.repeat(60))

    const body = JSON.stringify(payload)
    const signature = generateHmac(secret, body)

    console.log('📤 Request:')
    console.log(`   URL: ${API_URL}`)
    console.log(`   User ID: ${userId}`)
    console.log(`   Signature: ${signature.substring(0, 20)}...`)
    console.log(`   Payload: ${body.substring(0, 100)}...`)

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-user-id': userId,
                'x-signature': signature
            },
            body
        })

        const data = await response.json()

        if (response.ok) {
            console.log(`\n✅ SUCCESS (${response.status}):`, data)
        } else {
            console.log(`\n❌ FAILED (${response.status}):`, data)
        }
    } catch (error) {
        console.log(`\n💥 ERROR:`, error)
    }
}

async function runTests(): Promise<void> {
    console.log('🧪 MT5 Webhook Test Suite')
    console.log('Server:', API_URL)

    // Test 1: Valid request
    await testWebhook(
        '1. Valid Request (should succeed)',
        {
            ...TEST_USER,
            events: SAMPLE_TRADES
        },
        TEST_USER.user_id,
        USER_SECRET
    )

    // Test 2: Missing headers
    console.log(`\n${'='.repeat(60)}`)
    console.log('TEST: 2. Missing Headers (should fail 401)')
    console.log('='.repeat(60))
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...TEST_USER, events: SAMPLE_TRADES })
        })
        const data = await response.json()
        console.log(`\n${response.ok ? '✅' : '❌'} Response (${response.status}):`, data)
    } catch (error) {
        console.log(`\n💥 ERROR:`, error)
    }

    // Test 3: Invalid signature
    await testWebhook(
        '3. Invalid Signature (should fail 401)',
        {
            ...TEST_USER,
            events: SAMPLE_TRADES
        },
        TEST_USER.user_id,
        'wrong-secret'
    )

    // Test 4: User not found
    await testWebhook(
        '4. Unknown User (should fail 404)',
        {
            user_id: 'unknown-user',
            plan_tier: 'Tier 1',
            account: '99999999',
            broker: 'TestBroker',
            events: SAMPLE_TRADES
        },
        'unknown-user',
        USER_SECRET
    )

    // Test 5: Plan mismatch
    await testWebhook(
        '5. Plan Mismatch (should fail 403)',
        {
            ...TEST_USER,
            plan_tier: 'Tier 3', // User is Tier 1 but claiming Tier 3
            events: SAMPLE_TRADES
        },
        TEST_USER.user_id,
        USER_SECRET
    )

    // Test 6: Empty events
    await testWebhook(
        '6. Empty Events (should succeed)',
        {
            ...TEST_USER,
            events: []
        },
        TEST_USER.user_id,
        USER_SECRET
    )

    // Test 7: Large batch
    const largeBatch = Array.from({ length: 50 }, (_, i) => ({
        ticket: 2000 + i,
        symbol: ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD'][i % 4],
        type: i % 2,
        volume: 0.01 * (i + 1),
        price: 1.08 + (i * 0.001),
        profit: (Math.random() - 0.5) * 100,
        time: Math.floor(Date.now() / 1000) - (i * 60)
    }))

    await testWebhook(
        '7. Large Batch (50 trades)',
        {
            ...TEST_USER,
            events: largeBatch
        },
        TEST_USER.user_id,
        USER_SECRET
    )

    console.log('\n' + '='.repeat(60))
    console.log('🏁 Test Suite Complete')
    console.log('='.repeat(60))
}

// Run tests
runTests().catch(console.error)
