const images=new Map()
async function loadImage(url){
 if(!images.has(url)){
 const im=new Image()
 im.src=url
 await im.decode()
 images.set(url,im)
 }
 return images.get(url)
}
function surface(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
function paint(c,p){
 const g=c.getContext('2d')
 g.clearRect(0,0,c.width,c.height)
 g.save();g.scale(c.width/p.w,c.height/p.h)
 for(const l of p.layers){
 if(l.hidden)continue
 const im=images.get(current(p,l).url)
 if(!im)continue
 g.save();g.translate(l.x+l.w/2,l.y+l.h/2)
 g.rotate(l.angle*Math.PI/180);g.scale(l.flip?-1:1,1)
 g.globalAlpha=l.alpha/100
 g.drawImage(im,-l.w/2,-l.h/2,l.w,l.h)
 g.restore()
 }
 g.restore()
}
function local(l,x,y){
 const a=-l.angle*Math.PI/180,u=x-l.x-l.w/2,v=y-l.y-l.h/2
 return [(u*Math.cos(a)-v*Math.sin(a))*(l.flip?-1:1)+l.w/2,u*Math.sin(a)+v*Math.cos(a)+l.h/2]
}
// Flood fill with four-connected neighbors, using the seed color.
function flood(im,x,y,tolerance=45){
 const {width:w,height:h}=im,c=surface(w,h),g=c.getContext('2d')
 g.drawImage(im,0,0)
 const d=g.getImageData(0,0,w,h).data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h)
 const start=y*w+x
 let end=1,left=x,right=x,top=y,bottom=y
 queue[0]=start;seen[start]=1
 function add(i){
 if(seen[i]||!d[4*i+3])return
 seen[i]=1
 if(Math.hypot(...[0,1,2].map(k=>d[4*i+k]-d[4*start+k]))<=tolerance)queue[end++]=i
 }
 for(let n=0;n<end;n++){
 const i=queue[n],u=i%w,v=Math.floor(i/w)
 left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v)
 if(u)add(i-1)
 if(u<w-1)add(i+1)
 if(v)add(i-w)
 if(v<h-1)add(i+w)
 }
 const mask=surface(right-left+1,bottom-top+1),ctx=mask.getContext('2d'),pix=ctx.createImageData(mask.width,mask.height)
 for(let n=0;n<end;n++){
 const i=queue[n]
 pix.data[((Math.floor(i/w)-top)*mask.width+i%w-left)*4+3]=255
 }
 ctx.putImageData(pix,0,0)
 return {x:left,y:top,mask}
}
function contourMask(obj,im){
 const points=obj.polygon.map(([y,x])=>[x*im.width/1000,y*im.height/1000])
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 const x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys))
 const mask=surface(Math.ceil(Math.max(...xs))-x,Math.ceil(Math.max(...ys))-y)
 const g=mask.getContext('2d')
 g.beginPath()
 for(const [px,py] of points)g.lineTo(px-x,py-y)
 g.closePath();g.fill()
 // Binary ownership avoids seams when the object is composited over the filled background.
 const pixels=g.getImageData(0,0,mask.width,mask.height)
 let covered=0
 for(let i=3;i<pixels.data.length;i+=4){
  pixels.data[i]=pixels.data[i]>=128?255:0
  if(pixels.data[i])covered++
 }
 if(!covered)throw Error('Contorno vazio.')
 g.putImageData(pixels,0,0)
 return {x,y,mask,name:typeof obj.label==='string'?obj.label:'Objeto'}
}
async function decodeMask(obj,im){
 if(Array.isArray(obj.polygon))return contourMask(obj,im)
 const [t,l,b,r]=obj.box_2d.map(n=>Math.min(1,Math.max(0,n/1000)))
 if(!(r>l&&b>t))throw Error('Caixa inválida')
 let src
 if(Array.isArray(obj.mask)){
 const rows=obj.mask,h=rows.length,w=rows[0]?.length
 if(!w||w*h>16000000||rows.some(row=>!Array.isArray(row)||row.length!==w||!row.every(Number.isFinite)))throw Error('Máscara inválida')
 src=surface(w,h)
 const ctx=src.getContext('2d'),pixels=ctx.createImageData(w,h)
 const factor=rows.every(row=>row.every(n=>n<=1))?255:1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=(y*w+x)*4
 pixels.data[i]=rows[y][x]*factor;pixels.data[i+3]=255
 }
 ctx.putImageData(pixels,0,0)
 }else src=await loadImage('data:image/png;base64,'+obj.mask.split(',').pop().replace(/\s/g,''))
 const mask=surface(Math.max(1,Math.round((r-l)*im.width)),Math.max(1,Math.round((b-t)*im.height)))
 const g=mask.getContext('2d')
 g.drawImage(src,0,0,mask.width,mask.height)
 const pixels=g.getImageData(0,0,mask.width,mask.height)
 for(let i=0;i<pixels.data.length;i+=4)pixels.data[i+3]=pixels.data[i]>127?255:0
 g.putImageData(pixels,0,0)
 return {x:Math.round(l*im.width),y:Math.round(t*im.height),mask,name:typeof obj.label==="string"?obj.label:"Objeto"}
}
// Fill only missing pixels with colors propagated from progressively coarser scales.
function fillHoles(c){
 if(c.width===1&&c.height===1)return
 const small=surface(Math.ceil(c.width/2),Math.ceil(c.height/2))
 small.getContext('2d').drawImage(c,0,0,small.width,small.height)
 fillHoles(small)
 const g=c.getContext('2d')
 g.save();g.globalCompositeOperation='destination-over'
 g.drawImage(small,0,0,c.width,c.height);g.restore()
}
async function maskedEdit(url,mask,w,h){
 const c=surface(w,h),g=c.getContext('2d')
 g.drawImage(await loadImage(url),0,0,w,h)
 g.globalCompositeOperation='destination-in'
 g.drawImage(await loadImage(mask),0,0,w,h)
 const result=c.toDataURL()
 await loadImage(result)
 return result
}
async function split(im,regions,fill=false){
 const base=surface(im.width,im.height),g=base.getContext('2d'),parts=[]
 g.drawImage(im,0,0)
 for(const {x,y,mask,name} of regions){
 const c=surface(mask.width,mask.height),a=c.getContext('2d')
 a.drawImage(base,-x,-y);a.globalCompositeOperation='destination-in';a.drawImage(mask,0,0)
 const pixels=a.getImageData(0,0,c.width,c.height)
 let visible=false
 for(let i=3;i<pixels.data.length;i+=4)if(pixels.data[i]){visible=true;break}
 if(!visible)continue
 g.globalCompositeOperation='destination-out';g.drawImage(mask,x,y)
 if(fill){
 const ctx=mask.getContext('2d')
 for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]?255:0
 ctx.putImageData(pixels,0,0)
 }
 parts.push({x,y,w:c.width,h:c.height,name,url:c.toDataURL(),mask:mask.toDataURL()})
 }
 if(!parts.length)throw Error('Nenhuma máscara utilizável. Tente mapear novamente.')
 if(fill){
 fillHoles(base)
 // Preserve transparency outside the original silhouette.
 g.globalCompositeOperation='destination-in'
 g.drawImage(im,0,0)
 }
 const url=base.toDataURL()
 await Promise.all([url,...parts.map(o=>o.url)].map(loadImage))
 return {url,parts}
}
