// The browser keeps File objects locally. Only the active song gets a blob URL.
let connection
function database(){
 if(!connection)connection=new Promise((resolve,reject)=>{
  const req=indexedDB.open('oversteer-radio',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('songs',{keyPath:'id'})
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
  req.onblocked=()=>reject(new Error('Storage unavailable'))
 })
 return connection
}
async function transact(mode,work){
 const db=await database()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('songs',mode)
  const request=work(tx.objectStore('songs'))
  tx.oncomplete=()=>resolve(request?.result)
  tx.onabort=()=>reject(tx.error)
 })
}
export const library={
 read:()=>transact('readonly',store=>store.getAll()),
 add:rows=>transact('readwrite',store=>rows.forEach(row=>store.put(row))),
 remove:id=>transact('readwrite',store=>store.delete(id))
}
