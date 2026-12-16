import {IDOLS,SONGS,EVENTS,FANS,PATTERNS,POWERUPS,HEROES,IDOL_ORDER} from './data.js?v=11.4.100';
import {createGame,applyAction,viewGame,aiAction,patternCells,audienceSlots,score,nextAlive,profile,members,BOSSES,bossPatterns,bossProfile} from './engine.js?v=11.4.100';
const app=document.querySelector('#app'),sync=document.querySelector('#sync'),params=new URLSearchParams(location.search);
const game=document.querySelector('meta[name="board-mate-game-id"]').content,online=Boolean(params.get('room')),roomId=params.get('room')||'',title=game==='idolalive'?'Idol Alive':'Bullet♥';
document.body.classList.add(game);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function portrait(i){
 const src=game==='bullet'?'bullet/'+HEROES[i].id:'idolalive/idol-'+i;
 const name=game==='bullet'?HEROES[i].name:IDOLS[i].name;
 return `<img class="portrait" width="88" height="88" src="./assets/${src}.jpg" alt="${name}">`;
}
function fanTile(kind){
 const fan=FANS[kind];
 const effect=['','', '성원 +1','함께 얻은 최고점 팬 1장 반환','VOL −10%','인플루언서 등장','','쥬리가 있으면 1점'][kind];
 return `<div class="fan-tile fan-${kind}"><strong>${kind===7&&members(person()).includes(6)?1:fan.points}<small>점</small></strong><b>${fan.name}</b><span>${effect}</span></div>`;
}
function songTile(id){
 const song=SONGS[id];
 return `<span class="song-tile voice-${song.owner}">
 <span class="song-by">${IDOLS[song.owner].name.split(' ').pop()} · ${song.voices}인곡</span>
 <strong>${esc(song.name)}</strong>
 <span class="song-vol">VOL +${song.vol}%</span>
 <span class="song-points">팬 ${song.fans}장 <small>VOL ${song.need}% 이상</small></span>
 <span class="song-effect">${song.effect==='효과 없음'?'':esc(song.effect)}</span>
 </span>`;
}
function patternGrid(id){
 const pattern=PATTERNS[id],symbols={any:'○',empty:'□',red:'빨',yellow:'노',equal:'=',3:'3',clear:'★',ignore:'·'};
 const labels={any:'아무 탄환',empty:'빈 칸',red:'빨간 탄환',yellow:'노란 탄환',equal:'같은 숫자',3:'숫자 3',clear:'제거',ignore:'조건 없음'};
 Object.assign(symbols,{blue:'파',green:'초',pink:'분',1:'1',2:'2',4:'4',target:'⊕',scope:'⊙',both:'✪',sum:'+',add:'⊞','^':'↑','<':'←','>':'→','↖':'↖','↗':'↗'});
 Object.assign(labels,{blue:'파랑',green:'초록',pink:'분홍',1:'숫자 1',2:'숫자 2',4:'숫자 4',target:'조준점과 탄환',scope:'조준점',both:'탄환 필요, 제거',sum:'합계',add:'탄환 필요, 합계','^':'위','<':'왼쪽','>':'오른쪽','↖':'왼쪽 위','↗':'오른쪽 위'});
 const cells=Array(pattern.w*pattern.h).fill('ignore');
 for(const [x,y,kind] of pattern.req)cells[y*pattern.w+x]=kind;
 for(const [x,y] of pattern.clear)if(cells[y*pattern.w+x]!=='both')cells[y*pattern.w+x]='clear';
 for(const [x,y,arrow]of pattern.push||[])cells[y*pattern.w+x]=arrow;
 const rows=Array.from({length:pattern.h},(_,row)=>`${row+1}행 ${cells.slice(row*pattern.w,(row+1)*pattern.w).map(k=>labels[k]).join(', ')}`);
 return `<span class="pattern-figure"><span class="pattern-grid" role="img" aria-label="${rows.join(' / ')}" style="--cols:${pattern.w}">${cells.map(k=>`<span class="slot slot-${k}" title="${labels[k]}">${symbols[k]}</span>`).join('')}</span></span>${pattern.columns?'<span class="extra-rule">열 개수 '+pattern.columns.map(v=>v??'·').join(' / ')+'</span>':''}${pattern.shield!=null?'<span class="extra-rule">'+['빨강','파랑','초록','노랑','분홍'][pattern.shield]+' 방어</span>':''}${pattern.also?'<span class="extra-rule">노랑 칸도 제거</span>':''}`;
}
function bulletDiscard(discard){
 const cards=discard.slice().reverse();
 const open=app.querySelector('#patternDiscard')?.open;
 return `<details class="pattern-discard" id="patternDiscard" ${open?'open':''}>
 <summary>버린 패턴 <span class="tag">${cards.length}장</span>${cards.length?`<span class="discard-preview">맨 위 · ${esc(PATTERNS[cards[0]].name)}</span>`:''}</summary>
 ${cards.length?`<ol class="card-list patterns discard-patterns" role="list" aria-label="맨 위부터 버린 패턴">${cards.map((id,i)=>`<li class="discard-card">${i===0?'<span class="discard-top tag">맨 위</span>':''}${patternGrid(id)}<span class="label">${esc(PATTERNS[id].name)}</span></li>`).join('')}</ol>`:'<p class="hint">아직 버린 패턴이 없습니다.</p>'}
 </details>`;
}
let state=null,raw=null,seat=0,revision=0,me=null,room=null,busy=false,refreshing=false,stopped=false,error='',mode='ai',count=2,chosenCard=null,singers=[],extra=false,asVol=false,cells=[],destination=null,powerId=null,copyId=8,market=0,replace=0,privateVisible=true,curtain=false,aiTimer=null,saveError='',lastTouch=0;
let bossChoice=BOSSES[0].hero;
let heroChoice=[0,1,2,3],selectSeat=0,idolChoice=[0,1,2],replay=null;
function heroChooser(){
 const active=online?heroChoice[0]:heroChoice[selectSeat],h=HEROES[active];
 const modeCount=mode==='boss'?1:count;
 return `<section class="roster"><div class="statusline"><h2>캐릭터 선택</h2><span class="tag">${HEROES.length}명</span></div>
 ${!online&&modeCount>1?`<div class="row picks">${heroChoice.slice(0,modeCount).map((v,i)=>`<button class="small ${selectSeat===i?'active':''}" data-pick-seat="${i}">${i===0?'나':mode==='ai'?'AI '+i:'플레이어 '+(i+1)} · ${HEROES[v].name.split(' ')[0]}</button>`).join('')}</div>`:''}
 <div class="roster-grid">${HEROES.map((q,i)=>`<button data-hero="${i}" aria-pressed="${i===active}">${portrait(i)}<span>${i===active?'✓ ':''}${q.name}</span></button>`).join('')}</div>
 <div class="bio">${portrait(active)}<div><b>${h.name}</b><p>생명력 ${h.life} · AP ${h.ap} · 패턴 ${h.hand}장 / 덱 ${h.deck.length}장</p><div class="hint">${h.skill}</div></div></div>
 ${online?'<button id="confirmHero" class="primary">이 캐릭터로 준비</button>':''}</section>`;
}
function bindHeroes(){
 app.querySelectorAll('[data-pick-seat]').forEach(b=>b.onclick=()=>{selectSeat=Number(b.dataset.pickSeat);setup();});
 app.querySelectorAll('[data-hero]').forEach(b=>b.onclick=()=>{heroChoice[online?0:selectSeat]=Number(b.dataset.hero);online?render():setup();});
 app.querySelector('#confirmHero')?.addEventListener('click',()=>act({type:'hero',id:heroChoice[0]}));
}
function unitSelection(){
 const confirmed=person().center!==null,unit=confirmed?members(person()):idolChoice;
 return `<section class="panel setup"><div class="statusline"><h2>유닛 구성</h2><span class="tag">${unit.length} / 3명</span></div>
 <p class="hint">표시된 멤버를 눌러 빼고 새 멤버를 추가하세요. 세 명을 고른 뒤 아래에서 센터를 선택하면 확정됩니다.</p>
 <div class="roster-grid idols">${IDOL_ORDER.map(i=>`<button data-unit="${i}" aria-pressed="${unit.includes(i)}" ${confirmed||busy||unit.length===3&&!unit.includes(i)?'disabled':''}>${portrait(i)}<span>${unit.includes(i)?'✓ ':''}${IDOLS[i].name}</span></button>`).join('')}</div>
 ${confirmed?'<p class="mode-note">다른 참가자의 선택을 기다립니다.</p>':`<div class="row picks">${['입문 유닛','에리 · 오토하 · 료코','쥬리 · 츠카사 · 카논','선택 초기화'].map((name,i)=>`<button class="small" data-preset="${i}">${name}</button>`).join('')}</div><h3>센터 선택으로 확정</h3>`}
 <div class="idol-line">${unit.map(i=>`<button class="idol-card" data-center="${i}" ${canAct()&&unit.length===3?'':'disabled'}>${portrait(i)}<span><b>${IDOLS[i].name}</b><br>VOL ${IDOLS[i].vol}% · 손패 ${IDOLS[i].hand}장<br>${IDOLS[i].skill}</span></button>`).join('')}</div>${controls()}</section>`;
}
function specialIdol(p,slots,card,act){
 const disable=act?'':'disabled';
 const options=slots.filter(i=>state.audience[i]&&[seat,undefined].includes(state.audience[i].reserved)).map(i=>`<option value="${i}">${slots.indexOf(i)+1}번 · ${FANS[state.audience[i].kind].name}</option>`).join('');
 const target=((p.center===3||p.center===5&&p.opening&&p.memory.length>=10)||card?.owner===3&&card.voices<3||card?.owner===8);
 return `<div class="char-options"><span>${IDOLS[p.center].skill}</span>
 ${p.drinks?`<div>드링크 ${p.drinks}개 · 이벤트 비용에 먼저 사용</div>`:''}
 ${target?`<label>대상 관객 <select id="fanTarget"><option value="">기본 순서</option>${options}</select></label>`:''}
 ${p.center===3?`<button class="small" id="reserve" ${act&&p.cheer&&!state.audience.some(c=>c?.reserved===seat)?'':'disabled'}>선택한 관객 독점 · 성원 1</button>`:''}
 ${p.center===4&&state.peek!=null?`<p>다음 관객 · ${FANS[state.peek].name}</p><button class="small" id="bottom" ${disable}>맨 아래로 보내기</button>`:''}
 ${p.center===5&&p.opening&&p.memory.length>=10?`<button class="small" id="arrange" ${disable}>선택한 관객 획득</button>`:''}
 ${p.center===6&&!p.refrain&&p.discard.length&&card?`<label>리프레인 · 선택한 손패를 버리고 공연<select id="replay"><option value="">사용 안 함</option>${p.discard.map((id,i)=>`<option value="${i}" ${i===replay?'selected':''}>${esc(SONGS[id].name)}</option>`).join('')}</select></label>`:''}
 ${card?.id===11?'<label><input type="checkbox" id="spotlight">관객석과 덱 위 2장에서 고득점 2명 자동 선택</label>':''}
 </div>`;
}
function specialBullet(p,act){
 const h=profile(p),disable=act&&!state.sudden?'':'disabled';
 const fields={1:'선택한 탄환 뒤집기 · 1 AP',2:'선택한 빈칸으로 이동 · 1 AP',8:'선택한 탄환 제거 · 버린 패턴 2장',11:'선택 열 바꾸기 · 1 AP',13:'주사위 다시 굴리기 · 1 AP'};
 const col=id=>`<select id="${id}">${[1,2,3,4,5].map(i=>`<option value="${i-1}">${i}열</option>`).join('')}</select>`;
 return `<section class="panel ability"><h2>${h.name}</h2><p class="hint">${h.skill}</p>
 ${p.hero===13?`<p>주사위 ${p.die}</p>`:''}
 ${p.hero===11?col('fromCol')+col('toCol'):''}
 ${fields[p.hero]?`<button id="ability" ${disable}>${fields[p.hero]}</button>`:''}
 ${p.hero===4?`<div class="row">${[0,1].map(i=>`<button data-mark="${i}" ${disable}>조준점 ${i+1} 이동 · 1 AP</button>`).join('')}</div>`:''}
 ${p.hero===14?`<div class="row">${['슬픔','분노','두려움','기쁨'].map((m,i)=>`<button class="small ${i===p.mood?'active':''}" data-mood="${i}" ${p.combo||p.ap<h.ap?'disabled':disable}>${m}</button>`).join('')}</div>`:''}
 ${p.hero===10?`<p>이번 라운드 ${p.combo}콤보</p>`:''}
 </section>`;
}
function autoSingers(){
 const p=person(),c=SONGS[replay==null?p.hand[chosenCard]:p.discard[replay]],free=members(p).filter(i=>!p.used[i]);
 singers=free.includes(c.owner)?[c.owner,...free.filter(i=>i!==c.owner)].slice(0,c.voices):[];
}
const key=(m=mode)=>`boardmate:${game}:${m}:v1`;
const person=()=>state?.players[seat];
const canAct=()=>!busy&&state&&!state.over&&(game==='bullet'?(!person().out&&!person().ready):state.phase==='setup'?person().center===null:state.current===seat);
async function rpc(name,args={}){const cfg=window.BOARDMATE_CONFIG||{},token=localStorage.getItem('boardmate:member_session')||sessionStorage.getItem('boardmate:member_session')||'';if(!token)throw Error('로그인 후 방에 입장하세요.');if(!cfg.supabaseUrl||!cfg.supabaseAnonKey)throw Error('온라인 연결 설정이 없습니다.');const r=await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:cfg.supabaseAnonKey,Authorization:`Bearer ${cfg.supabaseAnonKey}`,'Content-Type':'application/json'},body:JSON.stringify({p_token:token,...args})});if(r.status===204)return null;const data=await r.json();if(!r.ok)throw Error(data.message||'온라인 요청 실패');return data;}
function save(){try{localStorage.setItem(key(),JSON.stringify({mode,count,seat,raw,savedAt:new Date().toISOString()}));saveError='';sync.textContent='로컬 자동 저장됨';}catch{saveError='브라우저 저장 공간이 부족합니다. 이 화면을 닫으면 최근 행동이 사라질 수 있습니다.';sync.textContent='자동 저장 실패';}}
function updateView(next,newSeat=seat){
 const before=state?.players[seat],after=next.players[newSeat];
 if(game==='bullet'){
  const prevPower=state?.powerMarket[market];
  market=next.round===state?.round?Math.max(0,next.powerMarket.indexOf(prevPower)):0;
 }
 // Actions by an opponent should not cancel a pattern or move being planned.
 if(game!=='bullet'||seat!==newSeat||!before||next.over||next.round!==state.round||
    before.ready!==after.ready||before.out!==after.out||before.ap!==after.ap||
    before.currentCount!==after.currentCount||next.sudden!==state.sudden||
    JSON.stringify([before.board,before.hand,before.powerups])!==JSON.stringify([after.board,after.hand,after.powerups])){
   resetSelection();
 }
 state=next;seat=newSeat;
}
function snapshot(){updateView(viewGame(raw,seat));}
function resetSelection(){chosenCard=null;replay=null;singers=[];extra=false;cells=[];destination=null;powerId=null;replace=0;}
function shell(body){app.innerHTML=`<div class="hero ${state&&state.phase!=='setup'?'playing':''}"><div><span class="eyebrow">BOARDMATE ARENA / ${online?(game==='bullet'?'온라인 개인전':'온라인 다인플'):mode==='boss'?'1인 보스전':mode==='solo'?'이전 저장 게임':mode==='hotseat'?(game==='bullet'?'한 기기 개인전':'한 기기 다인플'):'1인플 · AI전'}</span><h1>${title} <span class="badge">ALPHA</span></h1><div class="sub">${game==='idolalive'?'볼륨을 올리고, 무대를 채우고, 스무 점의 팬을 만나세요.':mode==='boss'?'패턴을 막아 내고 보스의 보호막을 돌파하세요.':'상대에게 탄환을 보내고 끝까지 살아남으세요.'}</div></div><div class="portraits">${game==='bullet'?portrait(state&&!curtain?person().hero===null?heroChoice[0]:person().hero??0:heroChoice[0]):(state&&!curtain?person().unit||idolChoice:[0,1,2]).map(portrait).join('')}</div></div>${body}<div id="error" class="error" role="status" aria-live="polite">${esc(error||saveError)}</div>`;}
function bossChooser(){
 const h=heroChoice[0];
 if(bossChoice===h)bossChoice=BOSSES.find(c=>c.hero!==h).hero;
 const c=BOSSES.find(v=>v.hero===bossChoice);
 return `<section class="encounter"><div class="statusline"><h2>상대 보스</h2><span class="tag">보스 ${BOSSES.length}종</span></div>
 <div class="boss-picker">${portrait(c.hero)}<div><label for="bossPick">보스 선택</label>
 <select id="bossPick">${BOSSES.map(v=>`<option value="${v.hero}" ${v.hero===c.hero?'selected':''} ${v.hero===h?'disabled':''}>${v.name} · ${HEROES[v.hero].name}${v.hero===h?' (내 캐릭터)':''}</option>`).join('')}</select>
 <p>${c.hero===13?'주사위 트랙 18칸':`보호막 ${c.goal.length}개 · 패턴 ${c.cards.length}장`} · 시작 강도 ${c.intensity[0]}</p></div></div>
 <p class="hint">${c.ability}</p></section>`;
}
function localMode(){
 const bullet=game==='bullet',solo=bullet?'boss':'ai';
 return `<div class="modes"><button data-mode="${solo}" class="${mode===solo?'active':''}" aria-pressed="${mode===solo}">1인플 · ${bullet?'보스전':'AI전'}</button>
 <button data-mode="hotseat" class="${mode==='hotseat'?'active':''}" aria-pressed="${mode==='hotseat'}">한 기기 · ${bullet?'개인전':'다인플'}</button>
 <a class="online-link" href="./index.html#/new-room/${game}">온라인 ${bullet?'개인전':'다인플'} ↗</a></div>
 ${mode==='boss'?'<p class="mode-note">내 캐릭터와 보스를 하나씩 고르세요. 보스 패턴을 방어하고 탄환을 보내 보호막을 깨세요.</p>':`<div class="row">
 <label>총 인원 <select id="count">${[2,3,4].map(n=>`<option value="${n}" ${count===n?'selected':''}>${n}명${mode==='ai'?` · 나 1명 + AI ${n-1}명`:''}</option>`).join('')}</select></label>
 <span class="tag">${bullet?'개인전':count===2?'2인 대전':'페스티벌'}</span></div>
 <p class="mode-note">${mode==='ai'?`내 유닛과 AI ${count-1}팀이 경쟁합니다.`:bullet?'각자 캐릭터를 고르세요. 마지막까지 남은 한 명이 승리합니다.':'각자 유닛과 센터를 고른 뒤 기기를 넘기며 진행합니다.'} ${!bullet&&count>2?'모두 같은 횟수의 차례를 마친 뒤 점수를 비교합니다.':''}</p>`}`;
}
function setup(){
 state=null;clearTimeout(aiTimer);
 const saved=localStorage.getItem(key());
 const previous=(game==='bullet'?['solo','ai']:['solo']).filter(m=>localStorage.getItem(key(m)));
 shell(`<section class="panel setup"><h2>플레이 방법</h2>${localMode()}
 ${game==='bullet'?heroChooser():`<p class="hint">${scope()}</p>`}
 ${mode==='boss'?bossChooser():''}
 <div class="row"><button id="newGame" class="primary">${mode==='boss'?'보스전 시작':mode==='ai'?`${count}인 AI전 시작`:'새 게임 시작'}</button>
 ${saved?'<button id="resume">저장 게임 이어하기</button>':''}</div>
 <p class="hint">행동마다 이 브라우저에 자동 저장합니다.</p>
 ${previous.length?`<details><summary>이전 버전의 저장 게임</summary>${previous.map(m=>`<button class="small" data-previous="${m}">${m==='ai'?'AI전':game==='bullet'?'스코어 어택':'챌린지'} 이어하기</button>`).join('')}</details>`:''}
 ${rules()}</section>`);
 bindHeroes();
 app.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;selectSeat=0;error='';setup();});
 app.querySelector('#count')?.addEventListener('change',e=>{count=Number(e.target.value);selectSeat=0;setup();});
 app.querySelector('#bossPick')?.addEventListener('change',e=>{bossChoice=Number(e.target.value);setup();app.querySelector('#bossPick')?.focus?.({preventScroll:true});});
 app.querySelector('#newGame').onclick=()=>{
  if(saved&&!confirm('이 모드의 저장 게임을 새 게임으로 바꿀까요?'))return;
  const n=mode==='hotseat'?count:1;
  const players=Array.from({length:n},(_,i)=>({name:i===0?'나':`플레이어 ${i+1}`,user_id:`local-${i}`,ai:false,...(game==='bullet'?{hero:heroChoice[i]}:{})}));
  raw=createGame(game,players,{mode,count,boss:bossChoice});
  idolChoice=[0,1,2];seat=0;curtain=false;privateVisible=true;asVol=false;resetSelection();save();snapshot();render();scheduleAi();
  window.scrollTo?.(0,0);
 };
 function resume(savedMode){
  try{
   const x=JSON.parse(localStorage.getItem(key(savedMode)));
   if(x.raw?.version!==1||x.raw.game!==game||x.mode!==savedMode)throw Error();
   raw=x.raw;mode=savedMode;seat=x.seat;count=x.count;curtain=mode==='hotseat';resetSelection();snapshot();render();scheduleAi();
   window.scrollTo?.(0,0);
  }catch{error='저장 데이터를 읽지 못했습니다. 새 게임을 시작하세요.';mode=game==='bullet'?'boss':'ai';setup();}
 }
 app.querySelector('#resume')?.addEventListener('click',()=>resume(mode));
 app.querySelectorAll('[data-previous]').forEach(b=>b.onclick=()=>resume(b.dataset.previous));
}
function bossGrid(c){
 if(c.columns)return `<strong class="boss-condition">열별 개수<br>${c.columns.map(n=>n??'·').join(' / ')}</strong>`;
 if(c.condition)return `<strong class="boss-condition">${c.condition}</strong>`;
 const signs={R:'빨',B:'파',G:'초',Y:'노',P:'분',o:'○',_:'□','.':'·'};
 const kinds={R:'red',B:'blue',G:'green',Y:'yellow',P:'pink',o:'any',_:'empty','.':'ignore'};
 return `<span class="boss-grid" role="img" aria-label="${c.grid.map((r,i)=>`${i+1}행 ${[...r].map(k=>signs[k]||k).join(' ')}`).join(' / ')}" style="--cols:${c.grid[0].length}">${c.grid.flatMap(row=>[...row].map(k=>`<span class="slot slot-${kinds[k]||'number'}">${signs[k]||k}</span>`)).join('')}</span>`;
}
function bossPanel(){
 const b=state.boss,c=bossProfile(state),left=c.goal.length-b.broken,goal=c.goal[b.broken],sent=state.soloClearedCount;
 const counter=b.hero===10?`남은 패턴 ${state.over?0:b.remaining+1}장`:b.hero===13?`트랙 ${b.position+1} / 18`:`보호막 ${left} / ${c.goal.length}`;
 const progress=b.hero===10?`보호막 ${left} / 5`:goal?`보낸 탄환 ${sent} / ${goal}발`:'돌파 완료';
 const colors=['빨강','파랑','초록','노랑','분홍'];
 return `<section class="encounter boss-live">
 <div class="boss-head">${portrait(b.hero)}<div><span class="eyebrow">BOSS · ${counter}</span><h2>${c.name}</h2></div>
 <div class="boss-meter"><strong>${progress}</strong>${goal&&b.hero!==10?`<progress max="${goal}" value="${Math.min(sent,goal)}"></progress>`:''}</div></div>
 ${b.colors&&left?`<p>다음 보호막 · ${colors[b.colors[b.broken]]}</p>`:''}
 ${b.depth?'<p>이번 라운드 배치 깊이 +1</p>':''}
 ${b.roll?`<p>직전 주사위 ${b.roll}</p>`:''}
 <p class="hint">${c.ability}</p>
 ${state.over?'':`<div class="boss-cards">${bossPatterns(state).map((card,i)=>`<div class="boss-pattern ${card.met?'met':''}">${bossGrid(card)}<div>
 <b>${card.name}</b> <strong>${card.met?'✓ 방어 중':'미충족'}</strong>
 ${b.hero===7?`<div>금지색 · ${card.arg.map(k=>colors[k]).join(' / ')}</div>`:''}
 <div>실패 시 ${card.effect}</div>
 ${i>0?`<button class="small" data-first="${i}">먼저 처리</button>`:''}</div></div>`).join('')}</div>`}
 ${b.active.length>1?'<p class="hint">현재 시야 기준입니다. 앞선 효과가 적용되면 뒤의 판정도 달라집니다.</p>':''}
 ${b.last?.length?`<details><summary>직전 보스 행동</summary>${b.last.map(t=>`<div class="hint">${esc(t)}</div>`).join('')}</details>`:''}
 </section>`;
}

function scope(){return game==='idolalive'?'아이돌 9명 중 3명을 골라 유닛을 만드세요. 멤버마다 노래 3종씩 총 18장과 공통 이벤트 3종을 사용합니다. 일부 효과는 자동 처리합니다.':'캐릭터 16명에게 각자의 패턴 덱과 능력치가 있습니다. 일부 특수 능력과 패턴을 간소화한 Arena 규칙입니다. 1인 보스전과 2~4인 개인전을 지원합니다.';}
function rules(){return `<details><summary>규칙과 지원 범위</summary><p>${scope()}</p>${state?.boss||mode==='boss'?'<p>라운드 종료 시 시야의 배치로 보스 패턴을 먼저 판정합니다. ○는 탄환, □는 빈칸, ·은 자유 칸입니다. 방향은 바꿀 수 없습니다. 패턴을 막지 못하면 표시된 효과가 발동합니다. 효과 처리 후 남아 있는 탄환으로 위에서부터 보호막을 깹니다. 보통 한 번에 여러 개를 깰 수 있으며 하나도 깨지 못하면 보낸 탄환이 누적됩니다. 생명력이 먼저 바닥나면 패배합니다.</p>':''}${game==='idolalive'?'<p>노래는 VOL 증가 / 팬 획득 중 한 가지로 사용합니다. 카드의 아이돌과 필요한 인원의 백스테이지 아이돌이 행동합니다. 팬 모드의 VOL은 비용으로 줄지 않습니다. 성원 2개로 카드 뽑기, 3개로 다음 이벤트 추억 비용 2장 감소, 5개로 전원 복귀를 사용할 수 있습니다. 성원은 최대 7개입니다.</p><p>2인은 20점에 즉시 종료합니다. 3~4인은 모든 참가자가 같은 횟수의 차례를 마친 뒤 최고 점수가 승리합니다. 관객석은 양옆 플레이어와 끝 카드를 공유합니다.</p><p><a href="https://www.boardmfactory.com/idolalive" target="_blank" rel="noopener">공식 한국어 규칙</a> · IDOL-A-LIVE © SUSABI GAMES · 비공식 웹 구현</p>':'<p>총알 숫자만큼 비어 있는 칸을 세어 해당 색 열에 놓습니다. 6행을 넘으면 생명력을 잃습니다. 패턴의 ○는 총알, □는 빈 칸, 3은 숫자 3, = 두 칸은 같은 숫자, 빨·노는 빨강·노랑 탄환입니다. · 표시는 조건이 없습니다. ★ 칸은 제거할 위치이며 조건이 아닙니다. 패턴 회전·반사는 불가합니다.</p><p>총알 이동: 좌·우·아래 1칸당 AP 1, 위 1칸당 AP 2, 아래 원하는 거리 AP 2. 같은 방향 이동을 연결해 중간 총알을 건너뛸 수 있습니다. 별 총알을 제거하면 AP 1을 회복하며 캐릭터별 상한이 적용됩니다. 패턴을 손패 제한에 맞게 정리하고 현재 주머니를 비워야 준비 완료할 수 있습니다.</p><p><a href="https://www.rulespal.com/bullet-heart/rulebook" target="_blank" rel="noopener">Bullet♥ 규칙서</a> · © Level 99 Games · 비공식 웹 구현</p>'}</details>`;}
function players(){if(state.boss)return '';return `<div class="players">${state.players.map((p,i)=>`<div class="player ${game==='idolalive'?state.current===i&&state.phase!=='setup'?'active':'':!p.ready&&!p.out?'active':''}"><span class="score">${game==='idolalive'?score(p):p.hero===null?'…':p.life>0?'♥'+p.life:'OUT'}</span><b>${esc(p.name)}${i===seat&&p.name!=='나'?' · 나':''}</b><div class="hint">${game==='idolalive'?`${p.center===null?'센터 선택 중':IDOLS[p.center].name} · VOL ${p.vol}%<br>성원 ${p.cheer} · 손패 ${p.hand?.length??p.handCount}장`:p.hero===null?'선택 중':`${profile(p).name}<br>AP ${p.ap} · 주머니 ${p.currentCount}<br>대기 탄환 ${p.incomingCount} · ${p.out?'탈락':p.ready?'준비 완료':'진행 중'}`}</div></div>`).join('')}</div>`;}
function results(){if(!state.over)return '';const names=state.winners.map(i=>esc(state.players[i].name)).join(' · ');return `<section class="result"><h2>${state.boss?(state.winners.length?'보스전 승리':person().life===0||state.boss.hero===10&&state.boss.broken===5?'보스전 패배':'무승부'):game==='bullet'&&state.players.length===1?`${state.score??state.round-1}라운드 생존`:state.mode==='solo'?state.winners.length?'챌린지 성공!':'챌린지 종료':names?`${names} 승리`:'무승부'}</h2><div class="hint">${esc(state.reason||'')}${game==='idolalive'?state.players.map(p=>`${esc(p.name)} ${score(p)}점`).join(' · '):''}</div></section>`;}
function logs(){return `<section class="panel"><h2>플레이 기록</h2><div class="logs">${[...state.log].reverse().map(t=>`<div>${esc(t)}</div>`).join('')}</div>${rules()}</section>`;}
function controls(){return `<div class="row">${!online?'<button class="small" id="backSetup">플레이 방법</button>':''}${!online&&mode==='hotseat'?`<label class="hint">볼 플레이어 <select id="seat">${state.players.map((p,i)=>`<option value="${i}" ${seat===i?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>`:''}<button class="small toggle-private" id="private">${privateVisible?'손패 가리기':'손패 보기'}</button></div>`;}
function idolHtml(){const p=person(),act=canAct(),slots=audienceSlots(state,seat),card=chosenCard===null?null:SONGS[replay==null?p.hand?.[chosenCard]:p.discard[replay]];return `<div class="layout"><div class="stack"><section class="panel"><div class="statusline"><h2>관객석</h2><span class="tag">관객 덱 ${state.audienceDeckCount}장</span></div><p class="hint">${state.players.length>2?'선두 → 가운데 → 왼쪽 · 양끝은 이웃과 공유합니다.':'선두부터 순서대로 획득합니다.'}</p><div class="audience">${slots.map((i,n)=>{const c=state.audience[i];return `<div class="fan">${c?.reserved!=null?'<b>'+esc(state.players[c.reserved].name)+' 독점</b>':''}${c?.muted?'<b>효과 무효</b>':''}${c?fanTile(c.kind):'<div class="selection">빈 자리</div>'}<div class="hint">${n===0?'선두':n===1?'가운데':'끝'}${state.players.length>2&&n!==1?' · 공유':''}</div></div>`;}).join('')}</div></section><section class="panel"><div class="statusline"><h2>내 노래</h2><span class="tag">덱 ${p.deckCount} · 추억 ${p.memory.length}</span></div>${privateVisible?`<div class="card-list songs">${p.hand.map((id,i)=>`<button class="card-choice ${chosenCard===i?'selected':''}" data-card="${i}" aria-pressed="${chosenCard===i}" ${act?'':'disabled'}>${songTile(id)}</button>`).join('')||'<p class="hint">손패가 비었습니다.</p>'}</div>`:'<p class="hint">손패를 가렸습니다.</p>'}</section></div><aside class="stack"><section class="panel"><div class="statusline"><h2>${state.over?'공연 종료':state.current===seat?'내 차례':esc(state.players[state.current].name)+' 차례'}</h2><span class="badge">${state.round}라운드</span></div><div class="metrics"><div class="metric"><strong>${p.vol}%</strong><small>ENERGY VOL.</small></div><div class="metric"><strong>${p.cheer}/7</strong><small>성원</small></div><div class="metric"><strong>${score(p)}</strong><small>FAN POINTS</small></div></div>${specialIdol(p,slots,card,act)}<div class="idol-line">${members(p).map(i=>`<button class="idol-card ${p.used[i]?'used':''} ${singers.includes(i)?'chosen':''}" data-idol="${i}" ${act&&!p.used[i]?'':'disabled'} aria-pressed="${singers.includes(i)}">${portrait(i)}<span>${i===p.center?'★ ':''}${IDOLS[i].name}<br>${p.used[i]?'행동 완료':'백스테이지'}</span></button>`).join('')}</div><p class="hint">${card?'곡의 주인공을 포함해 노래할 아이돌을 선택합니다. 같은 곡을 다시 누르면 해제됩니다.':'아이돌을 선택하면 팬 서비스를 합니다.'}</p>${card?`<div class="selection"><strong>${esc(card.name)} · ${IDOLS[card.owner].name}</strong><div class="hint">${esc(card.effect)}<br>${card.voices}명 필요 · VOL +${card.vol}% / 팬 ${card.fans}장${p.center===0&&card.voices===3?' + 히요리 1장':''}</div>${card.owner===0&&card.voices<3?`<label><input id="extra" type="checkbox" ${extra?'checked':''}>팬 모드 추가 VOL -10% / 팬 +1</label>`:''}<div class="actions row"><button id="songVol" ${act?'':'disabled'}>VOL 증가</button><button class="primary" id="songFan" ${act&&p.vol>=card.need?'':'disabled'}>팬 획득</button></div></div>`:''}${p.center===1?`<label class="hint"><input type="checkbox" id="asVol" ${asVol?'checked':''}>성원을 받는 대신 VOL +10%</label>`:''}<div class="actions"><div class="row">${[['draw','카드 뽑기',2],['discount','이벤트 할인',3],['encore','전원 복귀',5]].map(([id,name,cost])=>`<button class="small" data-cheer="${id}" ${act&&p.cheer>=cost?'':'disabled'}>${name} (${cost})</button>`).join('')}</div><button class="primary" id="end" ${act?'':'disabled'}>차례 마치기</button></div></section><section class="panel"><h2>이벤트 · 1회 사용</h2><div class="actions">${p.events.map(id=>`<button data-event="${id}" ${act?'':'disabled'}>${EVENTS[id].name}<br><span class="hint">${EVENTS[id].effect}</span><span class="hint"> · 추억 ${Math.max(0,EVENTS[id].cost-(p.discount?2:0)-(p.drinks||0))}${id===0?' (히요리 2장 필요, 할인 시 면제)':''}</span></button>`).join('')||'<p class="hint">이벤트를 모두 사용했습니다.</p>'}</div><p class="hint">임기응변: 추억에 놓을 노래를 먼저 선택하세요.</p><div class="memory">추억: ${p.memory.map(id=>esc(SONGS[id].name)).join(' · ')||'없음'}<br>사용한 추억 ${p.discard.length}장${p.magic?' · 다음 곡 팬 +1':''}${p.boost?' · 이벤트 팬 +1':''}</div></section>${logs()}</aside></div>`;}
function bulletHtml(){const p=person(),h=profile(p),price=p.hero===9?1:p.hero===15?4:2,act=canAct(),pid=chosenCard===null?null:p.hand[chosenCard],pattern=PATTERNS[pid],colors=['#f27972','#7caeea','#b4d984','#eec566','#eaa1cc'];const anchors=new Set();if(pattern)for(let y=0;y<6;y++)for(let x=0;x<5;x++)if(patternCells(p,pid,x,y))anchors.add(y*5+x);return `<div class="layout ${state.boss?'boss-layout':''}">${state.boss?bossPanel():''}<div class="stack"><section class="panel boss-board"><div class="statusline"><h2>${h.name}의 시야</h2><span class="badge">${state.sudden?'서든 데스':state.round+'라운드'}</span></div><div class="metrics"><div class="metric"><strong>${p.life} <span class="hint">/ ${h.life}</span></strong><small>LIFE</small></div><div class="metric"><strong>${p.ap} <span class="hint">/ ${h.ap}</span></strong><small>ACTION POINTS</small></div><div class="metric"><strong>${p.currentCount}</strong><small>CURRENT</small></div><div class="metric"><strong>${state.intensity}</strong><small>INTENSITY</small></div></div><div class="board-wrap"><div class="board-legend">${(p.colors||[0,1,2,3,4]).map(c=>'<span>'+['빨강','파랑','초록','노랑','분홍'][c]+'</span>').join('')}</div><div class="bullet-board" aria-label="5열 6행 탄환 시야">${p.board.map((b,i)=>`<button class="cell ${b?'occupied':''} ${b?.star&&!b.wild&&!b.blank?'star':''} ${cells.includes(i)||destination===i?'marked':''} ${anchors.has(i)?'anchor':''}" style="--bullet-color:${b?.blank?'#a4a9b2':b?.wild?'#dbd7f6':colors[b?.color??0]}" data-cell="${i}" ${act?'':'disabled'} aria-label="${Math.floor(i/5)+1}행 ${i%5+1}열 ${b?.blank?'뒷면 탄환':b?.wild?'뒤집은 탄환':b?['빨강','파랑','초록','노랑','분홍'][b.color]+' '+b.value+(b.star?' 별':''):'빈 칸'}">${b?(b.blank?'×':b.wild?'∞':b.value):'·'}${p.markers?.includes(i)?`<small class="marker">${p.hero===2?'M':'⊙'+(p.markers.indexOf(i)+1)}</small>`:''}</button>`).join('')}</div><div class="hitbox">HIT BOX ↓ 생명력 감소</div></div><div class="selection"><strong>${pattern?pattern.name:'탄환 이동'}</strong><div class="hint">${pattern?'강조된 칸 중 하나를 누르면 그 칸이 왼쪽 위 모서리가 되도록 패턴을 적용합니다.':'탄환을 누르고, 같은 행/열의 빈 목적지를 누르세요. 여러 칸 이동은 AP를 합산합니다.'}</div>${pattern?'<button class="small" id="cancelPattern">패턴 선택 해제</button>':`<div class="row" style="margin-top:10px"><button class="small" id="move" ${act&&cells.length===1&&destination!==null?'':'disabled'}>이동</button><button class="small" id="drop" ${act&&cells.length===1&&destination!==null?'':'disabled'}>아래로 이동 (2 AP)</button><button class="small" id="clearSelection">선택 해제</button></div>`}</div><div class="row draw-actions"><button class="primary" id="draw" ${act&&(p.currentCount||state.sudden)?'':'disabled'}>총알 1개 뽑기${state.boss?` · ${p.currentCount}발 남음`:''}</button><button id="patternDraw" ${act&&!state.sudden&&p.hero!==10&&p.ap>=price?'':'disabled'}>${p.hero===10?'콤보 시 자동 보충':`패턴 ${p.hero===15?3:1}장 · ${price} AP`}</button></div>${state.boss?`<p class="hint">보스전 · 강도 ${state.intensity} · 공급처 ${state.centerCount}발</p>`:state.players.length===1?`<p class="hint">이번 라운드 제거 ${state.soloClearedCount}발 · 다음 강도 ${state.intensity+state.soloClearedCount} · 공급처 ${state.centerCount}발</p>`:`<p class="hint">보내는 대상: ${esc(state.players[nextAlive(state,seat)].name)} · 받은 탄환 ${p.incomingCount}발 · 공급처 ${state.centerCount}발</p>`}</section><section class="panel boss-hand"><div class="statusline"><h2>패턴 ${p.hand.length} / ${h.hand}</h2><span class="hint">○ 탄환 · □ 빈 칸 · ★ 제거</span></div>${privateVisible?`<p class="pattern-help">글자는 색, 숫자는 탄환 값, =는 같은 값, ✪는 탄환이 있어야 제거, ·은 조건 없음. ⊙는 조준점, ⊕는 조준점과 탄환, ⊞는 탄환이 필요한 합계 칸, 화살표는 밀기 방향입니다.</p><div class="card-list patterns">${p.hand.map((id,i)=>`<button class="card-choice ${chosenCard===i?'selected':''}" data-pattern="${i}" aria-pressed="${chosenCard===i}" ${act?'':'disabled'}>${patternGrid(id)}<span class="label">${PATTERNS[id].name}</span></button>`).join('')}</div>`:'<p class="hint">패턴을 가렸습니다.</p>'}${chosenCard!==null?`<div class="row" style="margin-top:12px"><button id="discardPattern" class="small" ${act&&p.currentCount===0&&p.hand.length>h.hand?'':'disabled'}>선택 패턴 버리기</button></div>`:''}${privateVisible?bulletDiscard(p.discard??[]):''}</section></div><aside class="stack">${specialBullet(p,act)}<section class="panel"><h2>${state.boss?'보스 차례로':'라운드 준비'}</h2><p class="hint">${state.boss?'현재 주머니를 비우고 방어 패턴을 확인하세요.':'현재 주머니의 탄환을 모두 배치한 뒤 준비 완료하세요.'} 패턴은 최대 ${h.hand}장을 유지합니다.</p>${state.players.length>1?`<h3>가져올 강화</h3><div class="row power-market">${state.powerMarket.map((id,i)=>`<button class="${market===i?'active':''}" data-market="${i}">${POWERUPS[id].name}<small>${POWERUPS[id].effect}</small></button>`).join('')}</div>${p.powerups.length>=3?`<label class="hint">교체할 보유 강화 <select id="replace">${p.powerups.map((id,i)=>`<option value="${i}" ${replace===i?'selected':''}>${POWERUPS[id].name}</option>`).join('')}<option value="3" ${replace===3?'selected':''}>새 강화 버리기</option></select></label>`:''}`:''}<button class="primary" id="end" ${act&&p.currentCount===0&&p.hand.length<=h.hand&&!state.sudden?'':'disabled'} style="margin-top:14px;width:100%">${state.boss?'라운드 종료 · 보스 행동':p.ready?'준비 완료됨':'준비 완료'}</button></section>${p.powerups.length?`<section class="panel"><h2>보유 강화</h2><select id="power"><option value="">강화를 선택하세요</option>${p.powerups.map(id=>`<option value="${id}" ${powerId===id?'selected':''}>${POWERUPS[id].name}</option>`)}</select>${powerId!==null?`<p class="hint">${POWERUPS[powerId].effect}</p>${powerId===3?`<select id="copy">${p.powerups.filter(id=>id!==3).map(id=>`<option value="${id}" ${copyId===id?'selected':''}>${POWERUPS[id].name}</option>`)}</select>`:''}<p class="hint">필요한 총알 1~2개와 빈 목적지를 시야에서 선택하세요.</p><button id="usePower" ${act?'':'disabled'}>강화 사용</button>`:''}</section>`:''}${logs()}</aside></div>`;}
function render(){if(!state)return;if(curtain){shell(`<section class="panel curtain"><h2>${esc(state.players[seat].name)}에게 기기를 넘기세요.</h2><p class="hint">버튼을 누르면 이 플레이어의 손패를 표시합니다.</p><button class="primary" id="reveal">내 화면 열기</button></section>`);app.querySelector('#reveal').onclick=()=>{curtain=false;privateVisible=true;render();};return;}
 if(state.phase==='setup'){
  const body=game==='idolalive'?unitSelection():person().hero===null?'<section class="panel setup">'+heroChooser()+'</section>':'<section class="panel">다른 참가자의 캐릭터 선택을 기다리고 있습니다.</section>';
  shell(players()+body);bindHeroes();bindControls();
  app.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.unit);idolChoice=idolChoice.includes(i)?idolChoice.filter(v=>v!==i):[...idolChoice,i];render();});
  app.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{idolChoice=[[0,1,2],[3,4,5],[6,7,8],[]][Number(b.dataset.preset)];render();});
  app.querySelectorAll('[data-center]').forEach(b=>b.onclick=()=>act({type:'center',id:Number(b.dataset.center),unit:[...idolChoice]}));
  return;
 }
 shell(`${results()}${players()}<div class="row spread" style="margin-bottom:15px"><span class="hint">${online?'온라인 자동 저장 · 재접속 지원':state.boss?'1인 보스전 · 행동마다 자동 저장':game==='bullet'?state.players.length+'인 개인전 · 자동 저장':mode==='ai'?state.players.length+'인 AI전 · 자동 저장':'다인플 · 자동 저장'}</span>${controls()}</div>${game==='idolalive'?idolHtml():bulletHtml()}`);bindControls();
 app.querySelectorAll('[data-first]').forEach(b=>b.onclick=()=>act({type:'order',card:Number(b.dataset.first)}));
 app.querySelector('#end')?.addEventListener('click',()=>act(game==='idolalive'?{type:'end'}:{type:'end',power:market,replace}));
 app.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{const pick=Number(b.dataset.card);if(pick===chosenCard){resetSelection();render();return;}extra=false;chosenCard=pick;replay=null;autoSingers();render();});
 app.querySelectorAll('[data-idol]').forEach(b=>b.onclick=()=>{const id=Number(b.dataset.idol);if(chosenCard===null)act({type:'service',id,asVol});else{singers=singers.includes(id)?singers.filter(i=>i!==id):[...singers,id];render();}});
 app.querySelector('#extra')?.addEventListener('change',e=>extra=e.target.checked);app.querySelector('#asVol')?.addEventListener('change',e=>asVol=e.target.checked);
 const fanTarget=()=>{const value=app.querySelector('#fanTarget')?.value;return value?Number(value):null;};
 app.querySelector('#replay')?.addEventListener('change',e=>{replay=e.target.value===''?null:Number(e.target.value);autoSingers();render();});
 for(const type of ['reserve','bottom','arrange'])app.querySelector('#'+type)?.addEventListener('click',()=>act({type,slot:fanTarget()}));
 app.querySelector('#ability')?.addEventListener('click',()=>act(person().hero===11?{type:'skill',from:Number(app.querySelector('#fromCol').value),to:Number(app.querySelector('#toCol').value)}:{type:'skill',from:cells[0],to:destination}));
 app.querySelectorAll('[data-mark]').forEach(b=>b.onclick=()=>act({type:'skill',marker:Number(b.dataset.mark),to:destination??cells[0]}));
 app.querySelectorAll('[data-mood]').forEach(b=>b.onclick=()=>act({type:'skill',mood:Number(b.dataset.mood)}));
 for(const [id,m]of [['songVol','vol'],['songFan','fan']])app.querySelector('#'+id)?.addEventListener('click',()=>act({type:'song',card:chosenCard,singers,mode:m,extra,asVol,replay,slot:fanTarget(),spotlight:!!app.querySelector('#spotlight')?.checked}));
 app.querySelectorAll('[data-cheer]').forEach(b=>b.onclick=()=>act({type:'cheer',effect:b.dataset.cheer}));app.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>act({type:'event',id:Number(b.dataset.event),card:chosenCard}));
 app.querySelector('#draw')?.addEventListener('click',()=>act({type:'draw'}));app.querySelector('#patternDraw')?.addEventListener('click',()=>act({type:'patternDraw'}));
 app.querySelectorAll('[data-pattern]').forEach(b=>b.onclick=()=>{chosenCard=Number(b.dataset.pattern);cells=[];destination=null;render();});
 app.querySelectorAll('[data-cell]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.cell);if(chosenCard!==null){act({type:'pattern',card:chosenCard,x:i%5,y:Math.floor(i/5)});return;}if(person().board[i]){cells=cells.includes(i)?cells.filter(k=>k!==i):powerId!==null?[...cells.slice(-1),i]:[i];destination=null;}else destination=i;render();});
 app.querySelector('#cancelPattern')?.addEventListener('click',()=>{chosenCard=null;render();});app.querySelector('#clearSelection')?.addEventListener('click',()=>{cells=[];destination=null;render();});
 app.querySelector('#discardPattern')?.addEventListener('click',()=>act({type:'discardPattern',card:chosenCard}));
 for(const [id,drop]of [['move',false],['drop',true]])app.querySelector('#'+id)?.addEventListener('click',()=>act({type:'move',from:cells[0],to:destination,drop}));
 app.querySelectorAll('[data-market]').forEach(b=>b.onclick=()=>{market=Number(b.dataset.market);render();});app.querySelector('#replace')?.addEventListener('change',e=>replace=Number(e.target.value));
 app.querySelector('#power')?.addEventListener('change',e=>{powerId=e.target.value===''?null:Number(e.target.value);chosenCard=null;cells=[];destination=null;const first=person().powerups.find(id=>id!==3);copyId=first??8;render();});app.querySelector('#copy')?.addEventListener('change',e=>copyId=Number(e.target.value));
 app.querySelector('#usePower')?.addEventListener('click',()=>act({type:'power',id:powerId,cells,to:destination,copy:copyId}));
}
function bindControls(){app.querySelector('#backSetup')?.addEventListener('click',()=>{clearTimeout(aiTimer);error='';if(mode!=='hotseat')mode=game==='bullet'?'boss':'ai';selectSeat=0;setup();});app.querySelector('#private')?.addEventListener('click',()=>{privateVisible=!privateVisible;render();});app.querySelector('#seat')?.addEventListener('change',e=>{seat=Number(e.target.value);asVol=false;snapshot();curtain=true;resetSelection();save();render();});}
async function act(action){if(busy)return;busy=true;error='';render();try{if(online){const v=await rpc('boardmate_arcade_action',{p_room_id:roomId,p_expected_revision:revision,p_action:action});if(v.revision>=revision){updateView(v.state,v.seat);revision=v.revision;}sync.textContent='온라인 저장됨';}else{raw=applyAction(raw,seat,action);if(action.type==='center')idolChoice=[0,1,2];if(mode==='hotseat'){if(game==='idolalive'){const next=raw.phase==='setup'?raw.players.findIndex(p=>p.center===null):raw.current;if(next>=0&&next!==seat){seat=next;asVol=false;curtain=true;}}else if(raw.players[seat].ready||raw.players[seat].out){const next=raw.players.findIndex(p=>!p.ready&&!p.out);if(next>=0&&next!==seat){seat=next;curtain=true;}}}snapshot();save();}resetSelection();}catch(e){error=e.message;if(online)await refresh();}finally{busy=false;render();scheduleAi();}}
function scheduleAi(){clearTimeout(aiTimer);if(online||mode!=='ai'||!raw||!state||raw.over)return;const aiSeat=raw.players.findIndex((p,i)=>p.ai&&(game==='idolalive'?raw.phase==='setup'?p.center===null:raw.current===i:!p.out&&!p.ready));if(aiSeat<0)return;aiTimer=setTimeout(()=>{try{const action=aiAction(raw,aiSeat);if(action)raw=applyAction(raw,aiSeat,action);snapshot();save();render();scheduleAi();}catch(e){error='AI 진행 오류: '+e.message;render();}},250);}
async function refresh(){if(!online||refreshing||stopped||state?.over)return;refreshing=true;try{const v=await rpc('boardmate_arcade_view',{p_room_id:roomId});if(v.state&&v.revision>revision){updateView(v.state,v.seat);revision=v.revision;render();}sync.textContent=state?.over?'게임 종료':'온라인 연결됨';if(Date.now()-lastTouch>7000){lastTouch=Date.now();void rpc('touch_boardmate_room',{p_room_id:roomId}).catch(()=>{});}}catch(e){sync.textContent='재연결 대기';error=e.message;const el=document.querySelector('#error');if(el)el.textContent=error;}finally{refreshing=false;}}
async function boot(){document.title=title+' · BoardMate Arena';if(!online){const startMode=params.get('mode');mode=startMode==='hotseat'?'hotseat':game==='bullet'?'boss':'ai';sync.textContent='브라우저 저장';setup();return;}sync.textContent='온라인 연결 중';try{me=await rpc('boardmate_me');const context=await rpc('boardmate_get_room',{p_room_id:roomId});room=context.room;if(room.game!==game)throw Error('게임 종류와 방이 일치하지 않습니다.');const v=await rpc('boardmate_arcade_view',{p_room_id:roomId});if(!v.state){if(room.host_id===me.user_id){const created=await rpc('boardmate_arcade_init',{p_room_id:roomId});state=created.state;revision=created.revision;seat=created.seat;}else{shell('<section class="panel"><h2>방장이 게임을 준비 중입니다.</h2><p class="hint">자동으로 연결합니다.</p></section>');}}else{state=v.state;revision=v.revision;seat=v.seat;}render();sync.textContent='온라인 연결됨';const tick=()=>{if(!document.hidden&&!stopped)void refresh();};setInterval(tick,2500);window.addEventListener('focus',tick);window.addEventListener('online',tick);window.addEventListener('pageshow',tick);document.addEventListener('visibilitychange',tick);window.addEventListener('pagehide',()=>stopped=true);window.addEventListener('pageshow',()=>{stopped=false;tick();});}catch(e){error=e.message;sync.textContent='연결 확인 필요';shell(`<section class="panel"><h2>온라인 게임 연결</h2><p class="hint">게임 방에 입장했는지 확인하세요. 신규 DB에는 <code>SUPABASE_IDOL_BULLET_V11_4_97.sql 및 V11_4_98.sql</code> 적용이 필요합니다.</p><a href="./index.html#/room/${encodeURIComponent(roomId)}">방으로 돌아가기</a></section>`);}}
boot();
