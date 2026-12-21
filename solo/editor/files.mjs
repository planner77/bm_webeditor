import {validateFile,limits} from '../document/model/index.mjs'
import {decode} from '../document/views/json.mjs'
export async function importFile(file){
  if(!file?.name.endsWith('.bmdoc.json')||file.size>limits.bytes)throw Error('3.2 MB 이하 .bmdoc.json 파일을 선택하세요.')
  try{
    const value=decode(await file.arrayBuffer())
    validateFile(value)
    // A portable manifest is not authorization to resolve a local file.
    const ids=new Map()
    for(const a of value.assets)if(/^pic_[a-f0-9]{48}$/.test(a.id)){
      const next='external_'+a.id.slice(4)
      ids.set(a.id,next)
      a.id=next
    }
    function detach(v){
      if(!v||typeof v!=='object')return
      if(ids.has(v.assetId))v.assetId=ids.get(v.assetId)
      for(const child of Object.values(v))detach(child)
    }
    if(ids.size){detach(value.content);validateFile(value)}
    return value
  }catch{throw Error('파일의 버전, 인코딩 또는 참조가 잘못되었습니다.')}
}
export function download(title,{bytes,type,extension}){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([bytes],{type}))
  a.download=(title||'초안')+extension
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

// Decode locally, strip metadata and send only raster pixels to the owner service.
export async function sendImage(file){
  const max=8*1024*1024
  const invalid=Error('PNG, JPEG 또는 WebP 이미지 한 장을 선택하세요. 최대 8 MiB, 1,200만 화소입니다.')
  if(!file||file.size>max)throw invalid
  const b=new Uint8Array(await file.slice(0,12).arrayBuffer())
  const starts=(...bytes)=>bytes.every((v,i)=>v===b[i])
  if(!(file.type==='image/png'&&starts(137,80,78,71,13,10,26,10)||
    file.type==='image/jpeg'&&starts(255,216,255)||
    file.type==='image/webp'&&starts(82,73,70,70)&&String.fromCharCode(...b.slice(8))==='WEBP'))throw invalid
  const bitmap=await createImageBitmap(file).catch(()=>{throw invalid})
  const canvas=document.createElement('canvas')
  try{
    const {width,height}=bitmap
    if(width>8192||height>8192||width*height>12000000)throw invalid
    canvas.width=width
    canvas.height=height
    canvas.getContext('2d').drawImage(bitmap,0,0)
  }finally{bitmap.close()}
  const body=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!body||body.size>max)throw Error('저장할 PNG가 8 MiB를 초과합니다. 이미지 크기를 줄여 주세요.')
  const response=await fetch('/images',{method:'POST',body})
  const value=await response.json()
  if(!response.ok)throw Object.assign(Error(value.error),{status:response.status})
  return value
}
