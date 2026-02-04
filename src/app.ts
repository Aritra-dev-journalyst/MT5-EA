import express from 'express'
import mt5Routes from './routes/mt5.routes'
import { errorHandler } from './middleware/errorHandler'

const app = express()

// Parse JSON bodies with 2mb limit for trade batches
// verify callback captures raw body for HMAC signature verification
app.use(express.json({
    limit: '2mb',
    verify: (req: any, res, buf) => {
        req.rawBody = buf
    }
}))

// Mount MT5 routes under /api
app.use('/api', mt5Routes)

// Global error handler
app.use(errorHandler)

export default app
