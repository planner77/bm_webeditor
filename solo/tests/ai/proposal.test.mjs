import assert from 'node:assert/strict'
import {test} from 'node:test'
import {markdownScope,parseProposal,proposalError,replaceMarkdown,textareaEdit} from '../../editor/proposal.mjs'

const proposal=(...operations)=>JSON.stringify({version:1,operations})
const edit=(overrides={})=>({op:'replace',block:1,from:0,to:3,before:'one',text:'first',...overrides})

test('proposal v1 resolves relative blocks and applies accepted edits without normalizing source',()=>{
  const source='hidden one\r\ntwo\tthree\r\nhidden'
  const text='one\r\ntwo\tthree'
  const scope=markdownScope(source,{from:7,text})
  const result=parseProposal(proposal(
    edit({op:'delete',block:2,before:'two',text:''}),
    edit(),
    edit({op:'add',block:3,from:5,to:5,before:'',text:'!'})
  ),scope,{rev:3,generation:9})
  assert.deepEqual(result.operations.map(op=>op.relativeFrom),[0,0,5])
  assert.throws(()=>parseProposal(proposal(edit()).replace('"from":0','"from":7,"from":0'),scope,{}))
  assert.deepEqual(result.basis,{rev:3,generation:9})
  assert.deepEqual(result.operations.map(({from,to})=>[from,to]),[[7,10],[12,15],[21,21]])
  assert.equal(replaceMarkdown(source,[result.operations[0],result.operations[2]]).next,'hidden first\r\ntwo\tthree!\r\nhidden')
  assert.equal(replaceMarkdown(source,result.operations).next,'hidden first\r\n\tthree!\r\nhidden')
  assert.throws(()=>replaceMarkdown(source.replace('one','tEn'),result.operations),{message:/바뀌었습니다/})
})

test('an invalid operation rejects the entire structured response',()=>{
  const scope=markdownScope('one\r\ne\u0301🙂')
  for(const body of [
    'ordinary text', '[]', '{"version":2,"operations":[]}', '{"version":1,"operations":[]}',
    proposal(edit({extra:'field'})), proposal(edit({op:'move'})), proposal(edit({block:3})),
    proposal(edit({before:'bad'})), proposal(edit({from:-1})), proposal(edit({to:4})),
    proposal(edit({text:'one'})), proposal(edit({text:'<img src=https://example.invalid>'})),
    proposal(edit({text:'[링크](javascript:example)'})), proposal(edit({text:'\u0000'})),
    proposal(edit({text:'\ud800'})), proposal(edit({text:'\u202E'})),
    proposal(edit(),edit({from:1,before:'ne'})),
    proposal(edit(),edit({op:'add',from:0,to:0,before:'',text:'insert'})),
    proposal(edit({block:2,from:0,to:1,before:'e'})),
    proposal(edit({block:2,from:2,to:3,before:'\ud83d'})),
  ]) assert.throws(()=>parseProposal(body,scope,{}),{message:proposalError})
})

test('a rich scope can reject a change that crosses structural or formatting boundaries',()=>{
  const scope={text:'one two',resolve(start,end){if(end>3)throw Error();return {from:start+3,to:end+3}}}
  assert.doesNotThrow(()=>parseProposal(proposal(edit()),scope,{}))
  assert.throws(()=>parseProposal(proposal(edit(),edit({from:4,to:7,before:'two'})),scope,{}),{message:proposalError})
})

test('relative selection cannot edit within a grapheme or split an original CRLF',()=>{
  const clipped=markdownScope('e\u0301abc',{text:'e',from:0})
  assert.throws(()=>parseProposal(proposal(edit({before:'e',to:1})),clipped,{}),{message:proposalError})
  const source='begin\rA\nend'
  const scope=markdownScope(source)
  const {operations}=parseProposal(proposal(edit({op:'delete',block:2,before:'A',to:1,text:''})),scope,{})
  const next=replaceMarkdown(source,operations)
  assert.equal(next.next,'begin\r\nend')
  assert.deepEqual(textareaEdit(source,next),{start:5,end:8,replacement:'\n',after:'begin\nend'})
})
