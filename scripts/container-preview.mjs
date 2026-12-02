import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

const servers = []
async function close() {
  const outcomes = await Promise.allSettled(servers.map(server => server.close()))
  if (outcomes.some(result => result.status === 'rejected')) process.exitCode = 1
}

try {
  for (const app of ['benchmark', 'doc-tiptap']) {
    const root = fileURLToPath(new URL('../apps/' + app + '/', import.meta.url))
    servers.push(await preview({ root, configLoader: 'native' }))
  }
} catch (error) {
  await close()
  throw error
}

process.once('SIGTERM', close)
process.once('SIGINT', close)
