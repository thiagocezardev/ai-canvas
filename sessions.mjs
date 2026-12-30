import {randomBytes,createHash} from 'node:crypto'
const {GOOGLE_CLIENT_ID:client_id,GOOGLE_CLIENT_SECRET:client_secret}=process.env
export const oauth=!!(client_id&&client_secret)
const sessions=new Map()
const random=()=>randomBytes(32).toString('base64url')
const minute=60000
export const policy='oauth-only-v1'
const callback='/ai-canvas/google/callback'
function get(id){
 const s=sessions.get(id)
 if(s&&s.until>Date.now())return s
 sessions.delete(id)
}
setInterval(()=>{for(const id of sessions.keys())get(id)},10000).unref()
function problem(message){throw new Error(message)}
function put(id,fields,minutes){
 if(sessions.size>=100&&!sessions.has(id))problem('Limite de sessões locais atingido.')
 const s={...fields,until:Date.now()+minutes*minute}
 sessions.set(id,s)
 return s
}
export function credentials(id,origin){
 const s=get(id)
 if(s?.origin===origin&&s?.token)return {token:s.token,project:s.project}
}
async function google(url,options){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(20000),redirect:'error'}).catch(()=>problem('Não foi possível conectar ao Google.'))
 if(!r.ok)problem('Google HTTP '+r.status+'. Verifique credenciais, permissões, projeto e API habilitada.')
 return r.json().catch(()=>problem('Resposta inválida do Google.'))
}

export async function session(id,data,origin,res){
 if(!/^[a-f0-9]{64}$/.test(id||''))problem('Sessão inválida.')
 const s=get(id)
 if(s&&s.origin!==origin)problem('Origem inválida.')
 if(data.action==='end'){sessions.delete(id);return {}}
 if(data.action==='status')return {connected:!!s?.token,until:s?.until,pending:!!s?.state,error:s?.error}
 if(data.action!=='start'||data.policy!==policy||Object.keys(data).some(k=>!['action','project','policy'].includes(k)))
  problem('Este servidor aceita somente autorização OAuth com ciência do termo.')
 if(!oauth)problem('OAuth não configurado.')
 if(typeof data.project!=='string'||!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(data.project))problem('Informe o ID do projeto Google Cloud.')
 const state=random(),verifier=random(),binding=random(),redirect_uri=origin+callback
 put(id,{origin,state,verifier,binding,redirect_uri,project:data.project},5)
 res.setHeader('Set-Cookie','gc_'+state+'='+binding+'; HttpOnly; SameSite=Lax; Max-Age=300; Path='+callback)
 const params=new URLSearchParams({client_id,redirect_uri,state,response_type:'code',access_type:'online',prompt:'select_account consent',
 scope:'https://www.googleapis.com/auth/cloud-platform',code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')})
 return {url:'https://accounts.google.com/o/oauth2/v2/auth?'+params}
 }
export async function finish(url,req,res){
 const state=url.searchParams.get('state'),code=url.searchParams.get('code')
 const [id,s]=[...sessions].find(([,v])=>v.state&&v.state===state)||[]
 if(!s||get(id)!==s||s.used||s.redirect_uri!==url.origin+callback||!req.headers.cookie?.split(/; */).includes('gc_'+state+'='+s.binding)){
 res.writeHead(403);return res.end('Autorização inválida ou expirada.')
 }
 s.used=true
 res.setHeader('Set-Cookie','gc_'+state+'=; Max-Age=0; Path='+callback+'; HttpOnly; SameSite=Lax')
 try{
 if(!code)problem('Autorização cancelada.')
 const {access_token,expires_in}=await google('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,code,code_verifier:s.verifier,redirect_uri:s.redirect_uri,grant_type:'authorization_code'})})
 const seconds=Math.min(1800,Number(expires_in)-10)
 if(typeof access_token!=='string'||!access_token||!(seconds>0))problem('Autorização inválida.')
 if(get(id)===s)put(id,{origin:s.origin,token:access_token,project:s.project},seconds/60)
 }catch{if(get(id)===s)put(id,{origin:s.origin,error:'Autorização cancelada ou indisponível.'},1)}
 res.writeHead(303,{Location:'/ai-canvas/google/done'});res.end()
}
