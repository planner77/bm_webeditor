import {validateFile,limits} from '../document/model/index.mjs'
import {decode} from '../document/views/json.mjs'
export async function importFile(file){
  if(!file?.name.endsWith('.bmdoc.json')||file.size>limits.bytes)throw Error('3.2 MB 이하 .bmdoc.json 파일을 선택하세요.')
  try{
    const value=decode(await file.arrayBuffer())
    validateFile(value)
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
