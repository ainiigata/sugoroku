'use strict';
// The order is drawn just once and saved before any car moves.
function rallyDue(g){
 return g.phase==='market'&&(g.year===2||g.year===g.years)&&g.rally?.year!==g.year;
}
const rallyCup=(()=>{
 const racers=['シバ丸','うさピョン','くま太','ミケ'];
 const prize=g=>g.year===g.years?360:180;
 const number=i=>'<i class="cupNo cup'+i+'">'+(i+1)+'</i>';
 const photo=i=>art('car'+i,'cupAuto');
 const title='マネーポート杯';
 function recap(g){
  const a=g.rally;
  if(!a?.done||a.year!==g.year)return '';
  const winner=a.order[0],winners=g.players.filter((_,i)=>a.picks[i]===winner);
  return '<div class="cupSummary">'+photo(winner)+'<div><b>'+title+'　優勝 '+racers[winner]+'</b><p>'+
   (winners.length?winners.map(nameOf).join('・')+(winners.length>1?' にそれぞれ ':' に ')+diff(prize(g)):'的中なし。お金の増減はないよ。')+'</p></div></div>';
 }
 function votes(a){
  return '<div class="cupVotes">'+a.picks.map((carId,i)=>
   '<div><span>'+nameOf(G.players[i])+'</span>'+number(carId)+'<b>'+racers[carId]+'</b>'+
   (a.done?(carId===a.order[0]?'<strong class="gain">＋'+prize(G)+'万</strong>':'<small>0万</small>'):'')+'</div>').join('')+'</div>';
 }
 function course(a){
  // Progress is measured along each lane minus the sprite width. Only the
  // winner's front bumper passes the flag in the finish snapshot.
  return '<div class="cupTrack'+(a.order[2]<a.order[3]?' sprint':'')+(a.done?' stopped':'')+'" aria-hidden="true">'+racers.map((_,i)=>{
   const rank=a.order.indexOf(i);
   return '<div class="cupLane cup'+i+'">'+number(i)+'<div class="cupRoad"><div class="cupRide pos'+rank+'">'+photo(i)+'</div></div></div>';
  }).join('')+'</div>';
 }
 function settleRace(g,a){
  if(g!==G||g.phase!=='rally'||g.rally!==a||a.done||!a.order)return;
  const winner=a.order[0];
  a.picks.forEach((id,i)=>{if(id===winner)record(g,g.players[i],title+'・'+racers[id]+'的中',prize(g))});
  a.done=true;
  save();show();
  if(a.picks.includes(winner)){sound('gold');confetti()}else sound('next');
 }
 function run(g,a){
  if(speed())return settleRace(g,a);
  panel(title,'<div class="cupSignal" role="status"><i></i><i></i><i></i>スタート！</div>'+course(a)+votes(a),'rally','','');
  sound('hop');
  const lead=modal.querySelector('.cupRide.pos0');
  const finish=()=>settleRace(g,a);
  lead.addEventListener('animationend',event=>{if(event.target===lead)finish()});
  setTimeout(finish,4400);
 }
 function show(){
  if(G.phase!=='rally')return;
  const a=G.rally,n=a.picks.length,p=G.players[n];
  if(a.done){
   const w=a.order[0],hit=a.picks.filter(i=>i===w).length;
   const result=hit?(hit===1?'的中！':hit+'人が的中！')+'　'+diff(prize(G)):'的中なし　0万円';
   return panel('レース結果','<div class="cupWin">'+photo(w)+'<div><h3>'+racers[w]+' が優勝！</h3><b>'+result+'</b></div></div>'+course(a)+votes(a),'rally',go('rallyReturn','年末のニュースへ'),'',
    racers[w]+'が優勝！'+result);
  }
  if(a.order)return run(G,a);
  const odds='<div class="cupOdds"><b>１着を当てて '+diff(prize(G))+'</b>全車とも勝率25％。外れても0円。</div>';
  const undo=button('rallyBack','１人前にもどる','cupUndo');
  if(!p){
   return panel(title,'<h3>予想がそろったよ！</h3>'+odds+votes(a),'rally',undo+go('rallyStart','スタート！'),'');
  }
  const board='<div class="cupGrid">'+racers.map((name,i)=>button('rallyPick:'+n+':'+i,
   number(i)+photo(i)+'<b>'+name+'</b>','cupChoice cup'+i,false,(i+1)+'番 '+name+' を選ぶ')).join('')+'</div>';
  const previous=n?'<div class="cupPrevious">'+nameOf(G.players[n-1])+'の予想は '+racers[a.picks[n-1]]+'</div>':'';
  panel(title,odds+'<div class="cupQuestion"><h3>'+nameOf(p)+'、だれが勝つ？</h3><span>'+(n+1)+' / '+G.players.length+'人</span></div>'+board+previous,
   'rally',n?undo:'',n?'':'rallyCancel',p.name+'、だれが勝つ？ どの車も勝つ確率は25パーセント。的中で'+yen(prize(G)));
 }
 let voteLock=0;
 function actRace(cmd){
  if(cmd==='rallyOpen'&&rallyDue(G)){
   G.rally={year:G.year,picks:[],order:null,done:false};
   G.phase='rally';voteLock=0;
  }else{
   const a=G.rally;
   if(G.phase!=='rally'||view!=='rally'||a?.year!==G.year)return;
   if(cmd==='rallyReturn'&&a.done){
    G.phase='market';return resume();
   }
   if(a.order)return;
   const n=a.picks.length;
   if(cmd==='rallyCancel'&&!n){
    delete G.rally;G.phase='market';return resume();
   }
   if(cmd==='rallyBack'&&n){a.picks.pop();voteLock=0}
   else if(cmd==='rallyStart'&&n===G.players.length){
    a.order=sample([0,1,2,3]);
   }else if(/^rallyPick:[0-7]:[0-3]$/.test(cmd)){
    const [,player,id]=cmd.split(':');
    if(+player!==n||!G.players[n]||Date.now()<voteLock)return;
    a.picks.push(+id);voteLock=Date.now()+340;
   }else return;
  }
  save();show();
 }
 return {show,recap,actRace};
})();
function rallyPanel(){rallyCup.show()}
function rallyAct(command){rallyCup.actRace(command)}
function rallyRecap(g){return rallyCup.recap(g)}
