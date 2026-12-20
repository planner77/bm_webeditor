import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash } from 'node:crypto'

export function requireThat(ok, status=400, message='입력 내용을 확인하세요.') {
  if (!ok) throw Object.assign(new Error(message), {status})
}
export const token = () => randomBytes(32).toString('base64url')
export const digest = s => createHash('sha256').update(s).digest('hex')
const valid = (s,n) => typeof s==='string' && s.length<=n && !s.includes('\0')

export function library(path) {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS books(
      id INTEGER PRIMARY KEY, parent INTEGER REFERENCES books, rev INTEGER NOT NULL,
      trashed INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS versions(
      id INTEGER REFERENCES books, rev INTEGER, title TEXT NOT NULL, body TEXT NOT NULL,
      tags TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(id,rev));
    CREATE TABLE IF NOT EXISTS links(
      id INTEGER PRIMARY KEY, rev INTEGER, hash TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL,
      FOREIGN KEY(id,rev) REFERENCES versions(id,rev));`)
  const query = sql => db.prepare(sql)
  const current = ' FROM books b JOIN versions v USING(id,rev) '
  function execute(op, data) {
    const {id, rev, version} = data
    if (op==='read') {
      requireThat(valid(data.key,64))
      const row=query('SELECT title,body,rev,updated FROM links JOIN versions USING(id,rev) WHERE hash=? AND expires>?').get(digest(data.key),Date.now())
      requireThat(row,404,'유효하지 않거나 만료된 링크입니다.')
      return row
    }
    if (op==='list') {
      const q=data.q??''
      requireThat(valid(q,200))
      return query('SELECT b.id,parent,b.rev,trashed,title,tags,updated,l.rev AS shared,l.expires'+current+
        'LEFT JOIN links l ON l.id=b.id AND l.expires>? WHERE instr(lower(title||char(10)||body||char(10)||tags),lower(?))>0 ORDER BY updated DESC,b.id DESC')
        .all(Date.now(),q)
    }
    let book
    if(op!=='create'){
      requireThat(Number.isSafeInteger(id))
      book=query('SELECT * FROM books WHERE id=?').get(id)
      requireThat(book,404,'문서를 찾을 수 없습니다.')
      if(op==='get') return query('SELECT *'+current+'WHERE id=?').get(id)
      if(op==='history') return query('SELECT rev,title,updated FROM versions WHERE id=? ORDER BY rev DESC').all(id)
      if(op==='version'){
        requireThat(Number.isSafeInteger(version))
        const row=query('SELECT * FROM versions WHERE id=? AND rev=?').get(id,version)
        requireThat(row,404)
        return row
      }
      if(op==='revoke'){
        query('DELETE FROM links WHERE id=?').run(id)
        return {}
      }
      requireThat(book.rev===rev,409,'다른 창에서 변경했습니다. 초안을 내보낸 뒤 새로고침하세요.')
      if(op==='recover'){
        requireThat(book.trashed)
        query('UPDATE books SET trashed=0,parent=NULL WHERE id=?').run(id)
        return {id}
      }
      requireThat(!book.trashed,409,'휴지통에 있는 문서입니다.')
      if(op==='trash'){
        requireThat(!query('SELECT 1 FROM books WHERE parent=?').get(id),409,'하위 문서를 먼저 이동하세요.')
        query('UPDATE books SET trashed=1,parent=NULL WHERE id=?').run(id)
        query('DELETE FROM links WHERE id=?').run(id)
        return {}
      }
      if(op==='share'){
        const key=token(), expires=Date.now()+7*86400000
        query('INSERT OR REPLACE INTO links VALUES(?,?,?,?)').run(id,rev,digest(key),expires)
        return {key,expires}
      }
    }
    requireThat(['create','save','restore'].includes(op))
    const {title,body,tags}=op==='restore'?execute('version',data):data
    const parent=op==='restore'?book.parent:data.parent
    requireThat(valid(title,180)&&title.trim()&&valid(body,500000)&&valid(tags,500),400,'제목 1~180자, 본문 50만 자, 태그 500자 이내로 입력하세요.')
    if(parent!==null){
      requireThat(Number.isSafeInteger(parent))
      let p=parent
      while(p!==null){
        requireThat(p!==id,409,'자기 자신이나 하위 문서 아래로 이동할 수 없습니다.')
        const row=query('SELECT parent FROM books WHERE id=? AND trashed=0').get(p)
        requireThat(row,409,'상위 문서를 확인하세요.')
        p=row.parent
      }
    }
    const number=book?rev+1:1
    const key=book?id:query('INSERT INTO books(parent,rev) VALUES(?,1)').run(parent).lastInsertRowid
    if(book) query('UPDATE books SET parent=?,rev=? WHERE id=?').run(parent,number,id)
    const labels=[...new Set(tags.split(',').map(x=>x.trim()).filter(Boolean))].join(', ')
    query('INSERT INTO versions VALUES(?,?,?,?,?,?)').run(key,number,title.trim(),body,labels,Date.now())
    return execute('get',{id:key})
  }
  return {
    run(op,data){
      db.exec('BEGIN IMMEDIATE')
      try {
        const result=execute(op,data)
        db.exec('COMMIT')
        return result
      } catch(e){db.exec('ROLLBACK'); throw e}
    },
    ready(){
      // Compile against all tables without loading any document or shared content.
      query('SELECT b.id,v.rev,l.expires FROM books b JOIN versions v USING(id,rev) LEFT JOIN links l ON l.id=b.id LIMIT 0').all()
      return true
    },
    close:()=>db.close()
  }
}
