import app from './app.js'
import { env } from './config/env.js'
import { closePool, testConnection } from './config/db.js'

async function start() {
  try {
    await testConnection()
    console.log('[ESTATIQ] MySQL connection established.')

    const server = app.listen(env.port, () => {
      console.log(`[ESTATIQ] API ready at http://localhost:${env.port}/api`)
      console.log(`[ESTATIQ] Environment: ${env.nodeEnv}`)
    })

    const shutdown = async (signal) => {
      console.log(`[ESTATIQ] ${signal} received. Shutting down gracefully...`)
      server.close(async (error) => {
        if (error) console.error('[ESTATIQ] Error while closing server:', error.message)
        await closePool()
        process.exit(error ? 1 : 0)
      })
    }

    process.on('SIGINT', () => shutdown('SIGINT'))
    process.on('SIGTERM', () => shutdown('SIGTERM'))
  } catch (error) {
    console.error(`[ESTATIQ] Could not start the API: ${error.message}`)
    console.error('[ESTATIQ] Check that MySQL is running and that DB_* values in .env are correct.')
    process.exit(1)
  }
}

start()
