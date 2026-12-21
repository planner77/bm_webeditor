// Start the authenticated read before initializing the editor. A shared page
// must never request the owner's workspace, even with a valid owner cookie.
export const key=location.hash.match(/^#read=(.*)$/)
export async function api(op,data={},signal){
  const r=await fetch('/api',{signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,op,protocolVersion:2})})
  const value=await r.json()
  if(!r.ok)throw Object.assign(Error(value.error),{status:r.status})
  return value
}

let first=key?null:api('workspace').then(value=>({value}),error=>({error}))
export async function workspace(){
  const pending=first
  first=null
  if(!pending)return api('workspace')
  const {value,error}=await pending
  if(error)throw error
  return value
}
