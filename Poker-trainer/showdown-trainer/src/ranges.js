/* equity drill against a range that depends on the opponent's style */
const inTop=(x,t)=>x<t?1:0;
const PRE=[
 {s:'fish',who:'Gus',act:'raises before the flop',t:'Only premiums: the top 6% of hands.',w:q=>inTop(q,.06)},
 {s:'fish',who:'Penny',act:'just calls the big blind before the flop',t:'Almost anything playable, from the top 6% to the top 60%. Premiums would have raised.',w:q=>q>=.06&&q<.6?1:0},
 {s:'lag',who:'Rhea',act:'raises first in from the button',t:'Very wide: about the top 63% of hands.',w:q=>inTop(q,.63)},
 {s:'lag',who:'Ace',act:'raises first from early position (UTG)',t:'Wider than normal: about the top 22%.',w:q=>inTop(q,.22)},
 {s:'lag',who:'Blitz',act:'re-raises a button open',t:'The top 10%, plus some suited ace-low and king-low hands as bluffs.',w:(q,id)=>q<.10?1:(id%13<4&&(id/13|0)>=11)?.5:0},
 {s:'gto',who:'Sol',act:'raises first from early position (UTG)',t:'Tight: about the top 16%.',w:q=>inTop(q,.16)},
 {s:'gto',who:'Vera',act:'raises first in from the button',t:'Wide: about the top 45%.',w:q=>inTop(q,.45)},
 {s:'gto',who:'Kai',act:'re-raises a button open',t:'Strong hands (top 8%) plus a few suited ace-low and king-low bluffs.',w:(q,id)=>q<.08?1:(id%13<4&&(id/13|0)>=11)?.35:0}];
const POST={
 fish:{bet:['bets','Top pair or better. A fish rarely bets without it.',h=>h.strong?1:h.draw?.15:0],
       call:['calls your bet','Any pair or any draw.',h=>h.pair||h.draw?1:.05]},
 lag:{bet:['bets','Any pair, any draw, and plenty of bluffs (about 4 in 10 of the empty hands).',h=>h.pair||h.draw?1:.4],
      call:['calls your bet','Any pair or draw, plus some floats with nothing.',h=>h.pair||h.draw?1:.2]},
 gto:{bet:['bets','Strong hands and draws, some weaker pairs, and a few bluffs.',h=>h.strong?1:h.draw?.8:h.pair?.3:.2],
      call:['calls your bet','Pairs and draws, rarely nothing.',h=>h.pair||h.draw?1:.08]}};
function classify(c,board){const br=board.map(x=>x>>2),hr=c.map(x=>x>>2),hi=Math.max(...br);
 const made=Math.floor(evalCards(c.concat(board))/B24),base=Math.floor(evalCards(board)/B24),pocket=hr[0]===hr[1];
 const better=made>=2&&made>base&&(made!==2||base===0||pocket);
 return {strong:better||(pocket&&hr[0]>hi)||hr.includes(hi),pair:better||pocket||hr.some(r=>br.includes(r)),draw:!!drawInfo(c,board)}}
function rangeDrill(mode){
 for(;;){
  const d=deal52(52),me=d.slice(0,2),street=[0,3,3,4][rnd()*4|0],board=d.slice(2,2+street);
  if(pctOf(...me)>.7)continue;
  const pre=PRE[rnd()*PRE.length|0],kind=rnd()<.6?'bet':'call',post=street?POST[pre.s][kind]:null;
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
  const line=`${pre.who} (${LABEL[pre.s]}) ${pre.act}${post?`, then ${post[0]} on the ${street===3?'flop':'turn'}`:''}.`;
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
