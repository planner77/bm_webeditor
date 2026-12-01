import { readlinkSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { commandOutput } from './process.mjs'
import { registry } from './registry.mjs'

export function loopbackOnly(interfaces, ipv4, ipv6, namespace, parent) {
  return /^net:\[\d+\]$/.test(namespace) && namespace !== parent && interfaces.length === 1 &&
    interfaces[0].ifname === 'lo' && ['UP', 'LOOPBACK'].every(flag => interfaces[0].flags.includes(flag)) &&
    interfaces[0].addr_info.some(item => item.local === '127.0.0.1') &&
    interfaces[0].addr_info.some(item => item.local === '::1') &&
    interfaces[0].addr_info.every(item => item.local === '127.0.0.1' || item.local === '::1') &&
    !ipv4.length && !ipv6.length
}

function main([id, artifact, parent]) {
  const task = registry[id]
  if (process.pid !== 1 || task?.phase !== 'offline' || !artifact || !/^net:\[\d+\]$/.test(parent ?? '')) return 125
  try {
    commandOutput(['ip', 'link', 'set', 'lo', 'up'])
    const parse = args => JSON.parse(commandOutput(['ip', '-j', ...args]))
    const namespace = readlinkSync('/proc/self/ns/net')
    const interfaces = parse(['address'])
    const ipv4 = parse(['-4', 'route', 'show', 'default'])
    const ipv6 = parse(['-6', 'route', 'show', 'default'])
    if (!loopbackOnly(interfaces, ipv4, ipv6, namespace, parent)) return 125
    writeFileSync(artifact + '/namespace.json', JSON.stringify({ namespace, parent, interfaces, ipv4, ipv6 }), { flag: 'wx', mode: 0o600 })
  } catch {
    return 125
  }
  const argv = task.command.map(arg => arg.replace('@artifact', artifact))
  const result = spawnSync(argv[0], argv.slice(1), { shell: false, stdio: 'inherit' })
  return result.status ?? 126
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2))
}
