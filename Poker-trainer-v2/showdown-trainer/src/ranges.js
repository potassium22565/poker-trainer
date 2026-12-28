/* equity drill against a range that depends on the opponent's style */
const inTop=(x,t)=>x<t?1:0;
const bluffs=(q,id,t,f)=>q<t?1:(id%13<4&&(id/13|0)>=11)?f:0;
const PRE=[
 ['gto','raises first from early position (UTG)','Tight: about the top 16%.',q=>inTop(q,.16)],
 ['gto','raises first in from the button','Wide: about the top 45%.',q=>inTop(q,.45)],
 ['tag','raises first from early position (UTG)','Tight: about the top 16%.',q=>inTop(q,.16)],
 ['tag','re-raises a button open','Strong: the top 5%, with an occasional suited ace-low or king-low bluff.',(q,id)=>bluffs(q,id,.05,.15)],
 ['lag','raises first in from the button','Very wide: about the top 65%.',q=>inTop(q,.65)],
 ['lag','re-raises a button open','The top 9%, plus many suited ace-low and king-low bluffs.',(q,id)=>bluffs(q,id,.09,.5)],
 ['tp','raises before the flop','Only premiums: the top 5%.',q=>inTop(q,.05)],
 ['tp','just calls the big blind before the flop','Decent hands that are not premiums: from the top 5% to the top 17%.',q=>q>=.05&&q<.17?1:0],
 ['lp','just calls the big blind before the flop','Wide: from the top 5% to the top 42%.',q=>q>=.05&&q<.42?1:0],
 ['nit','raises first from early position (UTG)','Premiums only: about the top 8%.',q=>inTop(q,.08)],
 ['nit','re-raises a button open','Monsters: about the top 2.5%.',q=>inTop(q,.025)],
 ['maniac','raises before the flop','Nearly anything: about the top 48%.',q=>inTop(q,.48)],
 ['maniac','re-raises a button open','The top 20%, plus lots of bluffs.',(q,id)=>bluffs(q,id,.2,.6)],
 ['fish','just calls the big blind before the flop','Almost anything: from the top 8% to the top 66%.',q=>q>=.08&&q<.66?1:0],
 ['fish','raises before the flop','Mostly strong hands: about the top 8%.',q=>inTop(q,.08)]
].map(x=>({s:x[0],act:x[1],t:x[2],w:x[3]}));
const passiveBet=['bets','Top pair or better, and the odd strong draw. They rarely bet without it.',h=>h.strong?1:h.draw?.15:0];
const POST={
 gto:{bet:['bets','Strong hands and draws, some weaker pairs, and a few bluffs.',h=>h.strong?1:h.draw?.8:h.pair?.3:.2],call:['calls your bet','Pairs and draws, rarely nothing.',h=>h.pair||h.draw?1:.08]},
 tag:{bet:['bets','Strong hands and draws, with only a few bluffs.',h=>h.strong?1:h.draw?.7:h.pair?.25:.15],call:['calls your bet','Good pairs and draws.',h=>h.strong||h.draw?1:h.pair?.6:.03]},
 lag:{bet:['bets','Any pair, any draw, and plenty of bluffs (about 4 in 10 of the empty hands).',h=>h.pair||h.draw?1:.4],call:['calls your bet','Any pair or draw, plus some floats with nothing.',h=>h.pair||h.draw?1:.2]},
 tp:{bet:passiveBet,call:['calls your bet','Top pair or better, some draws and smaller pairs.',h=>h.strong?1:h.draw?.7:h.pair?.45:0]},
 lp:{bet:passiveBet,call:['calls your bet','Any pair or any draw.',h=>h.pair||h.draw?1:.05]},
 nit:{bet:['bets','Top pair or better. Almost never a bluff.',h=>h.strong?1:h.draw?.2:.02],call:['calls your bet','Strong hands, with few draws or small pairs.',h=>h.strong?1:h.draw?.35:h.pair?.25:0]},
 maniac:{bet:['bets','Almost anything: every pair and draw, and most empty hands.',h=>h.pair||h.draw?1:.65],call:['calls your bet','Pairs, draws and many hands with nothing.',h=>h.pair||h.draw?1:.4]},
 fish:{bet:['bets','Usually a pair or better, sometimes a draw or nothing.',h=>h.strong?1:h.pair?.6:h.draw?.4:.15],call:['calls your bet','Any pair, any draw, and some hands with nothing.',h=>h.pair||h.draw?1:.25]}};
function classify(c,board){const br=board.map(x=>x>>2),hr=c.map(x=>x>>2),hi=Math.max(...br);
 const made=Math.floor(evalCards(c.concat(board))/B24),base=Math.floor(evalCards(board)/B24),pocket=hr[0]===hr[1];
 const better=made>=2&&made>base&&(made!==2||base===0||pocket);
 return {strong:better||(pocket&&hr[0]>hi)||hr.includes(hi),pair:better||pocket||hr.some(r=>br.includes(r)),draw:!!drawInfo(c,board)}}
function rangeDrill(mode){
 for(;;){
  const d=deal52(52),me=d.slice(0,2),street=[0,3,3,4][rnd()*4|0],board=d.slice(2,2+street);
  if(pctOf(...me)>.7)continue;
  const pre=PRE[rnd()*PRE.length|0],who=NAMES[pre.s][rnd()*5|0],kind=rnd()<.6?'bet':'call',post=street?POST[pre.s][kind]:null;
  const dead=new Set([...me,...board]),list=[];let total=0;const cell=new Array(169).fill(0),cellN=new Array(169).fill(0);
  for(const c of COMBOS){if(dead.has(c[0])||dead.has(c[1]))continue;const id=handId(...c),base=pre.w(DATA.pct[id],id);
   cellN[id]++;cell[id]+=base;if(!base)continue;const w=base*(post?post[2](classify(c,board)):1);if(w>0){total+=w;list.push([c,w,total])}}
  if(total<8)continue;
  let est,x=null,r=null;const size=list.reduce((s,h)=>s+h[1],0);
  if(street){ // rule of 2 and 4, averaged over every hand in the range
   x={ahead:{w:0,outs:0,eq:0},behind:{w:0,outs:0,eq:0},tied:{w:0,outs:0,eq:0}};
   for(const [c,w] of list){const h=rule(me,c,board),g=x[h.now>0?'ahead':h.now<0?'behind':'tied'];g.w+=w;g.outs+=w*h.outs.length;g.eq+=w*h.mine}
   est=(x.ahead.eq+x.behind.eq+x.tied.eq)/size/100}
  else{r={w:0,t:0,l:0,n:30000};
   for(let k=0;k<r.n;k++){const y=rnd()*total;let lo=0,hi=list.length-1;while(lo<hi){const m=lo+hi>>1;if(list[m][2]<y)lo=m+1;else hi=m}
    const o=list[lo][0],bd=board.slice();while(bd.length<5){const c=rnd()*52|0;if(!dead.has(c)&&c!==o[0]&&c!==o[1]&&!bd.includes(c))bd.push(c)}
    const a=evalCards(me.concat(bd)),v=evalCards(o.concat(bd));r[a>v?'w':a===v?'t':'l']++}
   est=(r.w+r.t/2)/r.n}
  const given=mode==='range',v=Math.round(est*100),tol=given?7:10;
  const line=`${who} (${LABEL[pre.s]}) ${pre.act}${post?`, then ${post[0]} on the ${street===3?'flop':'turn'}`:''}.`;
  let grid='';for(let i=0;i<13;i++)for(let j=0;j<13;j++){const id=(12-i)*13+(12-j),f=cellN[id]?cell[id]/cellN[id]:0;
   grid+=`<div style="background:linear-gradient(90deg,#c9892b ${f*100}%,var(--line) ${f*100}%)">${handName(id)}</div>`}
  const range=`<p><b>Their range.</b> Before the flop: ${pre.t}${post?`<br>After they ${kind==='bet'?'bet':'call'}: ${post[1]}`:''}<br>That is about ${Math.round(size)} of the ${(52-dead.size)*(51-dead.size)/2} possible two-card hands.</p><details ${street?'':'open'}><summary>Preflop range chart</summary><div class="grid">${grid}</div></details>`;
  const f=x=>x.toLocaleString('en-US');
  let work;
  if(street){const m=street===3?4:2,pct=y=>Math.round(y*100);
   const row=(label,g,who)=>g.w?`<p><b>${label}</b>: ${pct(g.w/size)}% of their range.${who?` Average outs for ${who}: ${(g.outs/g.w).toFixed(1)}, × ${m}.`:' Counted as a 50/50.'}<br>Your equity against these ≈ ${Math.round(g.eq/g.w)}%</p>`:'';
   const part=g=>g.w?`${pct(g.w/size)}% × ${Math.round(g.eq/g.w)}%`:'';
   work=`<p><b>Rule of ${m}</b> applied to the whole range:</p>`+row('Hands you are ahead of',x.ahead,'them')+row('Hands ahead of you',x.behind,'you')+row('Hands you tie now',x.tied,'')+
   `<p><b>Your equity</b> ≈ ${[x.ahead,x.behind,x.tied].map(part).filter(Boolean).join(' + ')} = <b>${v}%</b><br><b>Opponent's equity</b> ≈ 100% − ${v}% = <b>${100-v}%</b></p><p class="mut">The parts are rounded, so the sum can be off by a point. This is a shortcut estimate, not an exact figure.</p>`}
  else work=`<p>Simulated ${f(r.n)} times: pick a hand from their range, then deal the board.<br>You win ${f(r.w)} · opponent wins ${f(r.l)} · ties ${f(r.t)}</p>
  <p><b>Your equity</b> = (${f(r.w)} + ${f(r.t)} ÷ 2) ÷ ${f(r.n)} = <b>${v}%</b></p><p><b>Opponent's equity</b> = (${f(r.l)} + ${f(r.t)} ÷ 2) ÷ ${f(r.n)} = <b>${100-v}%</b></p>
  <p><b>At the table.</b> The wider their range, the better your high cards and pairs do. Tighten up your estimate against a narrow range.</p>`;
  return {c:me,board,opp:null,num:v,tol,unit:'',q:`${line} If all the chips go in now, what is your equity?`,
   range:given?range:'',why:`Within ${tol} points counts.`,work:(given?'':range)+work}}}
