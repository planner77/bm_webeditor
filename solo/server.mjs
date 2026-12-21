import http from 'node:http'
import {gzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {timingSafeEqual} from 'node:crypto'
import {openDatabase} from './database.mjs'
import {digest,token,requireThat} from './store.mjs'
import {checkEnvelope,parseRequest} from './protocol.mjs'
import {profiles,published} from './profiles.mjs'
import {suggest} from './ai.mjs'

export function site(config,connect=openDatabase){
  const {OWNER_PASSWORD:password,PUBLIC_ORIGIN:origin}=config
  if(!password || password.length<16 || !origin || new URL(origin).origin!==origin ||
    !(/^https:\/\//.test(origin)||/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)))
    throw Error('OWNER_PASSWORD 16자 이상, PUBLIC_ORIGIN은 HTTPS 또는 로컬 HTTP 주소로 설정하세요.')
  const assets=new Map([['/','index.html'],['/app.js','dist/app.js'],['/style.css','style.css'],['/licenses','dist/licenses.txt']]
    .map(([path,file])=>[path,readFileSync(new URL(file,import.meta.url))]))
  const ai=profiles(config)
  if(ai&&!process.env.NODE_TEST_CONTEXT)ai.tools=null // #53 isolated until #54 budgets
  const checking=config.SOLO_READ_ONLY==='1'
  // Only compress the static bundle. Never mix owner data with compressed output.
  const bundle=checking?null:gzipSync(assets.get('/app.js'))
  const db=connect(config)
  const sessions=new Map()
  let attempts=[]
  const secure=origin.startsWith('https:')
  const cookie=secure?'__Host-bmsolo':'bmsolo'
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    const json=(code,payload)=>{
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(payload))
    }
    try{
      const path=req.url
      if(req.method==='GET'&&path==='/readyz'){
        let ready=false
        try{ready=await db.ready()}catch{}
        return json(ready?200:503,{ready:!!ready})
      }
      if(req.method==='GET'&&assets.has(path)){
        // An inspection endpoint must never present a writable editor.
        requireThat(!checking||path==='/licenses',403,'읽기 전용 API 점검 중입니다.')
        const type={'/':'text/html','/app.js':'text/javascript','/style.css':'text/css','/licenses':'text/plain'}[path]
        let bytes=assets.get(path)
        if(path==='/app.js'){
          res.setHeader('Vary','Accept-Encoding')
          // Serve identity for absent, weighted or unsupported encodings.
          if((req.headers['accept-encoding']??'').split(',').some(x=>x.trim().toLowerCase()==='gzip')){
            res.setHeader('Content-Encoding','gzip')
            bytes=bundle
          }
        }
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Length':bytes.length})
        return res.end(bytes)
      }
      requireThat(req.method==='POST'&&path==='/api',404)
      requireThat(req.headers.origin===origin&&req.headers['content-type']==='application/json',403,'PUBLIC_ORIGIN 주소를 확인하세요.')
      const chunks=[]
      let length=0
      for await(const part of req){
        length+=part.length
        requireThat(length<=3200000,413,'문서 크기 제한을 초과했습니다.')
        chunks.push(part)
      }
      const data=parseRequest(Buffer.concat(chunks))
      const op=data.op
      if(op==='read'){
        checkEnvelope(op,data)
        return json(200,await db.run(op,data))
      }
      const sid=(req.headers.cookie||'').split('; ').find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1)
      const setCookie=(s,ttl)=>res.setHeader('Set-Cookie',cookie+'='+s+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl+(secure?'; Secure':''))
      const now=Date.now()
      for(const [key,until] of sessions) if(until<=now) sessions.delete(key)
      if(op==='login'){
        checkEnvelope(op,data)
        attempts=attempts.filter(t=>t>now-60000)
        requireThat(attempts.length<12,429,'잠시 후 다시 시도하세요.')
        attempts.push(now)
        requireThat(typeof data.password==='string' && timingSafeEqual(Buffer.from(digest(password)),Buffer.from(digest(data.password))),401,'비밀번호를 확인하세요.')
        sessions.delete(sid)
        const s=token()
        sessions.set(s,now+28800000)
        setCookie(s,28800)
        return json(200,{})
      }
      requireThat(sessions.has(sid),401,'세션이 만료되었습니다. 다시 로그인하세요.')
      // sync adds a fresh list to the v2 save response. Only save participates
      // in the receipt hash, including when a client retries via either route.
      if(op==='sync'){
        requireThat(data.protocolVersion!==undefined)
        const input={...data,op:'save'}
        checkEnvelope('save',input)
        requireThat(!checking,403,'읽기 전용 점검 중입니다.')
        const saved=await db.run('save',input)
        let list=null
        try{list=await db.run('list',{op:'list',protocolVersion:2})}
        catch{} // Already committed. The client can retry just the list.
        return json(200,{saved,list})
      }
      checkEnvelope(op,data)
      if(op==='logout'){
        sessions.delete(sid)
        setCookie('',0)
        return json(200,{})
      }
      if(checking)requireThat(['status','list','history','version','get','drafts'].includes(op),403,'읽기 전용 점검 중입니다.')
      if(op==='workspace')return json(200,{...await db.run(op,data),...published(ai,true)})
      if(op==='status') return json(200,{...checking?{readOnly:true}:{},protocolVersion:2,databaseGeneration:1,formats:['markdown','rich'],richUI:!checking&&data.protocolVersion===2,richSharing:!checking&&data.protocolVersion===2,...published(!checking&&ai,data.protocolVersion===2)})
      if(op==='assist'){
        const controller=new AbortController()
        res.once('close',()=>controller.abort())
        const authorize=()=>requireThat(sessions.get(sid)>Date.now(),401,'세션이 만료되었습니다. 다시 로그인하세요.')
        return json(200,await suggest(ai,data,{cancel:controller.signal,authorize,read:db.aiRead}))
      }
      return json(200,await db.run(op,data))
    }catch(e){
      const status=Number.isInteger(e.status)?e.status:500
      json(status,{error:status===500?'서버 처리에 실패했습니다. 저장 여부를 확인하세요.':e.message})
    }
  })
  server.once('close',async()=>{
    try{await db.close()}catch{process.exitCode=1}
  })
  return server
}

if(import.meta.main){
  process.umask(0o077)
  const server=site(process.env).listen(Number(process.env.PORT||8310),process.env.BIND||'127.0.0.1',()=>console.log('BM Solo 준비 완료'))
  for(const signal of ['SIGTERM','SIGINT']){
    process.once(signal,()=>server.close())
  }
}
