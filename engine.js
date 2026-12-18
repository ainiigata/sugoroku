'use strict';
// Game money is an integer number of 万円. No points or hidden ability stats.
const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)],round=Math.round;
const JOBS=[
 {name:'市役所職員',pay:414,raise:14,kind:'安定',note:'給与が毎年14万円アップ。景気に左右されない。'},
 {name:'アプリ開発者',pay:394,raise:23,kind:'成長',note:'毎年23万円昇給。長く勤めるほど有利。'},
 {name:'観光ガイド',pay:376,raise:10,kind:'観光',note:'観光株が上がった年の翌年は＋100万円。'},
 {name:'カフェ経営',pay:390,raise:13,kind:'商売',note:'毎年売れ行きで −90〜＋160万円。'},
 {name:'住宅営業',pay:364,raise:12,kind:'歩合',note:'契約成立で＋165万円。確率は毎年40％。'},
 {name:'動画クリエイター',pay:328,raise:10,kind:'大勝負',note:'毎年25％で大ヒット。広告料＋380万円。'},
 {name:'運送ドライバー',pay:438,raise:6,kind:'高初任給',note:'初年度から高めの給料。毎年６万円昇給。'},
 {name:'証券アナリスト',pay:382,raise:9,kind:'相場',note:'前の年に３銘柄以上値上がりなら＋120万円。'}
];
// The first eight IDs are permanent (saves, hiring and incentive rules).
const BASE_JOBS=JOBS.slice(), CAREERS=BASE_JOBS.length, STAY_BONUS=120;
const upperNames=[
 ['市役所の課長','開発リーダー','旅行プランナー','エリア店長','営業所長','映像監督','配送センター長','ファンドマネージャー'],
 ['市役所の部長','技術責任者','旅行会社社長','カフェチェーン社長','不動産会社社長','映画プロデューサー','物流会社社長','運用会社社長']
];
upperNames.forEach((names,tier)=>names.forEach((name,i)=>{
 const base=BASE_JOBS[i];
 JOBS.push({...base,name,kind:tier?'最上級職':'上級職',pay:base.pay+(tier?200:80)});
}));
// The blue space also offers a move to an unrelated profession.
const SPECIAL_START=JOBS.length;
const SPECIAL=[
 {name:'医師',senior:'病院長',pay:510,raise:12,note:'毎年12万円ずつ昇給。収入が安定。'},
 {name:'弁護士',senior:'法律事務所代表',pay:430,raise:13,note:'毎年50％の確率で成功報酬＋170万円。'},
 {name:'パイロット',senior:'機長',pay:465,raise:16,note:'観光株が上がった翌年は＋120万円。'},
 {name:'プロ野球選手',senior:'球団監督',pay:360,raise:10,note:'毎年30％の確率で活躍ボーナス＋520万円。'}
];
for(const j of SPECIAL)JOBS.push({...j,kind:'専門職'});
for(const j of SPECIAL)JOBS.push({...j,kind:'最上級職',name:j.senior,pay:j.pay+120});
const lineOf=id=>id<SPECIAL_START?id%CAREERS:CAREERS+(id-SPECIAL_START)%SPECIAL.length;
function higherJob(id){
 if(!Number.isInteger(id)||id<0)return null;
 if(id<SPECIAL_START)return id+CAREERS<SPECIAL_START?id+CAREERS:null;
 return id<SPECIAL_START+SPECIAL.length?id+SPECIAL.length:null;
}
const takeHome=gross=>gross-round(gross*.2);
const STEP_CARD={step:true,title:'ステップアップ！',text:'昇格、専門職への転職、一時金から選ぼう。'};
const COMPANIES=[
 {name:'みなと食品',unit:40,rate:5,vol:10,desc:'生活に必要な食品。比較的安定し、配当多め。'},
 {name:'北陸レール',unit:65,rate:3,vol:18,desc:'旅行や出張が増えると運賃収入が伸びる。'},
 {name:'青空ロボット',unit:90,rate:0,vol:38,desc:'新技術に再投資。配当はなく、値動きが大きい。'},
 {name:'島のリゾート',unit:50,rate:2,vol:27,desc:'観光ブームで上昇。天候も大きく影響する。'}
];
const HOMES=[
 {name:'駅前のワンルーム',price:600,rent:57,care:12,vac:8,vol:6},
 {name:'港の貸し店舗',price:1000,rent:112,care:20,vac:20,vol:12},
 {name:'桜並木のアパート',price:1860,rent:167,care:32,vac:6,vol:7},
 {name:'海辺の貸別荘',price:2700,rent:350,care:65,vac:28,vol:16}
];
const DISTRICTS=['はじまり港','オーロラ雪国','砂漠の王都','サンゴの楽園','桜の古都','サバンナ大陸','水の都','ネオンシティ','天空の遺跡','火山島','アルプス鉄道','月面都市'];
const MOON=DISTRICTS.length-1;
const defaults=['そら','ひまり','もも','パパ','ママ','つき','なぎ','ゆき'];
const RATE=20;
const clip=(n,a,b)=>Math.min(b,Math.max(a,n));
const fee=(v,rate=1)=>v>0?Math.max(1,round(v*rate/100)):0;
const sample=(a)=>{const list=[...a];for(let j=a.length-1;j>0;j--){const k=rnd(j+1);[list[k],list[j]]=[list[j],list[k]]}return list};
// Plan one new stop per year. Everyone sees the same offers for a given
// destination and route. Switching routes never redraws the offers.
function buildVoyage(){
 const order=[0,1,...sample(Array.from({length:MOON-2},(_,i)=>i+2))];
 const decks=Object.fromEntries(Object.entries(CARDS).map(([k,a])=>[k,sample(a.map((_,i)=>i))]));
 const extra=['plus','step','chance','family','step','minus','plus','step','chance','minus','family','step'];
 function ordinary(type){return type==='step'?{type}:{type,index:decks[type].pop()}}
 const boards=DISTRICTS.map((name,world)=>[0,1].map(lane=>{
   const fixed=['plus','minus','chance'].map(type=>({type,local:lane}));
   fixed.push({type:'step'},{type:'family',local:0});
   const sixth=extra[world];
   fixed.push(ordinary(lane&&sixth==='plus'?'chance':sixth));
   // One common event on some routes, while preserving local income, cost and choices.
   if((world+lane)%2){
     const surprise=['family','plus','chance','minus'][Math.floor((world+lane)/2)%4];
     fixed[4]=ordinary(surprise);
   }
   const group=sample(fixed);
   if(world===0&&lane===0)return [fixed[0],fixed[1],fixed[3],fixed[5],fixed[4],fixed[2]];
   return group;
 }));
 return {order,boards};
}
function upgradeMap(g){
 if(g.voyage)return;
 g.voyage=buildVoyage();
 g.voyage.since=g.year;
 // Old games keep their accrued distance, job, pending event and ledger.
 delete g.tiles;
 delete g.careerMap;
}
function visit(g,p,year=g.year){
 if(!p.itinerary){
   const order=g.voyage.order,start=(p.id*3+g.voyage.since-1)%order.length;
   p.itinerary=[...order.slice(start),...order.slice(0,start),MOON].map(world=>({world,lane:0,face:0}));
 }
 return p.itinerary[year===g.years?MOON:year-g.voyage.since];
}
function mayTravel(g,p){
 return p===cur(g)&&(g.phase==='board'||g.phase==='lobby')&&!visit(g,p).face;
}
function chooseWorld(g,p,id){
 if(!mayTravel(g,p)||g.year===g.years||!Number.isInteger(id)||id<0||id>=MOON)return false;
 const now=g.year-g.voyage.since,idx=p.itinerary.findIndex(o=>o.world===id);
 if(idx<now)return false;
 [p.itinerary[now].world,p.itinerary[idx].world]=[p.itinerary[idx].world,p.itinerary[now].world];
 return true;
}
function chooseLane(g,p,lane){
 if(!mayTravel(g,p)||![0,1].includes(lane))return false;
 visit(g,p).lane=lane;return true;
}
function landing(g,p,face){
 const {world,lane}=visit(g,p),t=g.voyage.boards[world][lane][face-1];
 if(!t)throw Error('Invalid travel distance');
 const card=t.type==='step'?STEP_CARD:t.local!=null?LOCAL_CARDS[world][t.type][t.local]:CARDS[t.type][t.index];
 return {type:t.type,card};
}
function setupGame(names=defaults.slice(0,5),years=8,play=false){
 const g={phase:play?'choose':'lobby',year:1,turn:0,years,
   players:names.map((name,i)=>({name,id:i,car:i,cash:300,job:-1,switched:0,since:1,pos:0,stocks:COMPANIES.map(()=>({qty:0,cost:0})),homes:[],ledger:[],history:[300]})),
   quotes:COMPANIES.map(c=>[c.unit]),houses:HOMES.map(h=>[h.price]),interest:2,cost:240,head:'新しい港町で、いよいよ仕事が始まる！',last:[0,0,0,0],auction:null,card:null,receipt:null,season:null};
 upgradeMap(g);return g;
}
const cur=g=>g.players[g.turn],last=a=>a[a.length-1],price=(g,i)=>last(g.quotes[i]),housePrice=(g,i)=>last(g.houses[i]);
function record(g,p,name,delta){
 if(!Number.isInteger(delta))throw Error('invalid payment');
 p.cash+=delta;
 p.ledger.push({year:g.year,name,delta,cash:p.cash});
}
function shareDeal(g,p,i,q,sell){
 const s=p.stocks[i],v=price(g,i)*q,f=fee(v),basis=s.qty?round(s.cost*q/s.qty):0;
 const gain=v-f-basis,t=sell?round(Math.max(0,gain)*RATE/100):0;
 const delta=sell?v-f-t:-v-f;
 return {v,f,basis,t,delta,net:delta-basis,allow:Number.isInteger(q)&&q>0&&(sell?q<=s.qty:-delta<=p.cash)};
}
function shares(g,p,i,q,sell){
 const deal=shareDeal(g,p,i,q,sell);
 if(!deal.allow)return false;
 const s=p.stocks[i];s.qty+=sell?-q:q;s.cost+=sell?-deal.basis:-deal.delta;
 record(g,p,COMPANIES[i].name+(sell?' 売却':' 購入')+' '+q+'口',deal.delta);return true;
}
function homeDeal(g,p,i,method){
 const v=housePrice(g,i),h=p.homes.find(x=>x.id===i);
 const debt=method==='loan'?round(v*.8):0, f=fee(v,3);
 let delta=debt-v-f;
 if(method==='sell')delta=v-f-(h?.debt||0);
 if(method==='repay')delta=-(h?.debt||0);
 const allow=method==='sell'?!!h:method==='repay'?h?.debt>0&&p.cash>=h.debt:!h&&p.cash>=-delta;
 return {v,delta,debt,f,allow,h,part:Math.ceil(debt/15)};
}
function house(g,p,i,method){
 const d=homeDeal(g,p,i,method);if(!d.allow)return false;
 if(method==='sell')p.homes=p.homes.filter(h=>h.id!==i);
 else if(method==='repay')d.h.debt=0;
 else p.homes.push({id:i,price:d.v,debt:d.debt,part:d.part,rate:g.interest});
 record(g,p,HOMES[i].name+({loan:' ローン購入',cash:' 現金購入',repay:' 完済',sell:' 売却'})[method],d.delta);
 return true;
}
function assets(g,p){
 let stocks=0,property=0,debt=0;
 p.stocks.forEach((a,i)=>{if(a.qty)stocks+=shareDeal(g,p,i,a.qty,true).delta});
 p.homes.forEach(h=>{property+=housePrice(g,h.id)-fee(housePrice(g,h.id),3);debt+=h.debt});
 return {stocks,property,debt,total:p.cash+stocks+property-debt};
}
const worth=(g,p)=>assets(g,p).total;
const ordered=g=>g.players.slice().sort((a,b)=>worth(g,b)-worth(g,a));
function jobBase(g,p,i){
 const job=JOBS[i],line=lineOf(i);
 return job.pay+(lineOf(p.job)===line?Math.max(0,g.year-p.since)*job.raise:0)+(line===2&&g.last[3]>0?100:line===7&&g.last.filter(x=>x>0).length>=3?120:line===CAREERS+2&&g.last[3]>0?120:0);
}
function staff(g,p,id){
 if(id<0||id>=CAREERS||!Number.isInteger(id)||lineOf(p.job)===id||p.switched===g.year)return false;
 const first=p.job===-1;
 if(!first){
   if(p.cash<35)return false;
   record(g,p,'転職の引っ越し・研修費',-35);
 }
 p.job=id;p.since=g.year;p.switched=g.year;return true;
}
function paycheck(g,p){
 const line=lineOf(p.job),base=jobBase(g,p,p.job);
 let change=0;
 if(line===3)change=rnd(251)-90;
 if(line===4&&rnd(100)<40)change=165;
 if(line===5&&rnd(100)<25)change=380;
 if(line===CAREERS+1&&rnd(100)<50)change=170;
 if(line===CAREERS+3&&rnd(100)<30)change=520;
 const gross=base+change,deduction=round(gross*.2);
 return {base,change,gross,deduction,take:gross-deduction};
}
function rentInfo(h){
 const a=HOMES[h.id],interest=round(h.debt*h.rate/100),principal=Math.min(h.part,h.debt);
 return {interest,principal,net:a.rent-a.care-principal-interest};
}
function offer(g,p){
 const next=higherJob(p.job),base=jobBase(g,p,p.job);
 if(next==null)return null;
 const gross=jobBase(g,p,next);
 return {next,base,gross,raise:gross-base,net:takeHome(gross)-takeHome(base)};
}
function selectLanding(g){
 if(g.phase!=='rolling'||!Number.isInteger(g.roll)||g.roll<1||g.roll>6)return;
 const p=cur(g);
 if(!g.voyage){
   // A saved spin from the former continuous road must resolve against its original board.
   const t=g.tiles[p.pos+g.roll];
   g.card=t.type==='step'?STEP_CARD:CARDS[t.type][t.index];
 }else{
   const stop=visit(g,p);
   if(stop.face)return;
   g.card=landing(g,p,g.roll).card;
   stop.face=g.roll;
   stop.title=g.card.title;
 }
 p.pos+=g.roll;g.phase='event';
}
function settle(g,index=0){
 if(g.phase!=='event')return;
 const p=cur(g),card=g.card;
 let opt=card.choices?.[index]||card,promotion=null;
 if(card.step){
   if(!Number.isInteger(index)||index<0||index>=2+SPECIAL.length||p.job<0)return;
   const deal=offer(g,p);
   if(index>=2){
     const next=SPECIAL_START+index-2;
     if(lineOf(next)===lineOf(p.job))return;
     const base=jobBase(g,p,p.job),gross=jobBase(g,p,next);
     promotion={transfer:true,from:p.job,next,base,gross,raise:gross-base,net:takeHome(gross)-takeHome(base)};
     p.job=next;p.since=g.year;p.switched=g.year;
     opt={label:JOBS[next].name+'に転職',amount:0};
   }else if(deal&&index===0){
     promotion={...deal,from:p.job};
     p.job=deal.next;p.switched=g.year;
     opt={label:JOBS[p.job].name+'に昇格',amount:0};
   }else opt={label:deal?'今の仕事を続けた一時金':'最上級職の特別賞与',amount:STAY_BONUS};
 }
 if(opt.amount==null)return;
 const random=opt.pct!=null,won=!random||rnd(100)<opt.pct;
 const amount=won?opt.amount:opt.alt;
 const rece={promotion,before:p.cash,title:card.title,body:opt.detail||card.text,reason:opt.label,all:!!opt.all,random,won,amount,roll:g.roll};
 (opt.all?g.players:[p]).forEach(q=>record(g,q,(card.step?opt.label:card.title)+(opt.all?'（全員）':''),amount));
 const pay=paycheck(g,p);
 record(g,p,JOBS[p.job].name+' 給料',pay.gross);
 record(g,p,'税・社会保険',-pay.deduction);
 record(g,p,'年間生活費',-g.cost);
 let dividend=0;
 p.stocks.forEach((s,i)=>{
   if(!s.qty)return;
   const v=round(price(g,i)*s.qty*COMPANIES[i].rate/100);
   if(v){dividend+=v;record(g,p,COMPANIES[i].name+' 配当',v)}
 });
 const rents=p.homes.map(h=>{
   const a=HOMES[h.id],{interest,principal}=rentInfo(h);
   const vacant=rnd(100)<a.vac,rent=vacant?0:a.rent;
   const net=rent-a.care-interest-principal;
   record(g,p,a.name+(vacant?' 空室':' 家賃'),rent);record(g,p,'管理・修繕費',-a.care);
   if(interest)record(g,p,'ローン利息',-interest);
   if(principal)record(g,p,'ローン元金返済',-principal);
   h.debt-=principal;
   return {name:a.name,vacant,net,rent,care:a.care,interest,principal};
 });
 const stop=g.voyage&&visit(g,p);
 if(stop?.face){
   stop.delta=amount;stop.title=card.step?opt.label:card.title;
   rece.world=stop.world;
 }
 Object.assign(rece,{pay,life:g.cost,dividend,rents,after:p.cash});
 g.receipt=rece;g.phase='receipt';
}
const NEWS=[
 ['大型客船が入港！ 港町は観光客でいっぱい。',[1,11,0,24],6,1],
 ['新工場が稼働！ ロボットの注文がふえる。',[0,3,27,-3],5,1],
 ['燃料代が急上昇。鉄道・旅行のコスト増。',[-5,-16,-4,-14],-4,4],
 ['新駅が開業！ 駅周辺の土地に人気集中。',[2,18,0,4],10,2],
 ['大雨で夏祭りが中止。観光客が減少。',[2,-4,1,-21],-5,2],
 ['収穫祭が大成功！ ご当地グルメが大人気。',[12,2,0,4],1,0],
 ['金利上昇。新しいローンが高くなる。',[-2,-5,-14,-6],-9,3],
 ['省エネ新製品がヒット！ 町の工場は大忙し。',[0,3,20,0],2,1],
 ['海外企業が参入。ロボットの価格競争へ。',[1,0,-26,2],0,0],
 ['港町の冬を彩る光の祭典が話題に。',[3,8,0,12],3,2],
 ['景気が冷え込み、お店の売上が落ちる。',[-3,-9,-12,-8],-7,-1],
 ['物価が上昇。食料品の価格も上がる。',[6,0,-2,-4],3,4]
];
function market(g){
 if(!g.events?.length)g.events=sample(NEWS.map((_,i)=>i));
 const idx=g.events.pop(),[headline,shifts,estate,inflation]=NEWS[idx];
 const old=g.players.map(p=>worth(g,p));
 function update(arr,s,v){
  const start=last(arr),pct=s+2+rnd(2*v+1)-v;
  const value=Math.max(8,round(start*(1+pct/100)));arr.push(value);
  return round(100*(value-start)/start);
 }
 g.last=g.quotes.map((arr,i)=>update(arr,shifts[i],COMPANIES[i].vol));
 const housing=g.houses.map((arr,i)=>update(arr,estate,HOMES[i].vol));
 g.interest=clip(g.interest+(idx===6?1:idx===10?-1:pick([0,0,0,1,-1])),1,5);
 g.cost=round(g.cost*(1+inflation/100));
 g.head=headline;
 const charges=g.players.map(p=>{
  const charge=p.cash<0?fee(-p.cash,6):0;
  if(charge)record(g,p,'赤字の利息',-charge);
  return charge;
 });
 g.season={headline,housing,charges,changes:g.players.map((p,i)=>worth(g,p)-old[i])};
 g.phase='market';
}
function afterTurn(g){
 if(g.phase!=='receipt')return;
 if(g.turn+1<g.players.length){
  g.turn++;g.phase='handoff';return;
 }
 if(g.year===Math.ceil(g.years/2)||g.years===12&&g.year===9){
  g.auction={bids:[],item:pick(['古い港の記念金貨','幻の花火大会の絵','伝説のスターのサインボール','客船の航海時計']),low:50,high:200};
  g.phase='auction';return;
 }
 market(g);
}
function bid(g,b){
 if(g.phase!=='auction')return;
 const a=g.auction,p=g.players[a.bids.length];
 if(!Number.isInteger(b)||b<0||b>Math.max(0,Math.min(200,p.cash)))return;
 a.bids.push(b);
 if(a.bids.length===g.players.length){
  if(g.players.length===1)a.bids.push(50+rnd(9)*10);
  a.value=a.low+rnd(1+a.high-a.low);
  const top=Math.max(...a.bids);
  a.winner=top?pick(a.bids.map((x,i)=>x===top?i:-1).filter(x=>x>=0)):-1;
  if(a.winner>=0&&a.winner<g.players.length){
    const q=g.players[a.winner];record(g,q,'落札代金',-top);record(g,q,'お宝の買取額',a.value);
  }
  g.phase='hammer';
 }
}
function nextYear(g){
 if(g.phase!=='market')return;
 g.players.forEach(p=>p.history.push(worth(g,p)));
 if(g.year===g.years){
  for(const p of g.players){
    p.breakdown=assets(g,p);p.breakdown.cash=p.cash;
    p.stocks.forEach((s,i)=>{if(s.qty)shares(g,p,i,s.qty,true)});
    for(const h of p.homes.slice())house(g,p,h.id,'sell');
  }
  g.phase='finish';return;
 }
 g.year++;g.turn=0;g.phase='handoff';
}

