/* Enforcado Kids — Mobile PWA com música auto */
const byId = (id) => document.getElementById(id);
const qs = (s) => document.querySelector(s);
const qsa = (s) => [...document.querySelectorAll(s)];

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZÇ".split("");
const MAX_WRONG = 6;
const STORAGE_KEY = "enforcado-kids-pwa-v1";

function normalize(str) {
  return str.toUpperCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^A-ZÇ ]/g,'');
}

const WORDS = {
  animais: [["CACHORRO","Animal doméstico que late"],["GATO","Animal doméstico que mia"],["ELEFANTE","Maior mamífero terrestre"],["LEAO","Rei da selva"],["TUBARAO","Peixe grande e temido"],["PANDA","Urso preto e branco"],["BORBOLETA","Insecto com asas coloridas"],["COELHO","Animal que adora cenouras"],["CAVALO","Animal usado para montar"],["TARTARUGA","Animal com casco"]],
  paises: [["PORTUGAL","Fado e pastéis de nata"],["BRASIL","Carnaval famoso"],["ESPANHA","Paella e flamenco"],["FRANCA","Torre Eiffel"],["ITALIA","Pizza e gelado"],["ANGOLA","País lusófono africano"],["JAPAO","Terra do sushi"],["EGITO","Pirâmides antigas"],["MOCAMBIQUE","Língua oficial: português"],["CANADA","País com a folha de ácer"]],
  frutas: [["MACA","Fruta vermelha ou verde"],["BANANA","Fruta amarela curva"],["LARANJA","Cítrica e doce"],["KIWI","Marrom por fora, verde por dentro"],["UVA","Pequenas e em cachos"],["MORANGO","Vermelha com sementes"],["ABACAXI","Fruta tropical com coroa"],["MELANCIA","Grande e verde por fora"],["PERA","Forma de gota"],["MANGA","Aroma tropical"]],
  cores: [["VERMELHO","Cor do coração"],["AZUL","Cor do céu"],["VERDE","Cor da relva"],["AMARELO","Cor do sol"],["ROXO","Também chamado de púrpura"],["LARANJA","Mistura de vermelho e amarelo"],["PRETO","Ausência de luz"],["BRANCO","Todas as cores juntas"]],
  objetos: [["CADEIRA","Usada para sentar"],["MESA","Usada para refeições"],["LIVRO","Cheio de páginas"],["TELEFONE","Serve para ligar"],["COMPUTADOR","Máquina de programar"],["LAPISEIRA","Prima para escrever"],["MOCHILA","Leva-se às costas"],["RELOGIO","Mostra as horas"],["TESOURA","Corta papel"],["GARRAFA","Guarda água"]],
  profissoes: [["PROFESSOR","Ensina alunos"],["MEDICO","Cuida da saúde"],["ENGENHEIRO","Resolve problemas técnicos"],["ARTISTA","Cria arte"],["POLICIAL","Mantém a segurança"],["JORNALISTA","Escreve notícias"],["COZINHEIRO","Prepara refeições"],["ARQUITETO","Desenha edifícios"],["MUSICO","Toca instrumentos"],["ADVOGADO","Defende na justiça"]],
};

function getRandomFromCategory(cat){ const arr = WORDS[cat]; return arr[Math.floor(Math.random()*arr.length)]; }
function randomCategory(){ const keys = Object.keys(WORDS); return keys[Math.floor(Math.random()*keys.length)]; }

const state = {
  mode: "1p",
  secretOriginal: "",
  secret: "",
  hint: "—",
  wrong: 0,
  correctSet: new Set(),
  triedSet: new Set(),
  wins: 0, losses: 0,
  musicOn: true, sfxOn: true,
};

function loadStorage(){
  try{ const raw = localStorage.getItem(STORAGE_KEY); if(!raw) return;
    const d = JSON.parse(raw);
    Object.assign(state,{wins:d.wins??0,losses:d.losses??0,musicOn:(d.musicOn??true),sfxOn:(d.sfxOn??true)});
  }catch{}
}
function saveStorage(){ localStorage.setItem(STORAGE_KEY, JSON.stringify({wins:state.wins,losses:state.losses,musicOn:state.musicOn,sfxOn:state.sfxOn})); }

function renderKeyboard(){
  const kb = byId("keyboard"); kb.innerHTML="";
  LETTERS.forEach(letter=>{
    const b = document.createElement("button");
    b.className="key"; b.textContent=letter; b.dataset.letter=letter;
    b.addEventListener("click",()=>onGuess(letter),{passive:true});
    kb.appendChild(b);
  });
}
function setHint(t){ byId("hint-text").textContent = t || "—"; }
function setLives(n){ byId("lives").textContent = Math.max(0,(MAX_WRONG-n)); }
function setWordDisplay(){
  const chars = state.secretOriginal.split("");
  const disp = chars.map(ch => ch===" " ? " " : (state.correctSet.has(normalize(ch)) ? ch.toUpperCase() : " _ ")).join(" ");
  byId("word").textContent = disp;
}
function setStats(){ byId("score-wins").textContent=state.wins; byId("score-losses").textContent=state.losses; }
function updateParts(){ for(let i=1;i<=7;i++){ const el = qs(`.part-${i}`); if(el) el.classList.toggle("visible", state.wrong >= i);} }
function lockKeyboard(l=true){ qsa(".key").forEach(k=>k.disabled=l); }

function startGame(){
  state.wrong=0; state.correctSet.clear(); state.triedSet.clear();
  for(let i=1;i<=7;i++){ const el = qs(`.part-${i}`); if(el) el.classList.remove("visible"); }
  setLives(0); lockKeyboard(false);

  if(state.mode==="1p"){
    const sel = byId("category").value; let cat = sel==="aleatorio" ? randomCategory() : sel;
    const [w,h] = getRandomFromCategory(cat); state.secretOriginal=w; state.secret=normalize(w); state.hint=h||"—";
  }else{
    const input = byId("custom-word").value.trim(), hint = byId("custom-hint").value.trim();
    const show = byId("show-word-toggle").checked; byId("custom-word").type = show ? "text":"password";
    if(!input){ alert("Escreve uma palavra para 2 jogadores."); return; }
    state.secretOriginal=input.toUpperCase(); state.secret=normalize(input); state.hint=hint||"—";
  }

  setHint(state.hint); setWordDisplay();
  if(state.musicOn) tryAutoMusic(); // arranca música no início da partida
  playSfx("start"); vibrate([10,20,10]);
}

function onGuess(letter){
  if(state.triedSet.has(letter)) return;
  state.triedSet.add(letter);
  const btn = qs(`.key[data-letter="${letter}"]`); if(btn) btn.disabled = true;

  if(state.secret.includes(letter)){
    state.correctSet.add(letter); setWordDisplay(); playSfx("ok"); vibrate(15); checkWin();
  }else{
    state.wrong += 1; setLives(state.wrong); updateParts(); playSfx("bad"); vibrate([30,30,20]); checkLose();
  }
}

function checkWin(){
  const uniq = new Set(state.secret.replace(/[^A-ZÇ]/g,"").split(""));
  let ok = true; uniq.forEach(ch => { if(!state.correctSet.has(ch)) ok=false; });
  if(ok){
    lockKeyboard(true); state.wins+=1; setStats(); saveStorage();
    playSfx("win"); vibrate([40,40,60]);
    showModal("🎉 Parabéns!", `Acertaste: <strong>${state.secretOriginal}</strong>`);
  }
}
function checkLose(){
  if(state.wrong>=MAX_WRONG){
    lockKeyboard(true); state.losses+=1; setStats(); saveStorage();
    playSfx("lose"); vibrate([80,40,80]);
    showModal("😿 Fim de jogo", `A palavra era: <strong>${state.secretOriginal}</strong>`);
  }
}
function showModal(title, html){ byId("modal-title").textContent=title; byId("modal-text").innerHTML=html; byId("modal").classList.remove("hidden"); }
function hideModal(){ byId("modal").classList.add("hidden"); }
function vibrate(p){ if(navigator.vibrate) navigator.vibrate(p); }

// ---- Áudio (SFX + Música chiptune) ----
let audioCtx=null, musicTimer=null;
const sfxGain={current:0.5}, musicGain={current:0.18};
function ensureAudio(){ if(!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)(); }
function beep(freq=440,dur=0.12,type="square",gain=0.5){
  if(!state.sfxOn) return; ensureAudio();
  const t0=audioCtx.currentTime; const osc=audioCtx.createOscillator(); const g=audioCtx.createGain();
  osc.type=type; osc.frequency.value=freq;
  g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(gain*sfxGain.current,t0+0.01); g.gain.linearRampToValueAtTime(0.0001,t0+dur);
  osc.connect(g).connect(audioCtx.destination); osc.start(t0); osc.stop(t0+dur+0.02);
}
function noise(dur=0.06,gain=0.2){
  if(!state.sfxOn) return; ensureAudio();
  const size=Math.floor(audioCtx.sampleRate*dur);
  const buf=audioCtx.createBuffer(1,size,audioCtx.sampleRate); const data=buf.getChannelData(0); for(let i=0;i<size;i++) data[i]=Math.random()*2-1;
  const src=audioCtx.createBufferSource(); const g=audioCtx.createGain(); g.gain.value=gain; src.buffer=buf; src.connect(g).connect(audioCtx.destination); src.start();
}
function playSfx(kind){
  switch(kind){
    case "ok": beep(660,0.08); beep(880,0.08); break;
    case "bad": beep(200,0.12,"square",0.4); noise(0.04,0.1); break;
    case "start": beep(523,0.08); beep(659,0.08); beep(784,0.1); break;
    case "win": [659,784,988,1318].forEach((f,i)=>setTimeout(()=>beep(f,0.09,"square",0.45),i*90)); break;
    case "lose": [392,370,349,330].forEach((f,i)=>setTimeout(()=>beep(f,0.12,"sawtooth",0.35),i*120)); break;
  }
}

// Melodia chiptune (loop)
const melody = [
  [523,0.16],[0,0.04],[659,0.16],[0,0.04],[784,0.16],[0,0.06],[880,0.14],[0,0.06],
  [784,0.16],[0,0.04],[659,0.16],[0,0.04],[523,0.18],[0,0.10],
  [587,0.16],[0,0.04],[659,0.16],[0,0.04],[698,0.16],[0,0.04],[784,0.18],[0,0.12],
];
function playMelodyOnce(){
  ensureAudio();
  let t=audioCtx.currentTime; const g=audioCtx.createGain(); g.gain.value=musicGain.current; g.connect(audioCtx.destination);
  melody.forEach(([f,d])=>{ if(f>0){ const o=audioCtx.createOscillator(); o.type="square"; o.frequency.value=f; o.connect(g); o.start(t); o.stop(t+d);} t+=d; });
}
function startMusicLoop(){ if(musicTimer) return; playMelodyOnce(); musicTimer=setInterval(playMelodyOnce, 2000); }
function stopMusicLoop(){ if(musicTimer){ clearInterval(musicTimer); musicTimer=null; } }
function tryAutoMusic(){
  if(!state.musicOn) return;
  try{ ensureAudio(); if(audioCtx.state==="suspended"){ audioCtx.resume().then(()=>startMusicLoop()).catch(()=>{}); } else { startMusicLoop(); } }catch(e){}
}

// ---- UI Bindings ----
function bindUI(){
  qsa('input[name="mode"]').forEach(r=>{
    r.addEventListener("change",()=>{
      state.mode = r.value==="2p" ? "2p" : "1p";
      byId("onep-settings").classList.toggle("hidden", state.mode!=="1p");
      byId("twop-settings").classList.toggle("hidden", state.mode!=="2p");
    });
  });
  byId("show-word-toggle").addEventListener("change",(e)=>{ byId("custom-word").type = e.target.checked ? "text":"password"; });
  byId("btn-start").addEventListener("click",()=>{ hideModal(); startGame(); });
  byId("btn-new").addEventListener("click",()=>{ hideModal(); startGame(); });
  byId("btn-try-again").addEventListener("click",()=>{ hideModal(); startGame(); });
  byId("btn-music").addEventListener("click",()=>{
    state.musicOn=!state.musicOn; byId("music-state").textContent=state.musicOn?"ON":"OFF"; saveStorage();
    if(state.musicOn) tryAutoMusic(); else stopMusicLoop();
  });
  byId("btn-sfx").addEventListener("click",()=>{
    state.sfxOn=!state.sfxOn; byId("sfx-state").textContent=state.sfxOn?"ON":"OFF"; saveStorage(); if(state.sfxOn) playSfx("ok");
  });
  window.addEventListener("keydown",(ev)=>{
    const ch = normalize(ev.key).replace(/[^A-ZÇ]/g,""); if(ch && ch.length===1){ const btn = qs(`.key[data-letter="${ch}"]`); if(btn && !btn.disabled) onGuess(ch); }
  });
  // Desbloqueio de áudio na 1ª interação
  const resume=()=>{ if(!audioCtx) ensureAudio(); if(audioCtx.state==="suspended"){ audioCtx.resume().then(()=>{ if(state.musicOn) startMusicLoop(); }); } document.removeEventListener("pointerdown",resume); document.removeEventListener("touchstart",resume); };
  document.addEventListener("pointerdown",resume,{once:true,passive:true});
  document.addEventListener("touchstart",resume,{once:true,passive:true});
}

function boot(){
  loadStorage();
  renderKeyboard(); setStats(); setHint("—"); setLives(0); setWordDisplay();
  byId("music-state").textContent = state.musicOn ? "ON":"OFF";
  byId("sfx-state").textContent = state.sfxOn ? "ON":"OFF";
  // tenta iniciar música logo ao carregar
  if(state.musicOn) tryAutoMusic();
}

document.addEventListener("DOMContentLoaded", ()=>{ bindUI(); boot(); });
