import {hash} from 'node:crypto'

// Reviewing a schema change also requires reviewing the semantic notes and fixtures.
const reviewed='b891bef716386655e48cbdb7b871c40fc3cf9979d5f6df78adc9763048e02a44'
export function describe({$defs:defs},limits){
  if(hash('sha256',JSON.stringify(defs))!==reviewed)throw Error('AI schema review required')
  const groups={
    document:['document','paragraph','heading','text','list','item','quote','codeBlock'],
    table:['table','row','cell'],
    asset:['image','attachment','asset']
  }
  const notes={
    document:'bm.document의 blocks 순서를 유지한다. 제목은 1~6단계, 인용과 목록 항목은 블록을 포함한다. ID 중복 금지. ordered만 start를 쓰고 task만 checked를 요구한다.',
    table:'행 순서와 열 위치(col)를 따른다. rowspan과 colspan의 중첩·누락·범위 초과 및 셀 안의 표를 금지한다. 전체 '+limits.cells+'칸 이하.',
    asset:'이미지와 첨부는 목록에서 일치하는 자산만 참조한다. 원본 파일과 경로는 제공하지 않는다.'
  }
  return Object.fromEntries(Object.entries(groups).map(([name,types])=>[name,{
    schemaVersion:defs.document.properties.schemaVersion.const,descriptionVersion:1,
    required:Object.fromEntries(types.map(type=>[type,defs[type].required])),
    rules:notes[name]
  }]))
}
