/* ask-the-coach dialogue: Claude answers on the viewer's own account */
let ask=null,askState='loading';const mounts=new Set();
/* outside claude.ai there is no Claude to call, so hide the chat */
if(!window.claude)document.body.classList.add('nochat');
const RULES=`You are the poker coach inside a No-Limit Hold'em tournament training app. The student wants to understand one specific decision or drill answer, described below.
How to answer: plain text without markdown, short (under 160 words unless they ask for more), define any jargon, show arithmetic when numbers matter, and point out what an experienced player notices that the student may have missed. End with a question only when it helps them think.
Be honest about the app: its advice is a hand-built approximation of balanced play, not solver output (only heads-up shove and call ranges at 15 big blinds or less are a computed equilibrium). Equity figures are estimates; flop and turn drill answers use the rule of 4 and 2. If you think the app's advice or grade is wrong, say so and why. You do not know the opponents' hidden cards, so never claim to. Do not invent facts that are not given.`;
(async()=>{try{ask=window.claude?.use?await window.claude.use('sample'):null}catch(e){ask=null}askState=ask?'ready':'none';mounts.forEach(f=>f())})();
const newThread=(label,context)=>({label,context,turns:[],draft:'',busy:false,note:'',ctl:null});
const ERR={rate_limited:'You have hit a usage limit. Try again later.',not_granted:'Chat needs your permission to use Claude. Reload the page to be asked again.',session_expired:'Please sign in to Claude again.',refused:'The coach could not answer that. Try asking another way.'};
async function sendQ(th,q,paint){q=q.trim();if(!q||th.busy||!ask)return;
 th.turns.push({role:'user',content:q});const ans={role:'assistant',content:''};th.turns.push(ans);th.busy=true;th.note='';th.draft='';th.ctl=new AbortController();paint();
 const history=th.turns.slice(0,-1).slice(-13);while(history[0].role!=='user')history.shift();
 try{const r=await ask([{role:'user',content:RULES+'\n\n--- THE SITUATION ---\n'+th.context},...history],{cache:false,modelTier:'default',signal:th.ctl.signal,onText:({text})=>{ans.content=text;paint()}});
  ans.content=r.text;if(r.truncated)th.note='The answer was cut short.'}
 catch(e){ans.content=e.text||'';if(e.code!=='cancelled')th.note=ERR[e.code]||'Something went wrong. Try sending it again.';
  if(!ans.content){th.turns.splice(-2,2);th.draft=q}}
 th.busy=false;paint()}
function mountChat(el,th){
 el.innerHTML=`<div class="msgs"></div><div class="row sug"></div><textarea class="cq" rows="2" placeholder="Ask why, or what you're missing..." aria-label="Ask the coach"></textarea><div class="row"><button class="pri send">Ask</button><button class="stop">Stop</button><span class="mut cn"></span></div>`;
 const msgs=el.querySelector('.msgs'),box=el.querySelector('.cq'),send=el.querySelector('.send'),stop=el.querySelector('.stop'),note=el.querySelector('.cn'),sug=el.querySelector('.sug');
 box.value=th.draft;box.oninput=()=>th.draft=box.value;
 const paint=()=>{if(!el.isConnected){mounts.delete(paint);return}
  if(msgs.dataset.for!==th.label){msgs.dataset.for=th.label}
  while(msgs.children.length>th.turns.length)msgs.lastChild.remove();
  th.turns.forEach((t,i)=>{let d=msgs.children[i];if(!d){d=document.createElement('div');msgs.appendChild(d)}d.className='msg '+t.role;d.textContent=t.content||'Thinking...'});
  if(th.busy)msgs.scrollTop=msgs.scrollHeight;
  if(!th.busy&&box.value!==th.draft)box.value=th.draft;
  send.disabled=th.busy||askState!=='ready';box.disabled=askState==='none';stop.hidden=!th.busy;sug.hidden=th.turns.length>0||askState!=='ready';
  note.textContent=askState==='none'?'Chat is not available in this view. Open the trainer on claude.ai while signed in.':th.note||'Uses your Claude usage.'};
 ['Why is this the best play?','What do you see that I might miss?','What would change your answer?'].forEach(q=>{const b=document.createElement('button');b.textContent=q;b.onclick=()=>sendQ(th,q,repaint);sug.appendChild(b)});
 const repaint=()=>mounts.forEach(f=>f());
 send.onclick=()=>sendQ(th,box.value,repaint);stop.onclick=()=>th.ctl?.abort();
 box.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send.click()}};
 mounts.add(paint);paint()}

/* decisions made at the table */
let decisions=[],picked=null;
const cardsText=cs=>cs.map(c=>RK[c>>2]+SU[c&3]).join(' ');
function situation(g,p,m,A){
 const players=g.players.filter(o=>!o.out||o.cards.length).map(o=>`${o.name}${o===p?' (the student)':' ('+LABEL[o.style]+')'}: ${o.pos}, ${o.stack} chips${o.folded?', folded':''}`).join('\n');
 const hist=g.log.map(e=>e[0]+(e[1]?' '+cardsText(e[1]):'')).join('; ')||'nothing yet';
 return `Blinds ${g.sb}/${g.bb}, no ante. Street: ${['preflop','flop','turn','river'][g.street]}.
Student's cards: ${cardsText(p.cards)}. Board: ${g.board.length?cardsText(g.board):'none'}.
Pot: ${A.pot}. To call: ${A.call}. Estimated equity: ${Math.round(A.eq*100)}%.${A.call?' Pot odds need: '+Math.round(A.need*100)+'%.':''}
Players:\n${players}
Actions this hand, in order: ${hist}
App's suggested mix: fold ${Math.round(m.f*100)}%, check/call ${Math.round(m.c*100)}%, bet/raise ${Math.round(m.r*100)}%${m.r>0?' (size: to '+Math.round(m.to)+')':''}.
App's reason: ${m.why}
${A.ex.map(x=>x[0]+': '+x[1]).join('\n')}`}
function addDecision(label,context){const th=newThread(label,context);decisions.push(th);if(decisions.length>15)decisions.shift();
 const typing=picked&&(picked.busy||picked.draft.trim()||document.activeElement?.closest?.('#tablechat'));if(!typing)picked=th;drawTableChat()}
function drawTableChat(){const host=$('#tablechat');if(!host)return;
 if(!decisions.length){host.innerHTML='<div class="mut">Make a decision, then ask the coach about it here.</div>';return}
 if(!decisions.includes(picked))picked=decisions[decisions.length-1];
 host.innerHTML='<label class="mut">About <select id="pick" style="max-width:100%"></select></label><div id="thread"></div>';
 const sel=$('#pick');decisions.slice().reverse().forEach(d=>{const o=document.createElement('option');o.value=decisions.indexOf(d);o.textContent=d.label;o.selected=d===picked;sel.appendChild(o)});
 sel.onchange=()=>{picked=decisions[+sel.value];mountChat($('#thread'),picked)};mountChat($('#thread'),picked)}
/* drill answers */
function drillContext(d,a){const text=h=>{const e=document.createElement('div');e.innerHTML=(h||'').replace(/<details[\s\S]*?<\/details>/g,'').replace(/<\/p>|<br>/g,'$&\n');return e.textContent.trim()};
 return `This is a practice drill, not a live hand.
Question: ${d.q}
${d.c?'Student cards: '+cardsText(d.c):''}
${d.board&&d.board.length?'Board: '+cardsText(d.board):''}
${d.opp?'Opponent cards (shown in the drill): '+cardsText(d.opp):''}
${text(d.range)}
Student answered: ${a}${d.num!=null?'%':''}. App's correct answer: ${d.num!=null?d.num+'% (within '+d.tol+' counts)':d.a}. The student was ${right(a)?'correct':'marked wrong'}.
App's explanation: ${text(d.why)}
${text(d.work)}`}
