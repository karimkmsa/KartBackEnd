import 'dotenv/config'
import express from 'express'
import morgan from 'morgan'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { init } from './src/modules/index.js'
import dbConnection from './databases/dbConnection.js'
import { stripeWebhook } from './src/modules/order/order.controller.js'

const app = express()
app.set('trust proxy', 1)

// Stripe needs the untouched request body to check the signature, so this
// route must be registered BEFORE express.json().
app.post('/api/v1/order/webhook', express.raw({ type: 'application/json' }), stripeWebhook)

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))

const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : true,
    credentials: true,
  })
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(express.static('uploads'))

if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'))

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    standardHeaders: true,
    legacyHeaders: false,
  })
)

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }))

init(app)

const port = process.env.PORT || 3000

const start = async () => {
  try {
    await dbConnection()
    app.listen(port, () => console.log(`API listening on port ${port}`))
  } catch (err) {
    console.error('Startup aborted: could not reach the database')
    process.exit(1)
  }
}

start()

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err)
})

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err)
  process.exit(1)
})
