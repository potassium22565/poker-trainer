/* plain-language reasoning, captured at the moment of the decision */
const WORD=['deuce','three','four','five','six','seven','eight','nine','ten','jack','queen','king','ace'];
const plural=r=>r===4?'sixes':WORD[r]+'s';
function madeHand(hole,board){const cat=Math.floor(evalCards(hole.concat(board))/B24);
 const br=board.map(c=>c>>2),hr=hole.map(c=>c>>2),top=Math.max(...br);
 const boardPaired=new Set(br).size<br.length;
 if(cat===1){if(hr[0]===hr[1])return hr[0]>top?`an overpair (pocket ${plural(hr[0])}), usually a strong hand`:`pocket ${plural(hr[0])} below the top board card, a medium hand`;
  const m=hr.find(r=>br.includes(r));if(m===undefined)return 'no pair of your own: the pair is on the board, so everyone has it';
  const kick=hr[0]===m?hr[1]:hr[0];
  return m===top?`top pair with a ${WORD[kick]} kicker`:m===Math.min(...br)?`bottom pair (${plural(m)}), a weak made hand`:`middle pair (${plural(m)}), a medium hand`}
 if(cat===0)return hr.every(r=>r>top)?'no pair, but two cards higher than the board':'no pair yet';
 if(cat===2&&boardPaired)return 'two pair, but one pair is on the board and shared by everyone, so it is weaker than it looks';
 if(board.length===5&&evalCards(hole.concat(board))===evalCards(board.concat()))return 'only what is on the board';
 return CAT[cat].toLowerCase()}
function drawInfo(hole,board){if(board.length<3||board.length>4)return null;const all=hole.concat(board),names=[];let outs=0;
 const made=Math.floor(evalCards(all)/B24);
 const flush=made<5&&[0,1,2,3].some(s=>all.filter(c=>(c&3)===s).length===4&&hole.some(c=>(c&3)===s));
 if(flush){names.push('a flush draw');outs+=9}
 if(made<4){let m=0,bm=0;for(const c of all)m|=1<<(c>>2);for(const c of board)bm|=1<<(c>>2);
  let n=0;for(let r=0;r<13;r++)if(!(m>>r&1)&&strt(m|1<<r)&&!strt(bm|1<<r))n++;
  if(n){names.push(n>1?'an open-ended or double straight draw':'a gutshot straight draw');outs+=Math.min(n,2)*4-(flush?Math.min(n,2):0)}}
 return outs?{names:names.join(' and '),outs,hit:Math.min(95,outs*(board.length===3?4:2)),cards:board.length===3?'by the river':'on the river'}:null}
function startingHand(cards){const a=cards[0]>>2,b=cards[1]>>2,hi=Math.max(a,b),lo=Math.min(a,b),su=(cards[0]&3)===(cards[1]&3),bits=[];
 if(a===b)bits.push(hi>=9?'a big pair':hi>=5?'a middle pair':'a small pair, which mostly wins big by hitting a third one');
 else{if(lo>=8)bits.push('two high cards');else if(hi===12)bits.push(su?'a suited ace, which can make the best flush':'an ace with a weak kicker, easily beaten by a better ace');
  if(su&&hi!==12)bits.push('suited, so it can make flushes');if(hi-lo===1)bits.push('connected, so it can make straights');
  if(!bits.length)bits.push(hi>=10?'one high card with a weak partner':'unconnected low or middle cards with little potential')}
 return bits.join('; ')}
const POSNOTE={UTG:'first to act before the flop, with the most players behind you, so play only strong hands',HJ:'early-middle position, still several players behind you',CO:'late position, only the button and blinds behind, so you can open wider',BTN:'the button, the best seat: you act last after the flop',SB:'the small blind, which acts early after the flop',BB:'the big blind: you already have chips in, but usually act early after the flop'};
const TIPS={fish:'calls too much and rarely raises. Bet your good hands bigger, bluff less, and take their raises seriously.',lag:'bets and raises a lot. You can call somewhat lighter with good pairs and let them bluff.',gto:'plays a balanced style. There is no obvious weakness to attack, so stick close to the baseline.'};
function explain(g,p,m,A){
 const L=legal(g),out=[],pc=x=>Math.round(x*100)+'%';
 const can={f:L.call>0,c:true,r:L.canRaise};const f={f:L.call?m.f:0,c:m.c+(L.call?0:m.f),r:m.r};
 const list=['f','c','r'].filter(k=>can[k]).sort((a,b)=>f[b]-f[a]);const name={f:'fold',c:L.call?'call':'check',r:g.toCall?'raise':'bet'};
 const best=list[0],second=list[1];
 out.push(['Bottom line',f[best]>=.75?`Clear ${name[best]}.`:second&&f[second]>=.25?`Close spot. ${name[best]} and ${name[second]} are both reasonable; a balanced player mixes them so opponents can't read the hand.`:`Mostly ${name[best]}.`]);
 if(g.street===0){const q=pctOf(...p.cards);
  out.push(['Your hand',`${handName(handId(...p.cards))}: ${startingHand(p.cards)}. Ranked in the top ${Math.max(1,Math.round(q*100))}% of starting hands (lower is stronger).`])}
 else{const d=drawInfo(p.cards,g.board);
  out.push(['Your hand',`You have ${madeHand(p.cards,g.board)}.`+(d?` You also have ${d.names}: about ${d.outs} cards improve it, roughly ${d.hit}% ${d.cards} (quick estimate; some of those cards may still lose).`:'')]);
  const su=[0,1,2,3].map(s=>g.board.filter(c=>(c&3)===s).length),warn=[];
  if(Math.max(...su)>=3)warn.push('three or more cards of one suit, so a flush is possible');
  if(new Set(g.board.map(c=>c>>2)).size<g.board.length)warn.push('a pair, so trips or a full house are possible');
  let bm=0;for(const c of g.board)bm|=1<<(c>>2);let near=false;for(let h=12;h>=3;h--){const w=h===3?(1<<12|15):(31<<(h-4));if(bits(bm&w)>=3)near=true}
  if(near)warn.push('cards close in rank, so a straight is possible');
  out.push(['The board',warn.length?`It has ${warn.join('; ')}.`:'Fairly dry: few straights or flushes are possible.'])}
 const bbs=(p.stack+p.bet)/g.bb;
 out.push(['Position and stack',`${p.pos}: ${POSNOTE[p.pos]||''}. You have ${bbs.toFixed(0)} big blinds, `+(bbs<=15?'which is short: going all-in or folding is usually better than small raises.':bbs<=30?'a medium stack: avoid building a big pot with a hand you would not go all-in with.':'a deep stack: there is room to play after the flop.')]);
 if(L.call){const gap=A.eq-A.need;
  let t=`Calling ${L.call} could win a pot of ${A.pot}, so you need ${L.call} ÷ (${A.pot} + ${L.call}) = ${pc(A.need)} equity to break even. You have about ${pc(A.eq)}. `;
  t+=gap>.08?'That is comfortably enough on paper.':gap<-.05?'That is not enough on paper.':'That is very close to break-even.';
  if(gap>0&&best==='f')t+=' Folding is still suggested because weak or easily beaten hands often win less than their raw equity: later bets can force them out or cost more.';
  if(gap<0&&best!=='f')t+=' Continuing can still make sense because of what you may win later, or the chance that a raise makes them fold.';
  out.push(['The math',t])}
 else out.push(['The math',`Checking is free. With about ${pc(A.eq)} equity against ${A.opps} opponent${A.opps>1?'s':''}, `+(best==='r'?(A.eq>.55/Math.max(1,A.opps*.7)?'betting can get paid by worse hands.':'a bet can make better hands fold.'):'there is little reason to build the pot.')]);
 if(A.opps>1)out.push(['Several opponents',`${A.opps} players are still in. It is more likely someone has a strong hand, so bluff less and want a stronger hand to put chips in.`]);
 const v=g.aggressor>=0&&g.aggressor!==p.seat?g.players[g.aggressor]:(A.opps===1?g.players.find(o=>o!==p&&!o.folded):null);
 if(v)out.push(['Opponent',`${v.name} (${LABEL[v.style]}) ${TIPS[v.style]} Weigh this on top of the baseline.`]);
 return out}
