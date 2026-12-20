// Avoid initializing Intl on the first Markdown render. Match the Korean
// short date and 12-hour time in the viewer's local time zone.
export function shortDate(timestamp){
  const d=new Date(timestamp)
  const year=d.getFullYear()
  if(!(year>=1970&&year<=2099)){
    return d.toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'})
  }
  const hour=d.getHours()
  return `${two(year%100)}. ${d.getMonth()+1}. ${d.getDate()}. ${hour<12?'오전':'오후'} ${hour%12||12}:${two(d.getMinutes())}`
}
const two=n=>String(n).padStart(2,'0')

// The editor counts UTF-16 code units. Preserve native grouping elsewhere.
export function characterCount(length,language){
  if(length>=1000000||!['ko','ko-KR','en-US'].includes(language))return length.toLocaleString()
  if(length<1000)return String(length)
  return Math.floor(length/1000)+','+String(length%1000).padStart(3,'0')
}
