import { handleCallback } from '@vercel/queue'
import { deliver } from '../server/reminders.js'
export const POST = handleCallback(
  async (job) => {
    await deliver(job)
  },
  {
    retry: (_error, meta) => (meta.deliveryCount >= 4 ? { acknowledge: true } : { afterSeconds: 45 }),
  },
)
