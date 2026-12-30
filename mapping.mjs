export const mappingPrompt = [
 'Trace the visible silhouettes of separately movable objects, nearest first, up to 24 instances.',
 'Include people, furniture, lights, plants, vehicles and decorations. Exclude walls, floor, background and shadows.',
 'Give each a short Portuguese label and polygon. Use 6 to 40 vertices following the contour clockwise, not a rectangle.',
 'Every vertex is [y,x] in full-image coordinates normalized from 0 to 1000. Do not repeat the first point.',
 'Return an empty list if nothing matches. Never output bitmap data.'
].join(' ')

export const mappingConfig = {
 responseMimeType:'application/json',
 maxOutputTokens:16384,
 responseSchema:{
  type:'ARRAY',items:{type:'OBJECT',required:['label','polygon'],properties:{
   label:{type:'STRING'},
   polygon:{type:'ARRAY',items:{type:'ARRAY',minItems:2,maxItems:2,items:{type:'INTEGER'}}}
  }}
 }
}

// Read complete object records even when the final array or its last item is truncated.
function records(text){
 const stack=[],result=[]
 let quoted=false,escaped=false
 for(let i=0;i<text.length&&result.length<24;i++){
  const c=text[i]
  if(escaped){escaped=false;continue}
  if(quoted&&c==='\\'){escaped=true;continue}
  if(c==='"'){quoted=!quoted;continue}
  if(quoted)continue
  if(c==='{')stack.push(i)
  if(c==='}'&&stack.length){
   const start=stack.pop()
   if(stack.length>32)continue
   try{
    const item=JSON.parse(text.slice(start,i+1))
    if(item.polygon||item.box_2d)result.push(item)
   }catch{ /* Ignore malformed records, keep other instances. */ }
  }
 }
 return result
}

function valid(obj){
 const points=obj?.polygon
 if(!Array.isArray(points))return Array.isArray(obj?.box_2d)&&!!obj.mask
 if(points.length<3||points.length>256)return false
 if(!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1000)))return false
 let area=0
 for(let i=0;i<points.length;i++){
  const [y,x]=points[i],[ny,nx]=points[(i+1)%points.length]
  area+=x*ny-y*nx
 }
 return Math.abs(area)>0
}

export function parseMapping(payload){
 const candidate=payload.candidates?.[0]
 const reason=candidate?.finishReason
 if(payload.promptFeedback?.blockReason||reason&&!['STOP','MAX_TOKENS'].includes(reason))
  throw Error('O Google interrompeu a análise ('+(reason||payload.promptFeedback.blockReason)+').')
 const text=(candidate?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('').trim()
 if(!text)throw Error('O modelo não enviou conteúdo para o mapeamento. Verifique o modelo de análise.')
 let items,partial=reason==='MAX_TOKENS'
 try{
  const value=JSON.parse(text.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''))
  items=Array.isArray(value)?value:value.objects??value.boxes??[value]
 }catch{
  items=records(text)
  partial=true
 }
 if(!Array.isArray(items))throw Error('Formato de análise não reconhecido.')
 const objects=items.filter(valid).slice(0,24)
 if(!objects.length){
  if(partial)throw Error('A análise foi interrompida antes do primeiro contorno completo. Indique um objeto em Separar objetos.')
  if(items.length)throw Error('O modelo retornou contornos inválidos. Use Recortar ou Por cor para separar manualmente.')
  throw Error('Nenhum objeto detectado. Indique o objeto desejado em Separar objetos.')
 }
 return {objects,partial:partial||objects.length<items.length}
}
