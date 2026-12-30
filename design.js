$('pick').onclick=()=>$('files').click()
$('imagine').onclick=()=>{
 $('mode').value='new';updateMode()
 if(!config.ready)$('account').click()
 else $('promptText').focus()
}
$('ref').onchange=()=>{$('refName').textContent=$('ref').files[0]?.name||'＋ Adicionar referência'}
view.ondragover=e=>{e.preventDefault();view.classList.add('drop')}
view.ondragleave=()=>view.classList.remove('drop')
view.ondrop=async e=>{
 e.preventDefault();view.classList.remove('drop')
 try{for(const f of e.dataTransfer.files)if(/^image\/(png|jpeg|webp)$/.test(f.type))await add(await readImage(f),f.name)}catch(err){fail(err)}
}
const icons={
 move:'M5 3l15 10-7 1-4 7z',pan:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 cut:'M6 2v16h16M2 6h16v16',wand:'M3 18L15 6l3 3L6 21zM12 9l3 3M5 3v5M2.5 5.5h5M19 14v6M16 17h6',
 fit:'M3 9V4h6M15 4h6v5M3 15v5h6M15 20h6v-5',
 undo:'M9 5l-6 6 6 6M4 11h10q7 0 7 8',redo:'M15 5l6 6-6 6M20 11H10q-7 0-7 8',
 exportBtn:'M12 16V3M7 8l5-5 5 5M4 15v6h16v-6',importBtn:'M12 4v16M4 12h16'
}
for(const [id,path] of Object.entries(icons)){
 const b=$(id)
 const text=({move:'Mover',pan:'Navegar',cut:'Recortar',wand:'Por cor',fit:'Ajustar',exportBtn:'Exportar',importBtn:'Importar imagem'})[id]||''
 b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'+text
}
$('modal').addEventListener('close',()=>{$('content').className=''})
new ResizeObserver(()=>fit()).observe(view)
