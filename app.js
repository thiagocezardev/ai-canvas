const $=id=>document.getElementById(id)
const view=$('view'),paper=$('paper'),canvas=$('canvas'),box=$('box')
let p=blank(),selected,historyBack=[],forward=[],snapshot,tool='move',scale=1,dx=0,dy=0,drag,config={},job
const layer=()=>p.layers.find(l=>l.id===selected)
const notify=s=>$('status').textContent=s
const fail=e=>notify(e.message||String(e))
function button(parent,text,click,active=false){
 const b=document.createElement('button')
 b.textContent=text;b.classList.toggle('active',active)
 b.onclick=e=>{e.stopPropagation();click()}
 parent.append(b);return b
}
function thumb(parent,url){
 const img=document.createElement('img');img.src=url;parent.prepend(img)
}
function field(parent,label,obj,key,min,max){
 const wrap=document.createElement('label'),input=document.createElement('input')
 wrap.textContent=label;input.type='number';input.value=Math.round(obj[key])
 input.min=min;input.max=max
 input.onchange=()=>{obj[key]=Math.max(min,Math.min(max,Math.round(+input.value)));commit();if(obj===p)fit()}
 wrap.append(input);parent.append(wrap)
}
async function save(){
 try{p.updated=Date.now();await storage('put',p);notify('Salvo neste navegador')}catch(e){notify('Falha ao salvar • exporte o JSON')}
}
function commit(){
 if(snapshot){historyBack.push(snapshot);if(historyBack.length>35)historyBack.shift()}
 forward=[];snapshot=structuredClone(p);render();save()
}
function travel(from,to){
 if(!from.length)return
 to.push(snapshot);snapshot=from.pop();p=structuredClone(snapshot);render();save()
}
async function open(persisted){
 const urls=Object.values(persisted.assets).flatMap(a=>a.versions.map(v=>v.url))
 if(urls.some(u=>!/^data:image\/(png|jpeg|webp);base64,/.test(u)))throw Error('Formato de imagem inválido')
 for(const l of persisted.layers)if(!current(persisted,l))throw Error('Versão ausente')
 await Promise.all(urls.map(loadImage))
 p=persisted;selected=p.layers.at(-1)?.id;historyBack=[];forward=[];snapshot=structuredClone(p)
 render();fit()
}
function fit(){
 scale=Math.min((view.clientWidth-58)/p.w,(view.clientHeight-58)/p.h)
 scale=Math.max(.01,scale);dx=(view.clientWidth-p.w*scale)/2;dy=(view.clientHeight-p.h*scale)/2;draw()
}
function draw(){
 $('empty').hidden=!!p.layers.length
 refreshTarget()
 $('selection').hidden=!layer()
 $('size').textContent=p.w+' × '+p.h
 $('count').textContent=p.layers.length
 $('versions').classList.toggle('blank',!layer())

 if(canvas.width!==p.w||canvas.height!==p.h){canvas.width=p.w;canvas.height=p.h}
 paint(canvas,p)
 Object.assign(paper.style,{width:p.w*scale+'px',height:p.h*scale+'px',left:dx+'px',top:dy+'px'})
 $('zoom').textContent=Math.round(scale*100)+'%'
 const l=layer()
 box.hidden=!l||l.hidden
 if(l)Object.assign(box.style,{left:l.x*scale+'px',top:l.y*scale+'px',width:l.w*scale+'px',height:l.h*scale+'px',transform:'rotate('+l.angle+'deg)'})
 $('handle').hidden=!!l?.locked
}
function clone(l){
 const copy={...l,id:uid(),x:l.x+15,y:l.y+15,locked:false,hidden:false}
 p.layers.push(copy);selected=copy.id;commit()
}
function library(){
 $('library').replaceChildren()
 for(const [asset,a] of Object.entries(p.assets)){
 if(!a.name.toLowerCase().includes($('search').value.toLowerCase()))continue
 const v=a.versions.at(-1),im=images.get(v.url)
 const b=button($('library'),a.name,()=>clone({asset,v:v.id,x:0,y:0,w:im.width,h:im.height,alpha:100,angle:0,flip:false}))
 thumb(b,v.url)
 }
}
function render(){
 $('titleInput').value=p.name
 $('undo').disabled=!historyBack.length;$('redo').disabled=!forward.length
 for(const id of ['dims','props','layers','versions'])$(id).replaceChildren()
 field($('dims'),'Largura',p,'w',1,8192);field($('dims'),'Altura',p,'h',1,8192)
 const l=layer()
 if(!p.layers.length)$('layers').textContent='Suas camadas aparecerão aqui.'
 for(const item of [...p.layers].reverse()){
 const row=document.createElement('article'),name=document.createElement('span')
 name.textContent=p.assets[item.asset].name;row.append(name)
 thumb(row,current(p,item).url);row.classList.toggle('active',item===l)
 row.onclick=()=>{selected=item.id;render()}
 for(const [key,symbol,title] of [['hidden',item.hidden?'○':'◉','Visibilidade'],['locked',item.locked?'◆':'◇','Bloqueio']])
 button(row,symbol,()=>{item[key]=!item[key];commit()}).title=title
 row.draggable=true;row.ondragstart=e=>e.dataTransfer.setData('text/plain',item.id)
 row.ondragover=e=>e.preventDefault()
 row.ondrop=e=>{
 e.preventDefault()
 const index=p.layers.findIndex(x=>x.id===e.dataTransfer.getData('text/plain')),target=p.layers.indexOf(item)
 if(index>=0){const [moving]=p.layers.splice(index,1);p.layers.splice(target,0,moving);commit()}
 }
 $('layers').append(row)
 }
 library()
 if(l){
 const a=p.assets[l.asset]
 if(!l.locked){
 const edit=button($('props'),'✦ Editar esta camada',()=>{
 $('mode').value='edit';$('promptText').value='';updateMode();$('promptText').focus()
 })
 edit.className='editPart'
 for(const [label,key,min,max] of [['X','x',-16000,16000],['Y','y',-16000,16000],['Largura','w',1,16000],['Altura','h',1,16000],['Rotação °','angle',-360,360],['Opacidade %','alpha',0,100]])field($('props'),label,l,key,min,max)
 button($('props'),'Espelhar',()=>{l.flip=!l.flip;commit()})
 button($('props'),'Duplicar',()=>clone(l))
 button($('props'),'Centralizar',()=>{l.x=(p.w-l.w)/2;l.y=(p.h-l.h)/2;commit()})
 button($('props'),'Remover',()=>{if(confirm('Remover camada da cena?')){p.layers.splice(p.layers.indexOf(l),1);commit()}})
 }
 a.versions.forEach((v,i)=>{
 const parent=a.versions.findIndex(x=>x.id===v.parent)
 const b=button($('versions'),'V'+(i+1)+(parent>=0?' ← V'+(parent+1):''),()=>{if(!l.locked){l.v=v.id;$('promptText').value=v.prompt||'';commit()}},v.id===l.v)
 thumb(b,v.url);b.title=v.prompt||new Date(v.created).toLocaleString()
 })
 }else $('props').textContent='Selecione uma camada.'
 draw()
}
async function add(url,name,meta={}){
 const im=await loadImage(url)
 if(!p.layers.length){p.w=im.width;p.h=im.height}
 const s=Math.min(1,p.w/im.width,p.h/im.height)
 selected=insert(p,name,version(url,null,meta),{x:(p.w-im.width*s)/2,y:(p.h-im.height*s)/2,w:im.width*s,h:im.height*s}).id
 commit();fit()
 return layer()
}
async function separate(l,regions,meta={}){
 if(l.angle||l.flip)throw Error('Zere a rotação e desative o espelhamento antes de separar.')
 const im=images.get(current(p,l).url),parent=l.v
 if(!regions.length)throw Error('Nenhum objeto detectado.')
 const mapped=meta.action==='segment'
 const result=await split(im,regions,mapped)
 if(mapped)job?.signal.throwIfAborted()
 if(!p.layers.includes(l)||l.v!==parent||l.locked)throw Error('Seleção alterada.')
 if(mapped)p.assets[l.asset].name='Fundo · '+p.assets[l.asset].name
 const v=version(result.url,parent,meta)
 p.assets[l.asset].versions.push(v);l.v=v.id
 let index=p.layers.indexOf(l)
 for(const o of result.parts){
 const item=insert(p,o.name||'Recorte',version(o.url,null,{...meta,mask:o.mask,source:parent}),{
 x:l.x+o.x*l.w/im.width,y:l.y+o.y*l.h/im.height,w:o.w*l.w/im.width,h:o.h*l.h/im.height,alpha:l.alpha})
 p.layers.pop();p.layers.splice(++index,0,item);selected=item.id
 }
 setTool('move');commit()
 return result.parts.length
}
function setTool(id){
 tool=id
 for(const t of ['move','pan','cut','wand'])$(t).classList.toggle('active',id===t)
 view.style.cursor=id==='pan'?'grab':id==='move'?'default':'crosshair'
 notify(({cut:'Arraste um retângulo na camada selecionada',wand:'Clique em uma cor na camada selecionada'})[id]||'')
}
for(const t of ['move','pan','cut','wand'])$(t).onclick=()=>setTool(t)
view.onwheel=e=>{
 e.preventDefault()
 const r=view.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
 const next=Math.min(10,Math.max(.01,scale*Math.exp(-e.deltaY*.001)))
 dx=x-(x-dx)*next/scale;dy=y-(y-dy)*next/scale;scale=next;draw()
}
view.onpointerdown=e=>{
 const r=paper.getBoundingClientRect(),x=(e.clientX-r.left)/scale,y=(e.clientY-r.top)/scale
 const kind=e.target===$('handle')?'resize':tool
 if(kind==='move'){
 selected=[...p.layers].reverse().find(l=>{
 if(l.hidden||l.locked)return false
 const [u,v]=local(l,x,y)
 if(u<0||v<0||u>=l.w||v>=l.h)return false
 const im=images.get(current(p,l).url),g=surface(1,1).getContext('2d')
 g.drawImage(im,Math.floor(u*im.width/l.w),Math.floor(v*im.height/l.h),1,1,0,0,1,1)
 return g.getImageData(0,0,1,1).data[3]>0
 })?.id
 render()
 }
 const l=layer()
 if(kind!=='pan'&&(!l||l.locked||l.hidden))return
 if(['cut','wand'].includes(kind)){
 if(l.angle||l.flip)return notify('Zere a rotação e desative o espelhamento.')
 if(x<l.x||y<l.y||x>=l.x+l.w||y>=l.y+l.h)return
 if(kind==='wand'){
 const im=images.get(current(p,l).url)
 separate(l,[flood(im,Math.floor((x-l.x)*im.width/l.w),Math.floor((y-l.y)*im.height/l.h))]).catch(fail);return
 }
 }
 view.setPointerCapture(e.pointerId)
 drag={kind,l,start:{...l},x,y,dx,dy,cx:e.clientX,cy:e.clientY}
}
view.onpointermove=e=>{
 if(!drag)return
 const {kind,start,l,x,y,cx,cy}=drag,u=(e.clientX-cx)/scale,v=(e.clientY-cy)/scale
 if(kind==='pan'){dx=drag.dx+u*scale;dy=drag.dy+v*scale}
 if(kind==='move'){l.x=start.x+u;l.y=start.y+v}
 if(kind==='resize'){l.w=Math.max(1,start.w+u);l.h=Math.max(1,start.h+v)}
 if(kind==='cut'){
 const a=Math.max(l.x,Math.min(x,x+u)),b=Math.max(l.y,Math.min(y,y+v))
 const w=Math.min(l.x+l.w,Math.max(x,x+u))-a,h=Math.min(l.y+l.h,Math.max(y,y+v))-b
 drag.rect={a,b,w,h}
 Object.assign(box.style,{left:a*scale+'px',top:b*scale+'px',width:w*scale+'px',height:h*scale+'px'});return
 }
 draw()
}
view.onpointercancel=()=>{if(drag?.l)Object.assign(drag.l,drag.start);drag=null;draw()}
view.onpointerup=()=>{
 if(!drag)return
 const {kind,l,rect}=drag;drag=null
 if(kind==='cut'){
 draw();if(!rect?.w||!rect.h)return
 const im=images.get(current(p,l).url),sx=im.width/l.w,sy=im.height/l.h
 const mask=surface(Math.max(1,Math.round(rect.w*sx)),Math.max(1,Math.round(rect.h*sy)))
 mask.getContext('2d').fillRect(0,0,mask.width,mask.height)
 separate(l,[{x:Math.round((rect.a-l.x)*sx),y:Math.round((rect.b-l.y)*sy),mask}]).catch(fail)
 }else if(kind!=='pan')commit()
}

$('fit').onclick=fit
$('search').oninput=library
$('titleInput').onchange=e=>{p.name=e.target.value.trim()||'Sem título';commit()}
$('undo').onclick=()=>travel(historyBack,forward)
$('redo').onclick=()=>travel(forward,historyBack)
$('save').onclick=save
$('create').onclick=async()=>{await save();await open(blank());save()}
$('importBtn').onclick=()=>$('files').click()
$('files').onchange=async e=>{
 try{for(const f of e.target.files)if(/^image\/(png|webp|jpeg)$/.test(f.type))await add(await readImage(f),f.name)}catch(err){fail(err)}
 e.target.value=''
}
function dialog(title){
 const c=$('content');c.replaceChildren()
 const h=document.createElement('h3');h.textContent=title;c.append(h);$('modal').showModal();return c
}
$('openProject').onclick=async()=>{
 const c=dialog('Projetos locais')
 const input=document.createElement('input');input.type='file';input.accept='.json'
 input.onchange=async()=>{
 try{
 const data=JSON.parse(await input.files[0].text());data.id=uid()
 await open(data);save();$('modal').close()
 }catch(e){alert('Projeto inválido: '+e.message)}
 }
 button(c,'Importar projeto JSON',()=>input.click())
 button(c,'Duplicar projeto atual',async()=>{await open({...structuredClone(p),id:uid(),name:p.name+' • cópia'});save();$('modal').close()})
 const projects=await storage('getAll')
 for(const project of projects.sort((a,b)=>b.updated-a.updated)){
 button(c,project.name+' · '+new Date(project.updated).toLocaleString(),async()=>{await open(project);$('modal').close();save()})
 }
}
$('exportBtn').onclick=()=>{
 const c=dialog('Exportar'),settings={scale:100,quality:92}
 for(const [label,key,max] of [['Escala (%)','scale',400],['Qualidade (%)','quality',100]]){
 const wrap=document.createElement('label'),i=document.createElement('input')
 wrap.textContent=label;i.type='number';i.value=settings[key];i.min=1;i.max=max
 i.oninput=()=>settings[key]=Math.max(1,Math.min(max,+i.value));wrap.append(i);c.append(wrap)
 }
 for(const ext of ['png','jpeg','webp'])button(c,ext.toUpperCase()+(ext==='jpeg'?' • fundo branco':''),()=>{
 const s=settings.scale/100
 if(p.w*p.h*s*s>64000000)return alert('Reduza a escala de exportação.')
 const out=surface(Math.max(1,p.w*s),Math.max(1,p.h*s))
 paint(out,p)
 if(ext==='jpeg'){const g=out.getContext('2d');g.globalCompositeOperation='destination-over';g.fillStyle='white';g.fillRect(0,0,out.width,out.height)}
 download(out.toDataURL('image/'+ext,settings.quality/100),p.name+'.'+ext)
 })
 const l=layer()
 if(l)button(c,'Componente original da versão',()=>{const url=current(p,l).url;download(url,'asset.'+url.split(';')[0].split('/')[1])})
 button(c,'Projeto completo · JSON',()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(p)],{type:'application/json'}))
 download(url,p.name+'.json');setTimeout(()=>URL.revokeObjectURL(url),30000)
 })
}
function refreshTarget(){
 const l=layer()
 $('mapExisting').hidden=!l||l.locked||!!job||$('mode').value==='segment'
 $('target').hidden=$('mode').value==='new'
 $('target').textContent=l?'Camada: '+p.assets[l.asset].name:'Selecione um objeto no canvas.'
}
function progress(text,busy=false){
 $('progress').hidden=!text
 $('progress').classList.toggle('busy',busy)
 $('progress').textContent=text
}
async function requestAI(body,headers){
 const {action,prompt,ratio}=body
 if(looksSensitive(prompt))throw Error('Possível credencial no texto. Remova-a antes de continuar.')
 // Re-encode only pixels, dropping original filenames and embedded metadata.
 async function pixels(url){
  if(!url)return null
  const im=await loadImage(url),c=surface(im.width,im.height)
  c.getContext('2d').drawImage(im,0,0)
  return c.toDataURL('image/png')
 }
 const image=await pixels(body.image),reference=await pixels(body.reference)
 if(!config.ready||!headers['X-Canvas-Session'])throw Error('Conecte sua conta Google.')
 const response=await fetch('oauth/generate',{method:'POST',redirect:'error',cache:'no-store',headers,body:JSON.stringify({action,prompt,ratio,image,reference}),signal:job.signal})
 const data=await response.json()
 if(!response.ok||data.error)throw Error(data.error||'Falha ao consultar o Gemini.')
 return data
}
async function mapObjects(l,{objects,partial},meta){
 const im=images.get(current(p,l).url),parent=l.v
 const regions=[]
 for(const obj of objects||[]){
 job.signal.throwIfAborted()
 try{regions.push(await decodeMask(obj,im))}catch{ /* Keep valid instances even if one mask is corrupt. */ }
 }
 if(!regions.length)throw Error('Nenhum objeto com máscara válida. Tente indicar os objetos no modo Separar objetos.')
 if(!p.layers.includes(l)||l.v!==parent||l.locked)throw Error('A camada mudou durante o mapeamento.')
 const count=await separate(l,regions,meta)
 $('mode').value='edit';$('promptText').value='';$('ref').value='';$('refName').textContent='＋ Adicionar referência'
 updateMode()
 progress(count+' '+(count===1?'objeto separado':'objetos separados')+' e fundo. Clique em uma parte para editar.'+(partial||count<objects.length?' Mapeamento parcial. Para buscar outras partes, selecione o fundo e use Separar objetos.':''))
}
$('mapExisting').onclick=()=>{
 $('mode').value='segment';$('promptText').value='';updateMode()
 $('run').click()
}
function updateMode(){
 const action=$('mode').value
 $('provider').textContent=config.ready?(action==='segment'?config.mask:config.image):'Conecte sua conta para gerar imagens.'
 refreshTarget()
 $('automatic').hidden=action!=='new'
 $('mode').disabled=!!job
 $('promptText').placeholder=({new:'Descreva a cena que deseja criar…',segment:'Opcional: quais objetos separar?',edit:'Descreva a alteração na parte selecionada…'})[action]
 $('refLabel').hidden=action==='segment'
 $('run').textContent=job?'Processando…':({new:$('autoMap').checked?'✦ Gerar em camadas':'✦ Gerar imagem',edit:'✦ Gerar versão',segment:'✦ Separar objetos'})[action]
 $('run').disabled=!!job
 if(!config.ready)$('run').textContent='Conectar Gemini ↗'
 $('cancel').hidden=!job
}
$('mode').onchange=updateMode
$('autoMap').onchange=updateMode
$('cancel').onclick=()=>job?.abort()
$('run').onclick=async()=>{
 if(!config.ready)return $('account').click()
 const action=$('mode').value,prompt=$('promptText').value.trim(),l=layer(),project=p,parent=l?.v
 if(action!=='new'&&(!l||l.locked))return notify('Selecione uma camada desbloqueada.')
 if(action!=='segment'&&!prompt)return notify('Informe um prompt.')
 const image=action==='new'?null:current(p,l).url
 const im=image&&images.get(image)
 const aspect=im?im.width/im.height:p.w/p.h
 const ratio=['1:1','3:4','4:3','16:9','9:16','3:2','2:3'].sort((a,b)=>{
 const diff=s=>{const [w,h]=s.split(':');return Math.abs(w/h-aspect)}
 return diff(a)-diff(b)
 })[0]
 const auto=action==='new'&&$('autoMap').checked
 if((auto||action==='segment')&&config.mapping!=='polygon-v1'){
 progress('O servidor ainda usa o mapeamento antigo. Reinicie o AI Canvas na mesma porta e recarregue a página antes de gerar.')
 return
 }
 const headers={'Content-Type':'application/json',...accountHeaders()}
 let original
 job=new AbortController();updateMode()
 progress(auto?'1/2 · Gerando imagem…':action==='segment'?'Mapeando os objetos…':'Gerando imagem…',true)
 try{
 const file=$('ref').files[0]
 const reference=action!=='segment'&&file?await readImage(file):null
 const meta={prompt,action,ratio,reference,model:action==='segment'?config.mask:config.image,provider:'Gemini'}
 const data=await requestAI({...meta,image},headers)
 if(data.url)await loadImage(data.url)
 job.signal.throwIfAborted()
 if(project!==p||action!=='new'&&(!p.layers.includes(l)||l.locked||parent!==l.v))throw Error('O projeto ou a versão mudou durante a operação.')
 if(action==='segment')await mapObjects(l,data,meta)
 else if(action==='new'){
 original=await add(data.url,prompt.slice(0,48),meta)
 if(!auto){progress('Imagem criada.');return}
 const source=original.v
 progress('2/2 · Identificando e recortando objetos…',true)
 const analysis=await requestAI({action:'segment',image:data.url,prompt:''},headers)
 if(project!==p||!p.layers.includes(original)||original.v!==source)throw Error('A composição mudou.')
 await mapObjects(original,analysis,{action:'segment',model:config.mask,provider:'Gemini',prompt,imageModel:meta.model})
 }else{
 const mask=current(p,l).mask
 const url=mask?await maskedEdit(data.url,mask,im.width,im.height):data.url
 job.signal.throwIfAborted()
 if(!p.layers.includes(l)||l.v!==parent||l.locked)throw Error('A camada mudou.')
 const v=version(url,parent,{...meta,mask})
 p.assets[l.asset].versions.push(v);l.v=v.id;commit()
 progress('Nova versão criada apenas para a camada selecionada.')
 }
 }catch(e){
 const reason=job.signal.aborted?'Operação cancelada.':e.message
 progress(original?'Original preservado. '+reason+' Selecione a imagem e use “Mapear objetos desta camada” para repetir apenas a análise.':reason)
 }
 finally{job=null;updateMode()}
}
window.addEventListener('resize',fit)
window.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea,select')||$('modal').open)return
 if(e.ctrlKey&&['z','y','s'].includes(e.key)){e.preventDefault();$(({z:'undo',y:'redo',s:'save'})[e.key]).click()}
})
async function init(){
 render();fit()
 updateMode()
 const all=await storage('getAll')
 await open(all.sort((a,b)=>b.updated-a.updated)[0]||p)
}
const ready=init().catch(fail)
