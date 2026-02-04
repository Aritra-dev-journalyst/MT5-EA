export interface MT5TradeEvent {
    ticket: number
    symbol: string
    type: number
    volume: number
    price: number
    profit: number
    time: number
}

export interface MT5WebhookPayload {
    user_id: string
    plan_tier: 'Tier 1' | 'Tier 2' | 'Tier 3'
    account: string
    broker: string
    events: MT5TradeEvent[]
}
