// Separate from the Solo image. React is resolved once by the consuming app.
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
const folder=process.argv[2]
if(!folder)throw Error('출력 디렉터리를 지정하세요.')
mkdirSync(folder,{recursive:true})
for(const kind of ['react','plain']){
  const react=kind==='react'
  const path=join(folder,kind+(react?'.mjs':'.js'))
  execFileSync('node_modules/@esbuild/linux-x64/bin/esbuild',[
    'hosts/'+kind+'.jsx','--tsconfig-raw={}','--jsx=automatic','--target=es2023',
    '--loader:.css=text','--bundle','--minify','--outfile='+path,'--metafile='+path+'.json',
    ...react?['--format=esm','--external:react','--external:react-dom']:['--format=iife']
  ])
  const meta=JSON.parse(readFileSync(path+'.json'))
  const runtime=Object.keys(meta.inputs).some(x=>x.includes('node_modules/react/'))
  if(runtime===react)throw Error('React boundary')
}
