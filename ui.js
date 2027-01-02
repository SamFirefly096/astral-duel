'use strict';
globalThis.DuelUI = function DuelUI(){
const $=s=>document.querySelector(s), app=$('#app'),modal=$('#modal'),fx=$('#fx')
const {cards:C,decks:defaults,powers,keywords,toughness}=DB
const legacyKeywords=DB.legacyKeywords||{},keywordTitles=DB.keywordTitles||{}
const {Duel,mode,pool,kw,validate,fillDeck,classCount,sortDeck,count,maxCopies,pick}=Rail
const SERVER_API=window.__ASTRAL_DUEL_API__||'',SERVER_REV=window.__ASTRAL_DUEL_REV__||''
const AI_API=window.__ASTRAL_DUEL_AI__||SERVER_API||'https://123.56.96.19:8080/astral-duel/api'
const GH=(()=>{
 if(SERVER_API)return null
 const configured=window.__ASTRAL_DUEL_GH__
 if(configured&&/^[A-Za-z0-9_.-]+$/.test(configured.owner||'')&&/^[A-Za-z0-9_.-]+$/.test(configured.repo||'')&&/^[A-Za-z0-9_./-]+$/.test(configured.branch||'main'))return {owner:configured.owner,repo:configured.repo,branch:configured.branch||'main'}
 const host=/^([^.]+)\.github\.io$/i.exec(location.hostname)
 const repo=/^\/([^/]+)\//.exec(location.pathname)
 return host&&repo?{owner:host[1],repo:repo[1],branch:'main'}:null
})()
const GH_MODE=!!GH,SUBMIT_MODE=SERVER_API?'server':GH_MODE?'github':'',TOKEN_KEY=GH_MODE?'astral.gh-token':'astral.token'
const GH_API=GH?'https://api.github.com/repos/'+GH.owner+'/'+GH.repo:'',GH_HEADERS={accept:'application/vnd.github+json','x-github-api-version':'2022-11-28'}
const rawSrc=SERVER_API?'./cards.json':Forge.rawURL
const types={随从:'随从',法术:'法术',祝福:'祝福',衍生物:'衍生物'}
const heroes=[115,324,113,475],paths=Object.keys(powers)
const faces={毁灭:115,巡猎:112,智识:113,同谐:118,存护:111,丰饶:289,虚无:294,欢愉:356,记忆:477}
const aeon=path=>{
 const i=['毁灭','巡猎','智识','同谐','存护','丰饶','虚无','欢愉','记忆','繁育'].indexOf(path)
 return '<span class="art aeon" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*100/3+'%"></span>'
}
const portrait=d=>d.hero||d.cards?.find(id=>C[id]?.key?.startsWith('hsr-c-')&&Forge.inPath(C[id],d.path))||heroes[d.art]||faces[d.path]
const icons={
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6"/>',
 gear:'<path d="m10 2-.7 2.4-2 1.1L5 5 2.7 9l1.8 1.9v2.2L2.7 15 5 19l2.3-.6 2 1.2L10 22h4l.7-2.4 2-1.2 2.3.6 2.3-4-1.8-1.9v-2.2L21.3 9 19 5l-2.3.5-2-1.1L14 2z"/><circle cx="12" cy="12" r="3.4"/>',
 help:'<circle cx="12" cy="12" r="9.6"/><path d="M9 9a3 3 0 1 1 4.6 2.45Q12 12.5 12 14m0 3v.25"/>',
 back:'<path d="M21 12H3m8-8-8 8 8 8"/>',next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',
 close:'<path d="m5 5 14 14m0-14L5 19"/>', check:'<path stroke-width="2.7" d="m4 12 5 5L20 6"/>',
 add:'<path d="M4 12h16M12 4v16"/>',
 book:'<path d="M2 4q6-1 10 2 4-3 10-2v15q-6-1-10 2-4-3-10-2zM12 6v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
 cards:'<path d="M6 18 2 6l6-2m1 13V3h9m-4 3 8 2-4 14-9-2z"/><path fill="currentColor" stroke="none" d="m16.5 10 .1 3.2 2 1.4-2.6.3-1.4 2.4V15l-2.2-1.6 2.7-.5z"/>',
 history:'<path d="M3 9a9.2 9.2 0 1 1 .6 7M2 4v6h6m4-3v6l3 2"/>',
 trophy:'<path d="M6 3h12v6q0 7-6 7T6 9zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 16v5m-5 0h10"/>',
 swords:'<path d="m4 21 4-4m-3-3 5 5M3 3l4 1 11 11-3 3L4 7zM20 21l-4-4m3-3-5 5M14 8l3-4 4-1-1 4-4 4m-5 3-3 3-2-2 3-3"/>',
 shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3l-3 3m3-3-3-3M3 18h3c2 0 3-2 4-3m4-6q2-3 4-3h3l-3 3m3-3-3-3"/>',
 star:'<path fill="currentColor" stroke="none" d="m12 0 2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z"/>',
 destroy:'<path fill="currentColor" stroke="none" d="M1 5l6 3-2-5 7 6 7-6-2 5 6-3-5 8-3 1 5 7-7-4-1 6-1-6-7 4 5-7-3-1zM8 0l4 3 4-3-4 7z"/><path stroke="#332433" d="m8 10 4 4 4-4"/>',
 scholar:'<path d="M20 14a8 8 0 1 0-13 4l4 1 4-3-3-3-2 1"/><path d="M3 6l4-3 6 3-8 4 5 2M13 9h8l-5 3 4 5-6 5h-4"/>',
 hunt:'<path d="M3 5q16 0 16 16L3 5ZM3 21 21 3m-6 0h6v6M4 16l4 4"/>',
 harmony:'<path d="M9 17V6l11-3v11M9 10l11-3"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="14.5" rx="3" ry="2.5"/>',
 ward:'<path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM12 6v11m-5-6 5-3 5 3"/>',
 void:'<ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-36 12 12)"/><path d="M5 10A7 7 0 0 1 16 6M8 18a7 7 0 0 0 11-8"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
 bloom:'<path d="M12 21C6 13 8 7 12 2c4 5 6 11 0 19ZM12 21C6 21 2 16 2 9c7 2 9 7 10 12Zm0 0c6 0 10-5 10-12-7 2-9 7-10 12Z"/>',
 memory:'<path d="M12 1v22M3 7l18 10M3 17 21 7M8 4l4 4 4-4M8 20l4-4 4 4M4 11l4 1-4 1m16-2-4 1 4 1"/>',
 joy:'<path d="M3 4q9 5 18 0v7q-1 8-9 11-8-3-9-11zM6 10l3 1m6 0 3-1M8 15q4 5 8 0"/>',
 swarm:'<path d="M8 8 4 4m12 4 4-4M8 9q4-9 8 0l2 7-6 6-6-6zM12 9v11M6 12 2 9m16 3 4-3M5 16l-3 2m17-2 3 2"/>',
 enigma:'<path d="M1 12Q12-3 23 12 12 27 1 12Z"/><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2"/>',
 beauty:'<path d="M12 22 3 9l4-6h10l4 6zM3 9h18M12 3 8 9l4 13 4-13z"/>',
 balance:'<path d="M12 2v19M7 21h10M3 6h18M5 6l-4 9q4 4 8 0zm14 0-4 9q4 4 8 0z"/>',
 endless:'<path d="M12 12C1-6-3 30 12 12S23 30 12 12m-4-7 4-3 4 3M8 19l4 3 4-3"/>',
 finality:'<path d="M4 2h16M4 22h16M6 2v4l12 12v4M18 2v4L6 18v4M9 19h6"/>',
 trail:'<path d="M8 2 4 22M16 2l4 20M5 7h14M4 13h16M2 20h20"/>',
 hunger:'<path d="M2 4l5 6 5-7 5 7 5-6-3 12-7 6-7-6zM8 14l4 3 4-3"/>',
 order:'<path d="M2 21h20M4 18h16M6 10v7m6-7v7m6-7v7M2 7l10-5 10 5z"/>',
 edit:'<path d="m4 15 13-13 5 5L9 20l-6 1zM14 5l5 5M4 15l5 5"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 fullscreen:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
 deck:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>'
}
const ic=k=>'<svg viewBox="0 0 24 24" class="ic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
const symbols={毁灭:'destroy',智识:'scholar',巡猎:'hunt',同谐:'harmony',存护:'ward',虚无:'void',丰饶:'bloom',记忆:'memory',欢愉:'joy',繁育:'swarm',神秘:'enigma',纯美:'beauty',均衡:'balance',不朽:'endless',终末:'finality',开拓:'trail',贪饕:'hunger',秩序:'order'}
const sym=p=>ic(symbols[p]||'star')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,cls='',attrs='')=>'<button data-a="'+a+'" class="'+cls+'" '+attrs+'>'+t+'</button>'
const icon=(a,k,title)=>btn(a,ic(k),'icon','aria-label="'+title+'" title="'+title+'"')
const gold=(a,t,disabled=false)=>btn(a,t,'gold',disabled?'disabled':'')
const head=t=>'<h2 class="orn">'+ic('star')+t+ic('star')+'</h2>'
const pathLabel=d=>d.path+' · '+d.name
const portraitSources=new Map(DB.source.filter(c=>Portraits.byId.has(c.id)).map(c=>[c.key,c.id]))
function tileArt(name,cols,rows,col,row,cls){
 // Slight overscan keeps the next cell out of rounded portraits at fractional sizes.
 const step=102
 return '<span class="art '+cls+'" data-art="'+name+'-'+col+'-'+row+'"><i class="'+name+'" style="width:'+cols*step+'%;height:'+rows*step+'%;left:'+(-col*step-1)+'%;top:'+(-row*step-1)+'%"></i></span>'
}
function art(id,cls='',card=C[id]){
 const d=Portraits.byId.get(id)||Portraits.byId.get(portraitSources.get(card?.sourceKey))
 if(card?.key?.startsWith('hsr-s-'))cls+=' ultimate'
 if(d)return tileArt(d.name,d.cols,d.rows,d.col,d.row,cls)
 const slot=Portraits.motif(id)
 return tileArt(slot.name,slot.cols,slot.rows,slot.col,slot.row,cls)
}
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('astral.'+k))??f}catch{return f}}
const save=(k,v)=>{try{localStorage.setItem('astral.'+k,JSON.stringify(v))}catch{toast('浏览器已限制本地保存，当前页面仍可使用')}}
let custom=read('decks',[]),records=read('records',[])
const decks=()=>defaults.concat(custom).map(Rail.playableDeck)
const classicReady=p=>pool.filter(c=>Forge.inPath(c,p)&&c.type!=='衍生物').reduce((n,c)=>n+maxCopies(c.id),0)>=15
const priorIndex=read('selected',0)
let selected=Math.min(read('journey.selected',priorIndex>=4?priorIndex+defaults.length-4:priorIndex),decks().length-1),enemy=-1,settings=read('settings',{audio:true,fast:false,motion:true})
let screen='home',timer,g,opponent,off=[],intent=null,sorting=null,answer=null,finished=false
let edit=null,filters={},popupReturn=null,relatedStack=[]
const allTraits=()=>[...new Set(pool.flatMap(c=>Forge.traits(c.traits)))].sort((a,b)=>a.localeCompare(b,'zh',{numeric:true}))
let ac,toastTimer,aiBusy=false,aiAbort=null
function toast(s){
 clearTimeout(toastTimer);$('#toast').textContent=s;$('#toast').classList.add('show')
 toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),1850)
}
function sound(kind='tap'){
 if(!settings.audio)return
 try{
  ac??=new (window.AudioContext||window.webkitAudioContext)()
  if(ac.state==='suspended')ac.resume()
  const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime
  const [f,end,d,v]=({tap:[850,520,.07,.043],play:[270,820,.24,.07],attack:[160,31,.21,.14],turn:[633,970,.36,.06],finish:[445,1150,.6,.07]})[kind]
  o.type=kind==='attack'?'triangle':'sine'
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
  a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(a).connect(ac.destination);o.start();o.stop(t+d)
 }catch{}
}
function dialog(title,body,cls='',lock=false){
 clearTimeout(timer)
 modal.innerHTML='<div class="veil" '+(lock?'':'data-a="close"')+'><section class="window '+cls+'" role="dialog" aria-label="'+title+'" data-a="noop">'+(lock?'':icon('close','close','关闭'))+(title?head(title):'')+body+'</section></div>'
}
function close(){
 if(writing)return
 if(aiAbort){const abort=aiAbort;aiAbort=null;abort.abort()}
 relatedStack=[]
 modal.innerHTML=''
 if(popupReturn){const fn=popupReturn;popupReturn=null;fn();return}
 if(screen==='duel')schedule()
}
const mark='<svg class="mark" viewBox="0 0 100 100" fill="none" stroke="currentColor"><circle cx="50" cy="50" r="34" stroke-width="2"/><circle cx="50" cy="50" r="29" stroke-width=".7"/><ellipse cx="50" cy="50" rx="49" ry="12" transform="rotate(-33 50 50)" stroke-width="2"/><path fill="currentColor" d="M50 0 58 41 87 50 58 57 50 100 42 57 13 50 42 41Z"/><path fill="#624f38" stroke="none" d="m50 21 5 23-5 6-5-6zm0 58-5-23 5-6 5 6z"/><path d="M23 23l54 54M17 74l66-48"/></svg>'
function deckBanner(d,i){
 return btn('deck:'+i,'<span class="banner-art">'+art(portrait(d))+'</span><i class="crest">'+sym(d.path)+'</i><span class="deck-title"><small>'+d.path+'</small><strong>'+esc(d.name)+'</strong></span><i class="tick">'+ic('check')+'</i>',
 'banner tint'+(defaults.findIndex(v=>v.path===d.path))+(selected===i?' chosen':''),'aria-pressed="'+(selected===i)+'"')
}
const challenge=()=>DB.encounters[-enemy-2]
function home(){
 clearTimeout(timer);g=null;screen='home';intent=null;popupReturn=null;modal.innerHTML='';fx.innerHTML=''
 const page=Math.floor(selected/4),ds=decks()
 app.className='home'
 app.innerHTML='<div class="sky"></div><div class="stars">'+Array.from({length:28},(_,i)=>'<i style="left:'+((i*173)%97)+'%;top:'+((i*71)%100)+'%;animation-delay:-'+((i*7)%31)/10+'s"></i>').join('')+'</div>'+
 '<div class="brand">'+mark+'<div><h1>命途对决</h1><small>踏上旅途 · 1.1</small></div></div>'+
 '<nav class="tools">'+icon('help','help','对战规则')+icon('sound',settings.audio?'sound':'mute','音效开关')+icon('settings','gear','设置')+'</nav>'+
 '<div class="launch"><div class="pick-head">'+(ds.length>4?icon('page:-1','prev','上一页'):'')+head('选择卡组　'+(page+1)+' / '+Math.ceil(ds.length/4))+(ds.length>4?icon('page:1','next','下一页'):'')+'</div>'+
 '<div class="banners">'+ds.slice(page*4,page*4+4).map((d,i)=>deckBanner(d,page*4+i)).join('')+(page&&page*4+4>ds.length?btn('manage',ic('add')+' 新建卡组','empty-deck'):'')+'</div>'+
 btn('enemy','<span>选择对手</span><b>'+ic(enemy===-1?'shuffle':'swords')+(enemy===-1?'随机 AI':enemy<0?'挑战 · '+challenge().name:esc(ds[enemy].name)+' · AI')+ic('next')+'</b>','enemy-select')+
 '<div class="start-wrap">'+gold('start',ic('swords')+'开始对战')+'</div></div>'+
 '<nav class="dock">'+[['trials','swords','谜题试炼'],['library','book','卡牌图鉴'],['manage','cards','我的卡组'],['records','trophy','对战记录']].map(([a,k,t])=>btn(a,ic(k)+t)).join('')+'</nav>'
}
function preferences(){
 dialog('游戏设置','<div class="settings">'+[['sound','对局音效',settings.audio],['fast','快速 AI 行动',settings.fast],['motion','动态特效',settings.motion]].map(([a,t,v])=>btn(a,t+'<i class="switch '+(v?'on':'')+'"></i>','setting')).join('')+
 (document.fullscreenEnabled?btn('fullscreen','全屏显示'+ic('fullscreen'),'setting'):'')+'</div><p class="muted">卡牌与规则 1.1.0　·　单人对战</p>'+(g?btn('quit','认输并返回大厅','plain danger'):''))
}
function history(){
 const wins=records.filter(r=>r.result===0).length
 dialog('对战记录','<p class="muted">最近 '+records.length+' 局　·　胜利 '+wins+' 局</p><div class="list">'+(records.map(r=>'<div class="item"><b class="'+(r.result?'':'yellow')+'">'+['胜利','战败','平局'][r.result]+'</b><span>'+esc(r.d)+'　vs　'+esc(r.e)+'</span><small>'+r.round+' 回合</small></div>').join('')||'<p>还没有记录，开启你的第一局吧。</p>')+'</div>')
}
const abilityNotes={双击:'随从每个己方回合可攻击两次。英雄每个己方回合可使用两次命途回响，每次仍消耗2点战技点。',立即行动:'随从获得冲锋并回复一次行动机会。英雄则重置本回合的命途回响。',复起:keywords.长生}
const keywordDefinition=k=>keywords[k]??abilityNotes[k]??legacyKeywords[k]??''
const keywordTitle=k=>keywordTitles[k]||k
function cardKeywords(d){
 const list=[],seen=new Set()
 const add=k=>{if(seen.has(k)||!keywordDefinition(k))return;seen.add(k);list.push(k)}
 for(const k of Forge.keywords(d.kw||''))add(k)
 if(d.extra)add('爆能强化')
 for(const k of [...Object.keys(abilityNotes),...Object.keys(keywords),'冰冻','燃烧','禁锢','侵蚀'])if((d.text||'').includes(k))add(k)
 return list
}
function toughnessRulesHTML(){
 if(!toughness||typeof toughness!=='object')return ''
 const body=(Array.isArray(toughness.sections)?toughness.sections:[]).map(section=>{
  if(!section)return ''
  if(Array.isArray(section.table))return '<table class="rules-table">'+section.table.map((row,i)=>'<tr>'+row.map(cell=>'<'+(i?'td':'th')+'>'+esc(cell)+'</'+(i?'td':'th')+'>').join('')+'</tr>').join('')+'</table>'
  return '<p>'+esc(section.text||'')+'</p>'
 }).join('')
 return (toughness.title?'<h3>'+esc(toughness.title)+'</h3>':'')+body
}
function help(){
 dialog('对战规则','<div class="article"><h3>赢得对决</h3><p>双方英雄各有 30 点生命和 3 点韧性。先将对方英雄生命降至 0 即可获胜。先手抓 3 张，后手抓 4 张并在换牌后获得「后手补给」。每回合抽 1 张，战技点上限增加 1 并回满，最多 10 点。空牌库继续抽牌会受到从 1 递增的疲劳伤害。</p><h3>出牌与攻击</h3><p>点手牌查看完整效果并打出，也可以直接将牌拖上场。点亮边随从，再点高亮目标攻击。普通随从登场时不能攻击，双方随从交战会同时对彼此造成伤害。点击英雄查看回响，点回响按钮发动。长按随从查看详情。</p><p>手牌上限 10 张，每方的随从与祝福共用 7 个位置，祝福占用场地；特殊场地效果不占场地，每方限一个，不可摧毁，可由己方新特殊场地效果替换。祝福可放多个。英雄左侧的被动技能不占位置，每方限一个，新被动替换旧被动。光锥归为法术。对同一随从施放的增益可以叠加，离场时移除。没有有效目标仍可打出随从，跳过需要目标的登场效果。</p>'+toughnessRulesHTML()+'<h3>旅途战术</h3><p>双击让随从每回合可攻击两次，英雄则能发动两次回响。立即行动对英雄重置回响。长生X在被消灭时触发谢幕并原位复起至X点生命。净化优先解除冻结、冰冻，再移除感电、灼烧、风化等状态。逆击破预留给5.0。</p><h3>卡组与命途</h3><p>经典模式需要 15 张职业牌与 15 张中立牌。自由模式保留单命途与 30 张限制，允许自选比例。同名最多 2 张，传说限 1 张。每条命途有3张祝福。不可构筑命途的祝福归中立，牌底显示其命途特性。</p><h3>裂界形态</h3><p>错误、完整形态都是衍生物，只通过效果获得。错位编码和完整复演会转化最左侧符合条件的手牌。转化后仍需从手牌打出，才会触发登场。</p><h3>关键词</h3>'+Object.entries(keywords).map(([k,v])=>'<p><b>'+esc(keywordTitle(k))+'</b>　'+esc(v)+'</p>').join('')+'</div>','wide')
}


// Persist only changed records. Keep the full file for imports and GitHub review.
const {clone,validateCard,render}=Forge
const original=clone(DB.source)
const baseOf=id=>original.find(c=>c.id===id)
const getVersions=()=>DB.source.filter(c=>JSON.stringify(c)!==JSON.stringify(baseOf(c.id)))
let draft,creationBase,stagedCards,writing=false
function applyCard(raw){
 const idx=DB.source.findIndex(c=>c.id===raw.id)
 if(idx<0&&raw.id<10001)throw Error('找不到原牌 '+raw.id)
 validateCard(raw,baseOf(raw.id))
 const value=clone(raw)
 value.kw=Forge.keywords(value.kw).join('；')
 if(value.traits!=null)value.traits=[...new Set(Forge.traits(value.traits))].join('；')
 if(!value.native&&!value.manualText)value.text=render(value).text
 const summoners=summonersOf(value.key,value.id)
 if(summoners.length&&(value.deleted||value.type!==DB.source[idx]?.type))throw Error('仍被「'+summoners[0].name+'」的召唤效果引用，请先修改那张牌的召唤效果')
 if(idx<0){
  DB.source.push(value)
  C[value.id]=render(value)
 }else{
  DB.source[idx]=value
  Object.assign(C[value.id],{deleted:false},render(value))
 }
 const card=C[value.id],at=pool.indexOf(card)
 if(value.deleted&&at>=0)pool.splice(at,1)
 if(!value.deleted&&at<0)pool.push(card)
 if(value.id<10001){const record=catalog.find(d=>d.id===value.id);if(record){record.traits=value.traits;record.path=value.path;record.kind=Forge.kind(value)}}
 DB.derivatives=DB.source.filter(c=>c.type==='衍生物'&&!c.deleted)
}
function persistPool(){
 try{localStorage.setItem('astral.edits.v1',JSON.stringify(getVersions()));return true}
 catch{return false}
}
function restoreDrafts(){
 try{
  const raw=read('edits.v1',[])
  let changes=raw.map(item=>{
   const c=Forge.migrateCard(item),base=baseOf(c.id)
   // Preserve a local description or custom behavior when a prototype goes live.
   if(base?.designText&&base.key===c.key&&!c.effects?.length){
    c.effects=clone(base.effects)
    c.designText=base.designText
    c.traits||=base.traits
   }
   return c
  }),migrated=JSON.stringify(changes)!==JSON.stringify(raw)
  if(!read('rarityLabels.v2',false)){
   const legacy={'精良':'稀有','稀有':'史诗'}
   changes=changes.map(c=>legacy[c.rarity]?{...c,rarity:legacy[c.rarity]}:c)
   migrated=migrated||changes.some((c,i)=>c.rarity!==raw[i]?.rarity)
   save('rarityLabels.v2',true)
  }
  const staged=clone(original)
  for(const item of changes){const idx=staged.findIndex(c=>c.id===item.id);if(idx<0)staged.push(item);else staged[idx]=item}
  Forge.validate(staged,original)
  changes.forEach(applyCard)
  if(migrated)persistPool()
 }catch{toast('本地卡牌与当前版本不兼容，已使用原牌库')}
}
function draftBadgeText(){
 const n=getVersions().length
 return '草稿箱'+(n?' '+n:'')
}
function refreshDraftBadge(){
 const el=$('#draftButton')
 if(el)el.textContent=draftBadgeText()
}
function draftSummary(card){
 const base=baseOf(card.id)
 if(!base)return '新卡'
 const tags=[]
 if(!!base.deleted!==!!card.deleted)tags.push(card.deleted?'删除':'恢复')
 if(base.type!==card.type)tags.push('类型 '+(types[base.type]||base.type)+'→'+(types[card.type]||card.type))
 if(base.cost!==card.cost)tags.push('费用 '+base.cost+'→'+card.cost)
 if(base.atk!==card.atk)tags.push('攻击 '+base.atk+'→'+card.atk)
 if(base.hp!==card.hp)tags.push('生命 '+base.hp+'→'+card.hp)
 if(base.extra!==card.extra)tags.push('爆能 '+base.extra+'→'+card.extra)
 if(base.rarity!==card.rarity)tags.push('稀有度 '+base.rarity+'→'+card.rarity)
 if((base.expansion||'')!==(card.expansion||''))tags.push('扩展 '+(base.expansion||'未分类')+'→'+(card.expansion||'未分类'))
 if((base.text||'')!==(card.text||''))tags.push('描述')
 if(!!base.manualText!==!!card.manualText)tags.push('描述锁定')
 if(base.type==='祝福'&&base.field!==card.field)tags.push('祝福类型 '+base.field+'→'+card.field)
 if(base.name!==card.name)tags.push('卡名')
 if(base.version!==card.version)tags.push('版本')
 if(base.path!==card.path)tags.push('命途')
 if(!card.native&&JSON.stringify(base.effects)!==JSON.stringify(card.effects))tags.push('效果')
 if(JSON.stringify(base.aeonSkills)!==JSON.stringify(card.aeonSkills))tags.push('星神技能')
 if(JSON.stringify(base.params)!==JSON.stringify(card.params))tags.push('参数')
 if(JSON.stringify(base.kw)!==JSON.stringify(card.kw))tags.push('关键词')
 if((base.traits||'')!==(card.traits||''))tags.push('特性')
 if(JSON.stringify(base.related||[])!==JSON.stringify(card.related||[]))tags.push('关联卡牌')
 if((base.target||'')!==(card.target||''))tags.push('打出目标')
 if(base.native!==card.native)tags.push('原有效果开关')
 return tags.join('；')||(JSON.stringify(base)===JSON.stringify(card)?'已修改':'其他字段')
}
function removeNewCard(id){
 const idx=DB.source.findIndex(c=>c.id===id)
 if(idx<0)return
 const refs=summonersOf(DB.source[idx].key,id)
 if(refs.length)throw Error('仍被「'+refs[0].name+'」的召唤效果引用，请先修改那张牌的召唤效果')
 const at=pool.indexOf(C[id])
 if(at>=0)pool.splice(at,1)
 delete C[id]
 DB.source.splice(idx,1)
 DB.derivatives=DB.source.filter(c=>c.type==='衍生物'&&!c.deleted)
}
function draftRowHTML(c){
 const base=baseOf(c.id)
 const summary=base?draftSummary(c):'新卡'
 return '<div class="item draft-item"><b>'+esc(c.name)+'</b><span>'+esc(summary)+'</span><small>#'+c.id+' · '+esc(c.path)+' · '+esc(types[c.type]||c.type)+'</small><div class="draft-actions">'+btn('draftEdit:'+c.id,'编辑','plain')+btn('revertDraft:'+c.id,'还原','plain')+'</div></div>'
}
function draftTopActionsHTML(){
 const n=getVersions().length
 return (n?btn('resetDB','全部还原','plain danger'):'')+(SUBMIT_MODE?gold('submitDialog','统一推送'+(n?'（全部 '+n+' 张）':''),!n):'')
}
function revertDraft(id){
 try{
  const base=baseOf(id)
  if(base)applyCard(clone(base))
  else removeNewCard(id)
  const saved=persistPool()
  refresh()
  toast(saved?'已还原草稿，线上不受影响':'已还原，当前页面生效')
 }catch(e){toast(e.message)}
}
function estimateHTML(raw){
 const report=boost=>{
  const r=estimateCard(raw,boost)
  return '<div class="rating"><strong>'+r.mode+' · '+r.label+'</strong><b>'+r.score+' 分</b></div><p>预算 '+r.budget+'　估值 '+r.value+'　差额 '+(r.delta>0?'+':'')+r.delta+'</p>'
 }
 const r=estimateCard(raw)
 const s=suggestCard(raw)
 const tips=s.tips.length?'<p class="muted">平衡建议：'+esc(s.tips.join('；'))+'</p>':'<p class="muted">'+esc(r.label==='需人工复核'?'此效果依赖双方资源，需结合实战评估。':'当前估值接近预算。')+'</p>'
 return report(false)+(raw.native&&raw.extra?report(true):'')+'<p class="muted">身材 '+r.body+'　关键词 '+r.keys+'　效果 '+r.effects+'</p>'+tips+'<small>'+esc(r.notes.join('。')||'仅供参考，请结合实战调整。')+'</small>'
}
function sourceDescription(card){
 const record=sourceOf(card)||card
 const profile=DB.profiles?.[record.key]
 const desc=record.lore||record.text
 if(!profile&&!desc)return ''
 return '<section class="source-copy"><h3>星穹数据库 · '+esc(record.name)+'</h3>'+
 (profile?'<b>角色介绍</b><p>'+esc(profile)+'</p>':'')+
 (desc?'<p>'+esc(desc).replaceAll('；【','<br><br>【')+'</p>':'')+'</section>'
}
function showDraft(){
 const box=$('#editorPreview'),submit=document.querySelectorAll('[data-a="keepCard"]')
 try{
  validateCard(draft,baseOf(draft.id))
  const d=render(draft)
  box.innerHTML='<div class="sample">'+card(d.id,d.cost,d)+'</div>'+sourceDescription(draft)
  $('#previewText').textContent=d.text
  submit.forEach(b=>b.disabled=false)
 }catch(e){
  box.innerHTML='<p class="danger">'+esc(e.message)+'</p>'
  submit.forEach(b=>b.disabled=true)
 }
}
// Source records survive removal of their playable cards. Links use keys, never names.
const catalog=original.filter(c=>c.id<10001&&!c.deleted).map(c=>({...c,kind:Forge.kind(c),
 group:!c.group||['无','星穹铁道'].includes(c.group)?'未标注':c.group,version:c.version||'未标注'}))
for(const t of DB.tokens){
 const code=t.key.split('-')[2]
 const owner=catalog.find(c=>c.key===(code.startsWith('e')?'hsr-e-'+code.slice(1):'hsr-c-'+code))||catalog.find(c=>c.effects.some(r=>r.token===t.key))
 catalog.push({...t,kind:'衍生物',owner,version:owner?.version||'未标注',group:owner?.group||'未标注',path:owner?.path||t.path})
}
for(const id of [107,108,109,110]){
 const t=C[id]
 catalog.push({...t,key:'builtin-'+id,kind:'衍生物',version:'基础规则',group:'基础规则',lore:t.text,kw:'',effects:[],type:t.type})
}
const sourceOf=c=>catalog.find(d=>d.key===(c.sourceKey||c.key))||
 (c.id>=10001&&c.tags?catalog.find(d=>d.kind==='角色'&&c.tags.split('、')[0]===d.name):null)
const cardLinks=d=>DB.source.filter(c=>sourceOf(c)?.id===d.id||c.effects.some(r=>r.token===d.key))
const EXPANSION_RARITIES=[['普通',49],['稀有',36],['史诗',27],['传说',23]]
const EXPANSION_PLAN=[
 {
  "name": "踏上旅途",
  "target": 289,
  "class": 206,
  "neutral": 83,
  "rarities": [
   152,
   58,
   38,
   41
  ],
  "paths": [
   [
    "毁灭",
    29
   ],
   [
    "巡猎",
    30
   ],
   [
    "智识",
    29
   ],
   [
    "同谐",
    29
   ],
   [
    "存护",
    30
   ],
   [
    "丰饶",
    30
   ],
   [
    "虚无",
    29
   ]
  ],
  "neutralRarity": [
   43,
   14,
   9,
   17
  ],
  "rarity": {
   "毁灭": [
    15,
    6,
    4,
    4
   ],
   "巡猎": [
    16,
    7,
    5,
    2
   ],
   "智识": [
    15,
    6,
    4,
    4
   ],
   "同谐": [
    15,
    6,
    4,
    4
   ],
   "存护": [
    17,
    6,
    4,
    3
   ],
   "丰饶": [
    16,
    7,
    4,
    3
   ],
   "虚无": [
    15,
    6,
    4,
    4
   ]
  },
  "cost": {
   "0": 5,
   "1": 48,
   "2": 72,
   "3": 54,
   "4": 38,
   "5": 19,
   "6": 18,
   "7": 18,
   "8": 10,
   "9": 6,
   "10": 1
  },
  "types": {
   "随从": 179,
   "法术": 99
  }
 },
 {
  "name": "模拟宇宙",
  "paths": [
   [
    "毁灭",
    13
   ],
   [
    "巡猎",
    13
   ],
   [
    "智识",
    13
   ],
   [
    "同谐",
    13
   ],
   [
    "存护",
    13
   ],
   [
    "丰饶",
    13
   ],
   [
    "虚无",
    12
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    4,
    4,
    3,
    2
   ],
   "巡猎": [
    4,
    4,
    2,
    3
   ],
   "智识": [
    4,
    4,
    3,
    2
   ],
   "同谐": [
    4,
    4,
    2,
    3
   ],
   "存护": [
    4,
    4,
    3,
    2
   ],
   "丰饶": [
    4,
    4,
    2,
    3
   ],
   "虚无": [
    3,
    3,
    3,
    3
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 },
 {
  "name": "匹诺康尼",
  "paths": [
   [
    "毁灭",
    13
   ],
   [
    "巡猎",
    13
   ],
   [
    "智识",
    13
   ],
   [
    "同谐",
    12
   ],
   [
    "存护",
    13
   ],
   [
    "丰饶",
    13
   ],
   [
    "虚无",
    13
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    4,
    4,
    3,
    2
   ],
   "巡猎": [
    4,
    4,
    2,
    3
   ],
   "智识": [
    4,
    4,
    3,
    2
   ],
   "同谐": [
    3,
    3,
    3,
    3
   ],
   "存护": [
    4,
    4,
    2,
    3
   ],
   "丰饶": [
    4,
    4,
    3,
    2
   ],
   "虚无": [
    4,
    4,
    2,
    3
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 },
 {
  "name": "差分宇宙",
  "paths": [
   [
    "毁灭",
    13
   ],
   [
    "巡猎",
    13
   ],
   [
    "智识",
    13
   ],
   [
    "同谐",
    12
   ],
   [
    "存护",
    13
   ],
   [
    "丰饶",
    13
   ],
   [
    "虚无",
    13
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    4,
    4,
    3,
    2
   ],
   "巡猎": [
    4,
    4,
    2,
    3
   ],
   "智识": [
    4,
    4,
    3,
    2
   ],
   "同谐": [
    3,
    3,
    3,
    3
   ],
   "存护": [
    4,
    4,
    2,
    3
   ],
   "丰饶": [
    4,
    4,
    3,
    2
   ],
   "虚无": [
    4,
    4,
    2,
    3
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 },
 {
  "name": "翁法洛斯",
  "paths": [
   [
    "毁灭",
    11
   ],
   [
    "巡猎",
    11
   ],
   [
    "智识",
    11
   ],
   [
    "同谐",
    12
   ],
   [
    "存护",
    12
   ],
   [
    "丰饶",
    11
   ],
   [
    "虚无",
    11
   ],
   [
    "记忆",
    11
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    4,
    3,
    2,
    2
   ],
   "巡猎": [
    3,
    4,
    2,
    2
   ],
   "智识": [
    4,
    3,
    2,
    2
   ],
   "同谐": [
    4,
    3,
    3,
    2
   ],
   "存护": [
    3,
    4,
    2,
    3
   ],
   "丰饶": [
    3,
    4,
    2,
    2
   ],
   "虚无": [
    3,
    3,
    3,
    2
   ],
   "记忆": [
    3,
    3,
    2,
    3
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 },
 {
  "name": "二相乐园",
  "paths": [
   [
    "毁灭",
    10
   ],
   [
    "巡猎",
    10
   ],
   [
    "智识",
    10
   ],
   [
    "同谐",
    10
   ],
   [
    "存护",
    10
   ],
   [
    "丰饶",
    10
   ],
   [
    "虚无",
    10
   ],
   [
    "记忆",
    10
   ],
   [
    "欢愉",
    10
   ]
  ],
  "neutral": 45,
  "neutralRarity": [
   22,
   9,
   9,
   5
  ],
  "rarity": {
   "毁灭": [
    3,
    3,
    2,
    2
   ],
   "巡猎": [
    3,
    3,
    2,
    2
   ],
   "智识": [
    3,
    3,
    2,
    2
   ],
   "同谐": [
    3,
    3,
    2,
    2
   ],
   "存护": [
    3,
    3,
    2,
    2
   ],
   "丰饶": [
    3,
    3,
    2,
    2
   ],
   "虚无": [
    3,
    3,
    2,
    2
   ],
   "记忆": [
    3,
    3,
    2,
    2
   ],
   "欢愉": [
    3,
    3,
    2,
    2
   ]
  },
  "target": 135,
  "class": 90,
  "rarities": [
   49,
   36,
   27,
   23
  ]
 }
]
function expansionTreeDialog(){
 const target={total:0,class:0,neutral:0},now={total:0,class:0,neutral:0},targetR={},nowR={}
 const current={}
 for(const c of DB.source){
  if(c.deleted)continue
  const e=c.expansion||'未分类'
  const m=current[e]=current[e]||{total:0,class:0,neutral:0,paths:{},rarity:{}}
  m.total++; if(c.path==='中立')m.neutral++; else m.class++
  m.paths[c.path]=(m.paths[c.path]||0)+1
  m.rarity[c.rarity]=(m.rarity[c.rarity]||0)+1
  now.total++; if(c.path==='中立')now.neutral++; else now.class++
  nowR[c.rarity]=(nowR[c.rarity]||0)+1
 }
 for(const p of EXPANSION_PLAN){
  target.total+=p.target||135; target.class+=p.class||90; target.neutral+=p.neutral
  EXPANSION_RARITIES.forEach(([r],i)=>targetR[r]=(targetR[r]||0)+((p.rarities||[])[i]||0))
 }
 const node=(action,label,meta,cls='')=>'<button type="button" data-a="'+action+'" class="tree-link '+cls+'" title="点击跳到图鉴并按此行筛选"><span class="tree-label">'+esc(label)+'</span><span class="tree-meta">'+esc(meta)+'</span><span class="tree-go" aria-hidden="true">↗</span></button>'
 const gap=(tn,cn)=>tn===cn?'已达标':tn>cn?'不足 '+(tn-cn):'超出 '+(cn-tn)
 const blocks=[]
 for(let ei=0;ei<EXPANSION_PLAN.length;ei++){
  const plan=EXPANSION_PLAN[ei]
  const cur=current[plan.name]||{total:0,class:0,neutral:0,paths:{},rarity:{}}
  blocks.push('<div class="tree-group">')
  blocks.push('<div class="tree-line">'+node('treeJump:'+ei+':-1','├─ '+plan.name,'目标 '+(plan.target||135)+' ｜ 现有 '+cur.total+' ｜ '+gap(plan.target||135,cur.total),'tree-expand')+'</div>')
  blocks.push('<div class="tree-line tree-info"><span>│  职业：目标 '+(plan.class||90)+' ｜ 现有 '+cur.class+' ｜ 中立：目标 '+plan.neutral+' ｜ 现有 '+cur.neutral+'</span></div>')
  plan.paths.forEach(([path,tn],pi)=>{
   const cn=cur.paths[path]||0
   blocks.push('<div class="tree-line">'+node('treeJump:'+ei+':'+pi,'│  ├─ '+path,'目标 '+tn+' ｜ 现有 '+cn+' ｜ '+gap(tn,cn),'tree-path')+'</div>')
  })
  for(const path of Object.keys(cur.paths).filter(k=>k!=='中立'&&!plan.paths.some(([p])=>p===k))){
   blocks.push('<div class="tree-line tree-info"><span>│  ├─ '+esc(path)+'　现有 '+cur.paths[path]+' 张</span></div>')
  }
  const cnNeutral=cur.paths['中立']||0
  blocks.push('<div class="tree-line">'+node('treeJump:'+ei+':-2','│  ├─ 中立','目标 '+plan.neutral+' ｜ 现有 '+cnNeutral+' ｜ '+gap(plan.neutral,cnNeutral),'tree-neutral')+'</div>')
  EXPANSION_RARITIES.forEach(([rarity],ri)=>{
   const tn=(plan.rarities||[])[ri]||0
   const cn=cur.rarity[rarity]||0
   const prefix=ri===EXPANSION_RARITIES.length-1?'│  └─ ':'│  ├─ '
   blocks.push('<div class="tree-line">'+node('treeJumpRarity:'+ei+':'+ri,prefix+rarity,'目标 '+tn+' ｜ 现有 '+cn+' ｜ '+gap(tn,cn),'tree-rarity')+'</div>')
  })
  blocks.push('</div>')
 }
 // Keep the historical cost curve separate from the current blessing quota.
 const core=DB.source.filter(c=>c.expansion==='踏上旅途'&&!c.deleted)
 const corePlan=EXPANSION_PLAN.find(p=>p.name==='踏上旅途')
 const coreCost={},coreType={}
 for(const c of core){coreCost[c.cost]=(coreCost[c.cost]||0)+1; coreType[c.type]=(coreType[c.type]||0)+1}
 blocks.push('<div class="tree-group"><div class="tree-line"><span class="tree-label">费用配额（踏上旅途核心，目标 '+ (corePlan.cost?Object.values(corePlan.cost).reduce((a,b)=>a+b,0):0) +' 张）</span></div>')
 for(let cost=0;cost<=10;cost++){
  const tn=(corePlan.cost||{})[cost]||0, cn=coreCost[cost]||0
  blocks.push('<div class="tree-line tree-info"><span>'+cost+' 费：目标 '+tn+' ｜ 现有 '+cn+' ｜ '+gap(tn,cn)+'</span></div>')
 }
 blocks.push('<div class="tree-line tree-info"><span>类型：随从目标 '+((corePlan.types||{})['随从']||0)+' ｜ 现有 '+(coreType['随从']||0)+' ｜ '+gap((corePlan.types||{})['随从']||0,coreType['随从']||0)+'；法术目标 '+((corePlan.types||{})['法术']||0)+' ｜ 现有 '+(coreType['法术']||0)+' ｜ '+gap((corePlan.types||{})['法术']||0,coreType['法术']||0)+'；祝福每命途3张，衍生物不设目标</span></div></div>')
 const diff=target.total-now.total
 const summary='现有 '+now.total+' / 目标 '+target.total+'，'+(diff>0?'不足 '+diff:diff<0?'超出 '+(-diff):'已达标')+'；职业 现有 '+now.class+' / 目标 '+target.class+'，中立 现有 '+now.neutral+' / 目标 '+target.neutral+'；稀有度（普通/稀有/史诗/传说） '+EXPANSION_RARITIES.map(([r])=>nowR[r]||0).join('/')+' / 目标 '+EXPANSION_RARITIES.map(([r])=>targetR[r]).join('/')
 const body='<div class="article"><p class="muted">早期目标树按「踏上旅途」核心 289（7命途+83中立、炉石152/58/38/41、179随从/99法术、费用曲线）+ 其余5包各135生成；图鉴按当前可见卡牌实时统计，已删除的牌不计入。</p>'+
  '<p class="muted">点击扩展、命途、中立或稀有度行跳转到图鉴并自动筛选；筛选后的标题会显示目标数量。</p>'+
  '<p class="tree-summary">'+esc(summary)+'</p><div class="tree-view">'+blocks.join('')+'</div>'+
  '<p class="muted">说明：「踏上旅途」包括 1.0–1.6 的核心牌、各命途祝福、裂界法术和相关衍生物；2.4–2.7 仙舟 9 角色/72 张与幻胧归入匹诺康尼；3.0/4.0 的 49 张模拟宇宙/差分宇宙牌与 3 张未标注 SU 牌按来源归回模拟宇宙/差分宇宙。9 张命途工坊牌 8 张归翁法洛斯，幻胧归匹诺康尼。</p>'+
  '<p class="muted"><a href="https://github.com/SamFirefly096/astral-duel/blob/main/design/expansion-tree.md" target="_blank" rel="noreferrer">查看完整卡名树</a></p></div>'
 dialog('版本树',body,'wide')
}
const starFilters={kind:'',version:'',group:'',path:'',trait:'',element:'',rank:'',q:''}
const starValues=(c,k)=>k==='element'?(c.element||'').split(/[,，、]\s*/).filter(Boolean):k==='trait'?Forge.traits(c.traits):[c[k]].filter(Boolean)
function starDatabase(){
 const selects=Object.entries({kind:'来源',version:'版本',group:'派系',path:'命途',trait:'特性',element:'属性',rank:'敌人等级'}).map(([k,label])=>{
  const options=[...new Set(catalog.flatMap(c=>starValues(c,k)))].sort((a,b)=>a.localeCompare(b,'zh',{numeric:true}))
  return '<select aria-label="'+label+'" data-star="'+k+'"><option value="">'+label+'</option>'+options.map(v=>'<option '+(starFilters[k]===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>'
 }).join('')
 dialog('星穹数据库','<div class="star-tools"><input type="search" id="starSearch" placeholder="名称、特性、技能、弱点、编号" value="'+esc(starFilters.q)+'">'+selects+btn('resetStars','重置','plain')+'<small id="starCount"></small></div><div class="article list" id="starsList"></div>','wide star-browser')
 const input=$('#starSearch')
 const redraw=()=>{
  const terms=starFilters.q.trim().toLowerCase().split(/\s+/)
  const matches=catalog.filter(c=>Object.entries(starFilters).every(([k,v])=>!v||k==='q'||starValues(c,k).includes(v))&&terms.every(q=>[c.name,c.id,c.key,c.path,c.group,c.version,c.kind,c.element,c.weak,c.rank,c.owner?.name,c.lore,c.tags,c.traits,DB.profiles?.[c.key]].join(' ').toLowerCase().includes(q)))
  $('#starCount').textContent=matches.length+' 条'
  $('#starsList').innerHTML=matches.map(c=>'<div class="item">'+(Portraits.byId.has(c.id)?art(c.id):'')+'<b>'+esc(c.name)+'<small>'+esc([c.kind,c.version,c.group,c.path,c.owner?.name].filter(Boolean).join(' · '))+'</small></b>'+btn('skills:'+c.id,c.kind==='角色'?'查看技能':'查看资料','plain')+btn('newCard:'+c.id,'据此创建新卡','plain')+'</div>').join('')||'没有匹配的资料'
 }
 input.oninput=()=>{starFilters.q=input.value;redraw()}
 document.querySelectorAll('[data-star]').forEach(el=>el.onchange=()=>{starFilters[el.dataset.star]=el.value;redraw()})
 redraw()
}
function skillList(id){
 const c=catalog.find(x=>x.id===id)
 if(!c)return toast('未找到资料')
 const list=Forge.skills(c).map((sk,k)=>'<details open><summary>'+esc(sk.kind+' · '+sk.name)+'</summary><p>'+esc(sk.body)+'</p>'+btn('newCard:'+id+':'+k,'据此创建新卡','plain')+'</details>').join('')
 const intro=DB.profiles?.[c.key]
 const baseLinks=cardLinks(c),known=new Set(baseLinks.map(v=>v.id))
 const extraLinks=sourceRelated(c).filter(v=>!v.token&&!known.has(v.id))
 const links=baseLinks.map(v=>btn((v.deleted?'restorePrompt:':'relatedCard:')+v.id,esc(v.name)+(v.deleted?' · 已删除':' · #'+v.id),'plain')).join('')+
  extraLinks.map(v=>btn('relatedCard:'+v.id,esc(v.name)+(v.deleted?'（已删除）':'')+' <small>'+esc(v.labels.join('、'))+'</small>','plain')).join('')
 const related=catalog.filter(d=>d.owner?.id===id||c.owner?.id===d.id).map(d=>btn('skills:'+d.id,esc(d.name)+' · '+d.kind,'plain')).join('')
 const meta=[c.kind,c.version,c.path,c.group,c.element,c.rank,c.weak&&'弱点 '+c.weak,c.traits&&'特性 '+c.traits,c.kind==='衍生物'&&(c.type==='随从'||c.type==='衍生物')&&c.atk+'/'+c.hp].filter(Boolean).join(' · ')
 dialog(esc(c.name),'<div class="article">'+(Portraits.byId.has(c.id)?art(c.id,'source-portrait'):'')+'<p>'+esc(meta)+'</p>'+(intro?'<h3>角色介绍</h3><p class="profile">'+esc(intro)+'</p>':'')+'<h3>关联卡牌</h3><div class="db-ops">'+(links||'尚未制卡')+'</div>'+(related?'<h3>相关资料</h3><div class="db-ops">'+related+'</div>':'')+(list||'<p>'+esc(c.lore||c.text||'暂无技能说明')+'</p>')+'</div><div class="actions">'+btn('returnStars','返回检索','plain')+gold('newCard:'+id,'据此创建新卡')+'</div>','wide')
}
function sourceButtons(c){
 const record=sourceOf(c)
 const links=record?[btn('skills:'+record.id,'星穹资料','plain')]:[]
 for(const t of catalog.filter(t=>(t.owner&&t.owner.id===record?.id)||c.effects.some(r=>r.token===t.key)))links.push(btn('skills:'+t.id,esc(t.name),'plain'))
 return links.join('')
}

function customSummons(ops,out){
 if(!Array.isArray(ops))return out
 for(const op of ops){
  if(!op||typeof op!=='object')continue
  if(op.do==='summon'&&typeof op.token==='string')out.push(op.token)
  for(const key of ['then','else','body'])if(Array.isArray(op[key]))customSummons(op[key],out)
 }
 return out
}
function summonKeysOf(card){
 const keys=[]
 for(const row of card?.effects||[]){
  if(['summon','reinforce'].includes(row.action)&&row.token)keys.push(row.token)
  if(row.action==='custom')customSummons(row.custom,keys)
 }
 return [...new Set(keys)]
}
function summonersOf(key,exceptId){
 if(!key)return []
 return DB.source.filter(c=>c.id!==exceptId&&summonKeysOf(c).includes(key))
}
function relationTarget(key){
 const card=DB.source.find(c=>c.key===key)
 if(card)return {id:card.id,name:card.name,kind:Forge.kind(card),token:false,deleted:!!card.deleted}
 const token=(DB.tokens||[]).find(t=>t.key===key)
 if(token)return {id:token.id,name:token.name,kind:'衍生物',token:true,deleted:false}
 return null
}
function relatedEntries(id){
 const card=C[id],own=DB.source.find(c=>c.id===id)
 if(!card)return []
 const found=new Map()
 const add=(target,label)=>{
  if(!target||target.id===id)return
  let entry=found.get(target.id)
  if(!entry){entry={...target,labels:new Set()};found.set(target.id,entry)}
  entry.labels.add(label)
 }
 const family=Rail.families.get(id)
 if(family){
  for(const [label,other] of Object.entries(family))add(relationTarget(C[other].key),label)
  for(const c of pool){
   for(const row of c.effects||[]){
    if((row.action==='rift'&&family.错误===id&&card.group==='裂界造物')||(row.action==='snapshot'&&family.完整===id&&card.expansion==='踏上旅途'))add(relationTarget(c.key),'可生成此牌')
    if((row.action==='corrupt'&&family.错误)||(row.action==='restoreForm'&&family.完整))add(relationTarget(c.key),'形态转化')
   }
  }
 }
 for(const row of card.effects||[]){
  const form={rift:'错误',corrupt:'错误',restoreForm:'完整',snapshot:'完整'}[row.action]
  if(!form)continue
  for(const c of Rail.variantPool(form)){
   if(row.action==='rift'&&c.group!=='裂界造物'||row.action==='snapshot'&&c.expansion!=='踏上旅途')continue
   add(relationTarget(c.key),row.action==='rift'||row.action==='snapshot'?'生成':'转化')
  }
 }
 for(const key of summonKeysOf(card))add(relationTarget(key),'召唤')
 if(card.key)for(const other of DB.source){
  if(summonKeysOf(other).includes(card.key))add({id:other.id,name:other.name,kind:Forge.kind(other),deleted:!!other.deleted},'召唤者')
 }
 for(const key of own?.related||[]){
  if(key!==card.key)add(relationTarget(key),'关联')
 }
 if(card.key){
  for(const other of DB.source){
   if(other.id!==id&&(other.related||[]).includes(card.key))add({id:other.id,name:other.name,kind:Forge.kind(other),deleted:!!other.deleted},'关联')
  }
 }
 return [...found.values()].map(v=>({...v,labels:[...v.labels]})).sort((a,b)=>a.name.localeCompare(b.name,'zh'))
}
function sourceRelated(record){
 const found=new Map()
 for(const card of DB.source){
  if(sourceOf(card)?.id!==record.id)continue
  for(const rel of relatedEntries(card.id))if(!found.has(rel.id))found.set(rel.id,rel)
 }
 return [...found.values()]
}
function relatedHTML(id){
 const list=relatedEntries(id)
 if(!list.length)return ''
 return '<h3>关联卡牌</h3><div class="related-list">'+list.map(r=>btn('relatedCard:'+r.id,esc(r.name)+(r.deleted?'（已删除）':'')+' <small>'+esc(r.labels.join('、'))+'</small>','plain')).join('')+'</div>'
}
function relatedTargetName(key){
 return relationTarget(key)?.name||key
}
function relatedChoices(exclude){
 const seen=new Set(exclude),list=[]
 for(const c of DB.source)if(c.key&&!seen.has(c.key)){seen.add(c.key);list.push({key:c.key,label:c.name+' · '+Forge.kind(c)+' · #'+c.id+(c.deleted?'（已删除）':'')})}
 for(const t of DB.tokens||[])if(t.key&&!seen.has(t.key)){seen.add(t.key);list.push({key:t.key,label:t.name+' · 衍生物 · #'+t.id})}
 return list.sort((a,b)=>a.label.localeCompare(b.label,'zh'))
}
function openCard(id,back=false){
 const c=C[id]
 if(!c)return
 const isCard=DB.source.some(v=>v.id===id)
 const more='<p class="muted">'+esc([c.group,c.tags,c.source,c.sourceSkill].filter(Boolean).join('　·　'))+'</p>'
 let actions=''
 if(isCard){
  actions=edit?gold('add:'+id,canAdd(id)||'加入卡组',!!canAdd(id)):btn('deletePrompt:'+id,c.deleted?'恢复卡牌':'删除卡牌','plain danger')+sourceButtons(c)+gold('modify:'+id,ic('edit')+'编辑描述')
 }else{
  actions=sourceButtons(c)
 }
 detail(id,actions,more,undefined,back,true)
}
function openEditor(id,scroll=0){
 if(id){draft=clone(DB.source.find(c=>c.id===id));creationBase=clone(draft)}
 const d=draft,creating=!baseOf(d.id)
 const shownText=d.manualText?d.text:render(d).text
 const num=(label,key,value,max=10,min=0)=>'<label>'+label+'<input type="number" inputmode="numeric" data-key="'+key+'" min="'+min+'" max="'+max+'" step="1" value="'+value+'"></label>'
 const choose=(key,dict,v)=>'<select data-key="'+key+'">'+Object.entries(dict).map(([k,label])=>'<option value="'+k+'" '+(v===k?'selected':'')+'>'+label.replaceAll('{n}','X')+'</option>').join('')+'</select>'
 const secondaryOptions=[...paths,...Forge.extraPaths]
 const secondarySelect=c=>'<label>副命途 <select data-key="secondary"'+(c.path==='中立'?' disabled':'')+'><option value="">无</option>'+secondaryOptions.filter(p=>p!==c.path).map(p=>'<option value="'+p+'"'+(c.paths&&c.paths[1]===p?' selected':'')+'>'+p+'</option>').join('')+'</select></label>'
 const identity=creating?'<div class="numbers"><label>卡名<input data-key="name" maxlength="60" value="'+esc(d.name)+'"></label><label>版本<input data-key="version" maxlength="24" value="'+esc(d.version)+'"></label>'+
  [['path','命途',[...paths,'中立']],['type','类型',['随从','法术','祝福','衍生物']],['rarity','稀有度',['普通','稀有','史诗','传说']]].map(([k,title,ls])=>'<label>'+title+choose(k,Object.fromEntries(ls.map(v=>[v,k==='type'?types[v]:v])),d[k])+'</label>').join('')+'</div>':''
 const metaEdit='<div class="numbers">'+
  (!creating?'<label>卡名 <input data-key="name" maxlength="60" value="'+esc(d.name)+'"></label>':'')+
  (!creating?'<label>命途 '+choose('path',Object.fromEntries([...paths,'中立'].map(v=>[v,v])),d.path)+'</label>':'')+
  (!creating?secondarySelect(d):'')+
  (!creating?'<label>稀有度 '+choose('rarity',Object.fromEntries(['普通','稀有','史诗','传说'].map(v=>[v,v])),d.rarity)+'</label>':'')+
  '<label>扩展 '+choose('expansion',Object.fromEntries(Forge.expansions.map(v=>[v,v])),d.expansion||'踏上旅途')+'</label>'+
  '</div>'+
  '<p class="muted">类型为「衍生物」的牌保留在图鉴与星穹数据库，但不能加入卡组构筑。</p>'
 const manualRelated=[...new Set(d.related||[])]
 const relatedPickList=relatedChoices(new Set([d.key,...manualRelated]))
 const relatedEdit='<div class="related-edit"><label class="text-label">关联卡牌（手动）</label>'+
  '<div class="related-chips">'+(manualRelated.length?manualRelated.map(key=>btn('unlinkRelated:'+key,esc(relatedTargetName(key))+' ×','plain')).join(''):'<span class="muted">暂未手动关联</span>')+'</div>'+
  (relatedPickList.length?'<div class="related-pick"><select id="relatedPick">'+relatedPickList.map(x=>'<option value="'+esc(x.key)+'">'+esc(x.label)+'</option>').join('')+'</select>'+btn('linkRelated','添加关联','plain')+'</div>':'<p class="muted">没有还可手动关联的卡牌。</p>')+
  '<p class="muted">召唤关系会自动互链；这里维护额外的手动关联，关联会在双方详情中互相显示。</p></div>'
 const body='<div class="editor-body"><div id="editorPreview"></div><div class="edit-form"><h3><span id="editorName">'+esc(d.name)+'</span>　<small>'+d.key+'</small></h3>'+
  '<p class="muted design-note">效果/AI 编辑已收起；本页只维护文字描述与卡牌标签，原有效果与对战引擎保留。</p>'+
  identity+metaEdit+'<div class="numbers">'+
  num('费用','cost',d.cost)+(d.type==='随从'||d.type==='衍生物'?num('攻击','atk',d.atk,30)+num('生命','hp',d.hp,30,1):'')+
  (d.type==='祝福'?'<label>祝福类型 '+choose('field',{普通:'祝福 · 占用场地',特殊:'特殊场地效果 · 不占场地'},d.field)+'</label>':'')+'</div>'+
  '<label class="text-label">牌面描述<textarea data-key="text" rows="7" maxlength="600">'+esc(shownText)+'</textarea></label>'+
  '<p class="muted">直接改写牌面文字；保存后该卡描述固定为当前文本，效果数据不会被改动。</p>'+
  '<label class="text-label">特性（自定义，用；分隔）<input data-key="traits" maxlength="600" value="'+esc(d.traits||'')+'" placeholder="例如：巡海游侠；星核猎手"></label>'+
  relatedEdit+
  '<p class="muted" id="previewText"></p></div></div>'+
  '<div class="actions">'+btn('close','取消','plain')+btn('resetCard','恢复原牌','plain')+gold('keepCard',SUBMIT_MODE?'存入草稿':'本地保存')+'</div>'
 dialog(creating?'创建新卡':'编辑描述',body,'editor')
 const form=$('.edit-form')
 form.scrollTop=scroll
 form.oninput=e=>{
  const el=e.target,k=el.dataset.key
  if(!k)return
  const value=el.type==='number'?el.valueAsNumber:el.value
  if(k==='text'){d.text=value;d.manualText=true;showDraft();return}
  if(k==='name'){const el=$('#editorName');if(el)el.textContent=value}
  if(k==='secondary'){if(value&&d.path!=='中立'&&value!==d.path)d.paths=[d.path,value];else delete d.paths;showDraft();return}
  if(k==='path'){const old=d.paths&&d.paths[1];d.path=value;if(value==='中立'||!old||old===value)delete d.paths;else d.paths=[value,old];openEditor(null,form.scrollTop);return}
  if(k==='type'){
   delete d.aeonSkills
   Object.assign(d,{type:value,field:value==='祝福'?'普通':'无',atk:value==='随从'||value==='衍生物'?3:0,hp:value==='随从'||value==='衍生物'?3:0,kw:'',params:{},target:'',effects:[{when:'play',action:'draw',n:1}]})
   openEditor(null,form.scrollTop);return
  }
  d[k]=value
  showDraft()
 }
 showDraft()
}
async function aiParseEffects(){
 const input=$('#effectInput')
 if(!input||aiBusy)return
 const text=input.value.trim(),error=$('#parseError'),status=$('#parseStatus'),button=$('[data-a="aiParseEffects"]')
 if(!text){if(error)error.textContent='请先输入效果文字。';return}
 const card=draft,form=$('.edit-form'),scroll=form?form.scrollTop:0
 const controls=form?[...form.querySelectorAll('input,select,textarea,button')]:[],previous=controls.map(el=>el.disabled)
 controls.forEach(el=>{el.disabled=true})
 if(button)button.textContent='AI 解析中…'
 if(error)error.textContent=''
 if(status)status.textContent='正在请求 DeepSeek 解析，请稍候…'
 modal.querySelector('.window')?.setAttribute('aria-busy','true')
 aiBusy=true
 const controller=new AbortController();aiAbort=controller
 let timedOut=false
 const timer=setTimeout(()=>{timedOut=true;controller.abort()},150000)
 try{
  const url=AI_API.replace(/\/$/,'')+'/parse'
  const options={method:'POST',credentials:'omit',headers:{'content-type':'application/json'},body:JSON.stringify({text,card}),signal:controller.signal}
  let res,data
  for(let attempt=0;attempt<2;attempt++){
   try{res=await fetch(url,options)}
   catch(e){
    if(controller.signal.aborted||attempt===1)throw e
    if(status)status.textContent='AI 解析服务暂时不可用，正在重试…'
    await new Promise(r=>setTimeout(r,1500))
    continue
   }
   if([502,503,504].includes(res.status)&&attempt===0){
    if(status)status.textContent='AI 解析服务暂时不可用，正在重试…'
    await new Promise(r=>setTimeout(r,1500))
    continue
   }
   break
  }
  data=await res.json().catch(()=>({}))
  if(!res.ok)throw Error(data.error||('AI 解析失败 · HTTP '+res.status))
  if(!input.isConnected||draft!==card||input.value.trim()!==text)throw Error('编辑内容已变化，AI 解析结果已取消，请重新点击。')
  if(!Array.isArray(data.effects)||!data.effects.length)throw Error('AI 没有返回可用效果。')
  draft=Forge.applyEffects(draft,{target:data.target,effects:data.effects})
  const customCount=draft.effects.filter(r=>r.action==='custom').length
  input.value=''
  openEditor(null,scroll)
  const details=$('#effectInput')?.closest('details');if(details)details.open=true
  const note=$('#parseStatus')
  if(note)note.textContent=[data.summary,...(Array.isArray(data.warnings)?data.warnings:[]),customCount?'含 '+customCount+' 条自定义路径':''].filter(Boolean).join('；')
  toast('AI 已生成 '+draft.effects.length+' 条效果'+(customCount?'（含 '+customCount+' 条自定义路径）':'')+'，请核对预览')
 }catch(e){
  if(status&&$('#parseStatus')===status)status.textContent=''
  if(timedOut){
   if($('#parseError'))$('#parseError').textContent='AI 解析超时，请稍后重试。'
  }else if(!controller.signal.aborted){
   const msg=String(e?.message||e)
   if($('#parseError'))$('#parseError').textContent=/Failed to fetch|NetworkError|Load failed/i.test(msg)?'无法连接 AI 解析服务，请稍后重试或使用「解析并预览」。':msg
  }
 }finally{
  clearTimeout(timer)
  if(aiAbort===controller)aiAbort=null
  aiBusy=false
  controls.forEach((el,i)=>{if(el.isConnected)el.disabled=previous[i]})
  if(button?.isConnected)button.textContent='AI 解析'
  modal.querySelector('.window')?.removeAttribute('aria-busy')
 }
}
function trashDialog(){
 const rows=DB.source.filter(c=>c.deleted).map(c=>'<div class="item"><b>'+esc(c.name)+'</b><small>'+esc(c.path)+' · #'+c.id+'</small>'+btn('restorePrompt:'+c.id,'恢复','plain')+'</div>').join('')
 dialog('已删除卡牌','<div class="article list">'+(rows||'没有已删除的卡牌')+'</div><div class="actions">'+btn('data','返回牌库','plain')+'</div>','wide')
}
function deletionDialog(id){
 const c=C[id],op=c.deleted?'恢复':'删除'
 const affected=defaults.concat(custom).filter(d=>d.cards.includes(id)).map(d=>esc(d.name))
 const note=c.deleted?'恢复后会重新出现在图鉴和可用牌池。':'从图鉴和对战牌池移除。星穹资料保留，可在「牌库 → 已删除」恢复。'
 const info=affected.length?'<p>涉及卡组 '+affected.join('、')+'。删除期间将临时补入同命途、费用接近的牌，原牌组记录保留。</p>':''
 dialog(op+'卡牌','<div class="article"><p>「'+esc(c.name)+'」 · #'+id+'</p><p>'+note+'</p>'+info+'<p class="muted">操作会先存入草稿，不会立即推送；确认后可在草稿箱统一推送。</p></div><div class="actions">'+btn('close','取消','plain')+btn('toggleTrash:'+id,op+'到草稿','plain')+'</div>')
}
function toggleTrash(id){
 const old=DB.source.find(c=>c.id===id)
 const c=clone(old)
 const op=c.deleted?'恢复':'删除'
 if(c.deleted)delete c.deleted
 else c.deleted=true
 try{applyCard(c)}catch(e){return toast(e.message)}
 if(defaults.some(d=>validate(Rail.playableDeck(d)))){
  applyCard(old)
  return toast('该命途可用牌不足，无法补齐预组，请先增加卡牌')
 }
 const saved=persistPool()
 close();refresh()
 toast(saved?'已存入草稿（'+op+'），可在草稿箱统一推送':'当前页面已应用，请导出备份')
}
function databaseDialog(){
 const n=getVersions().length
 const links='<a target="_blank" rel="noopener noreferrer" class="plain" href="'+rawSrc+'">查看原始 JSON</a><a target="_blank" rel="noopener noreferrer" class="plain" href="'+Forge.editURL+'">在 GitHub 编辑 ↗</a>'
 const share=SERVER_API?'<p class="muted">当前是公网服务端模式：编辑后先存入草稿，在「草稿箱」里核对并统一推送。</p>':GH_MODE?'<p class="muted">当前是 GitHub Pages 模式：编辑后先存入草稿，再用 GitHub 令牌在「草稿箱」里统一推送。</p>':''
 const text=SERVER_API?'在服务端模式下，「统一推送」会校验当前完整牌库、写入 cards.json 并推送到 main；本地草稿会一并提交。也可以复制 JSON 在 GitHub 编辑页修改。只有仓库写入者可以提交。多人编辑时请先刷新比对最新版本。':GH_MODE?'在 GitHub Pages 模式下，「统一推送」会先比对远端 cards.json，再用你的 fine-grained PAT 通过 GitHub API 写入 main；提交后由 GitHub Actions 重新部署 Pages。':'复制完整 JSON，在 GitHub 编辑页全选替换，检查差异后提交。只有仓库写入者可以直接更新主分支。多人编辑时请先比对最新版本。'
 dialog('卡牌数据库','<div class="article database"><p>当前卡池共 '+pool.length+' 张，本地草稿 <b>'+n+'</b> 张。保存后可在新对局试用。</p>'+share+
 '<div class="db-ops">'+btn('trash','已删除（'+DB.source.filter(c=>c.deleted).length+'）','plain')+btn('exportDB','导出 JSON','plain')+btn('importDB','导入 JSON','plain')+btn('syncDB','拉取公开版','plain')+btn('balanceTips','平衡建议','plain')+'</div>'+
 '<input type="file" id="dbFile" accept=".json,application/json" hidden><h3>更新共享牌池</h3><p>'+text+'</p>'+
 '<div class="db-ops">'+btn('draftBox','草稿箱'+(n?'（'+n+'）':''),'plain')+btn('copyDB','复制完整 JSON',SUBMIT_MODE?'plain':'gold')+(SUBMIT_MODE?gold('submitDialog','统一推送'+(n?'（'+n+'）':''),!n):'')+links+'</div><div id="copyFallback"></div>'+
 (n?btn('resetDB','清除本地变更','plain danger'):'')+'</div>','wide')
 $('#dbFile').onchange=async ev=>{
  const file=ev.target.files[0]
  if(!file)return
  try{if(file.size>2097152)throw Error('文件不能超过 2 MB');stageFile(await file.text(),'导入文件')}
  catch(e){toast(e.message)}
 }
}
function stageFile(text,source){
 const parsed=JSON.parse(text.replace(/^\uFEFF/,''))
 const next=Forge.validate(Array.isArray(parsed)?parsed.map(Forge.migrateCard):parsed,original)
 const n=next.filter((c,i)=>JSON.stringify(c)!==JSON.stringify(DB.source[i])).length+Math.max(0,DB.source.length-next.length)
 if(!n){toast('已是相同版本');return}
 stagedCards=next
 dialog(source,'<p>将更改 '+n+' 张牌并覆盖对应的本地编辑。可以先导出备份。</p><div class="actions">'+btn('data','取消','plain')+btn('exportDB','备份','plain')+gold('acceptDB','确认应用')+'</div>')
}
function dbString(){return JSON.stringify(DB.source,null,2)+'\n'}
async function copyDB(){
 try{await navigator.clipboard.writeText(dbString());toast('完整 JSON 已复制')}
 catch{
  if(!$('#copyFallback'))return
  $('#copyFallback').innerHTML='<textarea rows="4" readonly></textarea>'
  const area=$('#copyFallback textarea')
  area.value=dbString();area.focus();area.select();toast('请复制已选中的内容')
 }
}
async function syncDB(){
 const el=$('[data-a="syncDB"]')
 el.disabled=true;el.textContent='读取中…'
 try{
  let text
  if(GH_MODE){text=(await fetchGitHubBase()).text}
  else{
   const res=await fetch(rawSrc+'?v='+Date.now(),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(20000)})
   if(!res.ok)throw Error('读取失败 · HTTP '+res.status)
   text=await res.text()
  }
  if(el.isConnected)stageFile(text,'拉取公开版')
 }catch(e){if(el.isConnected)toast('拉取失败，可改用导入 JSON')}
 finally{el.disabled=false;el.textContent='拉取公开版'}
}

function ghBranchPath(){return GH.branch.split('/').map(encodeURIComponent).join('/')}
async function ghError(res,action){
 const data=await res.json().catch(()=>({}))
 if(res.status===401||res.status===403)return Error('GitHub 令牌无效，或缺少 Contents: Read and write 权限。')
 if(res.status===404)return Error('找不到仓库、分支或文件（'+action+'）。')
 if(res.status===409||res.status===422)return Error('main 在此期间已更新，请刷新后再提交。')
 return Error(action+'失败 · HTTP '+res.status+(data.message?' · '+data.message:''))
}
function base64Utf8(text){
 const bytes=new TextEncoder().encode(text)
 let binary=''
 for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000))
 return btoa(binary)
}
function base64DecodeUtf8(text){
 const binary=atob(String(text||'').replace(/\s/g,''))
 return new TextDecoder().decode(Uint8Array.from(binary,c=>c.charCodeAt(0)))
}
async function fetchGitHubBase(token){
 const headers=token?{...GH_HEADERS,authorization:'Bearer '+token}:GH_HEADERS
 const refRes=await fetch(GH_API+'/git/ref/heads/'+ghBranchPath(),{headers,cache:'no-store'})
 if(!refRes.ok)throw await ghError(refRes,'读取 '+GH.branch)
 const ref=await refRes.json()
 const head=ref.object&&ref.object.sha
 if(!head)throw Error('GitHub 返回的 '+GH.branch+' 引用为空。')
 const commitRes=await fetch(GH_API+'/git/commits/'+head,{headers,cache:'no-store'})
 if(!commitRes.ok)throw await ghError(commitRes,'读取父提交')
 const parent=await commitRes.json()
 const treeRes=await fetch(GH_API+'/git/trees/'+parent.tree.sha,{headers,cache:'no-store'})
 if(!treeRes.ok)throw await ghError(treeRes,'读取树')
 const tree=await treeRes.json()
 const entry=(tree.tree||[]).find(e=>e.path==='cards.json'&&e.type==='blob')
 if(!entry)throw Error('远端 '+GH.branch+' 上找不到 cards.json。')
 const blobRes=await fetch(GH_API+'/git/blobs/'+entry.sha,{headers,cache:'no-store'})
 if(!blobRes.ok)throw await ghError(blobRes,'读取 cards.json')
 const blob=await blobRes.json()
 const text=base64DecodeUtf8(blob.content||'')
 return {head,parent,text,cards:JSON.parse(text)}
}
async function commitViaServer(token,message){
 const res=await fetch(SERVER_API+'/submit',{method:'POST',credentials:'omit',headers:{'content-type':'application/json','x-astral-token':token},body:JSON.stringify({cards:DB.source,message,baseRevision:SERVER_REV})})
 const data=await res.json().catch(()=>({}))
 if(!res.ok)throw Error(data.error||('提交失败 · HTTP '+res.status))
 return data
}
async function commitViaGitHub(token,message,ids){
 const selected=new Set(ids)
 const next=original.map(c=>selected.has(c.id)?clone(DB.source.find(v=>v.id===c.id)):c)
 for(const c of DB.source)if(selected.has(c.id)&&!baseOf(c.id))next.push(clone(c))
 Forge.validate(next,original)
 const changed=ids.length
 const api=GH_API,branch=ghBranchPath()
 const base=await fetchGitHubBase(token)
 if(JSON.stringify(base.cards)!==JSON.stringify(original))throw Error('页面已过期：远端 cards.json 已更新，请刷新后再提交。')
 const head=base.head,parent=base.parent
 const writeHeaders={...GH_HEADERS,'content-type':'application/json',authorization:'Bearer '+token}
 const content=JSON.stringify(next,null,2)+'\n'
 const blobRes=await fetch(api+'/git/blobs',{method:'POST',headers:writeHeaders,body:JSON.stringify({content:base64Utf8(content),encoding:'base64'})})
 if(!blobRes.ok)throw await ghError(blobRes,'创建 blob')
 const blob=await blobRes.json()
 const treeRes=await fetch(api+'/git/trees',{method:'POST',headers:writeHeaders,body:JSON.stringify({base_tree:parent.tree.sha,tree:[{path:'cards.json',mode:'100644',type:'blob',sha:blob.sha}]})})
 if(!treeRes.ok)throw await ghError(treeRes,'创建 tree')
 const tree=await treeRes.json()
 const msg=message||('编辑卡牌：'+changed+' 张')
 const newCommitRes=await fetch(api+'/git/commits',{method:'POST',headers:writeHeaders,body:JSON.stringify({message:msg,tree:tree.sha,parents:[head]})})
 if(!newCommitRes.ok)throw await ghError(newCommitRes,'创建提交')
 const newCommit=await newCommitRes.json()
 const updateRes=await fetch(api+'/git/refs/heads/'+branch,{method:'PATCH',headers:writeHeaders,body:JSON.stringify({sha:newCommit.sha,force:false})})
 if(!updateRes.ok)throw await ghError(updateRes,'更新 '+GH.branch)
 return {commit:newCommit.sha,changed}
}
function submitDialog(){
 if(!SUBMIT_MODE)return toast('当前页面未连接提交服务')
 const drafts=getVersions(),n=drafts.length
 if(!n)return toast('没有待推送的草稿')
 let token=''
 try{token=sessionStorage.getItem(TOKEN_KEY)||''}catch{}
 const github=GH_MODE
 const batch=drafts.filter(c=>c.deleted&&!baseOf(c.id)?.deleted).map(c=>c.name)
 const names=drafts.map(c=>c.name).slice(0,12).join('、')+(n>12?' 等':'')
 const lead=github?'本地共有 <b>'+n+'</b> 张草稿。确认后会用 GitHub 令牌一次性写入 '+esc(GH.owner+'/'+GH.repo)+' 的 main 分支，再由 GitHub Actions 重新部署 Pages。':'本地共有 <b>'+n+'</b> 张草稿。提交后服务端会校验完整牌库、写入 cards.json 并推送到 GitHub main。'
 const label=github?'GitHub 令牌':'管理员令牌'
 const placeholder=github?'fine-grained PAT · Contents: Read and write':'服务器 ~/.dsh/astral-duel-admin-token.txt'
 const note=github?'令牌只在当前浏览器使用，不经过本服务器。请使用仅限本仓库、Contents: Read and write 的 fine-grained PAT；提交前会先比对远端 cards.json，页面过期会拒绝。':'令牌等同仓库写入权限，请勿公开。服务端会校验卡牌数量、编号、顺序与基础字段；本页当前牌库之外的内容不会提交。'
 dialog('统一推送',
  '<div class="article"><p>'+lead+'</p><p class="muted">包含：'+esc(names)+'</p>'+(batch.length?'<p class="danger">将删除 '+esc(batch.join('、'))+'</p>':'')+
  '<label class="text-label">提交说明<textarea id="submitMsg" rows="2" maxlength="120">'+esc('编辑卡牌：'+n+' 张')+'</textarea></label>'+
  '<label class="text-label">'+label+'<input id="submitToken" type="password" autocomplete="off" spellcheck="false" value="'+esc(token)+'" placeholder="'+esc(placeholder)+'"></label>'+
  '<label class="native-toggle"><input id="submitRemember" type="checkbox" '+(token?'checked':'')+'> 本标签页记住令牌</label>'+
  '<p class="muted">'+note+'</p>'+
  '<div class="actions">'+btn('close','取消','plain')+gold('doSubmit','确认推送')+'</div></div>','wide')
}
async function doSubmit(){
 if(writing)return
 const ids=getVersions().map(c=>c.id)
 if(!ids.length)return toast('没有待推送的草稿')
 const tokenEl=$('#submitToken'),msgEl=$('#submitMsg'),button=$('[data-a="doSubmit"]')
 if(!SUBMIT_MODE)return toast('当前页面未连接提交服务')
 const token=tokenEl?tokenEl.value.trim():''
 if(!token)return toast(GH_MODE?'请输入 GitHub 令牌':'请输入管理员令牌')
 const message=msgEl?msgEl.value.trim():''
 const remember=$('#submitRemember')?.checked
 writing=true
 if(button){button.disabled=true;button.textContent='提交中…'}
 try{
  const result=GH_MODE?await commitViaGitHub(token,message,ids):await commitViaServer(token,message)
  for(const i of ids){
   const idx=original.findIndex(c=>c.id===i)
   original[idx<0?original.length:idx]=clone(DB.source.find(c=>c.id===i))
  }
  persistPool()
  refresh()
  try{
   if(remember)sessionStorage.setItem(TOKEN_KEY,token)
   else sessionStorage.removeItem(TOKEN_KEY)
  }catch{}
  const repo=Forge.editURL.replace(/\/edit\/.*$/,'')
  const actions=GH_MODE?'<p><a class="plain" target="_blank" rel="noopener noreferrer" href="'+esc('https://github.com/'+GH.owner+'/'+GH.repo+'/actions')+'">查看 GitHub Actions 部署 ↗</a></p>':''
  const lead=GH_MODE?'已通过 GitHub API 提交到 main':'已推送到 GitHub main'
  const follow='本次更新 '+Number(result.changed||0)+' 张牌。'+(GH_MODE?'GitHub Actions 会运行校验并重新部署 Pages；部署完成后刷新页面加载新牌库。':'刷新页面后加载最新牌库。')
  dialog('提交成功','<div class="article"><p>'+lead+'，提交 <code>'+esc((result.commit||'').slice(0,10))+'</code>。</p><p>'+follow+'</p>'+(result.commit?'<p><a class="plain" target="_blank" rel="noopener noreferrer" href="'+esc(repo+'/commit/'+result.commit)+'">查看这次提交 ↗</a></p>':'')+actions+'<div class="actions">'+gold('commitDone','刷新页面')+'</div></div>')
 }catch(e){
  if(button){button.disabled=false;button.textContent='确认推送'}
  const stale=/页面已过期|刷新|在此期间/.test(e.message)
  dialog('提交失败','<div class="article"><p class="danger">'+esc(e.message)+'</p>'+(stale?'<p class="muted">请先导出备份，再刷新页面后重新提交。</p>':'')+'<div class="actions">'+btn('submitDialog','返回修改','plain')+'</div></div>')
 }finally{writing=false}
}
function balanceTips(){
 const all=balanceSuggestions(pool)
 const strong=all.filter(r=>r.delta>0).length,weak=all.filter(r=>r.delta<0).length
 const top=all.slice(0,60)
 const rows=top.map(r=>'<button data-a="modify:'+r.id+'" class="item"><b>'+esc(r.name)+'</b><span>'+r.cost+' 费 · 差值 '+(r.delta>0?'+':'')+r.delta+' · '+esc(r.label)+'</span><small>'+esc(r.tips.join('；'))+'</small></button>').join('')
 dialog('平衡建议','<div class="article"><p>按当前估值模型（2×战技点+1 预算），共 <b>'+strong+'</b> 张偏强、<b>'+weak+'</b> 张偏弱。下面按偏离程度列出前 '+Math.min(60,all.length)+' 张，点击可直接编辑。</p>'+(rows?'<div class="list balance-list">'+rows+'</div>':'<p>当前没有偏离预算的卡牌。</p>')+'<p class="muted">终结技与持续效果按两次触发估算；随机、条件与分支仍需实战复核。命令行可运行 <code>node tools/balance.cjs</code> 或 <code>node tools/suggest.cjs</code> 查看全量报告。</p></div>','wide')
}
function cardFooter(d){
 const traits=Forge.traits(d.traits)
 if(traits.length)return traits.join(' · ')
 if(d.key?.startsWith('hsr-lc-'))return '光锥'
 if(d.group&&!['星穹铁道','无','自制','未标注'].includes(d.group))return d.group
 return d.rank||d.element||d.path||''
}
function card(id,cost=C[id].cost,d=C[id]){
 const text=d.text.replaceAll('\n','　')+(!d.manualText&&d.extra?' 爆能 '+d.extra+'：'+d.boost:'')
 const blessing=Forge.isBlessing(d),footer=esc(cardFooter(d))
 const seal=blessing?'<span class="blessing-seal">'+sym(Forge.traits(d.traits)[0]||d.path)+'祝福</span>':''
 return '<span class="card r'+d.rarity+(blessing?' blessing':'')+'">'+art(id,'',d)+seal+
  '<span class="cost '+(cost<d.cost?'cheap':'')+'">'+cost+'</span><span class="card-name '+(d.name.length>7?'long':'')+'">'+esc(d.name)+'</span>'+
  '<span class="card-bottom"><span class="gem"></span><span class="desc '+(text.length>42?'dense':'')+'">'+esc(text.length>66?text.slice(0,62)+'…':text)+'</span>'+
  '<span class="affiliation" title="'+footer+'">'+footer+'</span></span>'+
  (Forge.isMinion(d)?'<span class="atk">'+d.atk+'</span><span class="hp">'+d.hp+'</span>':'')+'</span>'
}
function detail(id,actions='',more='',cost,back=false,related=false){
 const d=C[id]
 const allActions=(back?btn('relatedBack',ic('back')+'返回','plain'):'')+actions
 const keys=cardKeywords(d)
 const meta=[d.expansion,d.paths?.length>1?d.paths.join(' / '):d.path,types[d.type]+'牌',d.rarity,d.version?'星铁 '+d.version:'',d.set,d.traits?'特性 '+d.traits:''].filter(Boolean).join('　·　')
 const design=d.designText?'<details class="lore"><summary>原设计稿</summary><p>'+esc(d.designText)+'</p></details>':''
 const lore=d.lore?'<details class="lore"><summary>星穹铁道原技能</summary><p>'+esc(d.lore).replaceAll('\n','<br>')+'</p></details>':''
 dialog('', '<div class="detail"><div class="large-card">'+card(id,cost)+'</div><div class="info"><h2>'+d.name+'</h2><small>'+meta+'</small><p>'+esc(d.text).replaceAll('\n','<br>')+'</p>'+(!d.manualText?(d.aeonSkills||[]).map(s=>'<p><b class="yellow">'+esc(s.name)+'</b>　'+Forge.aeonText(s)+'</p>').join(''):'')+(related?relatedHTML(id):'')+lore+design+(!d.manualText&&d.extra?'<p class="yellow">爆能强化（+'+d.extra+'）　'+esc(d.boost)+'</p>':'')+more+(keys.length?'<div class="definitions">'+keys.map(k=>'<p><b>'+esc(keywordTitle(k))+'</b>　'+esc(keywordDefinition(k))+'</p>').join('')+'</div>':'')+'</div></div>'+(allActions?'<div class="actions">'+allActions+'</div>':''),'wide inspect')
}
function manage(){
 const row=(d,i)=>'<div class="item">'+art(portrait(d))+'<b>'+esc(pathLabel(d))+'</b><span>'+ (d.free?'自由':'经典')+'</span>'+btn('edit:'+i,ic('edit')+(i<defaults.length?'复制编辑':'编辑'),'plain')+(i<defaults.length?'':icon('delete:'+i,'close','删除卡组'))+'</div>'
 dialog('我的卡组','<div class="list">'+decks().map(row).join('')+'</div><div class="actions">'+gold('new',ic('add')+'新建卡组')+'</div>','wide')
}
function newDeck(){
 dialog('选择命途','<p class="muted">职业牌足够的命途可组经典卡组，全部命途可自由构筑。</p><div class="paths">'+paths.map(p=>btn('build:'+p,aeon(p)+'<b>'+p+'</b>')).join('')+'</div>','wide')
}
const RARITY_INDEX=Object.fromEntries(EXPANSION_RARITIES.map(([r],i)=>[r,i]))
function pathTarget(plan,path){
 return path==='中立'?plan.neutral:((plan.paths.find(([k])=>k===path)||[])[1]??0)
}
function pathRarityTarget(plan,path,rarity){
 const i=RARITY_INDEX[rarity]
 if(i==null)return 0
 if(path==='中立')return plan.neutralRarity[i]
 const arr=plan.rarity[path]
 return arr?arr[i]:0
}
function gapLabel(current,target){
 if(current==null)return ''
 const d=current-target
 return d<0?'不足 '+(-d):d>0?'超出 '+d:'已达标'
}
function rarityOptionsHTML(selected,f,counts){
 const scope=f.expansion?(f.path?(f.path==='中立'?'本包中立':'本包命途'):'本包'):(f.path?(f.path==='中立'?'六包中立':'六包命途'):'六包')
 return '<option value="">稀有度</option>'+EXPANSION_RARITIES.map(([rarity])=>{
  const target=targetForFilters({...f,rarity})
  const gap=counts?gapLabel(counts[rarity]??0,target):''
  const label=rarity+'（'+scope+'目标'+target+(gap?'，'+gap:'')+'）'
  return '<option value="'+rarity+'"'+(selected===rarity?' selected':'')+'>'+label+'</option>'
 }).join('')
}
function targetForFilters(f){
 if(f.q||f.cost||f.version||f.type!=='祝福'&&(f.trait||f.type))return null
 if(f.type==='祝福'){
  if(f.expansion&&f.expansion!=='踏上旅途'||f.rarity&&f.rarity!=='传说')return 0
  if(f.trait){
   const route=Object.hasOwn(DB.powers,f.trait)?f.trait:'中立'
   return (!f.path||f.path===route)&&(route!=='中立'||Forge.extraPaths.includes(f.trait))?3:0
  }
  return f.path?(f.path==='中立'?27:3):54
 }
 const specificPath=!!f.path, specificRarity=!!f.rarity
 if(f.expansion){
  const plan=EXPANSION_PLAN.find(p=>p.name===f.expansion)
  if(!plan)return null
  if(specificPath)return specificRarity?pathRarityTarget(plan,f.path,f.rarity):pathTarget(plan,f.path)
  if(specificRarity){const i=RARITY_INDEX[f.rarity];return i==null?0:((plan.rarities||[])[i]||0)}
  return plan.target||135
 }
 if(specificPath){
  return EXPANSION_PLAN.reduce((n,plan)=>n+(specificRarity?pathRarityTarget(plan,f.path,f.rarity):pathTarget(plan,f.path)),0)
 }
 if(specificRarity){const i=RARITY_INDEX[f.rarity];return i==null?0:EXPANSION_PLAN.reduce((n,plan)=>n+((plan.rarities||[])[i]||0),0)}
 return 964
}
function filterBarHTML(){
 const versions=[...new Set(pool.map(c=>c.version).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
 const dropdown=(key,title,ls)=>'<select aria-label="'+title+'" data-f="'+key+'"><option value="">'+title+'</option>'+ls.map(v=>'<option'+(filters[key]===v?' selected':'')+'>'+v+'</option>').join('')+'</select>'
 return '<input id="search" placeholder="搜索卡名 / 特性 / 关键词" maxlength="30" type="search" value="'+esc(filters.q||'')+'">'+
  dropdown('version','版本',versions)+dropdown('expansion','扩展',Forge.expansions)+dropdown('path','命途',edit?[edit.path,'中立']:[...paths,'中立'])+dropdown('trait','特性',allTraits())+dropdown('type','类型',Object.values(types))+dropdown('cost','费用',['0','1','2','3','4','5','6+'])+
  '<select aria-label="稀有度" data-f="rarity">'+rarityOptionsHTML(filters.rarity,filters)+'</select>'
}
function draftsView(){
 const carried=(screen==='library'&&!edit)?{...filters}:{q:'',path:'',type:'',cost:'',rarity:'',trait:'',expansion:''}
 screen='drafts';modal.innerHTML='';app.className='library';edit=null;filters=carried
 app.innerHTML='<header>'+icon('back','back','返回图鉴')+'<h2>草稿箱</h2><span id="draftTopActions">'+draftTopActionsHTML()+'</span><span id="amount"></span><div class="filters">'+filterBarHTML()+'</div></header><div class="draft-page">'+(SUBMIT_MODE?'':'<p class="muted">当前页面没有连接推送服务，只能本地编辑或导出。</p>')+'<div class="list draft-list" id="draftList"></div></div>'
 $('#search').oninput=e=>{filters.q=e.target.value.trim().toLowerCase();refresh(true)}
 document.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>{filters[el.dataset.f]=el.value;refresh(true)})
 refresh(true)
}
function library(d=null,idx=-1,preset=null){
 screen='library';modal.innerHTML='';app.className='library'
 edit=d?{...d,cards:[...d.cards],idx}:null;filters={q:'',path:'',type:'',cost:'',rarity:'',trait:'',expansion:d&&defaults.some(deck=>deck.path===d.path)&&d.cards.every(id=>C[id]?.expansion==='踏上旅途')?'踏上旅途':''}
 if(preset)for(const k of ['q','path','type','cost','rarity','trait','expansion'])if(preset[k]!=null)filters[k]=preset[k]
 const dropdown=(key,title,ls)=>'<select aria-label="'+title+'" data-f="'+key+'"><option value="">'+title+'</option>'+ls.map(v=>'<option'+(filters[key]===v?' selected':'')+'>'+v+'</option>').join('')+'</select>'
 const versions=[...new Set(pool.map(c=>c.version).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
 app.innerHTML='<header>'+icon('back','back','返回大厅')+(edit?'<h2>构筑卡组</h2>':btn('stars','星穹数据库','plain db-button')+btn('expansionTree','版本树','plain db-button')+btn('newCard','＋新卡','plain db-button'))+(edit?'':btn('data',ic('deck')+'牌库','plain db-button')+btn('draftBox',draftBadgeText(),'plain db-button','id="draftButton"'))+'<span id="amount"></span><div class="filters"><input id="search" placeholder="搜索卡名 / 特性 / 关键词" maxlength="30" type="search">'+dropdown('version','版本',versions)+dropdown('expansion','扩展',Forge.expansions)+dropdown('path','命途',edit?[edit.path,'中立']:[...paths,'中立'])+dropdown('trait','特性',allTraits())+dropdown('type','类型',Object.values(types))+dropdown('cost','费用',['0','1','2','3','4','5','6+'])+'<select aria-label="稀有度" data-f="rarity">'+rarityOptionsHTML(filters.rarity,filters)+'</select>'+'</div></header><div class="shelves"><div id="grid"></div>'+(edit?'<aside><div class="edit-top"><input id="deckName" value="'+esc(edit.name)+'" placeholder="输入卡组名" maxlength="12">'+btn('format',edit.free?'自由':'经典','plain','id="format"')+'</div><div id="summary"></div><div id="deckList"></div><div class="edit-bottom">'+btn('clear','清空','plain')+btn('fill','补齐','plain')+gold('save','保存')+'</div></aside>':'')+'</div>'
 $('#search').oninput=e=>{filters.q=e.target.value.trim().toLowerCase();refresh(true)}
 if(edit)$('#deckName').oninput=e=>edit.name=e.target.value
 document.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>{filters[el.dataset.f]=el.value;refresh(true)})
 refresh(true)
}
function refresh(reset=false){
 const traitSelect=$('[data-f="trait"]')
 if(traitSelect){
  const list=allTraits()
  if(filters.trait&&!list.includes(filters.trait))filters.trait=''
  traitSelect.innerHTML='<option value="">特性</option>'+list.map(t=>'<option value="'+esc(t)+'"'+(filters.trait===t?' selected':'')+'>'+esc(t)+'</option>').join('')
 }
 const baseMatch=c=>(!edit||(c.type!=='衍生物'&&(c.path==='中立'||Forge.inPath(c,edit.path))))&&(!filters.version||c.version===filters.version)&&(!filters.expansion||c.expansion===filters.expansion)&&(!filters.path||Forge.inPath(c,filters.path))&&(!filters.trait||Forge.traits(c.traits).includes(filters.trait))&&(!filters.type||types[c.type]===filters.type)&&(!filters.cost||(filters.cost==='6+'?c.cost>=6:c.cost===+filters.cost))&&[c.name,c.kw,c.traits,c.text,c.group,c.tags,c.set,c.source,c.version,c.expansion,c.lore,types[c.type]||''].join(' ').toLowerCase().includes(filters.q)
 const matches=pool.filter(c=>baseMatch(c)&&(!filters.rarity||filters.rarity===c.rarity))
 const rarityCounts={}
 for(const c of pool)if(baseMatch(c))rarityCounts[c.rarity]=(rarityCounts[c.rarity]||0)+1
 const raritySelect=$('[data-f="rarity"]')
 if(raritySelect)raritySelect.innerHTML=rarityOptionsHTML(filters.rarity,filters,rarityCounts)
 const draftMode=screen==='drafts'
 const draftMatches=draftMode?getVersions().filter(c=>baseMatch(c)&&(!filters.rarity||filters.rarity===c.rarity)):[]
 const target=edit?null:targetForFilters(filters)
 let amountText=matches.length+' 张'
 if(target!=null){
  const d=matches.length-target
  amountText='现有 '+matches.length+' 张 · 目标 '+target+' 张 · '+(d<0?'不足 '+(-d)+' 张':d>0?'超出 '+d+' 张':'已达标')
 }
 if(filters.path)amountText+=' · 双命途牌可按副命途筛出，目标按主命途计'
 if(draftMode)amountText+=' · 筛选草稿 '+draftMatches.length+' 张'
 $('#amount').textContent=amountText
 if(draftMode){
  const top=$('#draftTopActions');if(top)top.innerHTML=draftTopActionsHTML()
  const list=$('#draftList')
  if(list)list.innerHTML=draftMatches.map(draftRowHTML).join('')||'<p class="muted">没有符合条件的草稿</p>'
  refreshDraftBadge()
  return
 }
 const grid=$('#grid')
 grid.innerHTML=sortDeck(matches.map(c=>c.id)).map(id=>'<div class="tile">'+btn('view:'+id,card(id),'tile-face','aria-label="'+C[id].name+'"')+(edit?btn('add:'+id,ic('add')+count(edit.cards,id)+' / '+maxCopies(id),'insert',canAdd(id)?'disabled':''):'')+'</div>').join('')||'<p class="muted">没有符合条件的卡牌</p>'
 if(reset)grid.scrollTop=0
 refreshDraftBadge()
 if(!edit)return
 const n=classCount(edit),ls=sortDeck(edit.cards)
 $('#format').textContent=edit.free?'自由':'经典'
 $('#summary').innerHTML='<b>'+edit.path+' '+n+'　中立 '+(ls.length-n)+'</b><strong>'+ls.length+' / 30</strong>'
 $('#deckList').innerHTML=Array.from(new Set(ls)).map(id=>btn('remove:'+id,'<i>'+C[id].cost+'</i>'+art(id)+'<span>'+C[id].name+'</span><b>×'+count(ls,id)+'</b> −','row')).join('')||'<p class="muted">点击左侧卡牌下方的 + 加入卡组，点击这里的牌可移除。</p>'
}
function canAdd(id){
 if(C[id].type==='衍生物')return '衍生物不能加入卡组'
 if(edit.cards.length>=30)return '卡组已满'
 if(count(edit.cards,id)>=maxCopies(id))return '同名牌已达上限'
 if(!edit.free){const role=x=>C[x].path==='中立'?'中立':'职业';if(edit.cards.filter(j=>role(j)===role(id)).length>=15)return '经典模式每类限 15 张'}
 return ''
}
function saveDeck(){
 const msg=validate(edit)
 if(msg)return toast(msg)
 if(!edit.name.trim())return toast('请输入卡组名称')
 const d={...edit,name:edit.name.trim()};delete d.idx
 if(edit.idx>=defaults.length){custom[edit.idx-defaults.length]=d;selected=edit.idx}
 else{custom.push(d);selected=decks().length-1}
 save('decks',custom);save('journey.selected',selected)
 home();toast('卡组已保存并选用')
}
const cleared=new Set(read('trials.cleared',[]))
function trialList(){
 home()
 const items=DB.trials.map((scene,i)=>{
  const done=cleared.has(scene.name)
  return btn('trial:'+i,art(scene.art)+'<span><small>'+String(i+1).padStart(2,'0')+'<span class="trial-path">　'+scene.path+'</span></small><b>'+scene.name+'</b><span>'+scene.topic+'</span></span>'+
   (done?ic('check'):ic('next')),'trial-entry'+(done?' cleared':''),'aria-label="'+scene.name+(done?' 已通关':'')+'"')
 }).join('')
 dialog('谜题试炼','<div class="trial-progress">一回合内击败敌方英雄 <b>已通关 '+DB.trials.filter(s=>cleared.has(s.name)).length+' / '+DB.trials.length+'</b></div><div class="trial-list">'+items+'</div>','trial-map')
}
function trial(index){
 clearTimeout(timer)
 g=Duel.practice(index)
 screen='duel';app.className='duel';fx.innerHTML=''
 finished=false;answer=null;intent=null;sorting=null;popupReturn=null
 board()
 briefing(true)
}
function briefing(start=false){
 const i=g.trialIndex,scene=DB.trials[i]
 dialog(scene.name,'<div class="trial"><div>'+art(scene.art)+'</div><section><h3>'+scene.topic+'</h3>'+
  '<p>一回合内击败敌方英雄。开局有'+scene.mana+'点战技点，敌方英雄有'+scene.hp+'点生命。</p>'+
  '<p>'+scene.lesson+'</p><details><summary>查看提示</summary>'+scene.hint+'</details></section></div>'+
  '<div class="actions">'+btn('trials','选择关卡','plain')+(start?'':btn('trial:'+i,'重新挑战','plain'))+gold('close',start?'开始试炼':'继续试炼')+'</div>','wide',true)
}
function launch(rematch=false){
 clearTimeout(timer)
 if(!rematch)opponent=challenge()?{...defaults[challenge().deck],hero:challenge().hero,name:challenge().name}:enemy<0?pick(decks().slice(0,defaults.length).filter((d,i)=>i!==selected)):decks()[enemy]
 if(validate(decks()[selected])||validate(opponent))return toast('可用牌不足，请先调整卡组或恢复卡牌')
 g=new Duel([decks()[selected],opponent],undefined,challenge())
 screen='duel';modal.innerHTML='';app.className='duel';fx.innerHTML=''
 finished=false;off=[];answer=null;intent=null;sorting=null;popupReturn=null
 board();mulligan()
}
function mulligan(){
 const hand=g.players[0].hand
 dialog('起手换牌','<p class="guide">'+esc(g.players[0].info.desc||'')+(g.encounter?'　挑战 · '+g.encounter.name+'（第3回合起隔回合行动）':'')+'</p><p class="muted">你是'+(g.first?'后手 · 另获「后手补给」':'先手')+'　｜　点选换牌，长按查看详情</p><div class="choices">'+hand.map((c,i)=>btn('swap:'+i,card(c.id)+'<em>替 换</em>','swap '+(off.includes(i)?'out':''))).join('')+'</div><div class="actions">'+btn('cancelstart','返回大厅','plain')+gold('ready',off.length?'替换 '+off.length+' 张':'全部保留')+'</div>','choice-window',true)
}
function promptChoice(){
 const q=g.choice
 if(q.kind==='scry'){
  sorting??={order:q.cards.map((_,i)=>i),bottom:[]}
  const {order,bottom}=sorting
  dialog('推演牌库','<p class="muted">从左到右抽取。点牌切换牌顶与牌底，箭头排序，长按查看。</p><div class="choices">'+order.map((i,k)=>'<div class="scry">'+btn('flip:'+i,card(q.cards[i].id),'swap')+'<div>'+btn('shift:'+k+':-1',ic('prev'),'plain',k===0?'disabled':'')+btn('flip:'+i,bottom.includes(i)?'牌底':'牌顶',bottom.includes(i)?'plain':'yellow')+btn('shift:'+k+':1',ic('next'),'plain',k===order.length-1?'disabled':'')+'</div></div>').join('')+'</div><div class="actions">'+gold('arrange','确认顺序')+'</div>','choice-window',true)
 }else{
  dialog(({discover:'发现一张牌',discard:'星穹列车 · 弃一张再抽一张',target:'选择第二个目标'})[q.kind],'<div class="choices '+(q.cards.length>4?'many':'')+'">'+q.cards.map((c,i)=>btn('choice:'+i,card(c.id)+(q.kind==='target'?'<b>攻击 '+g.atk(c)+' · 生命 '+c.hp+'</b>':''),'swap')).join('')+'</div>','choice-window',true)
 }
}

function legal(){
 if(!intent)return []
 return intent.u?g.attackTargets(intent.u):g.targets(intent.m)
}
function board(){
 const [p,e]=g.players,turn=g.active&&!g.turn,valid=legal()
 const pending=intent?.k!=null?p.hand[intent.k]:null
 const staged=pending?btn('undo',art(pending.id)+'<b>'+esc(C[pending.id].name)+'</b><small>点此收回</small>','pending-card'+(g.full(p)?' overflow':''),'aria-label="收回'+esc(C[pending.id].name)+'"'):''
 const tag=t=>'<i>'+t+'</i>'
 const toughnessBar=v=>'<span class="toughness '+(v.broken?'fractured':'')+'" aria-label="韧性 '+v.tough+'">'+(v.broken?'击破 · 易伤 '+v.vulnerable:'韧性 '+Array.from({length:v.maxTough},(_,i)=>'<i class="'+(i<v.tough?'lit':'')+'"></i>').join(''))+'</span>'
 const badges=u=>'<span class="badges">'+(!u.hero&&u.maxTough?tag(u.broken?'破'+u.vulnerable:'韧'+u.tough):'')+(u.double?tag('双'):'')+(u.revive?tag('生'+u.revive):'')+(u.follow?tag('追'+u.follow):'')+(u.rites?tag('技'+u.rites.length+'/4'):'')+(u.sh?tag('盾'+u.sh):'')+(u.barrier?tag('屏'): '')+(u.freeze?tag('冻'): '')+(u.ice?tag('冻'):'')+(u.shock?tag('电'+u.shock):'')+(u.wind?tag('风'+u.wind):'')+(u.stealth?tag('隐'):'')+(u.dot?tag('蚀'+u.dot):'')+(u.burn?tag('燃'+u.burn):'')+(u.crown?tag('冕'+u.crown):'')+'</span>'
 const opponent=e.hand.map((c,i)=>'<i style="--i:'+(i-(e.hand.length-1)/2)+'">'+ic('star')+'</i>').join('')
 const hero=a=>'<div class="captain '+(a.i?'opp':'own')+'">'+btn('unit:'+a.hero.uid,art(portrait(a.info))+'<span class="hp">'+a.hero.hp+'</span>'+badges(a.hero),'hero '+(valid.includes(a.hero)?'target':''),'data-uid="'+a.hero.uid+'" aria-label="'+(a.i?'敌方':'己方')+'英雄"')+
 btn('skill:'+a.i,sym(a.path)+'<small>'+(a.power?'✓':'2')+'</small>','skill '+(turn&&!a.i&&!g.skillError()?'ready':'')+(a.power?' spent':''),'aria-label="'+a.path+'回响"')+
 (a.passive?btn('passive:'+a.i,'<b>被动</b><small>'+esc(C[a.passive.id].name)+'</small>','hero-passive'):'')+
 '<div class="hero-label"><b>'+esc(a.info.name)+'</b><small>'+a.path+' · '+(a.i?'AI':'我方')+' · '+g.slots(a)+'/7</small>'+toughnessBar(a.hero)+(a.fortune?'<small>禳命 '+a.fortune+'</small>':'')+'</div></div>'
 const lane=a=>'<div class="lane '+(a.i?'top':'low')+'">'+fields(a)+a.board.map(u=>{
  const active=turn&&(g.attackTargets(u).length>0||C[u.id].aeonSkills?.some((_,i)=>!g.aeonError(u,i)))
  return btn('unit:'+u.uid,'<span class="avatar">'+art(u.id)+'</span><span class="unit-name">'+C[u.id].name+'</span><span class="atk">'+g.atk(u)+'</span><span class="hp '+(u.hp<u.max?'damaged':'')+'">'+u.hp+'</span>'+badges(u)+(kw(u,'嘲讽')?'<em>嘲讽</em>':''),
   'unit '+(active?'ready ':'')+(valid.includes(u)?'target ':'')+(intent?.u===u?'selected ':'')+(kw(u,'嘲讽')?'guard ':'')+(u.freeze||u.ice?'frozen ':'')+(u.spent?'spent':''),
   'data-uid="'+u.uid+'" aria-label="'+C[u.id].name+'"')
 }).join('')+(a.i?'':staged)+'</div>'
 const fields=a=>{
  const tile=(f,special)=>btn(special?'specialField:'+a.i:'boardField:'+f.id,
   '<small>'+(special?'特殊场地效果':'祝福')+'</small>'+(f.id?art(f.id):'<strong>✧</strong>')+'<b>'+esc(f.id?C[f.id].name:f.kind==='flowers'?f.name+' ×'+f.charges:'传送门')+'</b>',
   'field-tile'+(special?' special-field':''))
  return (a.specialField?tile(a.specialField,true):'')+a.fields.map(f=>tile(f,false)).join('')
 }
 const mana=a=>'<div class="mana '+(a.i?'up':'down')+'"><b>'+ic('star')+a.mana+' / '+a.cap+'</b><div>'+Array.from({length:10},(_,k)=>'<i class="'+(k<a.mana?'lit':k<a.cap?'spent':'')+'"></i>').join('')+'</div></div>'
 const deck=a=>btn('pile:'+a.i,ic('deck')+' '+a.deck.length,'pile '+(a.i?'up':'down'),'aria-label="牌库与弃牌堆"')
 app.innerHTML='<div class="boardbg"></div><div class="battletools">'+icon('pause','menu','对战菜单')+icon('log','history','对战日志')+'</div>'+
 (g.practice?btn('briefing',ic('help')+DB.trials[g.trialIndex].name+' · 提示','trial-hint'):'')+
 (g.encounter?btn('forecast','<b>'+g.encounter.name+' · 第'+(3+2*g.stage)+'回合</b><span>'+g.forecast()[0]+'</span>','forecast'):'')+
 '<div class="backs">'+opponent+'</div>'+[p,e].map(a=>hero(a)+lane(a)+mana(a)+deck(a)).join('')+

 '<div class="turn"><small>第 '+g.round+' 回合</small>'+gold('end',turn?(g.practice?'结束试炼':'结束回合'):'对手回合',!turn||!!intent)+'</div>'+
 '<div class="hand '+(p.hand.length>6?'packed':'')+'" style="--cards:'+p.hand.length+'">'+p.hand.map((c,i)=>btn('hand:'+i,card(c.id,turn?g.cost(c):Math.max(0,C[c.id].cost-(c.cut||0))),'handcard '+(turn&&!g.allowed(i)?'use':'')+(intent?.k===i?' staged-slot':''),'style="--i:'+(i-(p.hand.length-1)/2)+'" aria-label="'+C[c.id].name+'"')).join('')+'</div>'+
 (intent?'<div class="aim">'+Rail.targets[intent.m]+btn('undo','取消')+'</div>':'')+
 (answer&&g.turn?'<div class="ai-play">'+art(answer)+'<small>对手打出</small><b>'+C[answer].name+'</b></div>':'')
}
function coords(){
 const m={}
 document.querySelectorAll('[data-uid]').forEach(el=>{const r=el.getBoundingClientRect();m[el.dataset.uid]={x:r.x+r.width/2,y:r.y+r.height/2}})
 return m
}
function effects(events,old){
 const now=coords()
 if(!settings.motion)return
 for(const ev of events){
  const pos=now[ev.uid]||old[ev.uid]
  if(ev.kind==='change'&&pos){
   const f=document.createElement('b');f.textContent=ev.n>0?'+'+ev.n:ev.n
   f.className='float '+(ev.n==='击破'?'break-label':ev.n>0?'green':'')
   f.style.left=pos.x+'px';f.style.top=pos.y+'px';fx.append(f);setTimeout(()=>f.remove(),900)
  }
  if(ev.kind==='attack'){
   const a=old[ev.from],b=old[ev.to]
   if(!a||!b)continue
   const el=$('[data-uid="'+ev.from+'"]')
   el?.animate([{translate:'0 0'},{translate:(b.x-a.x)*.77+'px '+(b.y-a.y)*.77+'px',scale:'1.14'},{translate:'0 0'}],{duration:340,easing:'ease-out'})
   const line=document.createElement('i');line.className='strike'
   line.style.cssText='left:'+a.x+'px;top:'+a.y+'px;width:'+Math.hypot(b.x-a.x,b.y-a.y)+'px;transform:rotate('+Math.atan2(b.y-a.y,b.x-a.x)+'rad)'
   fx.append(line);setTimeout(()=>line.remove(),360)
  }
  if(ev.kind==='enter')$('[data-uid="'+ev.uid+'"]')?.animate([{scale:'.6',opacity:.3},{scale:'1.09'},{scale:'1'}],{duration:320})
  if(ev.kind==='turn'){
   const f=document.createElement('strong');f.textContent=ev.i?'对手回合':'你的回合'
   f.className='newturn';fx.append(f);setTimeout(()=>f.remove(),950)
  }
 }
}
function schedule(){
 clearTimeout(timer)
 if(!g||g.result!==null||modal.innerHTML||g.opening)return
 if(g.choice?.i===0){promptChoice();return}
 if(g.turn||g.choice?.i===1)timer=setTimeout(()=>advance(()=>g.ai()),settings.fast?215:910)
}
function advance(fn){
 clearTimeout(timer)
 const old=coords()
 modal.innerHTML='';intent=null;sorting=null
 const ok=fn()
 if(ok===false)toast('当前行动不可用')
 const ev=g.events.splice(0)
 if(ev.some(v=>v.kind==='turn'))answer=null
 for(const v of ev)if(v.kind==='play'&&v.i)answer=v.id
 const tone=['attack','turn','play'].find(k=>ev.some(v=>v.kind===k))
 if(tone)sound(tone)
 board();effects(ev,old)
 if(g.result!==null)endGame()
 else schedule()
}
function endGame(){
 if(g.practice){
  const win=g.result===0
  sound('finish')
  const i=g.trialIndex,scene=DB.trials[i]
  if(win&&!cleared.has(scene.name)){cleared.add(scene.name);save('trials.cleared',[...cleared])}
  const next=win&&i+1<DB.trials.length
  dialog(win?'试炼通关':'试炼结束','<div class="result">'+mark+'<h3>'+scene.name+'</h3><p>'+(win?scene.result:scene.hint)+'</p></div>'+
   '<div class="actions">'+btn('trials','选择关卡','plain')+btn('trial:'+i,'再试一次',next?'plain':'gold')+
   (next?gold('trial:'+(i+1),'下一关'):btn('home','返回大厅','plain'))+'</div>','wide',true)
  return
 }
 if(!finished){
  finished=true
  records.unshift({d:g.players[0].info.name,e:g.players[1].info.name,result:g.result,round:g.round})
  records=records.slice(0,50);save('records',records)
 }
 sound('finish')
 dialog(['对战胜利','对战失败','平局'][g.result],'<div class="result">'+mark+'<p>'+esc(g.players[0].info.name)+'　VS　'+esc(g.players[1].info.name)+'</p><p class="muted">共 '+g.round+' 回合　·　剩余生命 '+g.players.map(a=>Math.max(0,a.hero.hp)).join(' / ')+'</p></div><div class="actions">'+btn('home','返回大厅','plain')+gold('again','再战一局')+'</div>','',true)
}
function aim(a){intent=a;modal.innerHTML='';board()}
function statusText(u){
 return (u.maxTough?'　韧性 '+u.tough+'/'+u.maxTough:'')+(u.broken?'　已击破 · 易伤 '+u.vulnerable:'')+(u.double?'　双击':'')+(u.burn?'　灼烧 '+u.burn:'')+(u.follow?'　追击 '+u.follow:'')+(u.pierce?'　击破 '+u.pierce:'')+(u.blast?'　扩散 '+u.blast:'')+(u.revive?'　长生 '+u.revive:'')+(u.ice?'　冰冻 · 跳过下一次攻击':'')+(u.shock?'　感电 '+u.shock:'')+(u.wind?'　风化 '+u.wind:'')
}
function unitInfo(u){
 if(!u)return
 if(u.hero){
  const a=g.players[u.i]
  dialog(a.path+'回响',aeon(a.path)+'<p>'+powers[a.path]+'</p><p class="muted">'+(a.unique?'宇宙卡组 · ':'')+esc(a.info.name)+'　生命 '+u.hp+' / '+u.max+'　护盾 '+u.sh+statusText(u)+'</p>')
  return
 }
 const grants=(u.grants||[]).map(id=>'<p>法术 · '+esc(C[id].name)+'　'+esc(C[id].text)+'</p>').join('')
 detail(u.id,'','<p class="yellow">当前攻防 '+g.atk(u)+' / '+u.hp+'（上限 '+u.max+'）　护盾 '+u.sh+statusText(u)+(u.freeze?'　禁锢中':'')+(C[u.id].params?.里程?'　加冕 '+(u.crown||0)+' 次 · 进度 '+u.progress+'/'+C[u.id].params.里程:'')+'</p>'+grants)
}
function aeonPanel(u){
 const d=C[u.id],ready=g.attackTargets(u).length>0
 const options=d.aeonSkills.map((skill,k)=>{
  const reason=u.rites.includes(k)?'已使用':u.i?'敌方技能':g.aeonError(u,k)
  const empty=skill.action==='strike'&&!g.targets('enemy').length
  return btn('castAeon:'+u.uid+':'+k,'<b>'+esc(skill.name)+'</b><small>'+(reason||(empty?'无目标 · 空放':'可使用'))+'</small><span>'+Forge.aeonText(skill)+'</span>','',reason?'disabled':'')
 }).join('')
 const note=u.rites.length===4?(u.casts?'下个己方回合解锁普通攻击':'已解锁普通攻击'):'已用 '+u.rites.length+' / 4　·　本回合已用 '+u.casts+' / 2'
 dialog(d.name,'<div class="aeon-grid">'+options+'</div><div class="actions"><b>'+note+'</b>'+ (ready?gold('aeonAttack:'+u.uid,'普通攻击'):'')+'</div>','wide')
}
function tapUnit(uid){
 const u=g.find(uid)
 if(intent){
  if(legal().includes(u)){
   const {k,b,boost,skill,field,u:src,god,slot}=intent
   advance(()=>god?g.useAeon(god,slot,u):src?g.attack(src,u):skill?g.skill(u,field):g.play(k,u,b,boost))
  }else if(intent.u===u||intent.god===u)aim(null)
  else toast('请选择发光的目标')
 }else if(u?.rites)aeonPanel(u)
 else if(g.turn===0&&g.attackTargets(u).length)aim({u,m:'attack'})
 else unitInfo(u)
}
function hand(k){
 const c=g.players[0].hand[k],id=c.id,d=C[id]
 const message=g.turn?'对手回合':g.allowed(k)
 const price=g.turn?Math.max(0,d.cost-(c.cut||0)):g.cost(c)
 const opts=g.options(id)
 const button=(b,boost,t)=>gold('play:'+k+':'+b+':'+Number(boost),t,!!message||boost&&!!g.allowed(k,boost)||!!(opts&&mode(id,b)&&!g.targets(mode(id,b)).length))
 const buttons=message?'<p class="muted">'+message+'</p>':opts?opts.map((t,b)=>button(b,false,t)).join(''):button(0,false,'打出 · '+price)+(d.extra?Array.from({length:d.extra},(_,i)=>button(0,i+1,'强化 +'+(i+1)+' · '+(price+i+1))).join(''):'')
 const form={corrupt:'错误',restoreForm:'完整'}[d.effects?.[0]?.action]
 const from=form&&g.me.hand.find(c=>Rail.variant(c.id,form))
 const preview=form?'<p class="yellow">'+(from?'将转化「'+esc(C[from.id].name)+'」 → 「'+esc(Rail.variant(from.id,form).name)+'」':'手牌中没有可转化的随从，将抽1张牌。')+'</p>':''
 const skip=mode(id)&&!g.targets(mode(id)).length&&(d.type==='随从'||d.type==='衍生物')
 const guide=d.extra?'<p class="yellow">龙力自在　基础消耗 '+price+' 点。强化 +1 / +2 / +3 分别造成 4 / 5 / 6 点主伤害，再随机命中对应数量的不同敌人。主目标也可能被再次命中。</p>':''
 detail(id,btn('close','收起','plain')+buttons,guide||preview||(skip?'<p class="yellow">没有合适的目标，登场的指向效果将跳过。</p>':''),price)
}
function play(k,b=0,boost=false){
 const id=g.me.hand[k].id,m=mode(id,b)
 if(m&&!Object.hasOwn(Forge.randomModes,m)&&g.targets(m).length)aim({k,m,b,boost})
 else advance(()=>g.play(k,null,b,boost))
}
function skillInfo(i,field){
 const a=g.players[i]
 const msg=i||g.turn?'':g.skillError(field)
 const action=i||g.turn?'':msg?'<p class="muted">'+msg+'</p>':gold('use:'+Number(field),'发动 · '+(field?(C[a.field.id].params.激活??0):2))
 if(field)detail(a.field.id,C[a.field.id].uses?action:'')
 else dialog(a.path+'回响',aeon(a.path)+'<p>'+powers[a.path]+'</p><div class="actions">'+action+'</div>')
}
function toggle(arr,i){const j=arr.indexOf(i);if(j<0)arr.push(i);else arr.splice(j,1)}
function act(v){
 const [a,s,h,z]=v.split(':'),i=Number(s),j=Number(h)
 if(a==='noop'||writing)return
 if(intent?.k!=null&&!modal.innerHTML&&!['undo','unit','pause','log','briefing'].includes(a))return toast('请点选目标，或点击待结算的牌收回')
 sound()
 switch(a){
  case 'vertical':$('#rotate').style.display='none';break
  case 'close':close();break
  case 'home':case 'cancelstart':home();break
  case 'deck':case 'page':{
   const n=Math.ceil(decks().length/4)
   selected=a==='deck'?i:((Math.floor(selected/4)+i+n)%n)*4
   save('journey.selected',selected)
   if(a==='deck'){
    document.querySelectorAll('.banner').forEach(el=>{const on=el.dataset.a===v;el.classList.toggle('chosen',on);el.setAttribute('aria-pressed',on)})
   }else home()
   break
  }
  case 'enemy':dialog('选择对手','<div class="list"><h3>首领挑战　·　第3回合起，每隔一回合行动</h3>'+DB.encounters.map((boss,k)=>btn('vs:'+(-2-k),art(boss.hero)+'<b>'+boss.name+'</b><small>'+boss.script.map(x=>x[0].split(' · ')[0]).join(' → ')+'</small>'+(enemy===-2-k?ic('check'):''),'item')).join('')+'<h3>常规对战</h3>'+ [null,...decks()].map((d,k)=>btn('vs:'+(k-1),(d?art(portrait(d)):ic('shuffle'))+'<b>'+(d?esc(pathLabel(d)):'随机 AI')+'</b>'+(enemy===k-1?ic('check'):''),'item')).join('')+'</div>');break
  case 'vs':enemy=i;home();break
  case 'help':help();break
  case 'settings':preferences();break
  case 'sound':case 'fast':case 'motion':{
   const key=a==='sound'?'audio':a
   settings[key]=!settings[key];save('settings',settings)
   document.body.classList.toggle('still',!settings.motion)
   if(modal.innerHTML)preferences();else home()
   break
  }
  case 'fullscreen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('浏览器不支持全屏'));break
  case 'records':history();break
  case 'library':library(null,-1,{expansion:'踏上旅途'});break
  case 'stars':starDatabase();break
  case 'returnStars':starDatabase();break
  case 'resetStars':for(const k of Object.keys(starFilters))starFilters[k]='';starDatabase();break
  case 'skills':skillList(i);break
  case 'newCard':{
   const hero=catalog.find(c=>c.id===i)
   draft=Forge.createCard(DB.source,hero,hero&&Number.isInteger(j)?Forge.skills(hero)[j]:null)
   creationBase=clone(draft)
   openEditor()
   break
  }
  case 'manage':manage();break
  case 'delete':dialog('删除卡组','<p>确定删除「'+esc(decks()[i].name)+'」吗？</p><div class="actions">'+btn('manage','取消','plain')+gold('confirmdel:'+i,'删除')+'</div>');break
  case 'confirmdel':custom.splice(i-defaults.length,1);enemy=-1;selected=0;save('decks',custom);save('journey.selected',0);home();manage();break
  case 'new':newDeck();break
  case 'build':library({path:s,name:s+'卡组',cards:[],free:!classicReady(s)});break
  case 'edit':library({...decks()[i],name:decks()[i].name+(i<defaults.length?'副本':'')},i);break
  case 'back':
   if(screen==='drafts'){library();break}
   if(edit)dialog('离开构筑','<p>本次未保存的改动将丢失。</p><div class="actions">'+btn('close','继续编辑','plain')+gold('home','离开')+'</div>');else home();break
  case 'format':
   if(!classicReady(edit.path))return toast('当前命途的职业牌不足 15 张，只能自由构筑')
   if(edit.free&&Math.max(classCount(edit),edit.cards.length-classCount(edit))>15)return toast('请先将两类牌各减至 15 张以内')
   edit.free=!edit.free;refresh();toast(edit.free?'自由构筑 · 职业和中立比例不限':'经典构筑 · 职业与中立各 15 张');break
  case 'add':if(canAdd(i))return toast(canAdd(i));edit.cards.push(i);close();refresh();break
  case 'remove':edit.cards.splice(edit.cards.indexOf(i),1);refresh();break
  case 'fill':fillDeck(edit);refresh();break
  case 'clear':edit.cards=[];refresh();break
  case 'save':saveDeck();break
  case 'view':relatedStack=[];openCard(i,false);break
  case 'relatedCard':if(modal.innerHTML)relatedStack.push(modal.innerHTML);openCard(i,true);break
  case 'relatedBack':if(relatedStack.length)modal.innerHTML=relatedStack.pop();break
  case 'modify':openEditor(i);break
  case 'extraEffect':{
   draft.effects.push({when:'play',action:'draw',n:1})
   openEditor(null,$('.edit-form').scrollTop)
   const rows=document.querySelectorAll('.effect-row')
   rows[rows.length-1].scrollIntoView({block:'nearest'})
   break
  }
  case 'extraCustom':{
   draft.effects.push({when:'play',action:'custom',n:1,target:'',label:'自定义效果',custom:[{do:'nop'}]})
   openEditor(null,$('.edit-form').scrollTop)
   const rows=document.querySelectorAll('.effect-row')
   rows[rows.length-1].scrollIntoView({block:'nearest'})
   break
  }
  case 'dropEffect':draft.effects.splice(i,1);openEditor(null,$('.edit-form').scrollTop);break
  case 'linkRelated':{
   const pick=$('#relatedPick'),key=pick?.value
   if(!key)return toast('请选择要关联的卡牌')
   draft.related=[...new Set([...(draft.related||[]),key])]
   const form=$('.edit-form'),scroll=form?form.scrollTop:0
   openEditor(null,scroll)
   break
  }
  case 'unlinkRelated':{
   const list=(draft.related||[]).filter(k=>k!==s)
   if(list.length)draft.related=list;else delete draft.related
   const form=$('.edit-form'),scroll=form?form.scrollTop:0
   openEditor(null,scroll)
   break
  }
  case 'parseEffects':
   try{
    draft=Forge.parseEffects(draft,$('#effectInput').value)
    $('#effectInput').value=''
    openEditor(null,$('.edit-form').scrollTop)
    toast('已生成 '+draft.effects.length+' 条效果，请核对预览')
   }catch(e){$('#parseError').textContent=e.message}
   break
  case 'aiParseEffects':aiParseEffects();break
  case 'expansionTree':expansionTreeDialog();break
  case 'treeJump':{
   const plan=EXPANSION_PLAN[i]
   const preset={expansion:Forge.expansions[i]||''}
   if(j>=0&&plan?.paths[j])preset.path=plan.paths[j][0]
   else if(j===-2)preset.path='中立'
   library(null,-1,preset)
   break
  }
  case 'treeJumpRarity':{
   const preset={expansion:Forge.expansions[i]||''}
   if(EXPANSION_RARITIES[j])preset.rarity=EXPANSION_RARITIES[j][0]
   library(null,-1,preset)
   break
  }
  case 'draftBox':draftsView();break
  case 'draftEdit':openEditor(i);break
  case 'revertDraft':revertDraft(i);break
  case 'keepCard':
   try{
    applyCard(draft)
    const saved=persistPool(),n=getVersions().length
    close();refresh()
    toast(saved?(SUBMIT_MODE?'已存入草稿（共 '+n+' 张），可在草稿箱中统一推送':'已保存，新对局生效'):'当前页面已应用，请导出备份')
   }catch(e){toast(e.message)}
   break
  case 'resetCard':draft=clone(baseOf(draft.id)||creationBase);openEditor();toast('已恢复预览，保存后生效');break
  case 'data':databaseDialog();break
  case 'trash':trashDialog();break
  case 'deletePrompt':case 'restorePrompt':deletionDialog(i);break
  case 'toggleTrash':toggleTrash(i);break
  case 'submitDialog':submitDialog();break
  case 'doSubmit':doSubmit();break
  case 'balanceTips':balanceTips();break
  case 'commitDone':location.reload();break
  case 'copyDB':copyDB();break
  case 'syncDB':syncDB();break
  case 'importDB':$('#dbFile').click();break
  case 'resetDB':stageFile(JSON.stringify(original),'清除本地变更');break
  case 'acceptDB':{
   for(const c of DB.source.slice())if(!baseOf(c.id)&&!stagedCards.some(v=>v.id===c.id)){
    if(pool.includes(C[c.id]))pool.splice(pool.indexOf(C[c.id]),1);delete C[c.id];DB.source.splice(DB.source.indexOf(c),1)
   }
   stagedCards.forEach(applyCard)
   const saved=persistPool()
   close();refresh();toast(saved?'牌库已更新':'已应用，请导出备份')
   break
  }
  case 'exportDB':{
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([dbString()],{type:'application/json'}))
   link.download='cards.json';link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),5000)
   break
  }
  case 'trials':trialList();break
  case 'trial':trial(i);break
  case 'briefing':briefing();break
  case 'start':launch();break
  case 'again':launch(true);break
  case 'swap':toggle(off,i);mulligan();break
  case 'ready':advance(()=>g.mulligan(off));break
  case 'hand':if(intent)aim(null);hand(i);break
  case 'play':play(i,j,Number(z));break
  case 'end':advance(()=>g.end());break
  case 'castAeon':{
   const u=g.find(s)
   if(g.aeonError(u,j))return
   if(C[u.id].aeonSkills[j].action==='strike'&&g.targets('enemy').length)aim({god:u,slot:j,m:'enemy'})
   else advance(()=>g.useAeon(u,j))
   break
  }
  case 'aeonAttack':if(g.attackTargets(g.find(s)).length)aim({u:g.find(s),m:'attack'});break
  case 'unit':tapUnit(s);break
  case 'forecast':dialog(g.encounter.name, '<div class="article">'+g.encounter.script.map((r,i)=>'<p class="'+(i===g.stage%3?'yellow':'')+'">'+(i+1)+'　'+r[0]+'</p>').join('')+'<p>第3回合起，敌方回合开始时隔回合循环执行。召唤需要空位。</p></div>');break
  case 'undo':aim(null);break
  case 'boardField':detail(i);break
  case 'passive':{
   const v=g.players[i].passive
   if(v){
    const r=v.passiveEffect
    dialog('被动英雄技能 · '+esc(C[v.id].name),'<p>'+Forge.triggers[r.when]+'：'+Forge.actions[r.action].replaceAll('{n}',r.n)+'。</p><p class="muted">每方限一个，新被动替换旧被动。不占场上位置。</p>')
   }
   break
  }
  case 'specialField':{
   const f=g.players[i].specialField
   if(f?.id)detail(f.id)
   else if(f?.kind==='flowers')dialog(f.name,'<p>特殊场地 · 英雄生命低于15时恢复5点。剩余 '+f.charges+' 次。</p>')
   else if(f)dialog(f.name,'<p>特殊场地效果 · '+(i?'敌方':'我方')+'控制</p><p>每方限一个，不占场上位置。无法摧毁，可由己方新特殊场地效果替换。</p><p>每个己方回合结束时，随机召唤一个反物质军团随从（星神除外）。</p>')
   break
  }
  case 'skill':case 'field':skillInfo(i,a==='field');break
  case 'use':{
   const m=g.skillMode(!!i)
   if(m)aim({skill:true,field:!!i,m})
   else advance(()=>g.skill(null,!!i))
   break
  }
  case 'pile':{
   const p=g.players[i]
   dialog((i?'对方':'我方')+'牌库','<p>剩余 '+p.deck.length+' 张　·　手牌 '+p.hand.length+' 张　·　弃牌 '+p.grave.length+' 张</p><div class="list">'+p.grave.slice().reverse().map(c=>'<div class="item">'+art(c.id)+C[c.id].name+'</div>').join('')+'</div>')
   break
  }
  case 'pause':dialog('对战暂停','<div class="settings">'+btn('close','继续对战','gold')+btn('help','对战规则','plain')+btn('settings','游戏设置','plain')+(g.practice?btn('trials','选择关卡','plain')+btn('quit','返回大厅','plain'):btn('quit','认输','plain danger'))+'</div>');break
  case 'quit':if(g.practice){home();break}dialog('确认认输','<p>认输后，本局会记录为战败。</p><div class="actions">'+btn('close','继续对战','plain')+gold('surrender','确认认输')+'</div>');break
  case 'surrender':g.result=1;endGame();break
  case 'log':dialog('对战日志','<div class="article log">'+g.logs.slice().reverse().map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>');break
  case 'choice':advance(()=>g.resolve(i));break
  case 'flip':toggle(sorting.bottom,i);promptChoice();break
  case 'shift':{
   const arr=sorting.order;[arr[i],arr[i+j]]=[arr[i+j],arr[i]];promptChoice();break
  }
  case 'arrange':{
   const {order,bottom}=sorting
   advance(()=>g.resolve([...order.filter(k=>!bottom.includes(k)),...order.filter(k=>bottom.includes(k))],order.length-bottom.length))
   break
  }
 }
}

let drag=null,blockClick=0,longPress
function resetPointer(){
 clearTimeout(longPress)
 drag?.ghost?.remove()
 drag=null
 document.querySelectorAll('.drag-target').forEach(el=>el.classList.remove('drag-target'))
}
document.addEventListener('pointerdown',e=>{
 if(screen!=='duel'||!e.isPrimary||e.button!==0)return
 const choice=e.target.closest('.choices .swap')
 if(choice){
  const k=+choice.dataset.a.split(':')[1],entry=(g.opening?g.players[0].hand:g.choice.cards)[k]
  longPress=setTimeout(()=>{
   blockClick=Date.now()+400
   popupReturn=g.opening?mulligan:promptChoice
   detail(entry.id,btn('close','返回选牌','plain'))
  },450)
  return
 }
 if(modal.innerHTML)return
 const el=e.target.closest('.unit,.handcard')
 if(!el)return
 const [,id]=el.dataset.a.split(':'),u=g.find(id)
 if(u)longPress=setTimeout(()=>{resetPointer();blockClick=Date.now()+450;unitInfo(u)},500)
 if(g.turn||!g.active||intent||(!u&&g.allowed(+id))||u&&!g.attackTargets(u).length)return
 drag={x:e.clientX,y:e.clientY,el,id,u}
})
document.addEventListener('pointermove',e=>{
 if(!drag||!e.isPrimary)return
 const {el,x,y,id,u}=drag
 const dx=e.clientX-x,dy=e.clientY-y
 if(!drag.ghost&&Math.hypot(dx,dy)>9){
  clearTimeout(longPress)
  drag.ghost=el.cloneNode(true);drag.ghost.classList.add('ghost')
  fx.append(drag.ghost)
  const m=u?'':mode(g.me.hand[id].id)
  const targets=u?g.attackTargets(u):Object.hasOwn(Forge.randomModes,m)?[]:g.targets(m)
  targets.forEach(t=>$('[data-uid="'+t.uid+'"]')?.classList.add('drag-target'))
 }
 if(drag.ghost){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px'}
})
document.addEventListener('pointerup',e=>{
 clearTimeout(longPress)
 if(!drag?.ghost)return resetPointer()
 const {id,u}=drag;resetPointer();blockClick=Date.now()+300
 const uid=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-uid]')?.dataset.uid,t=g.find(uid)
 if(u){if(g.attackTargets(u).includes(t))advance(()=>g.attack(u,t));return}
 if(e.clientY>app.clientHeight*.8)return
 const c=g.me.hand[id],d=C[c.id]
 if(g.options(c.id)||d.extra&&!g.allowed(+id,1))hand(+id)
 else if(d.target&&!Object.hasOwn(Forge.randomModes,d.target)&&g.targets(mode(c.id)).includes(t))advance(()=>g.play(+id,t))
 else play(+id)
})
document.addEventListener('pointercancel',resetPointer)
document.addEventListener('click',e=>{
 if(Date.now()<blockClick)return
 const el=e.target.closest('[data-a]')
 if(el&&!el.disabled)act(el.dataset.a)
 else if(!el&&intent)aim(null)
})
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return
 if($('#modal [data-a="close"]'))close()
 else if(modal.innerHTML)return
 else if(intent)aim(null)
 else if(g)act('pause')
 else if(screen==='library'||screen==='drafts')act('back')
})
document.body.classList.toggle('still',!settings.motion)
restoreDrafts()
custom=custom.filter(d=>d?.cards?.length===30&&d.cards.every(id=>C[id])&&powers[d.path])
selected=Math.max(0,Math.min(selected,decks().length-1))
if(location.hash==='#cards')library()
else home()
}
