import app from './app'

const PORT = process.env.PORT || 4000

app.listen(PORT, () => {
    console.log(`🚀 MT5 Sync Server running on port ${PORT}`)
    console.log(`📡 Webhook endpoint: http://localhost:${PORT}/api/mt5/webhook`)
})
