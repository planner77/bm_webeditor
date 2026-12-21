import {randomBytes,createHash} from 'node:crypto'
import {crc32,inflateSync} from 'node:zlib'
import {closeSync,constants,fstatSync,fsyncSync,lstatSync,mkdirSync,openSync,readFileSync,unlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {requireThat} from './protocol.mjs'

const max=8*1024*1024
const signature=Buffer.from('89504e470d0a1a0a','hex')
const local=id=>typeof id==='string'&&/^pic_[a-f0-9]{48}$/.test(id)
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')

// Canvas output only. Accept non-interlaced 8-bit RGB(A), strip ancillary data.
function png(bytes){
  function check(ok){requireThat(ok,422,'이미지 형식이나 해상도를 확인하세요.')}
  check(bytes.subarray(0,8).equals(signature))
  const parts=[signature],data=[]
  let stride,height,rawSize
  for(let i=8,count=0;i+12<=bytes.length;){
    const length=bytes.readUInt32BE(i),end=i+12+length
    check(++count<=4096&&end<=bytes.length&&crc32(bytes.subarray(i+4,end-4))===bytes.readUInt32BE(end-4))
    const type=bytes.toString('latin1',i+4,i+8),chunk=bytes.subarray(i+8,end-4)
    if(i===8){
      check(type==='IHDR'&&length===13&&chunk[8]===8&&[2,6].includes(chunk[9])&&chunk.readUIntBE(10,3)===0)
      const width=chunk.readUInt32BE()
      height=chunk.readUInt32BE(4)
      check(width&&width<=8192&&height&&height<=8192&&width*height<=12000000)
      stride=1+width*(chunk[9]===6?4:3)
      rawSize=stride*height
    }else if(type==='IDAT')data.push(chunk)
    else if(type==='IEND'){
      check(end===bytes.length&&!length&&data.length)
      const input=Buffer.concat(data)
      let result
      try{result=inflateSync(input,{maxOutputLength:rawSize,info:true})}catch{check(false)}
      check(result.buffer.length===rawSize&&result.engine.bytesWritten===input.length)
      for(let y=0;y<height;y++)check(result.buffer[y*stride]<=4)
      return Buffer.concat([...parts,bytes.subarray(i,end)])
    }else{
      check(/^[a-z][a-zA-Z]{3}$/.test(type))
      i=end
      continue
    }
    parts.push(bytes.subarray(i,end))
    i=end
  }
  check(false)
}

function put(dir,id,bytes){
  const path=join(dir,id+'.png')
  const fd=openSync(path,'wx',0o600)
  try{writeFileSync(fd,bytes);fsyncSync(fd)}
  catch(error){unlinkSync(path);throw error}
  finally{closeSync(fd)}
}
function read(dir,id){
  requireThat(local(id)&&lstatSync(dir).isDirectory(),404)
  const path=join(dir,id+'.png')
  requireThat(lstatSync(path).isFile(),404)
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW)
  try{
    const info=fstatSync(fd)
    requireThat(info.isFile()&&info.size<=max,404)
    return readFileSync(fd)
  }finally{closeSync(fd)}
}
export function verifyAssets(dir,assets){
  if(!Array.isArray(assets))return
  for(const a of assets){
    if(!local(a?.id))continue
    try{
      const bytes=read(dir,a.id)
      requireThat(a.mediaType==='image/png'&&a.byteLength===bytes.length&&a.sha256===hash(bytes),422)
    }catch{requireThat(false,422,'문서에 연결된 이미지 파일을 확인하세요.')}
  }
}
export async function upload(req,dir,authorized){
  requireThat(req.headers['content-type']==='image/png',415,'PNG 이미지가 필요합니다.')
  const chunks=[]
  let size=0
  for await(const chunk of req){
    size+=chunk.length
    requireThat(size<=max,413,'이미지는 8 MiB까지 저장할 수 있습니다.')
    chunks.push(chunk)
  }
  requireThat(authorized(),401,'다시 로그인하세요.')
  const bytes=png(Buffer.concat(chunks))
  mkdirSync(dir,{recursive:true,mode:0o700})
  requireThat(lstatSync(dir).isDirectory(),500)
  const id='pic_'+randomBytes(24).toString('hex')
  put(dir,id,bytes)
  return {id,mediaType:'image/png',byteLength:bytes.length,sha256:hash(bytes)}
}
export function serve(res,dir,id){
  let bytes
  try{bytes=read(dir,id)}catch{requireThat(false,404,'이미지를 찾을 수 없습니다.')}
  res.writeHead(200,{'Content-Type':'image/png','Cross-Origin-Resource-Policy':'same-origin','Content-Length':bytes.length})
  res.end(bytes)
}

// Enumerate the completed SQLite snapshot, including old revisions and live drafts.
export function copyImages(db,src,dest){
  if(!db.prepare("SELECT 1 FROM sqlite_schema WHERE name='manifests'").get())return
  const copied=new Map()
  function copy(assets){
    for(const a of assets??[]){
      if(!local(a.id))continue
      let info=copied.get(a.id)
      if(!info){
        const bytes=read(src,a.id)
        requireThat(png(bytes).equals(bytes),422)
        put(dest,a.id,bytes)
        info={sha256:hash(bytes),size:bytes.length}
        copied.set(a.id,info)
      }
      requireThat(a.mediaType==='image/png'&&a.sha256===info.sha256&&a.byteLength===info.size,422)
    }
  }
  for(const row of db.prepare('SELECT assets FROM manifests').iterate())copy(JSON.parse(row.assets))
  for(const row of db.prepare('SELECT payload FROM drafts WHERE payload IS NOT NULL').iterate())copy(JSON.parse(row.payload).assets)
  return copied.size
}
