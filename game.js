'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n.toLocaleString('ja-JP'), yen=n=>fmt(n)+'万円', sign=n=>(n>0?'＋':n<0?'−':'')+fmt(Math.abs(n)),diff=n=>sign(n)+'万円';
const colored=n=>`<b class="${n>0?'gain':n<0?'loss':''}">${diff(n)}</b>`;
const sleep=n=>new Promise(r=>setTimeout(r,n)), url=id=>'art/'+id+'.webp';
const art=(id,cl='')=>`<img src="${url(id)}" class="${cl}" alt="" draggable="false">`;
const icon=id=>art('icon'+id,'ico'),car=(p,cls='')=>art('car'+p.car,'car '+cls);
const glyph={
 sound:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
 rise:'<path d="M3 12l9-8 9 8v6l-9-8-9 8Z" fill="#fff6a1" stroke="#995100" stroke-width="1"/><path d="m3 19 9-8 9 8v4l-9-7-9 7Z" fill="#ffbf13" stroke="#995100" stroke-width="1"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
 people:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2m0-17a4 4 0 0 1 0 8m2 2q4 1 4 6"/>',
 pin:'<path d="M12 22C9 19 3.7 13 3.7 9a8.3 8.3 0 1 1 16.6 0c0 4-5.3 10-8.3 13Z" fill="currentColor" stroke="none"/><circle cx="12" cy="9.5" r="3.4" fill="white" stroke="none"/>',
 chart:'<path d="M4 20v-7M12 20V5M20 20V9" stroke-width="5"/>',
 help:'<path d="M7 8a5 5 0 1 1 8 4c-2 1-3 2-3 4M12 20v.2" stroke-width="3.3"/>',
 edit:'<path d="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z"/>'
};
const svg=t=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyph[t]}</svg>`;
const button=(action,txt,cls='',disabled=false,aria='')=>`<button data-a="${action}" class="${cls}" ${disabled?'disabled':''} ${aria?'aria-label="'+esc(aria)+'"':''}>${txt}</button>`;
const go=(a,t,d=false)=>button(a,t,'mainBtn',d);
const row=(t,v,cl='')=>`<div class="row ${cl}"><span>${t}</span><strong>${v}</strong></div>`;
const stat=(t,v,ic)=>`<div class="stat">${icon(ic)}<span>${t}<b>${v}</b></span></div>`;
const note=t=>`<p class="note">${t}</p>`;
const storeKey='moneyport-town-1';
const pref={sound:true,fast:false,speech:false};
let G,view='',busy=false,draft=null,qty=1,bidOpen=false,silentSave=false,lock=0,timer,audio;
try{const s=JSON.parse(localStorage.getItem(storeKey));if(s?.G?.players?.length&&(s.G.tiles||s.G.voyage)){G=s.G;Object.assign(pref,s.pref)}}catch{}
if(!G)G=setupGame();
function save(){try{localStorage.setItem(storeKey,JSON.stringify({G,pref}))}catch{if(!silentSave){silentSave=true;notice('このブラウザでは自動保存できません')}}}
const P=()=>cur(G),lobby=()=>G.phase==='lobby',nameOf=p=>esc(p.name),stopOf=(p=P(),year=G.year)=>visit(G,p,year);
const speed=()=>pref.fast||matchMedia('(prefers-reduced-motion: reduce)').matches;
function sound(type){
 if(!pref.sound)return;
 try{
  const c=audio??=new (window.AudioContext||window.webkitAudioContext)();if(c.state==='suspended')c.resume();
  const arr={win:[523,659,784,1046],bad:[329,247,196],hop:[540,860],tick:[660],tap:[430],buy:[720,1160],next:[392,523,659],gold:[392,523,659,784,1046,1318]}[type];
  arr.forEach((f,i)=>{const o=c.createOscillator(),a=c.createGain(),t=c.currentTime+i*(type==='hop'?.045:.09);o.type=type==='bad'?'triangle':'sine';o.frequency.value=f;
   a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(.08,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+(['tap','tick'].includes(type)?.08:.29));o.connect(a).connect(c.destination);o.start(t);o.stop(t+.3)});
 }catch{}
}
function say(text){if(!('speechSynthesis' in window))return;speechSynthesis.cancel();if(!text)return;const u=new SpeechSynthesisUtterance(text);u.lang='ja-JP';u.rate=.98;speechSynthesis.speak(u)}
function confetti(){
 if(speed())return;const d=$('#party');
 d.innerHTML=Array.from({length:50},(_,i)=>`<i style="left:${rnd(100)}%;animation-delay:${rnd(60)/100}s;background:${['#f9524d','#ffd94d','#64e7fc','#ffc63c','#41d98f'][i%5]};--dx:${rnd(170)-85}px"></i>`).join('');
 setTimeout(()=>d.innerHTML='',2800)
}
function notice(t){const e=$('#notice');clearTimeout(timer);e.textContent=t;e.hidden=false;timer=setTimeout(()=>e.hidden=true,2400)}
// A single valuation for the live strip, the detailed table and final settlement.
function standings(){
 const a=ordered(G).map(p=>({p,value:worth(G,p)}));
 const focus=G.phase==='auction'?G.players[G.auction.bids.length]:G.phase==='rally'?(G.players[G.rally.picks.length]||P()):P();
 return a.map(({p,value})=>({p,value,rank:a.findIndex(r=>r.value===value)+1,
  gap:a[0].value-value,me:p===focus,tied:a.filter(r=>r.value===value).length>1}));
}
function rankLine(){
 const me=standings().find(r=>r.me);
 const name=nameOf(me.p);
 if(G.players.length===1)return '純資産 '+yen(me.value);
 return `<span>${name}　純資産 ${me.tied?'同率':''}${me.rank}位</span><b>${me.gap?'首位まで '+yen(me.gap):me.tied?'同率トップ':'トップ！'}</b>`;
}
function strip(inPanel=false){
 const list=standings(),count=list.length;
 const wide=count>5?' dual':'';
 const body=list.map(({p,value,rank,me,tied})=>`<span class="place${me?' playing':''}${rank===1?' leading':''}" aria-label="${nameOf(p)} ${tied?'同率':''}${rank}位　純資産${yen(value)}">
 <span class="name"><i>${rank}<small>位</small></i><span>${nameOf(p)}</span></span>
 <b class="${value<0?'loss':''}">${String(Math.abs(value)).length>4?value:fmt(value)}<small>万</small></b></span>`).join('');
 const cells=`<span class="stripCells${wide}" style="--num:${count};--cols:${count>5?Math.ceil(count/2):count}">${body}</span>`;
 if(inPanel)return `<div class="sheetStrip" aria-label="純資産の順位"><div class="rankLine">${rankLine()}</div>${cells}</div>`;
 return button(lobby()?'setup':'rank',cells,'showRanks',false,'純資産の順位　'+list.map(r=>r.rank+'位 '+r.p.name+' '+yen(r.value)).join('、'));
}
const modal=$('#sheet');
function panel(title,body,key,foot='',back='close',voice=''){
 view=key;modal.dataset.view=key;
 modal.innerHTML=`<header><h2 id="title">${title}</h2>${voice?button('say',svg('sound'),'round',false,'読み上げ'):''}${back?button(back,svg('close'),'round',false,'とじる'):''}</header>${!lobby()&&key!=='setup'?strip(true):''}<section class="body">${body}</section>${foot?'<footer>'+foot+'</footer>':''}`;
 if(!modal.open)modal.showModal();modal.dataset.voice=voice;modal.querySelector('.body').scrollTop=0;
 if(pref.speech&&voice)say(voice);
}
function clear(){if(modal.open)modal.close();view='';say('')}
function render(){
 clear();
 const p=P(),l=lobby(),y=G.year,n=G.years;
 $('#game').className=l?'intro':'';
 $('#game').dataset.count=G.players.length;
 $('#standings').innerHTML=strip();
 $('#bar').innerHTML=`<h1>${icon(8)}<span>マネーポート<em>!</em></span></h1>
 <div class="clock"><b>${y}<small> 年目</small></b><span>／ ${n}年</span><div class="ticks">${Array.from({length:n},(_,i)=>'<i class="'+(i<y?'on':'')+'"></i>').join('')}</div></div>
 <nav>${button(l?'setup':'rank',svg('people')+G.players.length+'人'+(l?svg('edit'):''),'people',false,l?'人数・名前を設定':'全員の順位')+button('sound',svg(pref.sound?'sound':'mute'),'round sound',false,pref.sound?'音を消す':'音を出す')+button('help',svg('help'),'round ask',false,'遊び方')+button('menu',svg('menu'),'round',false,'メニュー')}</nav>`;
 drawMap();
 const j=JOBS[p.job],job=j?j.name:'就職前';
 $('#active').innerHTML=button(l?'setup':'book:'+p.id,`${car(p)}<div class="pinfo"><strong>${nameOf(p)}<small>の番</small></strong><span>${job}</span></div>
 <div class="balance"><span>手持ちのお金</span><b class="${p.cash<0?'loss':''}">${fmt(p.cash)}<small> 万円</small></b></div>`,'balanceBox')+
 button(l?'setup':'rank',l?icon(6)+'<span>'+G.players.length+'人設定</span>':
     `<strong><small>純資産 </small>${standings().find(r=>r.me).rank}位</strong><small>${gapLabel()}</small>`,'rankMob');
 const tools=[['jobs',5,j?'転職':'就職'],['stock',3,'株'],['realty',4,'不動産'],['book:'+p.id,7,'家計簿']];
 const wheel=`<button class="spin" data-a="spin" aria-label="${l?'ゲームを始める':'ルーレットをまわす'}"><i class="disc">${[1,2,3,4,5,6].map((x,i)=>`<b style="--n:${i}">${x}</b>`).join('')}</i><i class="marker"></i><span>${l?'はじめる':'まわす'}</span></button>`;
 const icons=tools.map(([a,id,t])=>button(a,icon(id)+'<b>'+t+'</b>','tool'));
 $('#controls').innerHTML=`<div class="dock">${icons.slice(0,2).join('')}${wheel}${icons.slice(2).join('')}</div>`;
 $('#side').innerHTML=`<section class="scores"><div class="heading">${icon(6)}<b>純資産ランキング</b></div><div class="rankLine">${rankLine()}</div>${ranking()}
 ${button(l?'setup':'rank',l?svg('people')+'人数・名前を設定':'くわしい順位','sideBtn')}</section>
 <section class="bulletin"><b>${svg('chart')} マーケット</b>
 <div class="stockline">${COMPANIES.map((c,i)=>button('stock:'+i,`<span>${c.name}</span><b>${price(G,i)}万</b>${rateTag(G.last[i])}`)).join('')}</div></section>`;
}
function gapLabel(){
 const r=standings().find(t=>t.me);
 return G.players.length===1?'くわしく':r.gap?'首位と'+fmt(r.gap)+'万差':r.tied?'同率首位':'トップ';
}
const rateTag=n=>`<span class="rate ${n>0?'gain':n<0?'loss':''}">${sign(n)}%</span>`;
function ranking(full=false){
 return `<div class="ranks">${standings().map(({p:q,value:v,rank:pos,me})=>{
 return button('book:'+q.id,`<i>${pos}位</i>${car(q)}<span>${nameOf(q)}${full?'<small>'+(JOBS[q.job]?.name||'就職前')+'</small>':''}</span><b>${fmt(v)}<small>万</small></b>`,me?'me':'')
 }).join('')}</div>`;
}
// One course through each landscape. The high-stakes route takes a second road.
const paths=[
 [[14,78],[43,74],[78,78],[86,56],[54,54],[19,53],[45,33]],
 [[51,78],[17,74],[24,52],[14,32],[50,37],[84,30],[80,55]],
 [[14,77],[25,55],[15,32],[50,40],[84,32],[76,55],[86,78]],
 [[84,76],[56,62],[27,76],[14,54],[32,34],[66,33],[85,51]],
 [[15,76],[48,77],[84,73],[71,52],[85,32],[50,35],[19,47]],
 [[53,77],[83,66],[84,39],[54,51],[26,34],[14,56],[22,78]],
 [[16,78],[17,54],[44,38],[75,33],[86,55],[74,77],[48,61]],
 [[85,78],[77,52],[48,60],[21,78],[14,52],[31,31],[66,32]],
 [[16,73],[51,77],[84,67],[71,44],[37,56],[14,33],[48,31]],
 [[50,77],[83,76],[86,54],[62,32],[34,37],[15,57],[40,58]],
 [[15,77],[40,57],[69,77],[86,52],[76,32],[45,34],[15,46]],
 [[17,76],[50,78],[83,75],[85,47],[50,32],[15,47],[50,56]]
];
const theme=[
 ['#077eb1','#034674','#faac3b','sea'],
 ['#396ba9','#272363','#67dbfb','snow'],
 ['#c0652d','#6b2939','#ea9933','sand'],
 ['#038c9e','#044b64','#0bcdbd','sea'],
 ['#bd557e','#693258','#fa89a1','petals'],
 ['#bc551d','#67321d','#ee823d','sand'],
 ['#027f97','#154272','#37bcd8','sea'],
 ['#5237a1','#161b53','#ed61d0','neon'],
 ['#25899e','#21476b','#94e6da','sky'],
 ['#9b3340','#331e4d','#fa6235','fire'],
 ['#228276','#084457','#787675','train'],
 ['#433e9d','#171443','#a982ff','stars']
];
const roadNames=['こつこつ','大勝負'];
const roadFor=(d,lane)=>lane?paths[(d+5)%paths.length].map(([x,y])=>[100-x,y]):paths[d];
const loc=(n,points=roadFor(stopOf().world,stopOf().lane))=>`left:${points[n][0]}%;top:${points[n][1]}%`;
const mapGlyph='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2ZM8 3v15M16 6v15"/></svg>';
const tileArt={plus:0,minus:1,family:6,chance:2};
const titleOf=(k,c)=>k==='start'?'出発':k==='step'?'上級職':k==='chance'?'チャンス':k==='family'?'みんな':sign(c.amount)+'万';
function roadShape(pts){
 let path='M'+pts[0].join(' ');
 for(let i=1;i<pts.length;i++){
  const [x,y]=pts[i], [u,v]=pts[i-1], curve=i%2?0.13:-0.13;
  path+=` Q${(u+x)/2+curve*(v-y)} ${(v+y)/2+curve*(x-u)} ${x} ${y}`;
 }
 return path;
}
function dust(kind){
 if(speed()||kind==='train')return '';
 return `<div aria-hidden="true" class="dust ${kind}">${Array.from({length:14},(_,i)=>`<i style="left:${(i*37+6)%98}%;top:${(i*47+22)%96}%;--lag:-${i*.73}s;--dur:${3+(i%5)}s"></i>`).join('')}</div>`
}
function drawMap(animate=false){
 const {world:d,lane,face}=stopOf(),pts=roadFor(d,lane),path=roadShape(pts);
 const [light,dark,road,kind]=theme[d],map=$('#map');
 document.body.style.setProperty('--sea',light);document.body.style.setProperty('--deep',dark);
 map.style.setProperty('--road',road);map.dataset.land=kind;map.dataset.lane=lane;
 const html=pts.map(([x,y],i)=>{
  const {type:k,card}=i?landing(G,P(),i):{type:'start'};
  const label=titleOf(k,card);
  const others=i?G.players.filter(q=>{if(q===P())return false;const s=stopOf(q);return s.world===d&&s.lane===lane&&s.face===i}):[];
  return `<button data-a="tile:${i}" data-id="${i}" class="tile ${k} ${i===face?'here':''} ${i<face?'past':''}" style="${loc(i,pts)};--tilt:${[-3,3,-3,4,-2,3,-2][i]}deg" aria-label="${i?i+'マス目　'+(k==='step'?'ステップアップ・上級職':label):'出発地点　旅の地図'}">
  ${i?'<span class="face">'+i+'</span>':''}${!i?'':k==='step'?svg('rise'):icon(tileArt[k])}<b>${label}</b>${others.length?`<span class="visitor">${car(others[0])}${others.length>1?'<i>'+others.length+'</i>':''}</span>`:''}</button>`;
 }).join('');
 const lanes=roadNames.map((t,i)=>`<button data-a="lane:${i}" aria-pressed="${i===lane}" class="${i===lane?'selected':''}">${i===lane?'<span>✓</span>':''}${t}</button>`).join('');
 map.innerHTML=`<div class="scene${animate&&!speed()?' flyIn':''}" style="background-image:url('${url('world'+d)}')"></div>${dust(kind)}
 <div class="where">${button('route',svg('pin')+'<b>'+DISTRICTS[d]+'</b>','sign')}${bonusButton()}${button('route',mapGlyph+(d===MOON?'旅の地図':'行き先を選ぶ'),'atlasBtn')}</div>
 <div class="track${animate&&!speed()?' arrive':''}">
 <svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" class="edge"/><path d="${path}" class="lane"/><path d="${path}" class="line"/></svg>
 ${html}<div class="driver" style="${loc(face,pts)}">${car(P())}</div></div>
 <div class="laneSwitch" role="group" aria-label="コース選択">${lanes}</div>`;
}
function tileInfo(i){
 if(!i)return guideMap();
 const {type:k,card:c}=landing(G,P(),i);
 if(k==='step')return careerPanel(true,i);
 const title=k==='plus'?'収入マス':k==='minus'?'支出マス':k==='family'?'みんなのマス':'チャンスマス';
 const body=`<div class="center">${icon(tileArt[k])}<h3>${c.title}</h3></div><p>${c.text}</p>
 ${c.choices?c.choices.map((o,i)=>option(o,i,true)).join(''):row(c.all?'全員に反映':'止まると',colored(c.amount))}
 ${note(DISTRICTS[stopOf().world]+'・'+roadNames[stopOf().lane]+'で「'+i+'」が出たらここに到着！')}`;
 panel(title,body,'tile',go('close','マップにもどる'))
}
function postcard(d,label,action=''){
 const css=`style="background-image:linear-gradient(transparent 35%,#021e45ed),url('${url('world'+d)}')"`;
 return `<${action?'button data-a="'+action+'"':'div'} class="postcard" ${css}><span>${label}</span><b>${DISTRICTS[d]}</b></${action?'button':'div'}>`;
}
function guideMap(){
 const p=P(),current=stopOf(),final=G.year===G.years;
 const taken=p.itinerary.filter(a=>a.face);
 const list=DISTRICTS.map((name,i)=>{
  const past=taken.find(a=>a.world===i),same=i===current.world;
  const can=!final&&i!==MOON&&!past&&!same&&mayTravel(G,p);
  const tag=same?'現在地':past?'訪問済':i===MOON?'最終年':final?'未訪問':'ここへ行く';
  const ctl=postcard(i,tag,can?'world:'+i:same?'close':'');
  return `<div class="destination ${same?'now':past?'visited':''}">${ctl}</div>`;
 }).join('');
 panel('旅の地図',`<div class="atlasHint"><b>${nameOf(p)} ・ ${G.year}年目 ／ ${G.years}年</b>
 <p>${final?'最後の年は全員で月面都市へ！':'行きたい場所をタップ！ まわす前なら何度でも選び直せるよ。１度遊んだ場所は次の年から選べないよ。'}</p></div>
 <div class="destinations">${list}</div>
 ${note('最終年は月面都市へ。勝負は最後の純資産で決まるよ。')}`,'route',go('close','マップにもどる'))
}
function travelLog(p){
 stopOf(p);
 const stops=p.itinerary.filter(a=>a.face);
 if(!stops.length)return '';
 return `<h3>旅のきろく ・ 累計${p.pos}マス</h3><div class="travelLog">${stops.map(o=>`<div>${art('world'+o.world)}<span>${DISTRICTS[o.world]}<small>${roadNames[o.lane]}・${o.face}マス　${esc(o.title)}</small></span>${o.delta?colored(o.delta):''}</div>`).join('')}</div>`;
}
function arrive(){
 const spot=stopOf();
 if(!speed()&&$('#map').animate)$('#map').animate([{opacity:.5,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:410,easing:'ease-out'});
 notice(P().name+' ・ '+DISTRICTS[spot.world]+'に到着！');
}
function settings(fresh=true){
 if(fresh)draft={names:defaults.map((n,i)=>G.players[i]?.name||n),count:G.players.length,years:G.years};
 const d=draft;
 panel('みんなで遊ぶ',`<div class="row"><b>あそぶ人数</b><div class="counter">${button('count:-1','−','',d.count===1,'ひとり減らす')}<strong>${d.count}人</strong>${button('count:1','＋','',d.count===8,'ひとり増やす')}</div></div>
 <div class="segments">${[5,8,12].map((n,i)=>button('years:'+n,['さくっと','ふつう','じっくり'][i]+'<br>'+n+'年',d.years===n?'selected':'')).join('')}</div>
 ${note('１人300万円から出発。最後に手元に残ったお金で勝負！ スマホ１台を順番に回し、１人１年に１回まわそう。毎年新しい土地を巡り、最後は月面都市へ！')}
 <div class="roster">${d.names.slice(0,d.count).map((n,i)=>`<label>${car({car:i})}<input data-person="${i}" value="${esc(n)}" aria-label="${i+1}人目の名前" maxlength="7" autocomplete="off" placeholder="名前"></label>`).join('')}</div>
 ${!lobby()&&G.phase!=='finish'?'<p class="loss">新しく始めると、今のゲームは上書きされます。</p>':''}`,'setup',go('start',!lobby()&&G.phase!=='finish'?'上書きしてはじめる':'就職先をえらぶ'))
}
function pathLabel(id){
 const i=lineOf(id),base=i<CAREERS?i:SPECIAL_START+i-CAREERS;
 const ids=i<CAREERS?[i,i+CAREERS,i+2*CAREERS]:[base,base+SPECIAL.length];
 return ids.map(x=>`<span class="${x===id?'on':''}">${JOBS[x].name}</span>`).join('<i>›</i>');
}
function careerPanel(preview=false,dist=0){
 const p=P(),job=JOBS[p.job],deal=job?offer(G,p):null;
 const where=preview?(dist>0?(dist<=6?'「'+dist+'」が出ると到着！':'あと'+dist+'マス'):dist?'通り過ぎたマス':'いまいるマス'):nameOf(p)+'・'+G.roll+'マス進んだ！';
 const hero=`<div class="careerHero">${svg('rise')}<div><small>${where}</small><h3>${job?job.name+'　'+yen(jobBase(G,p,p.job)):'どの仕事からでも挑戦！'}</h3></div></div>`;
 const choices=`<h3 class="stepHead">新しい仕事に転職 <small>転職費０円</small></h3><div class="specialGrid">${SPECIAL.map((j,i)=>{
    const id=SPECIAL_START+i,same=lineOf(id)===lineOf(p.job);
    const inside=`<b>${j.name}</b><strong>${same?'勤務中':'年収 '+yen(jobBase(G,p,id))}</strong><span>${j.note}</span><small>次は${j.senior}</small>`;
    return preview||same?`<div class="special${same?' current':''}">${inside}</div>`:button('special:'+i,inside,'special');
 }).join('')}</div>`;
 const explain=note('年収は変動給を除いた金額。別の仕事に転職すると勤続年数は１年目から。');
 const routes=`<div class="paths">${BASE_JOBS.map((_,id)=>'<div class="careerPath">'+pathLabel(id)+'</div>').join('')}</div>`;
 if(!job)return panel('ステップアップマス',hero+choices+explain+'<h3>今の仕事で昇格</h3>'+note('青い「上級職」に止まると、昇格・転職・一時金のどれかを選べるよ。昇格は年収が１回目に80万円、２回目にさらに120万円アップ！')+routes,'tile',go('close','マップにもどる'));
 const next=deal?JOBS[deal.next]:null;
 const line=`<div class="careerPath">${pathLabel(p.job)}</div>`;
 const keep=deal?`<b>${next.name}に昇格</b><span>年収 ${yen(deal.gross)} ・ 手取り＋${yen(deal.net)}／年</span>`:'';
 const cash=`<b>${deal?'今の仕事を続ける':'最上級職を続ける'}</b><span>今回だけ　${deal?'一時金':'特別賞与'}＋${yen(STAY_BONUS)}</span>`;
 const action=(cmd,html,cls='')=>preview?`<div class="decision ${cls}">${html}</div>`:button(cmd,html,'decision '+cls);
 const body=hero+choices+`<h3 class="stepHead">今の仕事を生かす <small>昇給を引き継ぐ</small></h3>`+
 (deal?action('option:0',keep,'promote'):'')+action('option:1',cash)+explain+line;
 panel(preview?'ステップアップマス':'ステップアップ！',body,preview?'tile':'step',
  preview?go('close','マップにもどる'):'',preview?'close':'',
  preview?'':p.name+'、ステップアップ！'+(deal?next.name+'に昇格すると、毎年の手取りが'+yen(deal.net)+'増えるよ。':'')+'今の仕事を続けて120万円を受け取るか、別の仕事に転職することもできるよ。')
}
function specialist(i){
 const p=P(),id=SPECIAL_START+i,j=JOBS[id];
 if(!G.card?.step||G.phase!=='event'||!SPECIAL[i]||lineOf(p.job)===lineOf(id))return;
 const a=jobBase(G,p,p.job),b=jobBase(G,p,id);
 panel(j.name+'に転職する？',`<div class="careerHero">${svg('rise')}<div><small>転職費０円 ・ 今年から</small><h3>${j.name}</h3></div></div>
 <div class="payCompare">${row('今の年収',yen(a))}${row('転職後の年収',yen(b),'newPay')}${row('手取りの差（年）',colored(takeHome(b)-takeHome(a)),'total')}</div>
 <p>${j.note}</p>${note('変動給は別に計算するよ。これまでの昇給はリセット。次の上級職マスで'+j.senior+'に昇格できるよ。')}
 ${button('backstep','ほかの仕事と比べる','soft')}`,'specialist',go('option:'+(2+i),j.name+'になる'),'backstep')
}
function jobs(){
 const p=P(),first=p.job<0,locked=p.switched===G.year&&!first;
 const title=first?'はじめての就職':'転職センター';
 panel(title,`<div class="introLine">${car(p)}<div><h3>${nameOf(p)}の仕事</h3><p>${first?'就職した年から給料が出るよ。':locked?'次の年から転職できるよ。':'転職費は35万円。昇給はリセット。'}</p></div></div>
 ${note('年収の20％を税・社会保険として、毎年の生活費に'+yen(G.cost)+'を引きます。下の金額は変動給を含まない目安です。')}
 ${!first?`<div class="currentPath"><b>今の仕事　${JOBS[p.job].name}</b><div class="careerPath">${pathLabel(p.job)}</div>${note(higherJob(p.job)==null?'最上級職だよ。上級職マスで特別賞与120万円か別の専門職を選べるよ。':'上級職マスでは今の仕事で昇格するか、医師などに転職できるよ。')}</div>`:note('青い「上級職」マスで昇格！ どの仕事からでも医師や弁護士に転職できるよ。')}
 ${BASE_JOBS.map((j,i)=>{const base=jobBase(G,p,lineOf(p.job)===i?p.job:i),net=base-round(base*.2)-G.cost;
 return button('hire:'+i,`<div class="row"><strong>${j.name}</strong><span class="tag">${lineOf(p.job)===i?(p.job===i?'勤務中':'上級職に勤務中'):j.kind}</span></div><p>${j.note}</p><span class="pathHint">上級職　${JOBS[i+CAREERS].name} › ${JOBS[i+2*CAREERS].name}</span>${row('年収 '+yen(base),'残り '+yen(net))}`,'box pick',!first&&(locked||lineOf(p.job)===i||p.cash<35))}).join('')}
 ${!first&&p.cash<35?note('転職費の35万円が必要です。'):''}`,'jobs',lobby()?go('setup','人数を決めてはじめる'):'',G.phase==='choose'?'':'close')
}
function confirmJob(i){
 const p=P(),first=p.job<0,j=JOBS[i],newPay=jobBase(G,p,i);
 if(lobby())return settings();
 if(!BASE_JOBS[i]||lineOf(p.job)===i)return;
 if(first){if(staff(G,p,i)){G.phase='board';save();render();sound('win');
   if(bonusPending){const k=bonusPending;bonusPending='';bonusMode(k)}
   else notice(j.name+'に就職！ ガチャも選べるよ')}return}
 panel('転職する？',`<h3>${j.name}</h3><p>${j.note}</p>${row('今の年収',yen(jobBase(G,p,p.job)))}${row('転職後の年収',yen(newPay))}${row('引っ越し・研修費',colored(-35))}${note('変動給は別に計算します。今までの昇給と上級職は引き継げません。')}`,'hire',go('takejob:'+i,'35万円で転職する',p.cash<35),'jobs')
}
function book(id){
 const p=G.players[id],a=assets(G,p),f=p.breakdown||a;
 panel(nameOf(p)+'の家計簿',`<div class="introLine">${car(p)}<div><p>${JOBS[p.job]?.name||'就職前'} ・ ${G.year}年目</p><h3>手持ち ${yen(p.cash)}</h3></div></div>
 <div class="box">${p.breakdown?row('売却前の現金',yen(f.cash)):''}${row('株の手取り',yen(f.stocks))}${row('不動産の売却手取り',yen(f.property))}${row('残りのローン',colored(-f.debt))}${row(p.breakdown?'最終金額':'今すべて売ると',yen(a.total),'total')}</div>
 ${!p.breakdown&&p.job>=0?`<h3>年間の収支見込み</h3>${row('年収（変動給を除く）',yen(jobBase(G,p,p.job)))}${row('税・社会保険',colored(-round(jobBase(G,p,p.job)*.2)))}${row('生活費',colored(-G.cost))}
 ${row('１年で残るお金',colored(jobBase(G,p,p.job)-round(jobBase(G,p,p.job)*.2)-G.cost),'total')}${note('株・不動産とマスの収支は別に加算。赤字のまま年を終えると、赤字額の６％の利息がかかるよ。')}`:''}
 ${travelLog(p)}<h3>入出金の記録</h3>
 <div class="gridList">${p.ledger.slice().reverse().map(e=>row(e.year+'年目　'+esc(e.name),colored(e.delta))).join('')}${row('スタート資金','300万円')}</div>`,'book',go('close','もどる'))
}
function rank(){
 panel('純資産ランキング',`${note('今すべて売って、税・手数料・ローンを引いた金額。タップで家計簿を見よう。')}${ranking(true)}
 <div class="gridList">${G.players.map(q=>row(nameOf(q),DISTRICTS[stopOf(q).world]+'・累計'+q.pos+'マス')).join('')}</div>`,'rank')
}
function spark(a){
 if(a.length===1)return '<span class="empty">初値</span>';
 const hi=Math.max(...a),lo=Math.min(...a);
 return `<svg class="spark" viewBox="0 0 96 36"><path d="M1 33H95" stroke="#d2e2e4" stroke-dasharray="3 3"/><polyline fill="none" stroke="${last(a)>=a[0]?'#009464':'#df443f'}" stroke-linejoin="round" stroke-width="3.5" points="${a.map((v,i)=>[4+i*88/(a.length-1),31-26*(v-lo)/(hi-lo||1)].join(',')).join(' ')}"/></svg>`
}
function stocks(){
 const p=P();
 panel('株の取引所',`${row('手持ち',yen(p.cash),'total')}${note('１口から売買できるよ。毎年末に全員の株価が同時に動くよ。')}
 ${COMPANIES.map((c,i)=>button('stock:'+i,`<div class="flex"><div><h3>${c.name}</h3><b>１口 ${yen(price(G,i))}　${rateTag(G.last[i])}</b></div>${spark(G.quotes[i])}</div>
 <p>${c.desc}</p>${row('年配当 '+c.rate+'%','保有 '+p.stocks[i].qty+'口')}`,'box pick')).join('')}
 ${note('売買ごとに手数料１％（最低１万円）。売却益には20％の税。配当は年末の値動き前に受け取ります。')}`,'stock',lobby()?go('setup','ゲームをはじめる'):'')
}
function quote(i,s=false,q=1){
 const p=P(),c=COMPANIES[i],a=p.stocks[i],max=s?a.qty:Math.floor(Math.max(0,p.cash)/price(G,i));
 qty=clip(q,1,Math.max(1,max));const d=shareDeal(G,p,i,qty,s);
 const act='quote:'+i+':'+Number(s)+':';
 panel(c.name,`${row('１口 '+yen(price(G,i)),rateTag(G.last[i]))}
 <div class="box">${row('手持ち',yen(p.cash))}${row('保有 '+a.qty+'口','取得費 '+yen(a.cost))}${a.qty?row('今売った場合の損益',colored(shareDeal(G,p,i,a.qty,true).net)):''}
 ${note('株価の推移（万円）　'+G.quotes[i].join(' ／ '))}</div>
 <div class="segments">${button('quote:'+i+':0:1','買う',!s?'selected':'')+button('quote:'+i+':1:1','売る',s?'selected':'',!a.qty)}</div>
 <div class="counter">${button(act+(qty-1),'−','',qty<=1,'１口減らす')}<b>${qty} 口</b>${button(act+(qty+1),'＋','',qty>=max,'１口増やす')}</div>
 ${row('代金',yen(d.v))}${row('手数料',colored(-d.f))}${s?row('売却益への税',colored(-d.t)):row('今年の配当見込み',yen(round(d.v*c.rate/100)))}
 ${row('取引後の現金',yen(p.cash+d.delta),'total')}`,'quote',lobby()?go('setup','ゲームをはじめる'):go('deal:'+i+':'+Number(s)+':'+qty,d.allow?yen(Math.abs(d.delta))+(s?'で売る':'で買う'):'手持ちが足りないよ',!d.allow),'stock')
}
function realty(){
 const p=P();
 panel('不動産屋さん',`${row('手持ち',yen(p.cash),'total')}${note('頭金20％と手数料で購入可能。空室の年も修繕費と返済がかかるよ。')}
 ${HOMES.map((h,i)=>{const v=housePrice(G,i),own=p.homes.find(a=>a.id===i);
 return button('home:'+i,`<div class="flex"><div><h3>${h.name}</h3><b>${yen(v)} ${own?'<span class="tag">所有中</span>':''}</b></div>${spark(G.houses[i])}</div>
 ${row('家賃 年'+yen(h.rent),'空室 '+h.vac+'％')}
 ${row(own?'ローン残高':'頭金・手数料',yen(own?own.debt:-homeDeal(G,p,i,'loan').delta))}`,'box pick')}).join('')}
 ${note('１種類につき１物件ずつ。売買手数料は各３％。新規ローンは年'+G.interest+'％固定、15年で元金を均等に返します。')}`,'realty',lobby()?go('setup','ゲームをはじめる'):'')
}
function home(i,mode='loan'){
 const p=P(),h=HOMES[i],own=p.homes.find(a=>a.id===i);
 if(own)mode='sell';
 const {v,debt,part,f,delta,allow}=homeDeal(G,p,i,mode);
 const info=own||{id:i,debt,part,rate:G.interest},r=rentInfo(info);
 panel(h.name,`${row('時価',yen(v),'total')+row('手持ち',yen(p.cash))}
 ${own?row('購入時の価格',yen(own.price)):`<div class="segments">${button('home:'+i+':loan','ローン',mode==='loan'?'selected':'')+button('home:'+i+':cash','一括払い',mode==='cash'?'selected':'')}</div>`}
 <div class="box">${row(own?'ローン残高':'借り入れ',yen(info.debt))}
 ${info.debt?note('固定金利 年'+info.rate+'％。１年ごとに元金'+yen(info.part)+'ずつ返済。'):''}
 ${row('年間家賃',colored(h.rent))+row('管理・修繕費',colored(-h.care))}
 ${info.debt?row('利息',colored(-r.interest))+row('元金返済',colored(-r.principal)):''}
 ${row('入居ありの年の収支',colored(r.net),'total')+row('空室の年（'+h.vac+'％）',colored(r.net-h.rent))}</div>
 ${note('今の条件で１年分の試算。元金を返すと借入残高も減ります。')}
 ${row('売買手数料',yen(f))+row(own?'完済して売ると':'今払うお金',colored(delta))+row('取引後の現金',yen(p.cash+delta),'total')}
 ${own?.debt?button('checkhome:'+i+':repay','ローンを一括返済　'+yen(own.debt),'soft',own.debt>p.cash):''}`,'home',lobby()?go('setup','ゲームをはじめる'):go('checkhome:'+i+':'+mode,!allow?'手持ちが足りないよ':own?'売却の確認へ':'購入の確認へ',!allow),'realty')
}
function checkHome(i,m){
 const p=P(),d=homeDeal(G,p,i,m);
 const label=({loan:'ローンで購入',cash:'現金で購入',repay:'一括返済',sell:'売却'})[m];
 panel(label+'の確認',`<h3>${HOMES[i].name}</h3>${row('今回の入出金',colored(d.delta))}${row('取引後のローン残高',yen(d.debt))}${row('取引後の現金',yen(p.cash+d.delta),'total')}`,'checkhome',go('house:'+i+':'+m,label+'する',!d.allow),'home:'+i+':'+m)
}


function option(o,i,preview=false){
 return button('option:'+i,`<b>${o.label} ${o.all?'<span class="tag">全員に反映</span>':''}</b><p>${o.detail}</p>
 <div class="outcome">${o.pct?`<span>${o.pct}%　${colored(o.amount)}</span><span>${100-o.pct}%　${colored(o.alt)}</span>`:colored(o.amount)}</div>`,'box pick',preview)
}
function eventCard(){
 if(G.card.step)return careerPanel();
 const p=P(),c=G.card,k=c.choices?(c.choices.some(o=>o.all)?'family':'chance'):c.all?'family':c.amount<0?'minus':'plus';
 panel(c.title,`<div class="introLine">${icon(({plus:0,minus:1,chance:2,family:6})[k])}<div><b>${nameOf(p)}・${G.roll}マス進んだ！</b><div class="stamp">${stopOf().face?DISTRICTS[stopOf().world]:'前のマップ'}${c.all?' ・ 全員に反映':''}</div><p>${c.text}</p></div></div>
 ${c.choices?c.choices.map((o,i)=>option(o,i)).join(''):`<div class="bigNum">${colored(c.amount)}</div>`}`,'event',c.choices?'':go('option:0','給料と収支をみる'),'',c.title+'。'+c.text+(c.choices?c.choices.map(o=>o.label+'。'+o.detail).join('。'):diff(c.amount)))
}
function receipt(){
 const p=P(),r=G.receipt,b=thisBonus(G),x=r.pay,who=G.players[G.turn+1],next=who?nameOf(who)+' にわたす':([Math.ceil(G.years/2),G.years===12?9:0].includes(G.year)?'ひみつの入札へ':'年末のニュースを見る');
 panel('給料日！　'+G.year+'年目',`<div class="payTop">${car(p)}<div><b>${nameOf(p)}の手持ち</b><h3>${yen(r.after)}</h3><div>今回 ${colored(r.after-r.before+(b?.kind==='safe'?b.amount:0))}</div></div></div>
 ${r.promotion?`<div class="promoted">${svg('rise')}<div>${JOBS[p.job].name}に${r.promotion.transfer?'転職':'昇格'}！<small>今年から年収 ${diff(r.promotion.raise)}</small></div></div>`:''}
 ${r.world!=null?note(DISTRICTS[r.world]+' ・ '+roadNames[stopOf().lane]+' ・ 累計'+p.pos+'マス'):''}<div class="receipt">${b?.kind==='safe'?row(bonusNames.safe,colored(b.amount)):''}${r.promotion?'':row((r.random?(r.won?'成功！':'残念！'):'')+(r.reason||r.title),colored(r.amount))}${r.all?note('家族全員に同じ金額が反映されたよ。'):''}
 ${row(JOBS[p.job].name+'の給料',colored(x.base))}${x.change?row(lineOf(p.job)===CAREERS+1?'成功報酬':lineOf(p.job)===CAREERS+3?'活躍ボーナス':'業績による増減',colored(x.change)):''}${row('税・社会保険',colored(-x.deduction))+row('給与の手取り',yen(x.take),'total')+row('生活費',colored(-r.life))}
 ${r.dividend?row('株の配当',colored(r.dividend)):''}
 ${r.rents.map(h=>row(h.name+(h.vacant?'（空室）':''),colored(h.net))+note(`家賃${h.rent} − 管理${h.care} − 利息${h.interest} − 元金${h.principal}（万円）`)).join('')}</div>
 ${b&&b.kind!=='safe'?note('ルーレット前の'+bonusNames[b.kind]+'（'+diff(b.amount)+'）は手持ちに反映済み。今回の増減には含まれません。'):''}
 ${r.after<0?note('年末の赤字には６％の利息がつくよ。次の番で株や物件を売ることもできるよ。'):''}`,'receipt',go('next',next),'',p.name+'の給料日。手取りは'+yen(x.take)+'。手持ちは'+yen(r.after)+'。')
}
function auction(){
 const a=G.auction,p=G.players[a.bids.length],cap=Math.max(0,Math.min(200,p.cash));
 panel('ひみつの入札',`<div class="payTop">${car(p)}<div><h3>${nameOf(p)}の番</h3>手持ち ${yen(p.cash)}</div></div>
 <h3>${a.item}</h3>
 <p>買取の予想は50〜200万円。いちばん高い金額を出した人が落札して、すぐに売るよ。 いくらで売れるかな？</p>
 ${note('同額なら抽選。０万円で見送り。'+(G.players.length===1?'港の店長と対決！':'ほかの人に金額を見せないでね。'))}
 ${bidOpen?`<div class="bid"><label for="bid">入札額　<b id="bidAmount">0万円</b></label><input type="range" id="bid" step="1" min="0" max="${cap}" value="0"><div class="row"><span>見送り</span><span>${yen(cap)}</span></div></div>`:''}`,'auction',bidOpen?go('bid','この額で決定'):go('reveal',nameOf(p)+' が入札する'),'')
}
function hammer(){
 const a=G.auction,w=a.winner;
 panel('お宝の鑑定結果',`<div class="center">${icon(6)}<p>${a.item}の買取額</p><h3>${yen(a.value)}</h3></div>
 ${a.bids.map((b,i)=>row((G.players[i]?nameOf(G.players[i]):'港の店長')+(w===i?'　落札！':''),b?yen(b):'見送り')).join('')}
 ${w>=0?row('落札した人の損益',colored(a.value-a.bids[w]),'total'):'みんな見送り！'}`,'hammer',go('market','年末のニュースを見る'),'')
}
function bulletin(){
 const s=G.season,final=G.year===G.years;
 panel(G.year+'年目のニュース',`${rallyOffer()}<div class="introLine">${icon(3)}<h3>${s.headline}</h3></div>
 <div class="box">${COMPANIES.map((c,i)=>row(c.name,price(G,i)+'万　'+rateTag(G.last[i]))).join('')}</div>
 <details><summary>不動産の値動き</summary>${HOMES.map((h,i)=>row(h.name,fmt(housePrice(G,i))+'万　'+rateTag(s.housing[i]))).join('')}</details>
 ${final?'':note('来年の生活費 '+yen(G.cost)+' ／ 新しいローンの金利 '+G.interest+'％')}
 ${!final?postcard(stopOf(G.players[0],G.year+1).world,'次の目的地 ・ '+nameOf(G.players[0])):''}<h3>今の順位</h3>
 ${ordered(G).map((q,i)=>row(nameOf(q),yen(worth(G,q))+'　'+colored(s.changes[q.id]))).join('')}
 ${note('右は相場変動と赤字利息による増減。'+(final?'ここで全員の株と不動産を売り、ローンを返すよ。':''))}`,'market',go('year',rallyDue(G)?'レースをスキップして'+(final?'精算へ':'来年へ'):final?'最後の精算・結果発表':(G.year+1)+'年目　'+DISTRICTS[stopOf(G.players[0],G.year+1).world]+'へ出発！'),'',s.headline)
}
function finish(){
 const rank=ordered(G),best=rank[0].cash,w=rank.filter(p=>p.cash===best);
 panel('最終結果',`<div class="center champ">${icon(6)}<h3>${G.players.length===1?'ゴール！':w.map(nameOf).join('・')+' の優勝！'}</h3><strong>${yen(best)}</strong></div>
 ${note('すべて売って税・手数料・ローンを引いた、最後の現金で勝負！ 各自の家計簿で確かめよう。')}
 ${ranking(true)}
 <h3>スタートからの増減</h3>${rank.map(p=>row(nameOf(p),spark(p.history)+' '+colored(p.cash-300))).join('')}
 ${button('details','全員の精算明細','soft')}`,'finish',go('setup','もう一度遊ぶ'),'')
}
function breakdown(){
 panel('最後の精算',G.players.map(p=>{const a=p.breakdown;return `<div class="box"><h3>${nameOf(p)}</h3>${row('現金',yen(a.cash))+row('株の手取り',colored(a.stocks))+row('不動産の手取り',colored(a.property))+row('残った借入金',colored(-a.debt))+row('最終金額',yen(p.cash),'total')}</div>`}).join(''),'details',go('close','結果にもどる'))
}
function help(){
 panel('遊び方',`<h3>最後の現金で勝負！</h3><p>１人300万円から出発。１台のスマホを回し、全員が１回ずつ動くと１年が終わるよ。家族でいちばんお金を残せるのは誰かな？</p>
 <h3>１　就職とお金の作戦</h3><p>最初の番で仕事を選ぼう。次の年からは35万円で転職もできるよ。まわす前なら毎年、株や不動産を売買できるよ。</p>
 <h3>年１回のガチャ広場</h3><p>ルーレットを回す前に、ガチャ・宝箱・スロット・サイコロのどれか１つで遊べます。遊ばずに進むと確実に30万円。どれも平均は同じです。最終年は賞金も損失も２倍！ お金が減る遊びは、手持ちで払えるときだけ選べます。ゲーム内のお金のみで、課金や換金はありません。</p>
 <h3>みんなでマネーポート杯</h3><p>２年目と最後の年のニュースで参加できます。４台のうち勝ちそうな車を１人１台予想。正解者はみんな180万円、最後の年は360万円を受け取れます。</p>
 <h3>２　出た数だけ進もう</h3><div class="key"><b>＋ 収入</b><b>− 支出</b><b>チャンス</b><b>みんな</b><b>上級職　ステップアップ</b></div>
 <p>マスを押して内容をチェック。金色は２択。紫は家族のイベントで「全員に反映」とあればみんなのお金が動くよ。数字はルーレットの出目と同じだよ。</p><h3>１年ごとに新しい土地へ</h3><p>１人ずつ別の旅に出発！ 「行き先を選ぶ」で未訪問の場所に移動できるよ。最終年はみんなで月面都市へ。</p>
 <p>コースも選んでみよう。「こつこつ」は小さな取引、「大勝負」は大もうけも大損もあるよ。回す前なら何度でも切り替えられるよ。</p>
 <h3>上級職マスに止まったら</h3><p>医師・弁護士・パイロット・プロ野球選手にどんな仕事からでも転職できるよ。専門職に転職すると昇給はリセット。次の昇格で年収＋120万円。今の仕事のままなら昇給を引き継ぐよ。最初の８職種なら年収は１回目に80万円、２回目にさらに120万円アップ！ その年の給料から反映されるよ。今の仕事で一時金120万円をもらってもOK。最上級職は特別賞与120万円だよ。</p>
 <h3>３　給料をもらおう</h3><p>止まったら毎回給料日！ 給料から税・社会保険と生活費を引くよ。家賃や配当もここで計算。年末に赤字なら６％の利息を払うよ。</p>
 <h3>４　決算と入札</h3><p>毎年末に全員共通のニュースで株と不動産の価格が変化。中盤には秘密の入札対決も！ 最後に株と不動産をすべて売り、ローンを返したあとの現金で順位が決まるよ。</p>
 <details><summary>計算のルール</summary><p>単位は万円、端数は四捨五入。税・社会保険は給料の20％。株の売買手数料は各１％（最低１万円）。平均取得費と売却費を引いた利益に20％の税。配当は年末の値動き前の株価が基準。物件の売買は各３％、ローンは固定金利で元金を15年で返済。物件ごとに毎年空室の抽選があるよ。</p></details>
 ${note('登場する会社や相場は架空です。税金や金利、年収、住居費などはゲーム専用に簡略化しています。')}`,'help',go('close','わかった！'))
}
function menu(){
 panel('メニュー',`${[['sound','効果音'],['fast','演出を短く'],['speech','イベント読み上げ']].map(([k,t])=>button('toggle:'+k,`<span>${t}</span><b>${pref[k]?'オン':'オフ'}</b>`,'soft row')).join('')}
 ${button('bonusHub',thisBonus(G)?'今年のボーナス結果':'ガチャ広場','soft')+button('help','遊び方と計算ルール','soft')+button('route','旅の地図','soft')+button('setup',lobby()?'人数・名前を設定':'新しいゲームを始める','soft')}
 ${note(silentSave?'このブラウザでは保存できません。':'同じ端末のこのブラウザに自動保存します。')}`,'menu',go('close','もどる'))
}
function resume(){
 if(G.phase==='handoff')G.phase=P().job<0?'choose':'board';
 save();render();
 ({choose:jobs,event:eventCard,receipt,auction,hammer,market:bulletin,finish,bonus:bonusResult,rally:rallyPanel})[G.phase]?.();
 if(G.phase==='board'&&pref.speech)say(P().name+'の番。'+G.year+'年目だよ。');
}
async function spin(){
 if(busy||view)return;
 if(lobby())return settings();
 if(G.phase!=='board'||P().job<0)return;
 busy=true;$('#game').inert=true;
 const g=G,p=P(),face=1+rnd(6),msec=speed()?240:1260;
 if(!thisBonus(g))bonusPlay(g,'safe');
 g.roll=face;g.phase='rolling';save();
 try{
  const disc=$('.disc');
  disc.style.transition=`transform ${msec}ms cubic-bezier(.1,.58,.16,1)`;
  disc.style.transform=`rotate(${1440-(face-1)*60}deg)`;
  for(let i=0;i<8;i++)setTimeout(()=>sound('tick'),msec*(i/9)**1.6);
  await sleep(msec);$('.spin span').textContent=face;notice(face+' マス進む！');sound('buy');await sleep(speed()?130:440);
  for(let n=1;n<=face;n++){
    const driver=$('.driver');driver.classList.add('travel');
    driver.style.cssText=loc(n);
    const prior=$('.here');prior?.classList.remove('here');prior?.classList.add('past');
    $('[data-id="'+n+'"]')?.classList.add('here');
    if(!speed()&&driver.animate)driver.animate([{translate:'-50% -62%'},{translate:'-50% -85%'},{translate:'-50% -62%'}],{duration:225});
    sound('hop');await sleep(speed()?55:245);
  }
  await sleep(speed()?90:300);
 }finally{
  $('#notice').hidden=true;busy=false;$('#game').inert=false;
  selectLanding(g);resume();sound(g.card.amount<0?'bad':'next');
 }
}
function doneTrade(msg){save();render();sound('buy');notice(msg)}
function act(command){
 const [action,b,c,d]=command.split(':'),i=+b,p=P();
 if(busy)return;
 if(Date.now()<lock&&['start','hire','spin','special','option','next','year','reveal','bid','market','deal','house'].includes(action))return;
 if(['start','hire','spin','special','option','next','year','reveal','bid','market','deal','house'].includes(action))lock=Date.now()+260;
 if(action!=='say')say('');
 if(!['sound','toggle','say'].includes(action))sound('tap');
 if(action.startsWith('bonus'))return bonusAct(command);
 if(action.startsWith('rally'))return rallyAct(command);
 switch(action){
 case 'setup':settings();break;
 case 'count':draft.count=clip(draft.count+i,1,8);settings(false);break;
 case 'years':draft.years=i;settings(false);break;
 case 'start':if(view==='setup'){bonusPending=draft.pending||'';const seen=lobby()?G:null;G=setupGame(draft.names.slice(0,draft.count).map((n,i)=>n.trim()||defaults[i]),draft.years,true);if(seen){G.voyage=seen.voyage;G.players[0].itinerary=seen.players[0].itinerary;}resume();sound('next')}break;
 case 'spin':spin();break;
 case 'close':resume();break;
 case 'help':help();break;
 case 'rank':rank();break;
 case 'book':book(i);break;
 case 'route':guideMap();break;
 case 'world':if(view==='route'&&chooseWorld(G,p,i)){save();clear();drawMap(true);sound('next')}break;
 case 'lane':if(!view&&stopOf().lane!==i&&chooseLane(G,p,i)){save();drawMap(true);sound('tick')}break;
 case 'tile':tileInfo(i);break;
 case 'menu':menu();break;
 case 'say':say(modal.dataset.voice);break;
 case 'toggle':pref[b]=!pref[b];save();render();menu();if(b==='sound')sound('buy');if(b==='speech'&&pref.speech)say('読み上げをオンにしたよ');break;
 case 'sound':pref.sound=!pref.sound;save();render();sound('buy');notice('効果音 '+(pref.sound?'オン':'オフ'));break;
 case 'jobs':jobs();break;
 case 'hire':if(view==='jobs')confirmJob(i);break;
 case 'takejob':if(view==='hire'&&staff(G,p,i))doneTrade(JOBS[i].name+'に転職！');break;
 case 'stock':if(b===undefined)stocks();else quote(i);break;
 case 'quote':quote(i,!!+c,+d);break;
 case 'deal':if(view==='quote'&&G.phase==='board'&&shares(G,p,i,+d,!!+c))doneTrade(COMPANIES[i].name+'を'+d+'口'+(+c?'売却':'購入'));break;
 case 'realty':realty();break;
 case 'home':home(i,c);break;
 case 'checkhome':checkHome(i,c);break;
 case 'house':if(view==='checkhome'&&G.phase==='board'&&house(G,p,i,c))doneTrade('取引完了　手持ち '+yen(p.cash));break;
 case 'special':if(view==='step')specialist(i);break;
 case 'backstep':if(G.phase==='event'&&G.card.step)careerPanel();break;
 case 'option':if(G.phase==='event'){settle(G,i);if(G.phase!=='receipt')return;resume();sound(G.receipt.promotion?'gold':G.receipt.amount>=0?'win':'bad');if(G.receipt.promotion||G.receipt.amount>=50)confetti()}break;
 case 'next':if(G.phase==='receipt'){afterTurn(G);resume();if(G.phase==='board')arrive()}break;
 case 'reveal':bidOpen=true;auction();break;
 case 'bid':if(bidOpen&&G.phase==='auction'){bid(G,+$('#bid').value);bidOpen=false;resume();if(G.phase==='hammer')sound('gold')}break;
 case 'market':if(G.phase==='hammer'){market(G);resume()}break;
 case 'year':if(G.phase==='market'){nextYear(G);resume();if(G.phase==='finish'){confetti();sound('gold')}else{sound('next');arrive()}}break;
 case 'details':breakdown();break;
 }
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(a&&!a.disabled)act(a.dataset.a)});
document.addEventListener('input',e=>{
 const el=e.target;if(el.dataset.person!==undefined&&draft)draft.names[+el.dataset.person]=el.value;
 if(el.id==='bid')$('#bidAmount').textContent=yen(+el.value);
});
modal.addEventListener('cancel',e=>{e.preventDefault();const a=modal.querySelector('header button[aria-label="とじる"]');if(a)a.click()});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.querySelector('header button[aria-label="とじる"]')?.click()}});
if(G.phase==='rolling')selectLanding(G);
upgradeMap(G);
resume();

