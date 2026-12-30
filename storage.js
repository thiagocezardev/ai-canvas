const uid=()=>crypto.randomUUID()
const database=new Promise((resolve,reject)=>{
 const r=indexedDB.open('ai-canvas-studio',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('projects',{keyPath:'id'})
 r.onsuccess=()=>resolve(r.result)
 r.onerror=()=>reject(r.error)
})
async function storage(method,value){
 const db=await database
 return new Promise((resolve,reject)=>{
 const t=db.transaction('projects',method==='put'?'readwrite':'readonly')
 const r=t.objectStore('projects')[method](value)
 t.oncomplete=()=>resolve(r.result)
 t.onabort=()=>reject(t.error)
 })
}
function blank(name='Sem título'){
 return {id:uid(),name,w:1200,h:900,layers:[],assets:{},updated:Date.now()}
}
function version(url,parent=null,meta={}){
 return {...meta,url,id:uid(),parent,created:Date.now()}
}
function insert(p,name,v,rect){
 const asset=uid()
 p.assets[asset]={name,versions:[v]}
 const layer={id:uid(),asset,v:v.id,angle:0,alpha:100,flip:false,hidden:false,locked:false,...rect}
 p.layers.push(layer)
 return layer
}
function current(p,l){return p.assets[l.asset].versions.find(v=>v.id===l.v)}
function download(url,name){
 const a=document.createElement('a')
 a.download=name;a.href=url;a.click()
}
function readImage(file){
 return new Promise((resolve,reject)=>{
 const r=new FileReader()
 r.onload=()=>resolve(r.result)
 r.onerror=()=>reject(r.error)
 r.readAsDataURL(file)
 })
}
