import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const path = process.argv[2]
const base = Number(process.argv[3])
assert([4173, 5173].includes(base), 'Supply the net log and the local Hub port')
const { constants, events } = JSON.parse(readFileSync(path, 'utf8'))
const types = constants.logEventTypes
const phases = constants.logEventPhase
const urls = new Set(['http:', 'ws:'])
const allowed = new Set([String(base), String(base + 1)])
let requests = 0
let tcp = 0
let browserProbes = 0
const violations = []
const sources = Map.groupBy(events, event => event.source.id)
function checkUrl(raw) {
  const url = new URL(raw)
  return urls.has(url.protocol) && url.hostname === '127.0.0.1' && allowed.has(url.port)
}
function checkAddress(address) {
  return [...allowed].some(port => address === '127.0.0.1:' + port)
}
for (const event of events) {
  const { params = {}, type } = event
  if (type === types.URL_REQUEST_START_JOB && params.url) {
    requests++
    if (!checkUrl(params.url)) violations.push('external URL job')
  }
  if (type === types.HOST_RESOLVER_MANAGER_REQUEST && params.host &&
      !checkUrl(params.host.includes('://') ? params.host : 'http://' + params.host)) violations.push('external resolver job')
  if (type === types.TCP_CONNECT_ATTEMPT && params.address) {
    tcp++
    if (!checkAddress(params.address)) violations.push('external TCP connect')
  }
  if (type !== types.UDP_CONNECT || !params.address || checkAddress(params.address)) continue
  // Chromium tries a UDP connect for IPv6 reachability, even with a literal
  // IPv4 loopback page. Count the specific no-route probe separately. Any
  // successful connection, payload, or non-resolver origin fails this check.
  const sequence = sources.get(event.source.id) ?? []
  const parentOf = entries => sources.get(entries.find(entry =>
    entry.type === types.SOCKET_ALIVE)?.params?.source_dependency?.id) ?? []
  const parent = parentOf(parentOf(sequence))
  const destinations = parent.filter(entry => entry.type === types.TCP_CONNECT_JOB_CONNECTOR_CONNECT_START)
  const knownProbe = params.address === '[2001:4860:4860::8888]:443' &&
    destinations.length > 0 && destinations.every(entry => checkAddress(entry.params?.address)) &&
    parent.some(entry => entry.type === types.HOST_RESOLVER_MANAGER_IPV6_REACHABILITY_CHECK &&
      entry.params?.cached === false && entry.params?.ipv6_available === false) &&
    sequence.some(entry => entry.type === type && entry.phase === phases.PHASE_END &&
      entry.params?.net_error === constants.netError.ERR_ADDRESS_UNREACHABLE) &&
    !sequence.some(entry => [types.UDP_BYTES_SENT, types.UDP_BYTES_RECEIVED].includes(entry.type))
  if (knownProbe) browserProbes++
  else violations.push('external UDP connection')
}
assert(requests > 0 && tcp > 0, 'Missing actual browser traffic')
assert.deepEqual(violations, [])
console.log(`Chromium NetLog: ${requests} URL jobs, ${tcp} local TCP attempts, ${browserProbes} browser IPv6 reachability probes rejected before packet transmission, 0 external app requests`)
