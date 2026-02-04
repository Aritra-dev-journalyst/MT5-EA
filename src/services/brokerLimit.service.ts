// Broker limit service - Zero-Trust Layer 3
// Enforces broker/account limits based on subscription tier

const PLAN_LIMITS: Record<string, number> = {
    'Tier 3': 1,
    'Tier 2': 10,
    'Tier 1': 25
}

export async function checkBrokerLimit(userId: string, account: string, plan: string): Promise<void> {
    const limit = PLAN_LIMITS[plan]

    if (!limit) {
        throw new Error(`Invalid plan tier: ${plan}`)
    }

    const currentCount = await getConnectedBrokerCount(userId)

    if (currentCount >= limit) {
        throw new Error(`Broker limit reached (${limit})`)
    }

    await registerBrokerAccount(userId, account)
}

// Abstracted DB calls - replace with actual database implementation
async function getConnectedBrokerCount(userId: string): Promise<number> {
    // TODO: Replace with actual database query
    // SELECT COUNT(*) FROM broker_accounts WHERE user_id = userId
    return 0
}

async function registerBrokerAccount(userId: string, account: string): Promise<void> {
    // TODO: Replace with actual database insert
    // INSERT INTO broker_accounts (user_id, account_id) VALUES (userId, account)
    console.log(`Registering broker account ${account} for user ${userId}`)
}
