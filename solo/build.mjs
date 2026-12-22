import {describe} from './describe.mjs'
import schema from './document/schema/bm-v1.schema.json' with {type:'json'}
import {limits} from './document/model/index.mjs'
import {mkdirSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
writeFileSync('dist/ai-schema.mjs','export default '+JSON.stringify(describe(schema,limits))+'\n')
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
const lock=JSON.parse(readFileSync('package-lock.json'))
const notices=[]
for(const [path,info] of Object.entries(lock.packages)){
  if(!path)continue
  if(!['MIT','ISC'].includes(info.license))throw Error(path)
  if(info.dev)continue
  const file=readdirSync(path).find(p=>/^license/i.test(p))
  if(!file)throw Error(path)
  notices.push(path+' '+info.version+'\n'+readFileSync(path+'/'+file,'utf8'))
}
// Keep the standalone bundle independent of any parent workspace tsconfig.
execFileSync('node_modules/@esbuild/linux-x64/bin/esbuild',[
  'app.jsx','--tsconfig-raw={}','--jsx=automatic','--target=es2023',
  '--bundle','--format=esm','--charset=utf8','--minify','--outfile=dist/app.js','--legal-comments=inline'],{stdio:'inherit'})
writeFileSync('dist/licenses.txt',notices.join('\n\n'))

// The server imports exactly the same schema, model and Markdown reader as V01/V02.
execFileSync('node_modules/@esbuild/linux-x64/bin/esbuild',[
  '--tsconfig-raw={}','--platform=node','--target=node24','--format=esm',
  '--bundle','--outfile=dist/codec.mjs','--legal-comments=inline'],{
  input:"export {validateFile,validateDocument,canonicalJSON,ModelError,limits} from './document/model/index.mjs';"+
    "export {decode} from './document/views/json.mjs';"+
    "export {display,plain,numbers,searchProjection} from './document/views/index.mjs';"+
    "export {readMarkdown,markdownBlocks} from './document/markdown/index.mjs'"
})
