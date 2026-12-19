'use strict';
// Each toy owns its gradients, even when the same prize appears twice on a page.
function toyArt(kind,variant=0){
 const id='mpToy'+(toyArt.sequence=(toyArt.sequence||0)+1)+'-';
 let defs='',body='';
 const grad=(k,cs,dir='v')=>{
  const radial=dir==='r',tag=radial?'radialGradient':'linearGradient';
  const spec=radial?'cx=".32" cy=".19" r=".85"':dir==='h'?'':'x1="0" y1="0" x2="'+(dir==='d'?1:0)+'" y2="1"';
  const colors=cs.split(' ');
  defs+='<'+tag+' id="'+id+k+'" '+spec+'>'+colors.map((c,i)=>'<stop offset="'+(i/(colors.length-1))+'" stop-color="#'+c+'"/>').join('')+'</'+tag+'>';
  return 'url(#'+id+k+')';
 };
 const ink='#612a29',navy='#184469',gold=grad('g','fff9a6 ffd73f ff9e09 df6309 ffb820'),
 brass=grad('b','db6507 fff381 ffc10a e77300 ffd85b','h'),red=grad('r','ff8b65 ff382c ea1430 9f1026'),
 glass=grad('w','ffffff fffdfb d9e8f8 94b7e1','r'),ruby=grad('j','ffb990 ff4e46 ee1030 990728','r');
 const stroke=(s,w)=>s?' stroke="'+s+'" stroke-width="'+w+'"':'';
 const p=(d,c,s,w=2)=>'<path d="'+d+'" fill="'+c+'"'+stroke(s,w)+'/>';
 const l=(d,s,w=2)=>p(d,'none',s,w);
 const e=(x,y,a,b,c,s,w=2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'"'+stroke(s,w)+'/>';
 const o=(x,y,a,c,s,w)=>e(x,y,a,a,c,s,w);
 const rect=(x,y,a,b,r,c,s,w=2)=>'<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" rx="'+r+'" fill="'+c+'"'+stroke(s,w)+'/>';
 const group=(t,c)=>'<g transform="'+t+'">'+c+'</g>';
 const star=(x,y,a,c,s)=>group('translate('+x+' '+y+') scale('+a+')',p('M0-10 3-3.5 10-3 5 2 6 9 0 5.5-6 9-5 2-10-3-3-3.5Z',c,s,1));
 const glint=(x,y,a)=>group('translate('+x+' '+y+') scale('+a+')',p('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10','#fffcea','#ffbc32',.6));
 const shadow=(w=42)=>e(60,110,w,6,'#172a5933');
 if(kind==='gacha'){
  const dome=grad('d','efffff b7f5ff 54bfdc 267db9','r'),col=['#fa2c45','#ffd216','#1cdeab','#af5dff','#298aff','#ff7bc2'];
  const ball=(x,y,a,i,r=11)=>group('translate('+x+' '+y+') rotate('+a+') scale('+r/10+')',
   o(0,0,10,glass,navy,1.3)+p('M-10 0A10 10 0 0 1 10 0Q0 4-10 0',col[i],navy,1.2)+l('M-6-4Q-5-6-2-7','#fff',2.4)+l('M-6 5Q-4 7 0 7','#fff',1.5));
  const balls=[[43,37,-18,4],[63,32,140,5],[81,37,40,1],[32,50,47,1],[52,45,27,0],[73,49,-40,2],[88,53,69,4],[42,60,-20,3],[60,60,-43,1],[78,64,34,0]];
  const outline='M30 69Q8 43 32 19H88Q112 43 90 69Z';
  defs+='<clipPath id="'+id+'bowl">'+p(outline,'white')+'</clipPath>';
  body=shadow(40)+p(outline,dome,navy,3)+'<g clip-path="url(#'+id+'bowl)">'+balls.map(a=>ball(...a)).join('')+
   p('M22 52Q51 71 95 30L101 64 21 71Z','#2b5cc322')+l('M31 30Q25 40 30 50','#ffffffd9',5)+o(36,26,2.4,'white')+l('M90 31Q96 44 92 50','#ffffffa6',2.5)+'</g>'+
   p('M28 19Q32 5 60 5T92 19Z',red,ink,2.5)+l('M39 13Q46 9 55 9','#ffdac0',2.8)+rect(25,16,70,7,3.5,brass,ink)+
   star(60,16,1.25,gold,'#9f430b')+p('M27 66Q60 71 93 66L100 100Q101 108 93 109H27Q19 108 20 100Z',red,ink,2.5)+
   rect(21,63,78,9,4.5,brass,ink)+l('M27 65H52','#fff392')+rect(18,102,84,10,5,brass,ink,2.5)+
   rect(30,77,20,22,7,ink,'#ffa160',1.5)+rect(32,79,16,17,5,'#152744')+p('M31 96Q40 84 49 96Z','#4fbbf0')+
   rect(81,76,10,19,5,gold,ink)+rect(84,79,4,12,2,ink)+
   o(64,87,16,gold,ink)+o(64,87,12,ruby,ink,1.5)+group('rotate(-23 64 87)',rect(51,83,26,8,4,red,ink,1.4)+l('M55 85H70','#ffcf9b',2.5))+
   glint(17,32,.97)+glint(101,56,.86);
 }else if(kind==='orb'){
  const color=grad('shell',['c1ffff 1fedd6 11afc9 0666a5','facfff b46bff 8437db 48148a','fffed7 ffe451 ffa003 d86509','ff7489 ffad33 fffe6a 58ee9e 51d5ff 8c79ff f66dda'][variant]||'c1ffff 1fedd6 11afc9 0666a5',variant===3?'h':'r');
  const rim=['#085389','#5c2285','#a74c0c','#663195'][variant]||navy;
  body=shadow(35)+'<g class="orbBottom">'+p('M14 59A46 46 0 0 0 106 59Z',glass,navy,3)+
   e(60,59,46,10,glass,navy,2)+e(60,59,39,6,navy)+l('M26 78Q30 87 42 93','#fff',5)+'</g>'+
   '<g class="orbTop">'+p('M14 59A46 46 0 0 1 106 59Q60 78 14 59Z',color,rim,3)+
   p('M16 53Q87 68 95 30Q104 40 105 59Q60 78 16 59Z','#3824722b')+l('M16 56Q60 71 104 56','#ffffffa8',2)+
   l('M29 38Q34 28 48 24','#ffffffde',7)+o(25,47,3,'white')+o(60,64,10,gold,ink)+star(60,64,.68,'#fff8c0','#c2620c')+
   glint(92,27,1.25)+(variant===3?glint(57,39,1)+glint(75,20,.68):'')+'</g>';
 }else if(kind==='coin'){
  const face=grad('f','ffe87c ffaa09 ffc426 fffbb5','d');
  body=shadow(33)+group('rotate(13 60 60)',o(60,62,48,brass,'#a7470c',3)+
   Array.from({length:9},(_,i)=>group('rotate('+(i*11-44)+' 60 60)',l('M60 101V109','#a6470b',2))).join('')+
   o(60,56,48,gold,'#af530f',2.5)+o(60,56,40,face,'#fff395',3)+o(60,56,37,'none','#e0780d')+
   star(60,58,3,'#d87600')+star(60,54,3,grad('s','fffbc3 fff47f ffc30e'),'#c5610a')+
   l('M25 38Q32 25 48 20','white',3))+glint(27,28,1.5)+glint(100,81,1);
 }else if(kind==='slot'){
  const blue=grad('bl','2175ac 18204d 39256b'),reel=grad('reel','b0c6dd ffffff ffffff c0d7ec');
  body=shadow()+rect(83,64,20,20,6,blue,navy)+l('M99 72L107 36',navy,9)+l('M99 72L107 36',glass,5)+o(107,33,10,ruby,ink)+o(104,29,2.4,'white')+
   rect(11,26,80,78,10,red,ink,3)+p('M14 34Q16 7 51 7T88 34Z',gold,ink,2.8)+p('M22 32Q26 14 51 14T80 32Z',blue,ink)+
   [34,51,68].map((x,i)=>star(x,i===1?21:25,i===1?1.13:.65,gold,'#9d4311')).join('')+
   rect(7,32,88,51,8,brass,ink,2.6)+rect(11,38,80,39,5,navy)+
   [26,51,76].map((x,i)=>rect(x-11.5,40,23,35,3,reel)+l('M'+(x-8)+' 44h16','#fff',2)+
    [star(x,57,.97,gold,'#aa4614'),p('M43 53L47 48H55L59 53L51 67Z','#43d8ff',navy,1.4)+l('M44 54H58M51 49L47 54L51 64','#fff',1.3),o(x,58,9,ruby,ink,1.5)+o(x-3,55,2.5,'white')][i]).join('')+
   Array.from({length:9},(_,i)=>o(18+8.2*i,35,1.7,'#fffcd9')+o(18+8.2*i,80,1.7,'#fffcd9')).join('')+
   rect(28,88,46,11,4,gold,ink)+rect(33,91,36,5,2,'#442738')+
   rect(6,100,90,10,4,brass,ink,3)+glint(12,33,.98)+glint(93,86,.84);
 }else if(kind==='chest'){
  const wood=grad('wood','eb8540 c94724 8c210f a33416'),side='#762719';
  const lid=p('M9 56V38Q9 16 31 15H90Q109 15 109 38V56Z',wood,ink,3)+
   p('M86 54V37Q86 26 79 20Q109 15 109 42V54Z',side,ink)+
   l('M12 38H85M16 26H81','#9f341a',1.5)+l('M17 29H82','#ffaf65',2)+
   [19,70].map(x=>p('M'+x+' 54V37Q'+x+' 22 '+(x+10)+' 16H'+(x+22)+'Q'+(x+10)+' 24 '+(x+10)+' 38V54Z',brass,ink)).join('')+
   rect(7,47,104,11,3,brass,ink,2.6);
  const heap=[[19,59],[89,55],[34,48],[50,52],[77,48],[63,42],[29,65],[50,62],[70,60],[90,64]];
  body=shadow(48)+(variant?group('translate(0 -10) scale(1 .92)',lid)+
   p('M10 32H109L102 66H16Z','#542520',brass,6)+
   heap.map(([x,y],i)=>group('rotate('+(i%2?-26:22)+' '+x+' '+y+')',o(x,y,10,gold,'#a94608',1.6)+o(x,y,7,'none','#ffe779',1.5)+star(x,y,.58,'#fff692'))).join('')+
   p('M38 59L47 48H59L68 59L53 73Z','#1ecce4',navy)+l('M40 59H66M52 49L47 59L53 71','#d7fffa'):group('translate(0 6)',lid))+
   p('M11 62H110L107 96L89 106H17L11 101Z',wood,ink,3)+p('M88 66L110 61L107 96L88 105Z',side,ink)+l('M14 86H88L106 80',ink)+
   p('M8 59L89 62L111 56V67L89 73L8 70Z',brass,ink,2.7)+p('M12 95L88 97L109 89V99L89 108H13Z',brass,ink,2.7)+
   [18,74].map(x=>rect(x,67,10,35,2,brass,ink)+o(x+5,73,2,ink)+o(x+5,97,2,ink)).join('')+
   rect(37,59,27,26,6,gold,ink,2.5)+o(50.5,69,4,ink)+p('M49 69L47 79H54L52 69Z',ink)+glint(24,29,1.4)+glint(99,57,.94);
 }else if(kind==='dice'){
  const die=(x,y,a,f)=>group('translate('+x+' '+y+') rotate('+a+')',
   p('M-32-13Q-32-18-26-21L-6-31Q0-34 6-31L26-21Q32-18 32-12V13Q32 18 26 21L6 31Q0 34-6 31L-26 21Q-32 18-32 12Z',glass,navy,2.6)+
   p('M0-2L30-16V12Q30 17 24 20L0 31Z','#a7c7ea')+p('M-29-16L0-30L29-16L0-3Z','#fff')+
   l('M-30-15L0-1L30-15M0-1V30','#79a1cd',1.6)+
   (f?e(0,-16,9,5,ruby,'#9e1434',1):[-13,0,13].map(x=>e(x,-16,4,2.6,ruby)).join(''))+
   group('matrix(1 .48 0 1 -16 7)',(f?[[-6,-7],[6,-7],[-6,7],[6,7]]:[[-6,-7],[0,0],[6,7]]).map(([x,y])=>o(x,y,3.5,ruby)).join(''))+
   group('matrix(1 -.48 0 1 16 7)',(f?[[-5,-6],[5,6]]:[[-6,-7],[6,-7],[0,0],[-6,7],[6,7]]).map(([x,y])=>o(x,y,3.5,ruby)).join('')));
  body=shadow()+die(78,40,16,0)+die(43,75,-15,1)+glint(24,27,1.2)+glint(94,82,.98);
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" class="toyArt" aria-hidden="true" viewBox="0 0 120 120" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+body+'</svg>';
}
