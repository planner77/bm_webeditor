import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

// Standalone product registry. The benchmark runner and candidate allowlist stay untouched.
const registry=[
  ['#38 V01','node','--test','tests/model/v01.test.mjs'],
  ...(process.argv.includes('--check-schema') ? [['#38 Draft 2020-12','python3','tests/model/check-schema.py']] : []),
  ['AC5','npm','ci','--offline','--ignore-scripts','--no-fund','--no-audit'],
  ['AC5','npm','ls','--all','--offline'],
  ['#39 V02','node','--test','tests/codec/v02.test.mjs'],
  ['AC5','npm','run','build'],
  ['AC1–4','node','--test','test.mjs'],
  ['#51 AI01','node','--test','tests/ai/profiles.test.mjs'],
  ['#50–54 AI01–04 UI I2–3','python3','tests/ai/browser.py'],
  ['#52 AI02','node','--test','tests/ai/context.test.mjs'],
  ['#53 AI03','node','--test','tests/ai/tools.test.mjs','tests/ai/negative.test.mjs'],
  ['#54 AI04','node','--test','tests/ai/budget.test.mjs'],
  ['#55–58 AI05–08','node','--test','tests/ai/proposal.test.mjs','tests/ai/evidence.test.mjs',
    'tests/ai/related.test.mjs','tests/ai/host-mcp.test.mjs'],
  ['#55 AI05','python3','tests/ai/proposal.py'],
  ['#58 AI08','python3','tests/ai/host-browser.py'],
  ['#40 V03-01–10','node','--test','tests/persistence/v03.test.mjs'],
  ['#41 V04','python3','tests/migration/v04.py'],
  ['#41 V05-01–05','python3','tests/migration/v05.py'],
  ['#41 V04-07/V05-03','python3','tests/migration/browser_check.py'],
  ['AC1–5','python3','browser.py'],
  ['#44/#45/#46 V08–V10','node','--test','tests/editor/contracts.test.mjs'],
  ['#43/#44/#45/#46/#49 V07–V10/V13','python3','tests/editor/browser.py'],
  ['#42/#47 V06/V11','python3','tests/editor/host.py'],
  ['#62 #63 #65 P0 authoring','python3','tests/integration/p0.py'],
  ['#64 #66 #67 tree, formatting and pictures','python3','tests/integration/organize.py'],
  ['#66 #68 I070 mixed editor','python3','tests/integration/notes.py'],
  ['#48 AC4 I48-P01','node','--test','tests/integration/workspace.test.mjs'],
  ['#48 V12 read-only','node','--test','tests/integration/readonly.test.mjs'],
  ['#34 AC4','python3','check-docker.py'],
  ...(process.argv.includes('--v12')?[['#48 V12 images and performance','python3','check-docker.py','--run','--v12',
    ...(process.env.BM_VERIFY_IMAGE?['--image',process.env.BM_VERIFY_IMAGE]:[]),
    ...process.argv.includes('--windows')?['--windows']:[]]]:[])
]
assert.notEqual(process.env.BM_IME,'1','실제 IME는 전체 검증과 별도 실행하세요.')
if(process.argv.includes('--windows'))assert.ok(process.argv.includes('--v12'),'--windows requires --v12')
const start=Date.now()
const lock=JSON.parse(readFileSync('package-lock.json'))
for(const [dir,pkg] of Object.entries(lock.packages)){
  if(!dir)continue
  assert.match(pkg.resolved,/^https:\/\/registry\.npmjs\.org\//)
  assert.match(pkg.integrity,/^sha512-/)
  assert.ok(['ISC','MIT'].includes(pkg.license))
}
const hash=createHash('sha256')
const files=readdirSync('.').filter(f=>/\.(mjs|py|html|css|json|jsx|yaml)$/.test(f)||f.startsWith('Dockerfile')||f==='.env.example')
for(const dir of ['editor','hosts','tests/ai','tests/editor','tests/integration','document/views','document/model','document/schema','document/markdown','tests/model','tests/codec','tests/persistence','migration','tests/migration']){
  for(const entry of readdirSync(dir,{recursive:true,withFileTypes:true})){
    if(entry.isFile() && /\.(mjs|py|json|jsx|ts)$/.test(entry.name)) files.push(entry.parentPath+'/'+entry.name)
  }
}
for(const file of files.sort()){
  hash.update(file+'\0').update(readFileSync(file))
  if(file.endsWith('.mjs'))execFileSync('node',['--check',file])
}
console.log('#33/#34/#38/#39/#40/#41/#42–54',hash.digest('hex'),process.version,process.platform,process.arch)
for(const [ac,cmd,...args] of registry){
  const started=Date.now()
  console.log(ac,cmd,...args)
  try{
    execFileSync(cmd,args,{stdio:args[0]==='ls'?['ignore','ignore','inherit']:'inherit'})
    console.log('PASS',ac,Date.now()-started,'ms')
  }catch(error){
    console.log('FAIL',ac,error.status,error.signal,Date.now()-started,'ms')
    throw error
  }
}
console.log('Verified in',Date.now()-start,'ms')
