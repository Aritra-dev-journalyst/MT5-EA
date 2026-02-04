# MT5 Trade Journal — Expert Advisor (EA)

## Installation

### Step 1: Copy EA to MetaTrader 5

1. Open MetaTrader 5
2. Go to **File → Open Data Folder**
3. Navigate to `MQL5/Experts/`
4. Copy `TradeJournalSync.mq5` into this folder

### Step 2: Compile the EA

1. In MT5, press **F4** to open MetaEditor
2. Open `TradeJournalSync.mq5`
3. Press **F7** to compile
4. Check for "0 errors" in the output

### Step 3: Allow WebRequest

1. In MT5, go to **Tools → Options → Expert Advisors**
2. Check ✅ **Allow WebRequest for listed URL**
3. Add your backend URL:
   ```
   https://yourdomain.com
   ```
4. Click **OK**

### Step 4: Attach EA to Chart

1. In MT5 Navigator, find **Expert Advisors → TradeJournalSync**
2. Drag it onto any chart
3. Configure inputs:
   - `USER_ID` - Your user ID
   - `API_SECRET` - Your HMAC secret
   - `API_URL` - Backend webhook URL
   - `PLAN_TIER` - Your subscription tier
   - `FLUSH_INTERVAL` - Batch interval (seconds)
4. Click **OK**

### Step 5: Verify

Look for this in the Experts tab:
```
✅ Trade Journal EA initialized
   User ID: user_abc123
   Account: 12345678
   Broker: Your Broker Name
```

## How It Works

1. **Trade captured** → EA detects new deals via `OnTradeTransaction()`
2. **Queued in memory** → Trades stored in fast array
3. **Backed up to file** → `trade_queue.txt` for crash recovery
4. **Batched & sent** → Every N seconds via HTTPS with HMAC signature

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "WebRequest failed: Error 4014" | Add URL to allowed list in Tools → Options |
| "Invalid signature" | Check API_SECRET matches server |
| EA not capturing trades | Ensure EA is enabled (AutoTrading button) |
| Trades not syncing | Check internet connection & server status |

## Files

| File | Purpose |
|------|---------|
| `TradeJournalSync.mq5` | Source code |
| `TradeJournalSync.ex5` | Compiled EA (after F7) |
| `trade_queue.txt` | Backup queue (auto-created) |
