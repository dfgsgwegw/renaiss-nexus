
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const chatMessages = $('#chatMessages');
const chatForm = $('#chatForm');
const chatInput = $('#chatInput');
const toast = $('#toast');
const nexusHistory = [];

function showToast(text){
  toast.textContent=text;
  toast.classList.add('show');
  setTimeout(()=>toast.classList.remove('show'),1800);
}

function switchView(view){
  $$('.view').forEach(v=>v.classList.remove('active'));
  $$('.nav-btn').forEach(v=>v.classList.remove('active'));
  $(`#view-${view}`)?.classList.add('active');
  $(`.nav-btn[data-view="${view}"]`)?.classList.add('active');
  window.scrollTo({top:0,behavior:'smooth'});
}
$$('[data-view]').forEach(btn=>btn.addEventListener('click',()=>switchView(btn.dataset.view)));

function cleanText(value){
  return String(value??'')
    .replace(/\s+[—–]\s+/g,' ')
    .replace(/(^|\n)\s*[-—–]\s+/g,'$1')
    .trim();
}

function addMessage(role,text){
  const article=document.createElement('article');
  article.className=`msg ${role}`;
  const avatar=document.createElement('div');
  avatar.className='avatar';
  avatar.textContent=role==='user'?'U':'N';
  const card=document.createElement('div');
  card.className='msg-card';
  const meta=document.createElement('div');
  meta.className='msg-meta';
  meta.textContent=role==='user'?'YOU':'NEXUS';
  const body=document.createElement('div');
  body.className='msg-text';
  body.textContent=cleanText(text);
  card.append(meta,body);
  article.append(avatar,card);
  chatMessages.append(article);
  chatMessages.scrollTop=chatMessages.scrollHeight;
}

async function sendMessage(text){
  text=String(text||'').trim();
  if(!text)return;

  switchView('home');
  document.querySelector('#nexus-chat')?.scrollIntoView({behavior:'smooth',block:'start'});

  addMessage('user',text);
  nexusHistory.push({role:'user',content:text});
  chatInput.value='';

  addMessage('assistant','Checking the best Renaiss data for that...');
  const pending=chatMessages.lastElementChild;

  try{
    const res=await fetch('/.netlify/functions/chat',{
      method:'POST',
      headers:{'content-type':'application/json'},
      body:JSON.stringify({messages:nexusHistory.slice(-12)})
    });
    const raw=await res.text();
    let data;
    try{data=JSON.parse(raw)}catch{throw new Error(raw||`HTTP ${res.status}`)}
    if(!res.ok)throw new Error(data.detail||data.error||`HTTP ${res.status}`);

    const reply=data.answer||data.reply||'No answer returned.';
    pending.remove();
    addMessage('assistant',reply);
    nexusHistory.push({role:'assistant',content:reply});
    if(nexusHistory.length>12)nexusHistory.splice(0,nexusHistory.length-12);
  }catch(err){
    pending.remove();
    addMessage('assistant',`I could not complete that lookup right now. ${err.message}`);
  }
}

chatForm?.addEventListener('submit',e=>{e.preventDefault();sendMessage(chatInput.value)});
$$('[data-q]').forEach(btn=>btn.addEventListener('click',()=>sendMessage(btn.dataset.q)));
$('[data-focus-chat]')?.addEventListener('click',()=>{
  $('#nexus-chat')?.scrollIntoView({behavior:'smooth'});
  setTimeout(()=>chatInput?.focus(),400);
});

$('#certCheckBtn')?.addEventListener('click',()=>{
  const cert=$('#certInput')?.value.trim();
  if(cert)sendMessage(cert);
});
$('#cardSearchBtn')?.addEventListener('click',()=>{
  const q=$('#cardSearchInput')?.value.trim();
  if(q)sendMessage(`search ${q}`);
});

async function indexTool(tool,args={}){
  const res=await fetch('/.netlify/functions/index-tool',{
    method:'POST',
    headers:{'content-type':'application/json'},
    body:JSON.stringify({tool,args})
  });
  const raw=await res.text();
  let data;
  try{data=JSON.parse(raw)}catch{throw new Error(raw||`HTTP ${res.status}`)}
  if(!res.ok)throw new Error(data.error||data.detail||`HTTP ${res.status}`);
  return data.data??data;
}

function money(cents){
  if(cents===null||cents===undefined||!Number.isFinite(Number(cents)))return 'Reference unavailable';
  return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(cents)/100);
}

function cardTile(card){
  const image=card.imageUrl||card.image||'';
  const name=card.name||card.cardName||'Indexed card';
  const grade=card.gradeLabel||card.grade||card.company||'';
  const price=card.priceUsdCents!==undefined?money(card.priceUsdCents):(card.price||card.fmv||'');
  return `
    <button class="result-card" data-name="${String(name).replace(/"/g,'&quot;')}">
      <div class="result-image">${image?`<img src="${image}" alt="${name}" loading="lazy">`:'<span>N</span>'}</div>
      <div class="result-copy">
        <small>${grade||'RENAISS INDEX'}</small>
        <strong>${name}</strong>
        ${price?`<span>${price}</span>`:''}
      </div>
    </button>`;
}

function bindResultCards(container){
  container.querySelectorAll('.result-card').forEach(btn=>{
    btn.addEventListener('click',()=>sendMessage(`tell me about ${btn.dataset.name}`));
  });
}

async function runSearch(input,container){
  const q=input.value.trim();
  if(!q)return;
  container.textContent='Searching cards...';
  try{
    const data=await indexTool('search',{q});
    const cards=data.cards||data.results||data.items||[];
    container.innerHTML=cards.length?cards.slice(0,12).map(cardTile).join(''):'No indexed cards found.';
    bindResultCards(container);
  }catch(err){
    container.textContent=`Could not load search results. ${err.message}`;
  }
}

$('#marketSearchBtn')?.addEventListener('click',()=>runSearch($('#marketSearchInput'),$('#marketSearchResults')));

$('#loadMoversBtn')?.addEventListener('click',async()=>{
  const box=$('#moversResults');
  box.textContent='Loading featured cards...';
  try{
    const data=await indexTool('featured',{limit:18});
    const cards=data.cards||[];
    box.innerHTML=cards.length?cards.slice(0,12).map(cardTile).join(''):'No featured cards returned.';
    bindResultCards(box);
  }catch(err){box.textContent=`Could not load movers. ${err.message}`}
});

$('#loadTradesBtn')?.addEventListener('click',async()=>{
  const box=$('#tradesResults');
  box.textContent='Loading recent activity...';
  try{
    const data=await indexTool('recent_trades',{limit:20});
    const rows=data.trades||data.items||data.sales||[];
    box.innerHTML=rows.length?rows.slice(0,20).map((t,i)=>`
      <button class="trade-row" data-name="${String(t.name||t.cardName||'this card').replace(/"/g,'&quot;')}">
        <span>${String(i+1).padStart(2,'0')}</span>
        <strong>${t.name||t.cardName||t.title||'Collector trade'}</strong>
        <small>${t.gradeLabel||t.grade||t.company||''}</small>
        <b>${t.priceUsdCents!==undefined?money(t.priceUsdCents):(t.price||t.amount||'')}</b>
      </button>`).join(''):'No recent trades returned.';
    box.querySelectorAll('.trade-row').forEach(btn=>btn.addEventListener('click',()=>sendMessage(`explain the recent market activity for ${btn.dataset.name}`)));
  }catch(err){box.textContent=`Could not load recent trades. ${err.message}`}
});


$('[data-focus-cert]')?.addEventListener('click',()=>{
  switchView('home');
  setTimeout(()=>{
    $('#certInput')?.scrollIntoView({behavior:'smooth',block:'center'});
    $('#certInput')?.focus();
  },250);
});

$('#dealForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const card=$('#dealCard')?.value.trim();
  const price=$('#dealPrice')?.value.trim();
  if(!card||!price)return;
  sendMessage(`Seller is asking $${price} for ${card}. Check this deal against the available Renaiss reference and market data. Tell me the premium or discount percentage and explain whether the ask looks below reference, near reference, or above reference. Do not promise profit.`);
});

/* FMV DUEL */
const board=$('#gameBoard');
const scoreEl=$('#gameScore');
const comboEl=$('#gameCombo');
const timeEl=$('#gameTime');
const targetLabel=$('#targetLabel');
const statusEl=$('#gameStatus');
const startBtn=$('#startGame');

let duelCards=[],score=0,streak=0,round=0,locked=false;

function shuffle(arr){return [...arr].sort(()=>Math.random()-.5)}

async function loadDuelCards(){
  const data=await indexTool('featured',{limit:24});
  const cards=data.cards||[];
  duelCards=cards.filter(c=>c&&c.name&&c.imageUrl&&Number.isFinite(c.priceUsdCents));
  if(duelCards.length<4)throw new Error('Not enough priced cards are available right now');
}

function duelFace(card,side){
  const grade=card.gradeLabel||card.grade||card.company||'Indexed card';
  return `
    <button class="duel-card" data-side="${side}">
      <div class="duel-image-wrap">
        <img src="${card.imageUrl}" alt="${card.name}" loading="eager">
        <span class="duel-grade">${grade}</span>
      </div>
      <div class="duel-info">
        <small>${card.setCode||card.game||'RENAISS INDEX'}</small>
        <strong>${card.name}</strong>
        <span class="duel-hidden-price">REFERENCE VALUE HIDDEN</span>
      </div>
    </button>`;
}

function nextDuel(){
  locked=false;
  if(round>=10){
    board.innerHTML=`<div class="game-idle">FINAL SCORE ${String(score).padStart(4,'0')} · STREAK x${streak}</div>`;
    statusEl.textContent='FINISHED';
    targetLabel.textContent='DUEL COMPLETE';
    startBtn.textContent='PLAY AGAIN ↗';
    return;
  }

  round++;
  let pair=shuffle(duelCards).slice(0,2);
  let guard=0;
  while(pair[0].priceUsdCents===pair[1].priceUsdCents&&guard<20){
    pair=shuffle(duelCards).slice(0,2);
    guard++;
  }

  board.dataset.left=JSON.stringify(pair[0]);
  board.dataset.right=JSON.stringify(pair[1]);
  board.innerHTML=`
    <div class="duel-pair">
      ${duelFace(pair[0],'left')}
      <div class="versus">VS</div>
      ${duelFace(pair[1],'right')}
    </div>
    <div class="duel-source">REFERENCE DATA · RENAISS OS INDEX</div>`;

  timeEl.textContent=`${round}/10`;
  statusEl.textContent='CHOOSE HIGHER FMV';
  $$('.duel-card').forEach(btn=>btn.addEventListener('click',()=>chooseDuel(btn.dataset.side)));
}

function chooseDuel(side){
  if(locked)return;
  locked=true;
  const left=JSON.parse(board.dataset.left);
  const right=JSON.parse(board.dataset.right);
  const correct=left.priceUsdCents>right.priceUsdCents?'left':'right';
  const won=side===correct;

  if(won){
    streak++;
    score+=100+(streak-1)*25;
    statusEl.textContent='CORRECT';
  }else{
    streak=0;
    score=Math.max(0,score-25);
    statusEl.textContent='MISSED';
  }

  scoreEl.textContent=String(score).padStart(4,'0');
  comboEl.textContent=`x${streak}`;

  const leftBtn=$('.duel-card[data-side="left"]');
  const rightBtn=$('.duel-card[data-side="right"]');

  [leftBtn,rightBtn].forEach((btn,i)=>{
    const card=i===0?left:right;
    btn.querySelector('.duel-hidden-price').textContent=money(card.priceUsdCents);
    btn.classList.add((i===0?'left':'right')===correct?'winner':'loser');
  });

  setTimeout(nextDuel,1500);
}

startBtn?.addEventListener('click',async()=>{
  startBtn.disabled=true;
  startBtn.textContent='LOADING LIVE CARDS...';
  board.innerHTML='<div class="game-idle">FETCHING CARD DATA</div>';
  try{
    await loadDuelCards();
    score=0;streak=0;round=0;
    scoreEl.textContent='0000';
    comboEl.textContent='x0';
    timeEl.textContent='0/10';
    startBtn.textContent='FMV DUEL LIVE';
    nextDuel();
  }catch(err){
    board.innerHTML=`<div class="game-idle">${cleanText(err.message)}</div>`;
    statusEl.textContent='DATA ERROR';
    startBtn.textContent='TRY AGAIN ↗';
  }finally{
    startBtn.disabled=false;
  }
});
