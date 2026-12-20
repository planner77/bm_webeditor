import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

// Standalone product registry. The benchmark runner and candidate allowlist stay untouched.
const registry=[
  ['AC5','npm','ci','--offline','--ignore-scripts','--no-fund','--no-audit'],
  ['AC5','npm','ls','--all','--offline'],
  ['AC5','npm','run','build'],
  ['AC1–4','node','--test','test.mjs'],
  ['AC1–5','python3','browser.py'],
  ['#34 AC4','python3','check-docker.py']
]
const start=Date.now()
const lock=JSON.parse(readFileSync('package-lock.json'))
for(const [dir,pkg] of Object.entries(lock.packages)){
  if(!dir)continue
  assert.match(pkg.resolved,/^https:\/\/registry\.npmjs\.org\//)
  assert.match(pkg.integrity,/^sha512-/)
  assert.ok(['ISC','MIT'].includes(pkg.license))
}
const hash=createHash('sha256')
for(const file of readdirSync('.').sort().filter(f=>/\.(mjs|py|html|css|json|jsx|yaml)$/.test(f)||f.startsWith('Dockerfile')||f==='.env.example')){
  hash.update(file+'\0').update(readFileSync(file))
  if(file.endsWith('.mjs'))execFileSync('node',['--check',file])
}
console.log('#33/#34',hash.digest('hex'),process.version,process.platform,process.arch)
for(const [ac,cmd,...args] of registry){
  console.log(ac,cmd,...args)
  execFileSync(cmd,args,{stdio:args[0]==='ls'?['ignore','ignore','inherit']:'inherit'})
}
console.log('Verified in',Date.now()-start,'ms')
