const policyVersion='oauth-only-v1'
let sid='',expires=0,serverConfig={},poll
const accountHeaders=()=>expires>Date.now()?{'X-Canvas-Session':sid}:{}
function looksSensitive(text=''){
 return /AIza[\w-]{25,}|AQ\.[\w.-]{20,}|ya29\.[\w.-]{15,}|GOCSPX-|(?:api[_-]?key|authorization|access_token)[:=]/i.test(text.normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,''))
}
$('promptText').addEventListener('input',e=>{
 if(looksSensitive(e.target.value)){
  e.target.value=''
  progress('Possível credencial removida. O editor não usa sua chave de API.')
 }
})
function showTerms(){
 $('terms').showModal()
 $('terms').scrollTop=0
}
$('privacy').onclick=showTerms
async function sessionCall(action,fields={},keepalive=false){
 const r=await fetch('oauth/session',{method:'POST',keepalive,credentials:'same-origin',redirect:'error',cache:'no-store',
 headers:{'Content-Type':'application/json','X-Canvas-Session':sid},body:JSON.stringify({action,...fields})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Reinicie o servidor atualizado.')
 const result=await r.json()
 if(!r.ok||result.error)throw Error(result.error||'Confira a conexão com o servidor.')
 return result
}
function refreshAccount(){
 config={...serverConfig,ready:expires>Date.now()}
 $('account').textContent=config.ready?'● Google · '+Math.ceil((expires-Date.now())/60000)+' min':'Conectar Gemini'
 $('account').classList.toggle('online',config.ready)
 updateMode()
}
function disconnect(){
 clearTimeout(poll)
 if(sid)sessionCall('end',{},true).catch(()=>notify('Encerramento não confirmado. A sessão expirará automaticamente.'))
 sid='';expires=0;job?.abort();refreshAccount()
}
window.addEventListener('pagehide',disconnect)
setInterval(()=>{
 if(!expires)return
 if(expires<=Date.now()){disconnect();notify('Sessão Google encerrada.')}
 else refreshAccount()
},5000)
$('account').onclick=()=>{
 const c=dialog('Conexão Gemini'),modal=$('modal')
 c.className='connection'
 function line(text,tag='p'){
  const node=document.createElement(tag);node.textContent=text;c.append(node);return node
 }
 line('Sua chave de API fica fora do editor','h2')
 line('O AI Canvas usa autorização temporária do Google. Nunca cole uma chave aqui.')
 button(c,'Ler o termo de privacidade',showTerms)
 if(expires){
  line('Sessão até '+new Date(expires).toLocaleTimeString()+'. A desconexão não cancela operações já enviadas.')
  button(c,'Desconectar agora',()=>{disconnect();modal.close()},true)
  return
 }
 if(!serverConfig.oauth||serverConfig.policy!==policyVersion){
  line(serverConfig.policy===policyVersion?'Para usar IA, configure o cliente OAuth do servidor local. Veja o README do projeto.':'Abra a versão atualizada pelo servidor local. O modo de edição local continua disponível.')
  button(c,'Continuar sem IA',()=>modal.close(),true)
  return
 }
 line('O escopo cloud-platform dá acesso amplo conforme as permissões da sua conta. O editor o usa para chamar o Gemini. Textos e imagens da operação vão ao Google e podem gerar custos.')
 const project=line('','input')
 project.placeholder='ID do projeto Cloud (ex. meu-projeto-123)'
 project.autocomplete='off';project.maxLength=30;project.spellcheck=false;project.setAttribute('aria-label','ID do projeto Google Cloud')
 const consent=line('Li o termo e autorizo o uso do Gemini nesta sessão de até 30 minutos.','label')
 const check=document.createElement('input');check.type='checkbox';consent.prepend(check)
 const msg=line('','output');msg.setAttribute('role','status')
 const id=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
 sid=id
 modal.addEventListener('close',()=>{if(!expires&&sid===id)disconnect()},{once:true})
 function error(e){
  if(sid!==id)return
  msg.textContent=e.message
  start.disabled=!check.checked;check.disabled=false;project.disabled=false
 }
 async function status(){
  if(id!==sid||!modal.open)return
  try{
   const result=await sessionCall('status')
   if(id!==sid||!modal.open)return
   if(result.pending){poll=setTimeout(status,1600);return}
   if(!result.connected)throw Error('Autorização expirada. Tente novamente.')
   expires=result.until;refreshAccount();modal.close();notify('Gemini conectado via Google')
  }catch(e){error(e)}
 }
 const start=button(c,'Continuar com Google ↗',async()=>{
  if(!check.checked)return
  if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project.value.trim()))return error(Error('Informe o ID do projeto, sem chave de API.'))
  const tab=window.open('about:blank','_blank')
  if(!tab)return error(Error('Permita a abertura da janela do Google.'))
  tab.opener=null;start.disabled=true;check.disabled=true;project.disabled=true
  try{
   const {url}=await sessionCall('start',{project:project.value.trim(),policy:policyVersion})
   if(id!==sid){tab.close();return}
   if(new URL(url).origin!=='https://accounts.google.com')throw Error('Destino não permitido.')
   tab.location.replace(url);msg.textContent='Autorize no Google e volte a esta aba.';status()
  }catch(e){tab.close();error(e)}
 },true)
 start.disabled=true;check.onchange=()=>start.disabled=!check.checked
 button(c,'Continuar sem IA',()=>modal.close())
}
if(location.protocol!=='file:'&&['127.0.0.1','localhost'].includes(location.hostname)){
 fetch('config',{cache:'no-store',redirect:'error'}).then(r=>r.json()).then(data=>{
  if(data.policy===policyVersion)serverConfig=data
  refreshAccount()
 }).catch(()=>refreshAccount())
}
