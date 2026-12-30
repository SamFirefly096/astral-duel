'use strict';
// Browser entry. The standalone build embeds the same JSON used by the site.
;(async()=>{
 const root=document.getElementById('app')
 const embedded=document.getElementById('bundled-cards')
 function load(list){
  Forge.install(list)
  RailInit()
  DuelUI()
 }
 function failed(e){
  root.className='fallback'
  root.innerHTML='<h2>命途对决</h2><p></p><label class="plain">选择本地 cards.json<input type="file" accept=".json" hidden></label><a href="命途对决.html">打开单文件版</a>'
  root.querySelector('p').textContent=e
  root.querySelector('input').onchange=async ev=>{
   try{load(JSON.parse(await ev.target.files[0].text()))}catch(err){failed(err.message)}
  }
 }
 try{
  if(embedded)return load(JSON.parse(embedded.textContent))
  if(location.protocol==='file:')return failed('直接打开源码时，请选择同一目录的数据库，或使用单文件版。')
  const res=await fetch('./cards.json',{cache:'no-store'})
  if(!res.ok)throw Error('HTTP '+res.status)
  load(await res.json())
 }catch(e){failed('牌库载入失败 · '+e.message)}
})()
