
// ---------- Helpers ----------
const $=q=>document.querySelector(q);
const updatedTxt=$('#updatedTxt');
const baseInp=$('#baseAmount');

// ---------- Data sources ----------
const FIAT_OPEN_API='https://open.er-api.com/v6/latest'; // USD/EUR (Open, 1x/dia)
const BINANCE='https://api.binance.com/api/v3/ticker/price'; // Cripto

function br(n){return new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(n)}
function parseBR(v){return parseFloat(v.replace(/\./g,'').replace(',', '.'))||0}

async function ticker(sym){
  const r=await fetch(`${BINANCE}?symbol=${sym}`);
  if(!r.ok) throw new Error('binance');
  return parseFloat((await r.json()).price);
}

async function getRates(){
  // BRL por 1 USD e 1 EUR
  const [usd,eur]=await Promise.all([
    fetch(`${FIAT_OPEN_API}/USD`).then(r=>r.json()),
    fetch(`${FIAT_OPEN_API}/EUR`).then(r=>r.json())
  ]);
  const R={ BRL:1, USD: usd?.rates?.BRL||0, EUR: eur?.rates?.BRL||0 };
  // Cripto em BRL (via USDT↔BRL)
  let usdtbrl;
  try{ usdtbrl=await ticker('USDTBRL'); }
  catch{ const inv=await ticker('BRLUSDT'); usdtbrl=1/inv; }
  const map={ BTC:'BTCUSDT', ETH:'ETHUSDT', SOL:'SOLUSDT', MATIC:'MATICUSDT', BNB:'BNBUSDT' };
  for(const [k,s] of Object.entries(map)){
    const p=await ticker(s); R[k]=p*usdtbrl; // BRL por 1 k
  }
  return R;
}

async function refresh(){
  updatedTxt.textContent='Atualizando…';
  const amt=parseBR(baseInp.value||'0');
  try{
    const R=await getRates();
    // USD
    const usd = amt * (R.BRL / R.USD);
    $('#val-USD').textContent = br(usd);
    // Cripto
    $('#val-BTC').textContent = br(amt * (R.BRL / R.BTC));
    $('#val-ETH').textContent = br(amt * (R.BRL / R.ETH));
    $('#val-SOL').textContent = br(amt * (R.BRL / R.SOL));
    $('#val-MATIC').textContent = br(amt * (R.BRL / R.MATIC));
    $('#val-BNB').textContent = br(amt * (R.BRL / R.BNB));
    updatedTxt.textContent='Atualizado: ' + new Date().toLocaleString('pt-BR');
  }catch(e){ updatedTxt.textContent='Falha ao atualizar'; }
}

// ---------- Keypad behavior (igual ao print) ----------
function tap(k){
  let v=baseInp.value;
  if(k==='C'){ baseInp.value=''; refresh(); return; }
  if(k==='B'){ baseInp.value=v.slice(0,-1); refresh(); return; }
  if(k===','){ if(!v.includes(',') && !v.includes('.')) baseInp.value=(v||'0')+','; refresh(); return; }
  if(k==='R'){ /* efeito visual de atualizar */ refresh(); return; }
  if(k==='OP'){ /* nesse layout só é decorativo */ return; }
  baseInp.value=v+k; refresh();
}

document.querySelectorAll('.keypad button').forEach(b=>{
  b.addEventListener('click',()=>tap(b.dataset.k||b.textContent.trim()))
});

// ---------- Menu lateral ----------
const drawer=document.getElementById('drawer');
document.getElementById('menuBtn').addEventListener('click',()=>{
  drawer.classList.toggle('open');
  drawer.setAttribute('aria-hidden', drawer.classList.contains('open')? 'false':'true');
});
document.addEventListener('click',(e)=>{
  if(drawer.classList.contains('open')){
    const within = drawer.contains(e.target) || e.target.id==='menuBtn';
    if(!within) drawer.classList.remove('open');
  }
});

baseInp.addEventListener('input',()=>{ /* mascara leve */ });

setInterval(refresh,15000);
refresh();
