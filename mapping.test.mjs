import test from 'node:test'
import assert from 'node:assert/strict'
import {parseMapping} from './mapping.mjs'
import {generate} from './server.mjs'

const obj={label:'Vaso {1} "azul"',polygon:[[100,100],[100,300],[350,250],[350,150]]}
const item=JSON.stringify(obj)
const result=(text,finishReason='STOP')=>({candidates:[{finishReason,content:{parts:[{text:'ignored',thought:true},{text:text.slice(0,12)},{text:text.slice(12)}]}}]})
test('preserva o primeiro objeto se o segundo vier truncado',async t=>{
 const reply=result('['+item+',{"label":"Mesa","polygon":[[100,','MAX_TOKENS')
 let calls=0
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls++
  const request=JSON.parse(options.body)
  assert.equal(request.generationConfig.responseSchema.type,'ARRAY')
  assert.ok(request.generationConfig.responseSchema.items.properties.polygon)
  return Response.json(reply)
 })
 const data=await generate({action:'segment',image:'data:image/png;base64,AAAA'},{token:'test',project:'canvas-test'})
 assert.deepEqual(data,{objects:[obj],partial:true})
 assert.equal(calls,1)
})
test('interpreta listas, objetos envelopados e blocos Markdown',()=>{
 for(const text of ['['+item+']','{"objects":['+item+']}','```json\n['+item+']\n```'])
 assert.deepEqual(parseMapping(result(text)),{objects:[obj],partial:false})
})
test('descarta apenas contornos inválidos',()=>{
 const invalid={polygon:[[0,0],[5,5],[8,8]]}
 assert.deepEqual(parseMapping(result(JSON.stringify([invalid,obj]))),{objects:[obj],partial:true})
})
test('distingue bloqueio, ausência de objetos e limite de saída',()=>{
 assert.throws(()=>parseMapping(result('','SAFETY')),/SAFETY/)
 assert.throws(()=>parseMapping(result('[]')),/Nenhum objeto/)
 assert.throws(()=>parseMapping(result('[{"polygon":[','MAX_TOKENS')),/interrompida/)
})
