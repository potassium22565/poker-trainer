const $=s=>document.querySelector(s);
const store={get(){try{return JSON.parse(localStorage.getItem('sdt1'))}catch(e){return null}},set(v){try{localStorage.setItem('sdt1',JSON.stringify(v))}catch(e){}}};
const blank=()=>({hands:0,vpip:0,pfr:0,tbOpp:0,tb:0,bets:0,calls:0,flop:0,sd:0,good:0,ok:0,miss:0,leaks:{},finishes:[],drillR:0,drillN:0});
let ST=Object.assign(blank(),store.get()||{}),G=null,timer=null,H=null,reveal=false,mine=null,graded='';
const save=()=>store.set(ST);
function cardH(c){if(c==null)return '<span class="card back"></span>';const s=c&3;return `<span class="card ${['','r','d','c'][s]}">${RK[c>>2]}<span>${SU[s]}</span></span>`}
function lineup(kind,n){
 const pool=Object.keys(LABEL).sort(()=>rnd()-.5),used={};
 return Array.from({length:n-1},(_,i)=>{const s=kind==='mixed'?pool[i]:kind,k=used[s]=(used[s]||0)+1;return {style:s,name:NAMES[s][k-1]}})}
function start(){clearTimeout(timer);G=newGame(lineup($('#lineup').value,+$('#count').value),1500,+$('#hpl').value);$('#advice').innerHTML='<span class="mut">Feedback appears here.</span>';deal()}
function deal(){reveal=false;mine=null;graded='';H={v:false,r:false,t:false,tb:false,flop:false};startHand(G);step()}
function render(){
 const n=G.players.length,slots={6:[[3,2],[3,1],[1,1],[1,2],[1,3],[3,3]],4:[[3,2],[3,1],[1,2],[1,3]],2:[[3,2],[1,2]]};
 // you sit bottom centre
 const pos={6:[[3,2],[3,1],[1,1],[1,2],[1,3],[3,3]],4:[[3,2],[2,1],[1,2],[2,3]],2:[[3,2],[1,2]]}[n];
 let h='';G.players.forEach((p,i)=>{const [r,c]=pos[i];const show=i===0||(G.done&&((G.showdown&&!p.folded)||reveal));
  const mid=r===2;
  h+=`<div class="seat ${!G.done&&G.turn===i?'turn':''} ${p.folded?'fold':''}" style="grid-row:${mid?2:r};grid-column:${c}">
  <b>${p.name}${i?` <span class="mut">${LABEL[p.style]}</span>`:''}</b>${p.out&&!p.cards.length?`<small>out (#${p.place})</small>`:`<div>${p.cards.map(x=>cardH(show?x:null)).join('')}</div><div>${p.stack} <span class="mut">(${(p.stack/G.bb).toFixed(1)}bb) · ${p.pos}${p.seat===G.button?' Ⓓ':''}</span></div><small>${p.bet&&!G.done?'in: '+p.bet+' · ':''}${p.last}</small>`}</div>`});
 const col=n===4?'grid-column:2;grid-row:2':n===6?'grid-column:1/4;grid-row:2':'grid-column:1/4;grid-row:2';
 h+=`<div id="mid" style="${col}"><div>${G.board.map(cardH).join('')||'<span class="mut">preflop</span>'}</div><div><b>Pot ${pot(G)}</b></div><div class="mut">Blinds ${G.sb}/${G.bb} · level ${G.level} · hand ${G.handNo}</div>${G.done?`<div style="color:var(--acc)"><b>${G.result.join('<br>')}</b></div>`:''}</div>`;
 $('#table').innerHTML=h;
 const lg=$('#log');lg.innerHTML=G.log.map(e=>`<div>${e[0]}${e[1]?' '+e[1].map(c=>RK[c>>2]+SU[c&3]).join(' '):''}</div>`).join('');lg.scrollTop=lg.scrollHeight}
function step(){render();const c=$('#controls');
 if(G.done){endHand();return}
 if(G.turn===0){heroTurn();return}
 c.innerHTML=`<span class="mut">${G.players[G.turn].name} is thinking…</span>`;
 if(G.players[0].folded)c.innerHTML+=' <button id="skip">Skip to end of hand</button>';
 const sk=$('#skip');if(sk)sk.onclick=()=>{clearTimeout(timer);while(!G.done)act(G,botAction(G));step()};
 timer=setTimeout(()=>{act(G,botAction(G));step()},G.players[0].folded?250:650)}
const pc=x=>Math.round(x*100)+'%';
function adviceHTML(m,A){const names=[A.call?'Fold':'',A.call?'Call':'Check',A.call||G.street===0?'Raise':'Bet'];
 const raiseTxt=m.r>0.005?` to ${Math.min(m.to|0,G.players[0].bet+G.players[0].stack)}`:'';
 return `<div class="bar"><i style="width:${m.f*100}%;background:#64748b"></i><i style="width:${m.c*100}%;background:var(--good)"></i><i style="width:${m.r*100}%;background:var(--bad)"></i></div>
 <div>${A.call?`Fold ${pc(m.f)} · `:''}${names[1]} ${pc(m.c+(A.call?0:m.f))} · ${names[2]}${raiseTxt} ${pc(m.r)}</div><p>${m.why}</p>
 <div class="mut">Estimated equity ${pc(A.eq)} vs ${A.opps} opponent${A.opps>1?'s':''}${A.call?` · pot odds need ${pc(A.need)}`:''}</div>
 <details class="more" ${moreOpen?'open':''}><summary>Full explanation</summary>${A.ex.map(x=>`<p><b>${x[0]}.</b> ${x[1]}</p>`).join('')}</details>`}
let moreOpen=true;document.addEventListener('toggle',e=>{if(e.target.matches?.('.more')&&e.target.isConnected)moreOpen=e.target.open},true);
function heroTurn(){
 const p=G.players[0],L=legal(G),A=analyze(G,p,1800),m=decide(G,p,'gto',A);A.ex=explain(G,p,m,A);mine={m,A,ctx:situation(G,p,m,A)};
 const mode=$('#coach').value;
 if(mode==='before')$('#advice').innerHTML=adviceHTML(m,A);else if(mode==='off')$('#advice').innerHTML='<span class="mut">Exam mode.</span>';
 else if(graded)$('#advice').innerHTML=graded;
 const P=A.pot,to=f=>Math.round(Math.max(L.min,Math.min(L.max,G.toCall+f*(P+L.call))));
 const presets=G.street===0&&G.raises===0?[['2.3bb',Math.round(2.3*G.bb)],['3bb',3*G.bb]]:[['⅓ pot',to(1/3)],['⅔ pot',to(2/3)],['Pot',to(1)]];
 let h=`<div class="row">${L.call?'<button id="bf">Fold (F)</button>':''}<button id="bc">${L.call?`Call ${L.call}`:'Check'} (C)</button>`;
 if(L.canRaise){h+=`<button id="br" class="pri"></button></div><div class="row" style="margin-top:8px"><input type="range" id="sl" min="${L.min}" max="${L.max}" value="${Math.max(L.min,Math.min(L.max,presets[0][1]))}">`+presets.concat([['All-in',L.max]]).map(x=>`<button data-to="${Math.max(L.min,Math.min(L.max,x[1]))}">${x[0]}</button>`).join('')}
 h+='</div>';$('#controls').innerHTML=h;
 if(L.call)$('#bf').onclick=()=>hero({type:'fold'});$('#bc').onclick=()=>hero({type:'call'});
 if(L.canRaise){const sl=$('#sl'),lab=()=>$('#br').textContent=(+sl.value>=L.max?'All-in ':G.toCall?'Raise to ':'Bet ')+sl.value+' (R)';
  sl.oninput=lab;lab();$('#br').onclick=()=>hero({type:'raise',to:+sl.value});
  document.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{sl.value=b.dataset.to;lab()})}}
function hero(a){
 const {m,A,ctx}=mine,p=G.players[0],L=legal(G),k=a.type==='fold'?'f':a.type==='call'?'c':'r';
 let freq=m[k]+(k==='c'&&!L.call?m.f:0);
 const best=m.r>=m.c&&m.r>=m.f?'r':(m.c>=m.f||!L.call)?'c':'f';
 const word={f:'folded',c:L.call?'called':'checked',r:'bet/raised'}[k];
 const grade=freq>=.25?'good':freq>=.07?'ok':'miss';ST[grade]++;
 if(grade==='miss'){const key=(G.street?'After the flop':'Preflop')+': '+word+' when the baseline mostly '+{f:'folds',c:L.call?'calls':'checks',r:'bets or raises'}[best];ST.leaks[key]=(ST.leaks[key]||0)+1}
 if(G.street===0){if(k==='r'){H.r=true;H.v=true}if(k==='c'&&L.call)H.v=true;if(G.raises===1){H.t=true;if(k==='r')H.tb=true}}
 else{if(k==='r')ST.bets++;if(k==='c'&&L.call)ST.calls++}
 if($('#coach').value!=='off'){graded=`<b class="${grade==='miss'?'bad':'good'}">${{good:'Good',ok:'Fine as an occasional play',miss:'Differs from baseline'}[grade]}:</b> you ${word} (${['preflop','flop','turn','river'][G.street]})${adviceHTML(m,A)}`;$('#advice').innerHTML=graded}
 const off=$('#coach').value==='off';
 addDecision(`Hand ${G.handNo}, ${['preflop','flop','turn','river'][G.street]}: ${handName(handId(...p.cards))}, you ${word}`,ctx+`\nThe student ${word}${k==='r'?' to '+Math.round(a.to):''}. App's grade: ${{good:'good',ok:'fine occasionally',miss:'differs from baseline'}[grade]}.`);
 act(G,a);save();step()}
function endHand(){
 if(H&&!H.counted){H.counted=true;const p=G.players[0];if(p.cards.length){ST.hands++;ST.vpip+=H.v;ST.pfr+=H.r;ST.tbOpp+=H.t;ST.tb+=H.tb;
   const sawFlop=G.board.length>=3&&!(p.folded&&p.last==='folds'&&p.bet===0&&!H.v&&p.total<=G.bb);if(sawFlop&&!p.folded){ST.flop++;if(G.showdown)ST.sd++}}
  if(G.over)ST.finishes.push([G.players[0].place||1,G.players.length,$('#lineup').value]);save()}
 const c=$('#controls');
 c.innerHTML=`<div class="row">${G.over?`<b>${G.players[0].place===1?'You won the tournament!':'You finished #'+G.players[0].place+' of '+G.players.length}</b><button class="pri" id="again">New tournament</button>`:'<button class="pri" id="next">Next hand (Space)</button>'}<button id="rev">${reveal?'Hide':'Reveal'} all cards</button></div>`;
 if(G.over)$('#again').onclick=start;else $('#next').onclick=deal;
 $('#rev').onclick=()=>{reveal=!reveal;render();endHand()}}
document.addEventListener('keydown',e=>{if($('#play').hidden||/SELECT|INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();
 const b={f:'#bf',c:'#bc',r:'#br',' ':'#next'}[k];if(b&&$(b)){e.preventDefault();$(b).click()}});

/* drills */
let D=null,dk='push';
/* typed-answer drills: equity and hand ranking */
function deal52(k){const d=[...Array(52).keys()];for(let i=0;i<k;i++){const j=i+(rnd()*(52-i)|0);[d[i],d[j]]=[d[j],d[i]]}return d.slice(0,k)}
function headsUp(me,opp,board){const used=new Set([...me,...board,...(opp||[])]);const deck=[...Array(52).keys()].filter(c=>!used.has(c));
 const r={w:0,t:0,l:0,n:0};
 const run=(o,bd)=>{const a=evalCards(me.concat(bd)),v=evalCards(o.concat(bd));r[a>v?'w':a===v?'t':'l']++;r.n++};
 if(opp&&board.length===4)for(const c of deck)run(opp,board.concat(c));
 else if(opp&&board.length===3){for(let i=0;i<deck.length;i++)for(let j=i+1;j<deck.length;j++)run(opp,board.concat(deck[i],deck[j]))}
 else while(r.n<30000){const x=deck.slice(),need=(opp?0:2)+5-board.length;for(let i=0;i<need;i++){const j=i+(rnd()*(x.length-i)|0);[x[i],x[j]]=[x[j],x[i]]}
   run(opp||x.slice(0,2),board.concat(x.slice(opp?0:2,need)))}
 r.e=(r.w+r.t/2)/r.n;return r}
/* the worked calculation shown after an equity answer */
function working(me,opp,board,r){const f=x=>x.toLocaleString('en-US');
 if(opp&&board.length){const x=rule(me,opp,board),behind=x.now<0,mine=x.mine,who=behind?'You are':'The opponent is';
  return `<p><b>1. Who is ahead?</b> ${who} behind right now.</p>
  <p><b>2. Count the outs</b> (next cards that put the trailing hand ahead): ${x.outs.length?show(x.outs):'none'} = <b>${x.outs.length} outs</b></p>
  <p><b>3. Rule of ${x.m}</b> (${x.m===4?'flop, two cards to come':'turn, one card to come'}): ${x.outs.length} × ${x.m} = ${x.est}% for ${behind?'you':'the opponent'}</p>
  <p><b>Your equity</b> ≈ ${behind?`<b>${mine}%</b>`:`100% − ${x.est}% = <b>${mine}%</b>`}<br><b>Opponent's equity</b> ≈ ${behind?`100% − ${mine}% = <b>${100-mine}%</b>`:`<b>${100-mine}%</b>`}</p>
  <p class="mut">For reference, checking every possible card gives you ${Math.round(r.e*100)}%. The rule is a shortcut and can miss ties, redraws and two-card draws.</p>`}
 const mine=Math.round(r.e*100);
 return `<p>Counted from a simulation of ${f(r.n)} ${opp?'random boards':'random opponent hands and boards'}:<br>You win ${f(r.w)} · opponent wins ${f(r.l)} · ties ${f(r.t)}</p>
 <p><b>Your equity</b> = (${f(r.w)} + ${f(r.t)} ÷ 2) ÷ ${f(r.n)} = <b>${mine}%</b></p><p><b>Opponent's equity</b> = (${f(r.l)} + ${f(r.t)} ÷ 2) ÷ ${f(r.n)} = <b>${100-mine}%</b></p>`}
/* rule of 4 (flop) and 2 (turn): the trailing hand's outs, converted to equity */
function rule(me,opp,board){const dead=new Set([...me,...opp,...board]),diff=b=>evalCards(me.concat(b))-evalCards(opp.concat(b));
 const now=diff(board),m=board.length===3?4:2;if(!now)return {now:0,m,outs:[],mine:50};
 const outs=[];for(let c=0;c<52;c++){if(dead.has(c))continue;const d=diff(board.concat(c));if(now<0?d>0:d<0)outs.push(c)}
 const est=Math.min(100,outs.length*m);return {now,m,outs,est,mine:now<0?est:100-est}}
const show=cs=>cs.map(c=>RK[c>>2]+SU[c&3]).join(' ');
function typedDrill(){
 if(dk==='rank'){const c=deal52(2),id=handId(...c),v=Math.max(1,Math.round(DATA.pct[id]*100));
  return {c,q:`What "top %" is ${handName(id)}? (Lower is stronger. Within 5 points counts.)`,num:v,tol:5,unit:'Top ',
   why:`${handName(id)} is in the top ${v}% in this trainer's ranking, which orders hands by all-in strength with a bonus for suited and connected cards. Other charts differ by a few points.`}}
 const street=[0,3,3,4,4][rnd()*5|0],random=street===0&&rnd()<.4;const x=deal52(9),me=x.slice(0,2),opp=random?null:x.slice(2,4),board=x.slice(4,4+street);
 if(street&&!rule(me,opp,board).now)return typedDrill();
 const res=headsUp(me,opp,board),v=street?rule(me,opp,board).mine:Math.round(res.e*100);
 const tip=street?'':random?'Benchmarks against a random hand: AA about 85%, AK about 65%, 72 offsuit about 35%.':'Preflop there is no outs shortcut, so learn the benchmarks: pair vs two higher cards about 55%, bigger pair vs smaller about 80%, two higher cards vs two lower about 63%.';
 return {c:me,board,opp,random,q:random?'Preflop, all-in against one random hand. What is your equity?':`${street===0?'Preflop':street===3?'On the flop':'On the turn'}, all-in. You can see the opponent's cards. What is your equity?`,num:v,tol:7,unit:'',why:(street?`Use the rule of ${street===3?4:2}. `:'')+'Within 7 points counts. '+tip,work:working(me,opp,board,res)}}
function newDrill(){
 if(dk==='equity'||dk==='rank'){D=dk==='equity'&&ST.eqMode&&ST.eqMode!=='shown'?rangeDrill(ST.eqMode):typedDrill();drawDrill();return}
 const S=2+(rnd()*14|0);
 let c,id,f;for(let t=0;t<40;t++){const a=rnd()*52|0;let b=rnd()*51|0;if(b>=a)b++;c=[a,b];id=handId(a,b);
  if(dk==='open')break;const q=DATA.pct[id];const lim=dk==='push'?.6:.4;if(Math.abs(q-lim)<.3||rnd()<.25)break}
 if(dk==='odds'){const P=(2+(rnd()*30|0))*50,bet=Math.round(P*[.25,.33,.5,.66,.75,1,1.5,2][rnd()*8|0]/10)*10;
  const need=bet/(P+2*bet),opts=new Set([Math.round(need*100)]);[bet/(P+bet),bet/P,need+.08,need-.08,need+.15].forEach(x=>{const v=Math.round(x*100);if(opts.size<4&&v>0&&v<100&&![...opts].some(o=>Math.abs(o-v)<3))opts.add(v)});
  D={q:`Pot is ${P}. Your opponent bets ${bet}. What equity do you need to call?`,opts:[...opts].sort((a,b)=>a-b).map(x=>x+'%'),a:Math.round(need*100)+'%',why:`Call ${bet} to win ${P+bet}: ${bet} ÷ (${P} + ${bet} + ${bet}) = ${Math.round(need*100)}%.`}}
 else if(dk==='open'){const pos=['UTG','HJ','CO','BTN','SB'][rnd()*5|0];const t=OPEN[pos];const q=DATA.pct[id];if(Math.abs(q-t)<.04)return newDrill();
  D={c,q:`6-handed, deep stacks. Folded to you in ${pos}.`,opts:['Raise','Fold'],a:q<t?'Raise':'Fold',why:`Baseline opens about the top ${pc(t)} from ${pos}; ${handName(id)} is in the top ${pc(q)}. Approximate chart.`}}
 else{f=+DATA[dk==='push'?'push':'call'][S][id]/9;const yes=dk==='push'?'Shove':'Call';
  if(f>.2&&f<.8)return newDrill();
  D={c,q:dk==='push'?`Heads-up, you're the small blind with ${S}bb effective.`:`Heads-up, you're the big blind. Small blind shoves ${S}bb effective.`,opts:[yes,'Fold'],a:f>=.5?yes:'Fold',why:`Equilibrium ${dk==='push'?'shoves':'calls'} ${handName(id)} ${pc(f)} of the time at ${S}bb.`}}
 drawDrill()}
let sess=[0,0];
function drawDrill(ans){const el=$('#drill');
 el.innerHTML=`<div class="panel" style="max-width:640px"><div class="row">${[['push','Shove or fold'],['call','Call a shove'],['open','Opening ranges'],['odds','Pot odds'],['equity','My equity'],['rank','Hand rank %']].map(x=>`<button data-k="${x[0]}" class="${dk===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>
 ${dk==='equity'?`<p><label>Opponent's hand <select id="eqm">${[['shown','Show their cards'],['range','Hide cards, give me their range'],['hidden','Hide cards and range (play style only)']].map(x=>`<option value="${x[0]}" ${x[0]===(ST.eqMode||'shown')?'selected':''}>${x[1]}</option>`).join('')}</select></label></p>`:''}
 <p><b>${D.q}</b></p>${D.num!=null&&D.opp!==undefined?'<div class="mut">You</div>':''}${D.c?D.c.map(cardH).join(''):''}
 ${D.board&&D.board.length?`<div class="mut">Board</div>${D.board.map(cardH).join('')}`:''}${D.opp?`<div class="mut">Opponent</div>${D.opp.map(cardH).join('')}`:''}
 ${D.range||''}
 ${D.num!=null?`<form class="row" id="nf" style="margin-top:10px"><label>${D.unit}<input type="number" id="na" min="0" max="100" required ${ans!=null?`value="${ans}" disabled`:''} style="width:90px"> %</label>${ans!=null?'':'<button class="pri">Check</button>'}</form>`
 :`<div class="row" style="margin-top:10px">${D.opts.map(o=>`<button data-o="${o}" ${ans?'disabled':''}>${o}</button>`).join('')}</div>`}
 ${ans!=null?`<p class="${right(ans)?'good':'bad'}"><b>${D.num!=null?(right(ans)?'Correct. Answer: ':'Not quite. Answer: ')+D.unit+D.num+'%':right(ans)?'Correct':'Answer: '+D.a}</b></p><p>${D.why}</p>${D.work?`<div class="work">${D.work}</div>`:''}<button class="pri" id="nq">Next question</button>`:''}
 ${ans!=null&&D.thread?'<div class="chatonly"><h3 style="margin-top:14px">Ask the coach about this one</h3><div id="dchat"></div></div>':''}
 <p class="mut">This session: ${sess[0]} / ${sess[1]}</p></div>`;
 el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{dk=b.dataset.k;newDrill()});
 el.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{answer(b.dataset.o)});
 if($('#dchat'))mountChat($('#dchat'),D.thread);
 if($('#eqm'))$('#eqm').onchange=e=>{ST.eqMode=e.target.value;save();newDrill()};
 if(D.num!=null&&ans==null){$('#nf').onsubmit=e=>{e.preventDefault();answer(+$('#na').value)};$('#na').focus({preventScroll:true})}
 if(ans!=null){$('#nq').onclick=newDrill;$('#nq').focus({preventScroll:true})}}
function right(a){return D.num!=null?Math.abs(a-D.num)<=D.tol:a===D.a}
function answer(a){const ok=right(a);D.thread=newThread('drill',drillContext(D,a));sess[0]+=ok;sess[1]++;ST.drillN++;ST.drillR+=ok;save();drawDrill(a)}

let ck='push',cs=10;
function drawCharts(){const el=$('#charts');let cells='',tot=0;
 for(let i=0;i<13;i++)for(let j=0;j<13;j++){const r=12-i,c=12-j;
  const id=r*13+c; // row>col = suited, row<col = offsuit
  const f=ck==='push'||ck==='call'?+DATA[ck][cs][id]/9:soft(DATA.pct[id],OPEN[ck],.035);
  tot+=f*(i===j?6:j>i?4:12);
  cells+=`<div style="background:linear-gradient(90deg,#c9892b ${f*100}%,var(--line) ${f*100}%)">${handName(id)}</div>`}
 const eq=ck==='push'||ck==='call';
 el.innerHTML=`<div class="panel"><div class="row"><select id="ck">${[['push','SB shove (heads-up)'],['call','BB call vs shove'],['UTG','Open UTG'],['HJ','Open HJ'],['CO','Open CO'],['BTN','Open BTN'],['SB','Open SB']].map(x=>`<option value="${x[0]}" ${x[0]===ck?'selected':''}>${x[1]}</option>`).join('')}</select>
 ${eq?`<input type="range" id="cs" min="2" max="15" value="${cs}" style="max-width:220px"><b>${cs}bb</b>`:''}<span>${pc(tot/1326)} of hands</span></div>
 <p class="mut">${eq?'Computed heads-up equilibrium, chips only, no ante. Partial fill means a mixed play.':'Approximate 6-handed opening chart, deep stacks.'}</p><div class="grid">${cells}</div></div>`;
 $('#ck').onchange=e=>{ck=e.target.value;drawCharts()};if(eq)$('#cs').onchange=e=>{cs=+e.target.value;drawCharts()}}

function drawStats(){const d=(a,b)=>b?Math.round(a/b*100):0;const n=ST.good+ST.ok+ST.miss;
 const rows=[['Hands played',ST.hands,''],['VPIP (put money in preflop)',d(ST.vpip,ST.hands)+'%','about 20–30% 6-handed'],['PFR (raised preflop)',d(ST.pfr,ST.hands)+'%','about 16–24%'],['3-bet',d(ST.tb,ST.tbOpp)+'%','about 6–10%'],['Aggression (bets+raises ÷ calls)',ST.calls?(ST.bets/ST.calls).toFixed(1):'–','about 2–3'],['Decisions matching baseline',n?d(ST.good+ST.ok,n)+'%':'–','85%+'],['Drill accuracy',ST.drillN?d(ST.drillR,ST.drillN)+'%':'–','95%+']];
 const notes=[];if(ST.hands>=60){const v=d(ST.vpip,ST.hands),p=d(ST.pfr,ST.hands);if(v>35)notes.push('You play too many hands. Fold more weak offsuit hands, especially early position.');if(v<16)notes.push('You are very tight. Steal more from the button and small blind.');if(v-p>12)notes.push('You call preflop far more than you raise. Enter pots by raising.')}
 else notes.push('Play at least 60 hands for style advice.');
 const leaks=Object.entries(ST.leaks).sort((a,b)=>b[1]-a[1]).slice(0,5);const f=ST.finishes;
 $('#stats').innerHTML=`<div class="panel" style="max-width:720px"><table><tr><th>Stat</th><th>You</th><th>Rough target</th></tr>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="mut">${r[2]}</td></tr>`).join('')}</table>
 <h3 style="margin-top:14px">Top leaks</h3>${leaks.map(l=>`<div>${l[1]}× ${l[0]}</div>`).join('')||'<div class="mut">None recorded yet.</div>'}${notes.map(x=>`<p>${x}</p>`).join('')}
 <h3>Tournaments</h3><div>${f.length?`${f.length} finished, ${f.filter(x=>x[0]===1).length} won. Last: ${f.slice(-8).map(x=>'#'+x[0]+'/'+x[1]).join(', ')}`:'<span class="mut">None finished yet.</span>'}</div>
 <p><button id="reset">Reset stats</button></p></div>`;
 let armed=false;$('#reset').onclick=e=>{if(!armed){armed=true;e.target.textContent='Click again to erase';return}ST=blank();save();drawStats()}}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x===b));
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==b.dataset.tab);
 if(b.dataset.tab==='drill'){if(!D)newDrill();else drawDrill()}if(b.dataset.tab==='charts')drawCharts();if(b.dataset.tab==='stats')drawStats()});
$('#start').onclick=start;
/* keep the tournament across a page update: resumes at the next hand */
window.claude?.hot?.snapshot(()=>G&&!G.over?{stack:G.players.map(p=>({name:p.name,style:p.style,seat:p.seat,stack:G.done?p.stack:p.start,out:G.done?p.out:p.start===0,place:p.place})),button:G.button,handNo:G.handNo,hpl:G.hpl}:{});
const resume=d=>{if(!d||!d.stack)return;G=newGame(d.stack.slice(1),0,d.hpl);G.players=d.stack.map(p=>Object.assign(p,{cards:[]}));G.button=d.button;G.handNo=d.handNo;deal()};
window.claude?.hot?.ready?window.claude.hot.ready(resume):resume(window.claude?.hot?.data);

/* notes */
{const t=$('#ntext'),s=$('#nstatus');try{t.value=localStorage.getItem('sdt_notes')||''}catch(e){}
 t.oninput=()=>{try{localStorage.setItem('sdt_notes',t.value);s.textContent='Saved in this browser only.'}catch(e){s.textContent='Could not save here. Copy your notes before leaving.'}};
 $('#ntab').onclick=()=>{$('#notes').classList.add('open');t.focus()};$('#nclose').onclick=()=>$('#notes').classList.remove('open');
 $('#ncopy').onclick=()=>navigator.clipboard.writeText(t.value).then(()=>s.textContent='Copied.').catch(()=>{t.select();s.textContent='Press Ctrl+C or Cmd+C to copy.'})}

drawTableChat();

/* player-type reference on the guide tab */
$('#types').innerHTML='<table><tr><th>Type</th><th>Hands played / raised</th><th>How they play</th><th>How to beat them</th></tr>'+Object.keys(LABEL).map(k=>`<tr><td><b>${LABEL[k]}</b></td><td>${STATS[k]}</td><td>${HOW[k]}</td><td>${BEAT[k]}</td></tr>`).join('')+'</table>';
