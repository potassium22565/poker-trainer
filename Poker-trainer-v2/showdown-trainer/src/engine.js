'use strict';
const RK='23456789TJQKA', SU=['♠','♥','♦','♣'];
function top5(m){let r=0,n=0;for(let i=12;i>=0&&n<5;i--)if(m>>i&1){r=r*13+i;n++}return r}
function strt(m){const x=(m<<1)|(m>>12&1);for(let h=13;h>=4;h--)if(((x>>(h-4))&31)===31)return h;return 0}
function bits(m){let n=0;while(m){m&=m-1;n++}return n}
const B24=1<<24;
function evalCards(cs){const cnt=new Array(13).fill(0),s=[0,0,0,0];let m=0;
 for(const c of cs){const r=c>>2;cnt[r]++;s[c&3]|=1<<r;m|=1<<r}
 for(let k=0;k<4;k++)if(bits(s[k])>=5){const h=strt(s[k]);return h?8*B24+h:5*B24+top5(s[k])}
 let q=-1,t=-1,t2=-1,p=-1,p2=-1;for(let r=12;r>=0;r--){const n=cnt[r];if(n===4)q=r;else if(n===3){if(t<0)t=r;else if(t2<0)t2=r}else if(n===2){if(p<0)p=r;else if(p2<0)p2=r}}
 const kick=(ex,n)=>{let v=0;for(let r=12;r>=0&&n;r--)if((m>>r&1)&&!(ex>>r&1)){v=v*13+r;n--}return v};
 if(q>=0)return 7*B24+q*13+kick(1<<q,1);
 if(t>=0&&(t2>=0||p>=0))return 6*B24+t*13+Math.max(t2,p);
 const h=strt(m);if(h)return 4*B24+h;
 if(t>=0)return 3*B24+t*169+kick(1<<t,2);
 if(p2>=0)return 2*B24+(p*13+p2)*13+kick((1<<p)|(1<<p2),1);
 if(p>=0)return B24+p*2197+kick(1<<p,3);
 return top5(m)}
const CAT=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Quads','Straight flush'];
const COMBOS=[];for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)COMBOS.push([a,b]);
function handId(a,b){const x=Math.max(a>>2,b>>2),y=Math.min(a>>2,b>>2);return x===y?x*14:((a&3)===(b&3)?x*13+y:y*13+x)}
function handName(id){const r=id/13|0,c=id%13;return r===c?RK[r]+RK[r]:RK[Math.max(r,c)]+RK[Math.min(r,c)]+(r>c?'s':'o')}
const pctOf=(a,b)=>DATA.pct[handId(a,b)];
const rnd=Math.random;

/* ---------- ranges & equity ---------- */
function draws(h,board){if(board.length<3||board.length>4)return 0;const all=h.concat(board);let v=0;
 for(let s=0;s<4;s++){if(all.filter(c=>(c&3)===s).length===4&&h.some(c=>(c&3)===s))v+=2}
 let m=0;for(const c of all)m|=1<<(c>>2);let bm=0;for(const c of board)bm|=1<<(c>>2);
 let outs=0;for(let r=0;r<13;r++)if(!(m>>r&1)&&strt(m|1<<r)&&!strt(bm|1<<r))outs++;
 if(!strt(m))v+=outs>=2?1.6:outs===1?.8:0;return v}
const scoreCache=new Map();
function boardScores(board){const key=board.join(',');let s=scoreCache.get(key);if(s)return s;
 const arr=[];const dead=new Set(board);
 COMBOS.forEach((c,i)=>{if(dead.has(c[0])||dead.has(c[1]))return;const v=evalCards(c.concat(board));const cat=Math.floor(v/B24);
  const d=draws(c,board);let x=v;
  if(d>=1.6&&cat<2)x=Math.max(v,B24+(d>=3?12:8)*2197);arr.push([x,i,d,cat])});
 arr.sort((a,b)=>b[0]-a[0]);const pct=new Float32Array(1326).fill(1),dr=new Float32Array(1326),cat=new Int8Array(1326);
 arr.forEach((e,n)=>{pct[e[1]]=(n+.5)/arr.length;dr[e[1]]=e[2];cat[e[1]]=e[3]});
 s={pct,draw:dr,cat};if(scoreCache.size>60)scoreCache.clear();scoreCache.set(key,s);return s}
function equity(hole,board,ranges,iters){let win=0,n=0;const used=new Uint8Array(52);
 for(let it=0;it<iters;it++){used.fill(0);used[hole[0]]=used[hole[1]]=1;for(const c of board)used[c]=1;
  const opp=[];let ok=true;
  for(const w of ranges){let got=null;for(let t=0;t<300;t++){const i=rnd()*1326|0,c=COMBOS[i];if(used[c[0]]||used[c[1]])continue;if(rnd()<w[i]){got=c;break}}
   if(!got){ok=false;break}used[got[0]]=used[got[1]]=1;opp.push(got)}
  if(!ok)continue;const b=board.slice();while(b.length<5){const c=rnd()*52|0;if(!used[c]){used[c]=1;b.push(c)}}
  const me=evalCards(hole.concat(b));let best=0,ties=0,lose=false;
  for(const o of opp){const v=evalCards(o.concat(b));if(v>me){lose=true;break}if(v===me)ties++}
  if(!lose)win+=1/(ties+1);n++}
 return n?win/n:.5}

/* ---------- player types ----------
 open: raise-first range (null = the baseline by position, times openX). limp: calls unraised up to this percentile.
 cont/three: range that continues / re-raises against a raise. big: range that continues against a large raise.
 jam: how wide they call all-ins. The rest are postflop betting, bluffing and calling habits. */
const PROF={
 tag:   {open:null,openX:1.0, limp:0,  cont:.12,three:.05, bluff3:.15,big:.06,jam:.9,  nut:.95,val:.8, semi:.65,air:.18,mid:.18,raise:.5, rdraw:.2, rair:0,  stick:-.02,size:1},
 lag:   {open:null,openX:1.45,limp:0,  cont:.22,three:.09, bluff3:.5, big:.09,jam:1.25,nut:.95,val:.82,semi:.85,air:.42,mid:.35,raise:.6, rdraw:.35,rair:.1, stick:.02, size:1.1},
 tp:    {open:.05, limp:.17,cont:.13,three:.02, bluff3:0,  big:.05,jam:.7,  nut:.6, val:.3, semi:.1, air:.03,mid:.05,raise:.15,rdraw:0,  rair:0,  stick:-.03,size:.8},
 lp:    {open:.05, limp:.42,cont:.34,three:.015,bluff3:0,  big:.12,jam:1.2, nut:.5, val:.25,semi:.1, air:.04,mid:.06,raise:.12,rdraw:0,  rair:0,  stick:.18, size:.8},
 nit:   {open:null,openX:.5,  limp:0,  cont:.055,three:.025,bluff3:0,big:.03,jam:.55, nut:.85,val:.55,semi:.25,air:.03,mid:.04,raise:.35,rdraw:0,  rair:0,  stick:-.12,size:.9},
 maniac:{open:.48, limp:.66,cont:.52,three:.2,  bluff3:.6, big:.28,jam:2,   nut:.9, val:.85,semi:.9, air:.65,mid:.55,raise:.6, rdraw:.5, rair:.22,stick:.08, size:1.5},
 fish:  {open:.08, limp:.66,cont:.55,three:.02, bluff3:0,  big:.27,jam:1.7, nut:.7, val:.45,semi:.3, air:.15,mid:.2, raise:.2, rdraw:.05,rair:.03,stick:.25, size:0}};
/* ---------- game ---------- */
const LEVELS=[[10,20],[15,30],[25,50],[50,100],[75,150],[100,200],[150,300],[200,400],[300,600],[500,1000],[800,1600],[1200,2400],[2000,4000]];
function newGame(styles,stack,handsPerLevel){
 return {players:[{name:'You',style:'hero'}].concat(styles.map((s,i)=>({name:s.name,style:s.style}))).map((p,i)=>Object.assign(p,{seat:i,stack,cards:[],out:false,place:0})),
  button:-1,handNo:0,hpl:handsPerLevel,log:[],over:false}}
const nextSeat=(g,i,f)=>{const n=g.players.length;for(let k=1;k<=n;k++){const j=(i+k)%n;if(f(g.players[j]))return j}return -1};
function startHand(g){
 g.handNo++;const lvl=Math.min(LEVELS.length-1,(g.handNo-1)/g.hpl|0);[g.sb,g.bb]=LEVELS[lvl];g.level=lvl+1;
 const live=p=>!p.out;
 g.button=g.button<0?nextSeat(g,rnd()*g.players.length|0,live):nextSeat(g,g.button,live);
 const deck=[...Array(52).keys()];for(let i=51;i>0;i--){const j=rnd()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
 g.deck=deck;g.board=[];g.street=0;g.done=false;g.result=null;g.log=[];g.raises=0;g.aggressor=-1;g.preAgg=-1;g.limpers=0;
 for(const p of g.players){p.cards=p.out?[]:[deck.pop(),deck.pop()];p.folded=p.out;p.bet=0;p.total=0;p.allin=false;p.acted=false;p.start=p.stack;p.last='';
  p.range=new Float32Array(1326).fill(1)}
 const n=g.players.filter(live).length;g.n=n;
 const sbS=n===2?g.button:nextSeat(g,g.button,live),bbS=nextSeat(g,sbS,live);g.sbSeat=sbS;g.bbSeat=bbS;
 put(g,g.players[sbS],g.sb);put(g,g.players[bbS],g.bb);g.toCall=g.bb;g.minRaise=g.bb;
 // position: players left to act behind the button (0 = button)
 let seats=[],s=g.button;for(let k=0;k<n;k++){seats.push(s);s=nextSeat(g,s,live)}
 for(let k=0;k<n;k++){const p=g.players[seats[k]];
  p.pos=n===2?(k===0?'BTN':'BB'):k===0?'BTN':k===1?'SB':k===2?'BB':['UTG','HJ','CO'].slice(-(n-3))[k-3]}
 g.turn=bbS;advance(g)}
function put(g,p,amt){amt=Math.min(amt,p.stack);p.stack-=amt;p.bet+=amt;p.total+=amt;if(p.stack===0)p.allin=true}
const pot=g=>g.players.reduce((a,p)=>a+p.total,0);
function needsAct(g,p){return !p.folded&&!p.allin&&(!p.acted||p.bet<g.toCall)}
function advance(g){
 const inHand=g.players.filter(p=>!p.folded);
 if(inHand.length===1){finish(g);return}
 const canAct=inHand.filter(p=>!p.allin);
 const lone=canAct.length===1&&canAct[0].bet>=Math.max(...inHand.filter(p=>p!==canAct[0]).map(p=>p.bet));
 const nx=(canAct.length===0||lone)?-1:nextSeat(g,g.turn,p=>needsAct(g,p));
 if(nx>=0){g.turn=nx;return}
 if(g.street===3){finish(g);return}
 g.street++;const k=g.street===1?3:1;for(let i=0;i<k;i++)g.board.push(g.deck.pop());
 g.log.push(['— '+['','Flop','Turn','River'][g.street],g.board.slice()]);
 for(const p of g.players){p.bet=0;p.acted=false;if(!p.folded&&!p.allin)p.last=''}
 g.toCall=0;g.minRaise=g.bb;g.raises=0;g.aggressor=-1;g.turn=g.button;advance(g)}
function legal(g){const p=g.players[g.turn];const call=Math.min(g.toCall-p.bet,p.stack);
 const max=p.bet+p.stack;const canRaise=max>g.toCall&&!p.acted&&g.players.some(o=>o!==p&&!o.folded&&!o.allin);
 return {call,canRaise,min:Math.min(max,g.toCall+g.minRaise),max}}
/* a = {type:'fold'|'call'|'raise', to} */
function act(g,a){const p=g.players[g.turn],L=legal(g);
 if(a.type==='fold'&&L.call===0)a={type:'call'};
 if(a.type==='raise'&&!L.canRaise)a={type:'call'};
 narrow(g,p,a,L);
 let txt;
 if(a.type==='fold'){p.folded=true;txt='folds'}
 else if(a.type==='call'){txt=L.call===0?'checks':'calls '+L.call;if(g.street===0&&g.raises===0&&L.call>0&&p.seat!==g.sbSeat)g.limpers++;put(g,p,L.call)}
 else{const to=Math.round(Math.max(L.min,Math.min(L.max,a.to)));const inc=to-g.toCall;txt=(g.toCall===0?'bets ':'raises to ')+to;
  put(g,p,to-p.bet);
  if(inc>=g.minRaise){g.minRaise=inc;for(const o of g.players)if(o!==p)o.acted=false}
  g.toCall=to;g.raises++;g.aggressor=p.seat;if(g.street===0)g.preAgg=p.seat}
 if(p.allin)txt+=' (all-in)';
 p.acted=true;p.last=txt;g.log.push([p.name+' '+(p.name==='You'?txt.replace(/^(fold|check|call|bet|raise)s/,'$1'):txt)]);advance(g)}
/* public-information range update: uses the action only, never the actor's cards */
function narrow(g,p,a,L){if(a.type==='fold'||(a.type==='call'&&L.call===0&&g.street===0))return;
 const w=p.range,P=PROF[p.style],passive=P&&['tp','lp','fish'].includes(p.style);
 if(g.street===0){const big=a.type==='raise'&&a.to>=12*g.bb;
  let hi=a.type==='raise'?(g.raises===0?.3:g.raises===1?.09:.045):(g.raises===0?.6:g.raises===1?.3:.08);
  if(P){const open=P.open??.28*P.openX;
   hi=a.type==='raise'?(g.raises===0?open:g.raises===1?P.three+(P.bluff3?.03:0):P.three*.6):(g.raises===0?P.limp||open:g.raises===1?P.cont:P.big)}
  if(big||(a.type==='call'&&L.call>=12*g.bb))hi=Math.min(hi*(p.stack+p.bet<15*g.bb?2:1),.4);
  hi=Math.min(1,hi);
  COMBOS.forEach((c,i)=>{const q=pctOf(c[0],c[1]);let f=q<hi?1:q<hi*1.6?.25:.03;if(a.type==='call'&&q<hi*.1&&!passive)f=.3;w[i]*=f})}
 else{const s=boardScores(g.board);const size=a.type==='raise'?(a.to-g.toCall)/Math.max(1,pot(g)):0;
  for(let i=0;i<1326;i++){const q=s.pct[i];let f;
   if(a.type==='raise'){const v=g.toCall>0?.15:size>.6?.28:.4;f=q<(passive?v*.6:v)?1:s.draw[i]>=1.6?(passive?.2:.6):q>.65?(P?P.air:.25):passive?.05:.12}
   else if(L.call>0){f=q<.05?.6:q<(P?Math.max(.3,Math.min(.85,.55+P.stick*1.3)):.55)?1:s.draw[i]>0?.8:.08}
   else f=q<.15?.45:1;
   w[i]*=f}}}
function finish(g){
 const live=g.players.filter(p=>!p.folded);
 if(live.length>1){while(g.board.length<5)g.board.push(g.deck.pop())}
 const vals=new Map(live.map(p=>[p,live.length>1?evalCards(p.cards.concat(g.board)):1]));
 const levels=[...new Set(g.players.map(p=>p.total).filter(x=>x>0))].sort((a,b)=>a-b);
 let prev=0,carry=0;const won=new Map();
 for(const lv of levels){let amt=carry;for(const p of g.players)amt+=Math.max(0,Math.min(p.total,lv)-prev);
  const elig=live.filter(p=>p.total>=lv);prev=lv;
  if(!elig.length){carry=amt;continue}carry=0;
  const best=Math.max(...elig.map(p=>vals.get(p)));const ws=elig.filter(p=>vals.get(p)===best);
  const share=Math.floor(amt/ws.length);let rem=amt-share*ws.length;
  for(const p of ws){const x=share+(rem>0?1:0);rem--;p.stack+=x;won.set(p,(won.get(p)||0)+x)}}
 if(carry){const p=live[0];p.stack+=carry;won.set(p,(won.get(p)||0)+carry)}
 g.done=true;g.showdown=live.length>1;
 g.result=[...won].filter(([p,x])=>x>p.total||live.length===1).map(([p,x])=>p.name+(p.name==='You'?' win ':' wins ')+x+(g.showdown?' with '+CAT[Math.floor(vals.get(p)/B24)].toLowerCase():''));
 if(!g.result.length)g.result=[...won].map(([p,x])=>p.name+' gets back '+x);
 g.result.forEach(r=>g.log.push([r]));
 const busted=g.players.filter(p=>!p.out&&p.stack===0).sort((a,b)=>b.start-a.start);
 let alive=g.players.filter(p=>!p.out).length-busted.length;
 busted.forEach((p,i)=>{p.out=true;p.place=alive+1+i});
 const rest=g.players.filter(p=>!p.out);
 if(rest.length===1){rest[0].place=1;g.over=true}
 if(g.players[0].out)g.over=true}

/* ---------- strategy ---------- */
const OPEN={UTG:.16,HJ:.21,CO:.29,BTN:.45,SB:.42,BB:.3};
function mix(f,c,r,to,why){const s=f+c+r;return {f:f/s,c:c/s,r:r/s,to,why}}
const soft=(q,t,w)=>q<=t-w?1:q>=t+w?0:(t+w-q)/(2*w);
function preflop(g,p,style){
 const L=legal(g),q=pctOf(...p.cards),id=handId(...p.cards),bb=g.bb;
 const opp=g.players.filter(o=>o!==p&&!o.folded);
 const eff=Math.min(p.stack+p.bet,Math.max(...opp.map(o=>o.stack+o.bet)))/bb;
 const hu=g.n===2,name=handName(id);
 if(PROF[style])return profPreflop(g,p,style,L,q,id,eff,hu,name);
 const loose=1;
 // short stack
 if(eff<=15&&hu&&g.raises<=1){const S=Math.max(2,Math.min(15,Math.round(eff)));
  if(p.seat===g.sbSeat&&g.raises===0&&p.bet===g.sb){const f=+DATA.push[S][id]/9;return mix(1-f,0,f,L.max,`Heads-up push/fold equilibrium at ${S}bb: ${name} shoves ${Math.round(f*100)}% of the time.`)}
  if(g.raises===1&&g.players[g.aggressor].allin){const f=+DATA.call[S][id]/9;return mix(1-f,f,0,0,`Heads-up equilibrium calling range at ${S}bb: ${name} calls ${Math.round(f*100)}% of the time.`)}
  if(g.raises===0&&L.call===0){const f=soft(q,.4,.05);return mix(0,1-f,f,L.max,`Short stack after a limp: shove the top ~40% (approximation).`)}}
 if(g.raises===0){
  let t=hu?(p.pos==='BTN'?.8:.45):OPEN[p.pos];
  if(eff<=15){const base={UTG:.11,HJ:.15,CO:.22,BTN:.34,SB:.5,BB:.3}[p.pos]||.3;t=Math.min(.9,base*loose*Math.max(.7,Math.min(1.8,10/eff)));
   if(g.limpers)t*=.7;const f=soft(q,t,.02);return mix(L.call?1-f:0,L.call?0:1-f,f,L.max,`${eff.toFixed(0)}bb from ${p.pos}: shove or fold, about the top ${Math.round(t*100)}% (approximation).`)}
  t=Math.min(.95,t*loose*(g.limpers?.65:1));const f=soft(q,t,.035);
  const to=Math.round((2.3+g.limpers)*bb);
  return mix(L.call?1-f:0,L.call?0:1-f,f,to,`${p.pos}${g.limpers?' after limpers':' first in'}: raise about the top ${Math.round(t*100)}% of hands. ${name} is in the top ${Math.max(1,Math.round(q*100))}%.`)}
 const agg=g.players[g.aggressor],price=L.call/bb;
 let val,cont,bluff=0;
 const ot=hu?.7:(OPEN[agg.pos]||.25);
 if(g.raises===1){val=(.025+ot*.11)*loose;cont=(p.pos==='BB'?.12+ot*.9:p.pos==='BTN'?.07+ot*.3:.04+ot*.25)*loose;
  const suitedWheelOrKing=id%13<4&&(id/13|0)>=11&&(id/13|0)>id%13;if(suitedWheelOrKing)bluff=.35*loose}
 else if(g.raises===2){val=.025*loose;cont=.1*loose}
 else{val=.022;cont=.035}
 if(price>8){cont=Math.min(cont,price>25?.05:.12);bluff=0;if(agg.allin){val=0;cont=Math.min(.45,(eff<=12?.3:eff<=25?.14:.055)*Math.max(.8,Math.min(1.6,PROF[agg.style]?.jam||1)))}}
 const to=eff<=28?L.max:Math.round(g.toCall*(g.raises===1?3.3:2.3));
 let r=Math.max(soft(q,val,.01),q>cont?bluff:0);if(!L.canRaise)r=0;
 const c=Math.max(0,soft(q,cont,.03)-r);
 return mix(Math.max(0,1-r-c),c,r,to,`Facing ${g.raises===1?'a raise from '+agg.pos:'a re-raise'}: re-raise the top ~${(val*100).toFixed(1)}% and continue with the top ~${Math.round(cont*100)}%. ${name} is in the top ${Math.max(1,Math.round(q*100))}%.`)}
function profPreflop(g,p,style,L,q,id,eff,hu,name){
 const P=PROF[style],bb=g.bb,wide=hu?1.5:1,cap=x=>Math.min(.95,x);
 const why=`${LABEL[style]} preflop habit.`;
 const speculative=id%13<4&&(id/13|0)>=11&&(id/13|0)>id%13;
 let open=cap((P.open??(OPEN[p.pos]||.3)*P.openX)*wide);
 if(g.raises===0){
  if(eff<=12){const base={UTG:.11,HJ:.15,CO:.22,BTN:.34,SB:.45,BB:.3}[p.pos]||.3;const t=cap(base*P.jam*wide*Math.max(.7,Math.min(1.8,10/eff)));
   const f=soft(q,t,.02);return mix(L.call?1-f:0,L.call?0:1-f,f,L.max,why)}
  const r=soft(q,open,.02),limp=Math.max(0,soft(q,cap(P.limp*(hu?1.3:1)),.04)-r);
  const sizes={maniac:4,fish:2+rnd()*3,lp:2.5,tp:2.5,nit:3,lag:2.5,tag:2.5};
  return mix(L.call?1-r-limp:0,L.call?limp:1-r,r,Math.round((sizes[style]+g.limpers*(P.limp?0:1))*bb),why)}
 const agg=g.players[g.aggressor],price=L.call/bb;
 const escalate=g.raises===1?1:g.raises===2?.55:.3;
 let cont=cap(P.cont*(hu?1.6:1)*(p.pos==='BB'?1.25:1)*escalate),val=P.three*(hu?1.5:1)*escalate;
 if(price>8)cont=Math.min(cont,P.big*(price>25?.55:1));
 if(agg.allin){val=0;cont=cap((eff<=12?.28:eff<=25?.14:.06)*P.jam)}
 let r=Math.max(soft(q,val,.008),g.raises===1&&speculative&&!agg.allin&&price<=8?P.bluff3:0);if(!L.canRaise)r=0;
 const c=Math.max(0,soft(q,cont,.03)-r);
 const to=eff<=28?L.max:Math.round(g.toCall*(style==='maniac'?3.8:g.raises===1?3:2.3));
 return mix(Math.max(0,1-r-c),c,r,to,why)}
function profPostflop(g,p,style,A,i,s,L){
 const P=PROF[style],pot_=A.pot,q=s.pct[i],draw=g.street<3?s.draw[i]:0,cat=s.cat[i],n=A.opps;
 const adj=Math.pow(A.eq,1/Math.max(1,n*.7));
 const mult=P.size||.4+rnd()*1.2; // size 0 = erratic
 const sizeTo=f=>Math.round(g.toCall+f*mult*(pot_+L.call)),why=`${LABEL[style]} postflop habit.`;
 if(L.call===0){const cbet=g.preAgg===p.seat&&g.street===1;
  let r=adj>.8?P.nut:adj>.62?P.val:draw>=1.6?P.semi:adj<.36?P.air*(cbet?1.6:1)/(n*n):P.mid*(cbet?2:1)/n;
  r=Math.min(.97,r);if(!L.canRaise)r=0;return mix(0,1-r,r,sizeTo(.66),why)}
 const bet=L.call,frac=bet/Math.max(1,pot_-bet);
 let r=adj>.82?P.raise:draw>=1.6?P.rdraw:adj<.3&&n===1&&g.street<3?P.rair:0;
 if(!L.canRaise)r=0;
 let cl=1/(1+Math.exp(-(A.eq-A.need+(draw>0?.05:0)+P.stick)*16));
 if((style==='lp'||style==='fish')&&(cat>=1||draw>0))cl=Math.max(cl,frac>1?.55:style==='fish'?.92:.85);
 if(style==='nit'&&frac>.45&&cat<2&&adj<.75)cl*=.3;
 if(style==='tp'&&frac>.6&&cat<2&&adj<.7)cl*=.45;
 if(style==='maniac'&&(cat>=1||draw>0))cl=Math.max(cl,.75);
 if(adj>.75)cl=1;
 if(cat===0&&!draw&&frac>.9&&style!=='maniac'&&style!=='fish')cl*=.3;
 return mix((1-r)*(1-cl),(1-r)*cl,r,sizeTo(.8),why)}
function analyze(g,p,iters){
 const opps=g.players.filter(o=>o!==p&&!o.folded);const L=legal(g),P=pot(g);
 const eq=equity(p.cards,g.board,opps.map(o=>o.range),iters);
 const need=L.call?L.call/(P+L.call):0;return {eq,need,pot:P,call:L.call,opps:opps.length}}
function postflop(g,p,style,A){
 const L=legal(g),P=A.pot,s=boardScores(g.board);
 const i=COMBOS.findIndex(c=>(c[0]===p.cards[0]&&c[1]===p.cards[1])||(c[0]===p.cards[1]&&c[1]===p.cards[0]));
 const q=s.pct[i],draw=g.street<3?s.draw[i]:0,cat=s.cat[i],eq=A.eq,n=A.opps;
 // where this hand sits inside the range the table can put you on (0 = top)
 let above=0,tot=0;const dead=new Set(g.board);
 for(let k=0;k<1326;k++){const c=COMBOS[k];if(dead.has(c[0])||dead.has(c[1]))continue;const w=p.range[k];tot+=w;if(s.pct[k]<q)above+=w}
 const rank=tot?above/tot:q;
 const adj=Math.pow(eq,1/Math.max(1,n*.7)); // equity normalised for multiway pots
 const sizeTo=f=>Math.round(g.toCall+f*(P+L.call));
 const pc=x=>Math.round(x*100)+'%';
 if(PROF[style])return profPostflop(g,p,style,A,i,s,L);
 const lag=false;
 if(L.call===0){
  let size=g.street===3?.75:(g.board.length===3&&n===1?.5:.66),r;
  const cbet=g.preAgg===p.seat&&g.street===1;
  if(adj>.8){r=lag?.95:.8;size=lag?.85:.7}
  else if(adj>.62)r=lag?.8:.62;
  else if(draw>=1.6)r=lag?.85:.55;
  else if(adj<.36)r=(lag?.5:.22)*(cbet?1.7:1)/(n*n);
  else r=(lag?.35:.12)*(cbet?2:1)/n;
  r=Math.min(.97,r);if(!L.canRaise)r=0;
  const why=adj>.62?`You're ahead often enough to bet for value (${pc(eq)} equity).`:draw>=1.6?'Strong draw: a semi-bluff can win now or improve.':adj<.36?'Weak hand: bluff sometimes, give up the rest.':'Medium strength: mostly check and get to showdown cheaply.';
  return mix(0,1-r,r,sizeTo(size),why)}
 const bet=L.call,before=Math.max(1,P-bet),mdf=before/(before+bet);
 const need=A.need;
 let r=0,cl=0;
 if(adj>.82&&rank<.25)r=lag?.6:.4;
 else if(draw>=1.6&&g.street<3)r=lag?.35:.15;
 else if(lag&&adj<.3&&n===1&&g.street<3)r=.1;
 if(!L.canRaise)r=0;
 const margin=eq-need+(draw>=1.6?.1:draw>0?.04:0)-(g.street===3?0:.02);
 cl=1/(1+Math.exp(-margin*22));
 if(n===1&&rank<mdf*(lag?1.1:.9)&&eq>need*.7)cl=Math.max(cl,.75);
 if(bet>before*.9&&cat===0&&!draw)cl*=.3;
 cl=Math.min(1,cl);
 return mix((1-r)*(1-cl),(1-r)*cl,r,sizeTo(.85),`You need ${pc(need)} equity and have about ${pc(eq)}. Against this size, a balanced player continues with about the top ${pc(mdf)} of their range.`)}
function decide(g,p,style,A){return g.street===0?preflop(g,p,style):postflop(g,p,style,A||analyze(g,p,350))}
function botAction(g){const p=g.players[g.turn];const m=decide(g,p,p.style);const x=rnd();
 return x<m.f?{type:'fold'}:x<m.f+m.c?{type:'call'}:{type:'raise',to:m.to}}
