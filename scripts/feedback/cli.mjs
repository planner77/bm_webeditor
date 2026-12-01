import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { feedbackUuid } from '../../packages/contracts/src/feedback.mts'
import { openQueue } from '../local-feedback/queue.mjs'
import { enrolledCredential } from './credential.mjs'
import { actorPattern, githubRemote } from './github.mjs'
import { feedbackRegistrar } from './register.mjs'
import { exportFeedback, importFeedbackReceipt, receiveFeedback, transferFiles, transferIdentity } from './transfer.mjs'

const commands = {
  list: ['limit'], plan: ['limit'], register: ['id', 'batch', 'limit', 'confirm', 'actor', 'credential'],
  reconcile: ['id', 'actor'], suggest: ['id', 'actor'],
  export: ['id', 'key', 'peer', 'out'], receive: ['file', 'key', 'peer', 'out', 'actor', 'confirm', 'credential'],
  'import-receipt': ['file', 'key', 'peer'],
}
const help = `Usage: node scripts/feedback/cli.mjs <command> [options]
  list|plan [--limit 20]
  register (--id <uuid> | --batch [--limit 20]) --actor <login> --credential <credential.json> --confirm
  reconcile|suggest --id <uuid> --actor <login>
  export --id <uuid> --key <private.pem> --peer <worker.pem> --out <transfer.json>
  receive --file <transfer.json> --key <private.pem> --peer <origin.pem> --out <receipt.json> --actor <login> --credential <credential.json> --confirm
  import-receipt --file <receipt.json> --key <private.pem> --peer <worker.pem>
`
const show = item => ({ feedbackId: item.payload.feedbackId, revision: item.revision, state: item.state,
  ...(item.approval && { approvedHash: item.approval.hash }), ...(item.reason && { reason: item.reason }),
  ...(item.receipt && { issueNumber: item.receipt.issueNumber, issueUrl: item.receipt.issueUrl }) })

function execute(root, command, values) {
  const queue = openQueue(root)
  try {
    const limit = values.limit ? Number(values.limit) : 20
    const { id, actor } = values
    if (command === 'list' || command === 'plan') {
      return queue.list({ limit, ...(command === 'plan' && { state: 'QUEUED' }) }).map(show)
    }
    const credential = values.credential && enrolledCredential(
      JSON.parse(transferFiles(root).read(values.credential).toString('utf8')), actor, process.env.GH_TOKEN,
    )
    const registrar = actor && feedbackRegistrar(queue, githubRemote(actor, { credential }))
    if (command === 'register') {
      const ids = id ? [id] : queue.list({ limit, state: 'QUEUED' }).map(item => item.payload.feedbackId)
      return ids.map(feedbackId => show(registrar.register(feedbackId)))
    }
    if (command === 'reconcile') return show(registrar.reconcile(id))
    if (command === 'suggest') return registrar.suggest(id)
    const files = transferFiles(root)
    const identity = transferIdentity(files.read(values.key), files.read(values.peer))
    if (command === 'export') {
      files.write(values.out, JSON.stringify(exportFeedback(queue, id, identity)))
      return show(queue.get(id))
    }
    const envelope = JSON.parse(files.read(values.file).toString('utf8'))
    if (command === 'import-receipt') return show(importFeedbackReceipt(queue, identity, envelope))
    const result = receiveFeedback(queue, registrar, identity, envelope)
    if (result.envelope) files.write(values.out, JSON.stringify(result.envelope))
    return { ...show(result.item), transferComplete: Boolean(result.envelope) }
  } finally { queue.close() }
}

export function feedbackArguments(args) {
  const [command, ...rest] = args
  if (!command || (command === '--help' && !rest.length)) return null
  if (!Object.hasOwn(commands, command)) throw new Error('ARGUMENTS')
  const { values } = parseArgs({ args: rest, strict: true, options: Object.fromEntries(commands[command].map(key =>
    [key, { type: key === 'batch' || key === 'confirm' ? 'boolean' : 'string' }])) })
  if (Object.hasOwn(values, 'limit') && !/^(?:[1-9]\d?|100)$/.test(values.limit)) throw new Error('ARGUMENTS')
  if (commands[command].includes('actor') && (!values.actor || !actorPattern.test(values.actor))) throw new Error('ARGUMENTS')
  if (commands[command].includes('confirm') && !values.confirm) throw new Error('ARGUMENTS')
  if (command === 'register') {
    if (Boolean(values.id) === Boolean(values.batch) || values.id && values.limit) throw new Error('ARGUMENTS')
  } else if (commands[command].includes('id') && !values.id) throw new Error('ARGUMENTS')
  if (values.id && !feedbackUuid.test(values.id)) throw new Error('ARGUMENTS')
  for (const key of ['key', 'peer', 'file', 'out', 'credential']) {
    if (!commands[command].includes(key)) continue
    const ext = key === 'key' || key === 'peer' ? 'pem' : 'json'
    if (typeof values[key] !== 'string' || !/^[a-z\d][a-z\d.-]{0,100}\.(?:pem|json)$/.test(values[key]) ||
        !values[key].endsWith('.' + ext)) throw new Error('ARGUMENTS')
  }
  if (values.out && [values.file, values.credential].includes(values.out)) throw new Error('ARGUMENTS')
  return { command, values }
}

export function main(args = process.argv.slice(2)) {
  try {
    const request = feedbackArguments(args)
    if (!request) { process.stdout.write(help); return 0 }
    const root = realpathSync(fileURLToPath(new URL('../..', import.meta.url)))
    const result = execute(root, request.command, request.values)
    process.stdout.write(JSON.stringify(result) + '\n')
    return (Array.isArray(result) ? result : [result]).some(item =>
      item.transferComplete === false || ['BLOCKED', 'UNKNOWN_REMOTE', 'REVIEW_REQUIRED', 'FAILED'].includes(item.state)) ? 2 : 0
  } catch (error) {
    const safe = ['ARGUMENTS', 'INVALID', 'NOT_FOUND', 'PRIVATE_PATH', 'STALE', 'REAPPROVAL', 'PUBLIC_REVIEW',
      'REMOTE_ACCESS', 'REMOTE_UNVERIFIED', 'REMOTE_CONFLICT', 'TRANSFER', 'RECEIPT', 'DB_VERSION', 'CREDENTIAL']
    process.stderr.write(JSON.stringify({ code: safe.includes(error.code) ? error.code :
      error.message === 'ARGUMENTS' || error.code?.startsWith('ERR_PARSE_ARGS') ? 'ARGUMENTS' : 'LOCAL_IO' }) + '\n')
    return 2
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main()
