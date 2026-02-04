📘 MT5 Trade Journal — Full Sync System Context

MT5 Expert Advisor (Client) + Node.js Backend (Server)
Architecture: Zero-Trust • Production-Scale • Event-Driven

🧠 SYSTEM OVERVIEW

This system enables secure, reliable, near real-time trade synchronization from a trader’s MetaTrader 5 terminal to a central trade journaling backend.

It consists of two major components:

Layer	Component	Runs Where	Responsibility
Client	MT5 Expert Advisor (EA)	Trader PC or VPS	Capture trades and send securely
Server	Node.js + TypeScript API	Cloud backend	Verify, validate, and forward trades

The architecture follows a Zero-Trust model:
👉 The EA is never trusted — every request is verified and enforced server-side.

🖥️ PART 1 — MT5 EXPERT ADVISOR (CLIENT SIDE)
🎯 EA Role

The EA is a trade data collector and secure sender.

It:

Listens to every executed deal instantly

Buffers trades safely (memory + file)

Sends batched trades to backend via HTTPS

Retries automatically on failure

📥 EA Embedded Inputs (Per User Build)
input string USER_ID    = "user_abc123";
input string API_SECRET = "sk_live_xyz789";
input string API_URL    = "https://yourdomain.com/api/mt5/webhook";
input int    FLUSH_INTERVAL = 5;


Each compiled EA is user-specific.

🔄 EA Internal Data Flow
OnTradeTransaction()
        ↓
NormalizeDeal()
        ↓
Memory Queue (fast)
        ↓
File Backup (crash recovery)
        ↓
OnTimer() batch sender
        ↓
WebRequest() HTTPS + HMAC

⚡ Trade Capture
void OnTradeTransaction(const MqlTradeTransaction& trans,
                        const MqlTradeRequest& request,
                        const MqlTradeResult& result)
{
   if(trans.type != TRADE_TRANSACTION_DEAL_ADD)
      return;

   ulong ticket = trans.deal;
   string json = NormalizeDeal(ticket);

   if(json != "")
      QueuePush(ticket, json);
}

🧩 Deal → JSON Conversion

EA converts MT5 deal history into JSON:

{
  "ticket": 123456,
  "symbol": "EURUSD",
  "type": 0,
  "volume": 0.10,
  "price": 1.09543,
  "profit": 12.50,
  "time": 1706712345
}

🧠 Memory Queue

Fast in-memory buffer:

#define MAX_QUEUE 100
string tradeQueue[MAX_QUEUE];
int queueSize = 0;


If full → trades are written to disk.

💾 File Fallback

Prevents data loss if:

MT5 crashes

VPS restarts

Network is down

Trades stored in: trade_queue.txt

⏱ Batch Sending

Every FLUSH_INTERVAL seconds:

{
  "user_id": "user_abc123",
  "events": [ {trade1}, {trade2} ]
}

🔐 EA Security
Mechanism	Purpose
HMAC signature	Prevents spoofed trade submissions
User-specific secret	EA tied to one user
HTTPS only	Encrypted transmission
No credentials in UI	Secret compiled inside EA
🌐 PART 2 — NODE.JS BACKEND (SERVER SIDE)
🎯 Backend Role

The backend is the Zero-Trust gatekeeper.

It:

Verifies request authenticity (HMAC)

Validates user subscription tier

Enforces broker/account limits

Prevents abuse

Forwards valid trades to journaling pipeline

It does NOT calculate analytics or show dashboards.

🏗 Tech Stack
Layer	Tech
Runtime	Node.js
Language	TypeScript
Framework	Express
Security	HMAC SHA256
Model	Stateless Zero-Trust API
📦 Webhook Payload Format
export interface MT5WebhookPayload {
  user_id: string
  plan_tier: 'Tier 1' | 'Tier 2' | 'Tier 3'
  account: string
  broker: string
  events: MT5TradeEvent[]
}

🔐 Security Layer 1 — HMAC Verification

Every request must include:

x-user-id: user_abc123
x-signature: <hmac_sha256>


Server recomputes HMAC using stored secret.

If mismatch → 401 Unauthorized

🧠 Security Layer 2 — Subscription Validation

Server checks:

User exists

Plan tier matches database

If user downgraded but EA still old → request rejected.

📊 Security Layer 3 — Broker Limits

Each plan has limits:

Plan	Max Broker Accounts
Tier 3	1
Tier 2	10
Tier 1	25

Prevents EA sharing and abuse.

🚚 Trade Forwarding

After validation:

forwardTradesToPipeline(user_id, events)


Trades are pushed into internal journaling services.

🛡 Zero-Trust Summary
Layer	Trust Level	Protection
EA	Untrusted	Can be modified by user
Network	Untrusted	HTTPS + HMAC required
Backend	Source of truth	DB overrides all EA claims
🔄 FULL END-TO-END FLOW

Trader opens/ closes trade in MT5

EA instantly captures deal

Trade stored in memory + disk backup

EA batches trades every few seconds

EA sends HTTPS request with HMAC

Backend verifies signature

Backend validates subscription & limits

Backend forwards valid trades internally

🚀 SYSTEM GOALS

✔ No trade loss
✔ Works with poor internet
✔ Prevents fake trade injection
✔ Prevents account abuse
✔ Scales to 10,000+ active traders