import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
const sentinel='AIza'+'X'.repeat(35)
process.env.GEMINI_API_KEY=sentinel
process.env.GOOGLE_CLIENT_ID='test.apps.googleusercontent.com'
process.env.GOOGLE_CLIENT_SECRET='test-secret'
process.env.CANVAS_PORT='4180'
const {session,credentials,finish,policy}=await import('./sessions.mjs')
const {server,generate}=await import('./server.mjs')
const id='a'.repeat(64),origin='http://127.0.0.1:4180'
const call=(action,data={},res)=>session(id,{action,...data},origin,res)
const log=[]
global.fetch=async (url,opts)=>{
 log.push({url,opts})
 if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:'temporary-token',expires_in:3600,refresh_token:'unused'})
 return Response.json({candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:'AAAA'}}]}}]})
}
async function request(path,data,site=origin){
 const req=Readable.from(data?[Buffer.from(JSON.stringify(data))]:[])
 Object.assign(req,{url:'/ai-canvas/'+path,method:data?'POST':'GET',headers:{host:'127.0.0.1:4180',origin:site,'content-type':'application/json','x-canvas-session':id}})
 const res={statusCode:200,setHeader(){},writeHead(n){this.statusCode=n},end(v){this.body=String(v)}}
 await server.listeners('request')[0](req,res)
 return res
}
async function login(){
 let cookie,status
 const res={setHeader(k,v){cookie=v.split(';')[0]},writeHead(n){status=n},end(){}}
 const {url}=await call('start',{project:'canvas-test',policy},res)
 const params=new URL(url).searchParams
 assert.equal(params.get('code_challenge_method'),'S256')
 assert.equal(params.get('access_type'),'online')
 const cb=new URL(params.get('redirect_uri')+'?state='+params.get('state')+'&code=test')
 await finish(cb,{headers:{}},res)
 assert.equal(status,403)
 const req={headers:{cookie}}
 await finish(cb,req,res)
 assert.equal(status,303)
 await finish(cb,req,res)
 assert.equal(status,403)
}
test('sem consentimento, sem sessão e sem rotas antigas, nenhuma saída',async()=>{
 for(const path of ['generate','session'])assert.equal((await request(path,{action:'manual',key:sentinel})).statusCode,404)
 assert.equal((await request('oauth/session',{action:'manual',key:sentinel})).statusCode,400)
 assert.equal((await request('oauth/session',{action:'start',project:'canvas-test'})).statusCode,400)
 assert.equal((await request('oauth/generate',{action:'new'})).statusCode,400)
 assert.equal((await request('oauth/session',{action:'start',policy,project:'canvas-test'},'https://example.org')).statusCode,403)
 assert.equal(JSON.parse((await request('config')).body).ready,false)
 assert.equal(log.length,0)
})
test('OAuth, isolamento da sessão, filtragem e destino do tráfego',async()=>{
 await login()
 const status=await call('status')
 assert.equal(status.connected,true)
 assert(!JSON.stringify(status).includes('temporary-token'))
 assert(!credentials(id,'http://localhost:4180'))
 assert(!credentials('b'.repeat(64),origin))
 for(const data of [{prompt:sentinel},{prompt:'AQ.'+'a'.repeat(50)},{key:sentinel},{ratio:sentinel},{prompt:'api_key = segredo'}]){
  assert.equal((await request('oauth/generate',{action:'new',...data})).statusCode,400)
 }
 assert.equal(log.length,1)
 const image=await request('oauth/generate',{action:'new',prompt:'paisagem'})
 assert.equal(image.statusCode,200)
 assert(!image.body.includes('temporary-token'))
 assert.deepEqual(log.map(x=>new URL(x.url).hostname),['oauth2.googleapis.com','generativelanguage.googleapis.com'])
 for(const {url,opts} of log){
  assert.equal(opts.redirect,'error')
  assert(![url,JSON.stringify(opts.headers),String(opts.body)].join('').includes(sentinel))
  assert(!('x-goog-api-key' in (opts.headers||{})))
 }
 assert.equal(log[1].opts.headers.Authorization,'Bearer temporary-token')
 assert.equal(log[1].opts.headers['x-goog-user-project'],'canvas-test')
 await call('end')
 assert(!credentials(id,origin))
 await assert.rejects(generate({action:'new'}),/OAuth/)
})
test('sessão expira em 30 minutos sem renovação',async t=>{
 await login()
 const future=Date.now()+1800001
 t.mock.method(Date,'now',()=>future)
 assert(!credentials(id,origin))
 assert.equal((await call('status')).connected,false)
})
