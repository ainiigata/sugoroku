'use strict';
// One choice per player per year, in 万円. Every option has mean 30
// before the final-year multiplier. No paid spins or extra tickets.
const bonusNames={gacha:'お宝ガチャ',slot:'港のスロット',chest:'ひみつの宝箱',dice:'出目を予想',safe:'確定ボーナス'};
const orbNames=['水色カプセル','紫カプセル','金カプセル','虹のカプセル'];
const bonusFactor=g=>g.year===g.years?2:1;
const thisBonus=(g,p=cur(g))=>p.bonus?.year===g.year?p.bonus:null;
function bonusPlay(g,kind,choice=0){
 const p=cur(g),m=bonusFactor(g);
 if(g.phase!=='board'||p.job<0||thisBonus(g)||!Number.isInteger(choice)||choice<0)return false;
 let n,info={kind,choice,year:g.year,before:p.cash};
 switch(kind){
 case 'safe':
   if(choice)return false;
   n=30;break;
 case 'gacha':{
   if(choice)return false;
   const roll=rnd(100);
   info.grade=roll<60?0:roll<90?1:roll<99?2:3;
   n=[10,30,100,600][info.grade];break;
 }
 case 'slot':{
   if(choice||p.cash<25*m)return false;
   info.reels=[rnd(4),rnd(4),rnd(4)];
   n=[0,360,30,-25][new Set(info.reels).size];break;
 }
 case 'dice':{
   if(choice>7||p.cash<30*m)return false;
   info.face=rnd(6)+1;
   const hit=choice<2?(choice===0?info.face<=3:info.face>=4):info.face===choice-1;
   n=hit?(choice<2?90:330):-30;break;
 }
 case 'chest':{
   if(choice>2)return false;
   info.gold=rnd(3);n=info.gold===choice?90:0;
   // If the key fits, the owner can keep the prize or flip one coin.
   info.offer=n>0;break;
 }
 default:return false;
 }
 info.amount=n*m;
 p.bonus=info;
 if(!info.offer)record(g,p,bonusNames[kind]+(kind==='gacha'?'・'+orbNames[info.grade]:''),info.amount);
 if(kind!=='safe')g.phase='bonus';
 return true;
}
function bonusChest(g,flip){
 const b=thisBonus(g);
 if(g.phase!=='bonus'||b?.kind!=='chest'||!b.offer||typeof flip!=='boolean')return false;
 b.offer=false;b.flip=flip;
 if(flip)b.amount*=rnd(2)*2;
 record(g,cur(g),bonusNames.chest+(flip?'・コイン勝負':'・確定'),b.amount);
 return true;
}
function bonusDismiss(g){
 const b=thisBonus(g);
 if(!b||b.offer||g.phase!=='bonus')return false;
 g.phase='board';return true;
}

// The board, previews and results are separate so that a saved reveal is never drawn twice.
let bonusPending='',bonusPick=0;
function bonusButton(){
 const b=thisBonus(G),m=bonusFactor(G);
 const text=b?sign(b.amount)+'万':'ガチャ';
 return button('bonusHub',toyArt(b?'coin':'gacha')+'<span><small>'+(b?'今年の結果':m===2?'最終年 ×2':'年１回')+'</small>'+text+'</span>','bonusGate'+(b?' used':''),false,b?'今年のボーナス結果 '+diff(b.amount):'ガチャ・ボーナスを選ぶ');
}
function bonusHome(){
 if(!['board','lobby'].includes(G.phase))return;
 if(thisBonus(G))return bonusResult();
 const m=bonusFactor(G);
 const list=[
  ['gacha','ハズレなし','＋'+10*m+'万〜',600],
  ['chest','３つから選ぶ','０万〜',180],
  ['slot','絵柄をそろえる','−'+25*m+'万〜',360],
  ['dice','数字を当てる','−'+30*m+'万〜',330]
 ];
 panel('ガチャ広場',`<div class="bonusIntro"><b>${m===2?'最終年！ 金額はすべて２倍':'今年のボーナスはどれにする？'}</b><p>ルーレットの前に１人１回。ゲーム内のお金だけで遊べるよ。</p></div>
 <div class="bonusGrid">${list.map(([id,tag,low,max])=>button('bonusSelect:'+id,
    `<div class="toyCover t-${id}">${toyArt(id)}<span>${tag}</span></div><b>${bonusNames[id]}</b><small>${low}＋${fmt(max*m)}万</small>`,'bonusTile')).join('')}</div>
 <div class="bonusSkip">${toyArt('coin')}<div><b>挑戦しなければ ＋${30*m}万円</b><p>そのままルーレットを回すと受け取れるよ。</p></div></div>
 <details class="bonusLearn"><summary>どれがいちばんお得？</summary><p>長く遊んだときの平均は、どれも１回 ＋${30*m}万円。例えば宝箱は３つのうち１つが${90*m}万円、残り２つは０万円。${90*m}÷３＝${30*m}万円だよ。１回の結果は大きく変わることもあるよ。</p></details>`,'bonusHub','', 'close')
}
function dieFace(n){
 const pos=[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]];
 return `<svg class="bonusDie" aria-hidden="true" viewBox="0 0 60 62"><rect x="1" y="4" width="58" height="57" rx="12" fill="#b0c8e0"/><rect x="1" y="1" width="58" height="55" rx="12" fill="white" stroke="#e4ecfa" stroke-width="1.6"/>${[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1].map(i=>`<circle cx="${14+pos[i][0]*16}" cy="${13+pos[i][1]*15}" r="${n===1?10:5.5}" fill="${n===1?'#ec3544':'#182d60'}"/>`).join('')}</svg>`;
}
const reelLabels=['スター','ダイヤ','チェリー','セブン'];
const reelArt=[
 '<path fill="#ffcd25" stroke="#bf6209" d="M25 4l6 13 14 2-10 10 2 15-12-7-13 7 2-15L4 19l15-2Z"/><path fill="#fff6b8" stroke="none" d="M25 10v15l-14-4 10-2Z"/>',
 '<path d="M4 19 14 7h22l10 12-21 24Z" fill="#2ec6f2" stroke="#225bab"/><path d="m4 19 42 0M14 7l11 36L36 7 25 19Z" fill="#98f5fe" stroke="#225bab" stroke-width="2"/>',
 '<path d="M13 31q11-8 15-25 1 18 8 23" stroke="#157758" fill="none"/><path d="M28 9q11-6 18 6-10 5-18-6" fill="#33af45" stroke="#158440"/><g fill="#f53248" stroke="#a5183d"><circle cx="14" cy="33" r="10"/><circle cx="35" cy="32" r="10"/></g><path d="M10 30l3-2M31 29l3-2" stroke="#fff" stroke-linecap="round"/>',
 '<path d="M9 8h33v8Q29 30 29 43H15q1-12 13-25H9Z" fill="#fa3941" stroke="#9e142e"/><path d="M14 12h18" stroke="#ffd77e"/>'
];
function slotStage(reels,spin=false){
 return `<div class="slotSet ${spin?'reelGo':''}" aria-label="${reels.map(i=>reelLabels[i]).join('、')}">${reels.map((n,j)=>{
  const symbols=spin?[0,1,2,3,0,1,2,3,0,1,2,3,n]:[n];
  return `<div><div style="--stop:${.85+j*.34}s">${symbols.map(i=>`<svg viewBox="0 0 50 50" stroke-linejoin="round" stroke-width="3" aria-hidden="true">${reelArt[i]}</svg>`).join('')}</div></div>`;
 }).join('')}</div>`;
}
function chestStage(b=null,live=false){
 return '<div class="chestSet">'+['赤','青','緑'].map((label,i)=>{
   const inner=toyArt('chest',Number(i===b?.gold))+ `<b>${i===b?.choice?'選んだ箱':label+'の箱'}</b>`;
   return live?button('bonusBox:'+i,inner,'chestBtn'):`<div class="chestBtn ${b?.choice===i?'chosenBox':''}">${inner}</div>`;
 }).join('')+'</div>';
}
function oddsLine(label,prob,amt){
 return `<div><span>${label}</span><small>${prob}</small><b class="${amt<0?'loss':'gain'}">${sign(amt)}万</b></div>`;
}
function bonusMode(kind){
 if(!['gacha','slot','chest','dice'].includes(kind)||!['lobby','board'].includes(G.phase)||thisBonus(G))return;
 const m=bonusFactor(G),cash=P().cash;
 const odds=(label,prob,n)=>oddsLine(label,prob,n*m);
 let hero='',guide='',how='',controls='',oddsHtml='',cost=0;
 if(kind==='gacha'){
   hero=toyArt(kind);guide='カプセルの色で賞金が決まるよ！';how='ガチャを回す';
   oddsHtml=[60,30,9,1].map((n,i)=>odds(`<i class="orbMark orb${i}"></i>${orbNames[i]}`,n+'％',[10,30,100,600][i])).join('');
 }
 if(kind==='slot'){
   hero=slotStage([0,1,2]);guide='３つのリールに、４種類の絵柄。';how='スロットを回す';cost=25*m;
   oddsHtml=odds('３つ同じ','6.25％',360)+odds('２つ同じ','56.25％',30)+odds('全部ちがう','37.5％',-25);
 }
 if(kind==='chest'){
   hero=chestStage(null,!lobby());guide=lobby()?'３つの宝箱に、当たりは１つ。':'開けたい宝箱をタップ！';
   oddsHtml=odds('当たり','1 / 3',90)+odds('空っぽ','2 / 3',0);
   controls=note('当たったら、そのまま受け取るか、コインで２倍か０かに挑戦できるよ。');
 }
 if(kind==='dice'){
   hero=dieFace(bonusPick>1?bonusPick-1:bonusPick?6:1);guide='出る目を選んで、サイコロを振ろう！';how='サイコロを振る';cost=30*m;
   const single=bonusPick>=2;
   controls='<div class="diceOptions">'+['１〜３','４〜６','1','2','3','4','5','6'].map((label,i)=>`<button aria-pressed="${i===bonusPick}" data-a="bonusDie:${i}" class="${i===bonusPick?'on':''}" aria-label="${i<2?label:label+'だけ'}">${i<2?label:dieFace(i-1)}</button>`).join('')+'</div>';
   oddsHtml=odds('当たり',single?'1 / 6':'1 / 2',single?330:90)+odds('はずれ',single?'5 / 6':'1 / 2',-30);
 }
 const short=!lobby()&&cash<cost&&cost>0;
 const footer=lobby()?go('bonusStart:'+kind,'人数を決めて就職してから遊ぶ'):how?go('bonusGo:'+kind,short?'手持ちが足りません':how,short):'';
 const hint=cost?(lobby()?'':'手持ち '+yen(cash)+'　')+'最大の損失 '+yen(cost):'参加費なし・損失なし';
 panel(bonusNames[kind],`<div class="bonusStage t-${kind}">${hero}<b>${guide}</b></div>${controls}
 <div class="oddsTable">${oddsHtml}</div>
 <div class="bonusTip">${m===2?'最終年の２倍を反映済み ・ ':''}${hint}</div>
 ${button('bonusHub','ほかの遊びを見る','bonusBack')}`,'bonusMode',footer,'bonusHub');
 modal.dataset.play=kind;
}
function bonusResult(animate=false){
 const b=thisBonus(G);
 if(!b)return;
 const {kind,amount,offer}=b,done=G.phase==='board',m=bonusFactor(G);
 let title,artwork;
 switch(kind){
 case 'gacha':
  artwork=toyArt('orb',b.grade);
  title=['水色カプセル！','紫カプセル！','金の大当たり！','虹の大当たり！'][b.grade];break;
 case 'chest':
  title=offer?'お宝を発見！':b.flip?(amount?'表！ 賞金が２倍！':'裏！ 賞金は０万円'):amount?'お宝を受け取った！':'空っぽだったよ';
  artwork=b.flip?coinFace(amount>0):chestStage(b);break;
 case 'slot':
  title=amount<0?'３つバラバラ':amount===30*m?'２つそろった！':'３つそろった！';
  artwork=slotStage(b.reels);break;
 case 'dice':
  title='予想 '+(b.choice===0?'１〜３':b.choice===1?'４〜６':b.choice-1)+'　出目 '+b.face+'　'+(amount>0?'的中！':'はずれ');
  artwork=dieFace(b.face);break;
 default:
  title='確定ボーナス';artwork=toyArt('coin');
 }
 const main=offer?`<div class="flipChoice"><p>どうする？ コインは表と裏が半分ずつ。</p>
  ${go('bonusTake','そのまま '+yen(amount)+' もらう')}
  ${button('bonusFlip','コインで勝負！<small>表 50% ＋'+(2*amount)+'万　／　裏 50% ０万</small>','soft')}</div>`:
   `<div class="bonusBills">${row('遊ぶ前',yen(b.before))}${row('遊んだ後',yen(b.before+amount),'total')}</div>`;
 const face=amount>0?'plus':amount<0?'minus':'even';
 const big=amount>=90*m&&!offer;
 const sparks=big&&animate&&!speed()?Array.from({length:22},(_,i)=>'<i class="winBits" style="left:'+((i*47)%98)+'%;--wait:'+(i%9*.068)+'s;--tone:'+(i*29)+'deg"></i>').join(''):'';
 panel(bonusNames[kind],`<div class="bonusStage resultStage t-${kind} ${big?'bigWin':''} ${animate?'justWon':''}">
    ${artwork}<b>${title}</b><strong class="resultMoney ${face}">${offer?yen(amount):diff(amount)}</strong>${sparks}
    </div>${main}${!offer?note('今年のボーナスは終了。結果は家計簿で見られるよ。'):''}`,
    'bonusResult',offer?'':go(done?'close':'bonusDone','マップにもどる'),done?'close':'',title+'。'+(offer?yen(amount):diff(amount)));
}
function coinFace(heads){
 return '<div class="coinToss">'+(heads?toyArt('coin'):'<div class="coinTail">裏</div>')+'</div>';
}
async function bonusReveal(kind,num,flip){
 const g=G;
 if(busy)return;
 // Write the exact winning faces and ledger entry before starting the reveal.
 const isFlip=typeof flip==='boolean';
 const ok=isFlip?bonusChest(g,flip):bonusPlay(g,kind,num);
 if(!ok)return;
 busy=true;save();
 const b=thisBonus(g);
 try{
  if(!speed()&&flip!==false){
   let scene,delay=1200,beats=[150,450,730],title='抽選中…';
   if(isFlip){scene=coinFace(b.amount>0);title='表か、裏か…'}
   else if(kind==='gacha'){
    scene='<div class="shakeToy">'+toyArt('gacha')+'</div><div class="dropOrb">'+toyArt('orb',b.grade)+'</div>';
    delay=1650;beats=[140,320,500,660,880,1110];title='何色が出るかな？';
   }else if(kind==='chest'){
    scene=chestStage({choice:b.choice});title='カギを回しているよ…';delay=940;beats=[120,410];
   }else if(kind==='dice'){
    scene='<div class="tossDie">'+dieFace(b.face)+'</div>';title='出る目は…？';
   }else{
    scene=slotStage(b.reels,true);delay=1730;beats=[850,1190,1530];title='リール回転中…';
   }
   panel(bonusNames[kind],'<div class="bonusStage t-'+kind+' showing">'+scene+'<b role="status">'+title+'</b></div>','bonusReveal','','');
   for(const t of beats)setTimeout(()=>{if(G===g&&view==='bonusReveal')sound('tick')},t);
   await sleep(delay);
  }
 }finally{
  busy=false;
  if(G===g&&g.phase==='bonus'){
   bonusResult(true);
   sound(b.amount>=90*bonusFactor(G)?'gold':b.amount>0?'win':b.amount<0?'bad':'next');
  }
 }
}
function bonusAct(cmd){
 const [a,k]=cmd.split(':');
 if(a==='bonusHub')return bonusHome();
 if(a==='bonusDone'&&view==='bonusResult'&&bonusDismiss(G))return resume();
 if((a==='bonusTake'||a==='bonusFlip')&&view==='bonusResult')return bonusReveal('chest',0,a==='bonusFlip');
 if(a==='bonusSelect'&&view==='bonusHub'){bonusPick=0;return bonusMode(k)}
 if(view!=='bonusMode')return;
 const kind=modal.dataset.play;
 if(a==='bonusStart'&&lobby()&&kind===k){settings();draft.pending=k;return}
 if(a==='bonusDie'&&kind==='dice'&&/^[0-7]$/.test(k)){bonusPick=+k;return bonusMode(kind)}
 if(a==='bonusBox'&&kind==='chest')return bonusReveal('chest',+k);
 if(a==='bonusGo'&&kind===k&&kind!=='chest')return bonusReveal(kind,kind==='dice'?bonusPick:0);
}
function rallyOffer(){
 if(!rallyDue(G))return rallyRecap(G);
 return button('rallyOpen',`<div>${art('car1','prizeCar')}${art('car0','prizeCar')}</div><span><small>みんなで１着を予想！</small>マネーポート杯<b>的中で ＋${G.year===G.years?360:180}万　参加無料</b></span><strong>›</strong>`,'cupOpen');
}
