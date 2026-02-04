import * as fs from 'fs'
import * as path from 'path'
import { MT5TradeEvent } from '../types/mt5.types'

const DB_FILE = path.join(process.cwd(), 'database.json')

export async function forwardTradesToPipeline(userId: string, events: MT5TradeEvent[]): Promise<void> {
    console.log(`Forwarding ${events.length} trades for user ${userId}`)

    // 1. Read existing DB
    let currentData: any[] = []
    if (fs.existsSync(DB_FILE)) {
        try {
            const content = fs.readFileSync(DB_FILE, 'utf-8')
            currentData = JSON.parse(content)
        } catch (e) {
            console.error('Error reading DB:', e)
        }
    }

    // 2. Append new trades with timestamp
    const newRecords = events.map(event => ({
        ...event,
        userId,
        receivedAt: new Date().toISOString()
    }))

    const updatedData = [...currentData, ...newRecords]

    // 3. Write back to file
    fs.writeFileSync(DB_FILE, JSON.stringify(updatedData, null, 2))

    console.log(`✅ Saved ${events.length} trades to database.json`)

    // Log trade details for debugging
    events.forEach((event, index) => {
        console.log(`  Trade ${index + 1}: ${event.symbol} - Ticket #${event.ticket} - Profit: ${event.profit}`)
    })
}
