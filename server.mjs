import {mappingPrompt,mappingConfig,parseMapping} from './mapping.mjs'
import {oauth,session,credentials,policy,finish} from './sessions.mjs'
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const {IMAGE_MODEL='gemini-2.5-flash-image', MASK_MODEL='gemini-3.5-flash-lite'}=process.env
const port=process.env.CANVAS_PORT==='4180'?4180:5678
const config={mapping:'polygon-v1',oauth,sessions:true,policy,ready:false,image:IMAGE_MODEL,mask:MASK_MODEL,provider:'Gemini'}
function inline(url){
 const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(url)
 if(!m) throw Error('Imagem inválida')
 return {inlineData:{mimeType:'image/'+m[1],data:m[2]}}
}
export async function generate(dataRequest,auth){
 const {action,prompt='',image,reference,ratio}=dataRequest
 if(!auth?.token||!auth.project)throw Error('Sessão OAuth obrigatória.')
 if(Object.keys(dataRequest).some(k=>!['action','prompt','image','reference','ratio'].includes(k))||
 !['new','edit','segment'].includes(action)||typeof prompt!=='string'||
 (ratio!==undefined&&!['1:1','3:4','4:3','16:9','9:16','3:2','2:3'].includes(ratio))||
 (action==='new'&&image)||(action!=='new'&&!image)||(action==='segment'&&reference))
 throw Error('Parâmetros de geração inválidos.')
 if(/AIza[\w-]{25,}|AQ\.[\w.-]{20,}|ya29\.[\w.-]{15,}|GOCSPX-|(?:api[_-]?key|authorization|access_token)[:=]/i.test(prompt.normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,'')))
 throw Error('Possível credencial no texto. Remova-a antes de continuar.')

 const segment=action==='segment'
 const parts=[image&&inline(image),reference&&inline(reference),{text:segment?
 mappingPrompt+' '+(prompt||''):
 (image?'Edit the first image only. Keep object isolated, preserve framing and transparent areas. ':'')+prompt}].filter(Boolean)
 const generationConfig=segment?mappingConfig:
 {responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:ratio||'1:1'}}
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(segment?MASK_MODEL:IMAGE_MODEL)+':generateContent',{
 method:'POST',redirect:'error',headers:{Authorization:'Bearer '+auth.token,'x-goog-user-project':auth.project,'Content-Type':'application/json'},
 body:JSON.stringify({contents:[{parts}],generationConfig}),signal:AbortSignal.timeout(150000)}).catch(()=>{throw Error('Falha de conexão com o Google.')})
 if(!response.ok)throw Error('Gemini HTTP '+response.status+' — confira modelo, permissões do projeto e cota.')
 const payload=await response.json().catch(()=>{throw Error('Resposta inválida do Google.')})
 if(segment)return parseMapping(payload)
 const out=payload.candidates?.[0]?.content?.parts||[]
 const data=out.find(p=>p.inlineData)?.inlineData
 if(!data)throw Error('Modelo não retornou imagem.')
 return {url:'data:'+data.mimeType+';base64,'+data.data}
}
const types={'index.html':'text/html','studio.css':'text/css','app.js':'text/javascript','account.js':'text/javascript','design.js':'text/javascript','storage.js':'text/javascript','pixels.js':'text/javascript'}
export const server=http.createServer(async(req,res)=>{
 const json=value=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
 try{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
 const host=req.headers.host
 if(!['localhost:'+port,'127.0.0.1:'+port].includes(host)){res.writeHead(403);return res.end()}
 const origin='http://'+host,url=new URL(req.url,origin)
 if(url.origin!==origin){res.writeHead(403);return res.end()}
 if(url.pathname==='/ai-canvas/google/callback')return await finish(url,req,res)
 if(url.pathname==='/ai-canvas/google/done'){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.end('<html lang="pt-BR"><title>AI Canvas</title><body style="background:#11141b;color:white;font:18px system-ui;padding:10%">Volte ao AI Canvas para conferir a autorização. Você já pode fechar esta aba.</body></html>')
 }
 const path=url.pathname.replace(/^\/ai-canvas\//,'/').slice(1)||'index.html'
 if(path==='config')return json(config)
 if(['oauth/generate','oauth/session'].includes(path)&&req.method==='POST'){
 if(req.headers.origin!==origin||req.headers['content-type']!=='application/json'){res.writeHead(403);return res.end()}
 const chunks=[]
 let bytes=0
 for await(const chunk of req){bytes+=chunk.length;if(bytes>(path==='oauth/session'?2048:32000000))throw Error('Arquivo muito grande');chunks.push(chunk)}
 let data
 try{data=JSON.parse(Buffer.concat(chunks).toString())}catch{throw Error('Dados inválidos.')}
 const id=req.headers['x-canvas-session']
 if(path==='oauth/session')return json(await session(id,data,origin,res))
 const active=credentials(id,origin)
 if(!active)throw Error('Conecte o Gemini novamente.')
 return json(await generate(data,active))
 }
 if(req.method!=='GET'||!Object.hasOwn(types,path)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[path]+'; charset=utf-8')
 res.end(await readFile(new URL(path,import.meta.url)))
 }catch(e){res.statusCode=400;json({error:e.message})}
})
if(process.argv[1]===fileURLToPath(import.meta.url))server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/ai-canvas/'))
