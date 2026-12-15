import {IDOLS,SONGS,EVENTS,FANS,PATTERNS} from './data.js';
export const clone=x=>JSON.parse(JSON.stringify(x));
const need=(yes,message)=>{if(!yes)throw Error(message);};
export function shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const note=(s,message)=>{s.log.push(message);s.log=s.log.slice(-70);};
const index=(n,length)=>Number.isInteger(n)&&n>=0&&n<length;
export function score(p){return p.fans.reduce((v,c)=>v+FANS[c.kind].points,0);}
export function createGame(game,people,{mode='ai'}={},rng=Math.random){
 need(['idolalive','bullet'].includes(game),'지원하지 않는 게임');need(people.length>=1&&people.length<=4,'1~4인 게임입니다.');
 const s={version:1,game,mode,phase:game==='idolalive'?'setup':'play',round:1,current:0,over:false,winners:[],log:[]};
 if(game==='idolalive'){
  s.audienceDeck=shuffle(Array.from({length:people.length>2?56:28},(_,id)=>{let n=id%28;const kind=n<6?0:n<12?1:n<18?2:n<24?3:n<27?4:5;return {id,kind};}),rng);
  s.audience=Array(people.length<=2?3:people.length*2).fill(null);s.reporter=false;s.reportersSeen=[];s.finalRound=false;
  s.players=people.map((p,i)=>({...p,center:null,vol:0,cheer:0,used:[false,false,false],hand:[],deck:shuffle(Array.from({length:18},(_,j)=>j%9),rng),memory:[],discard:[],fans:[],events:[0,1,2],boost:0,magic:false,discount:false,turns:0}));
  refillAudience(s);note(s,'입문 덱: 히요리 · 사키 · 후미노 / 노래 18장 / 이벤트 3장');
 }else{
  s.intensity=1;s.soloCleared=[];s.powerDeck=shuffle(Array.from({length:27},(_,i)=>i%9),rng);s.powerDiscard=[];s.powerMarket=people.length>1?s.powerDeck.splice(0,people.length):[];
  s.center=shuffle(Array.from({length:140},(_,id)=>{const n=id%28;return {id,color:Math.floor(id/28),value:n<8?1:n<16?2:n<24?3:4,star:n%8>=6||n>=26};}),rng);
  s.players=people.map(p=>({...p,life:4,ap:7,board:Array(30).fill(null),hit:[],current:s.center.splice(0,10),incoming:[],hand:[],deck:shuffle(PATTERNS.map((_,i)=>i),rng),discard:[],powerups:[],ready:false,out:false}));
  for(const p of s.players)drawPatterns(p,4,rng);note(s,'에스퍼 볼코바 · 생명력 4 · AP 7 · 패턴 4장 · 시간 제한 없음');
 }return s;
}
function audienceSlots(s,seat){return s.players.length<=2?[0,1,2]:[2*seat+2,2*seat+1,2*seat].map(i=>i%s.audience.length);}
export {audienceSlots};
function reporter(s,c){s.reportersSeen??=[];if(c?.kind===5&&!s.reportersSeen.includes(c.id)){s.audienceDeck.unshift({id:999+s.reportersSeen.length,kind:6});s.reportersSeen.push(c.id);s.reporter=true;}}
function refillAudience(s,order=null){
 if(order){const remaining=order.map(i=>s.audience[i]).filter(Boolean);order.forEach((at,i)=>s.audience[at]=remaining[i]||null);}
 for(const i of order||s.audience.map((_,i)=>i))if(!s.audience[i]&&s.audienceDeck.length){s.audience[i]=s.audienceDeck.pop();reporter(s,s.audience[i]);}
}
function gainCheer(p,n,asVol){if(p.center===1&&asVol)p.vol+=10*n;else p.cheer=Math.min(7,p.cheer+n);}
function collectFans(s,seat,count,asVol){
 const p=s.players[seat],got=[],slots=audienceSlots(s,seat);
 for(let k=0;k<count;k++){
  const at=slots.find(i=>s.audience[i]);const c=at==null?s.audienceDeck.pop():s.audience[at];if(!c)break;
  if(at!=null)s.audience[at]=null;got.push(c);reporter(s,c);
 }
 // Resolve a legal order: cheer, voltage loss, then troublesome fans.
 for(const c of got)if(c.kind===2)gainCheer(p,1,asVol);else if(c.kind===4)p.vol=Math.max(0,p.vol-10);
 const kept=[...got];for(const c of got.filter(c=>c.kind===3)){
  if(!kept.includes(c))continue;const others=kept.filter(k=>k!==c);if(!others.length)continue;
  const max=Math.max(...others.map(k=>FANS[k.kind].points)),back=others.find(k=>FANS[k.kind].points===max);kept.splice(kept.indexOf(back),1);s.audienceDeck.unshift(back);shuffle(s.audienceDeck);
 }
 p.fans.push(...kept);refillAudience(s,slots);note(s,`${p.name}: 팬 ${kept.length}장 획득 · ${score(p)}점`);
}
function drawSongs(p,n){while(n-->0&&p.deck.length)p.hand.push(p.deck.pop());}
function idolEnd(s){s.over=true;s.phase='finished';const best=Math.max(...s.players.map(score));s.winners=s.players.map((p,i)=>score(p)===best?i:-1).filter(i=>i>=0);if(s.mode==='solo')s.winners=best>=20?[0]:[];}
function checkIdol(s){
 if(s.players.length<=2&&s.players.some(p=>score(p)>=20))idolEnd(s);
 if(s.players.length>2&&s.players.some(p=>score(p)>=20))s.finalRound=true;
 if(s.players.every(p=>p.deck.length===0&&p.hand.length===0))idolEnd(s);
}
function payMemory(p,event){
 const cost=Math.max(0,event.cost-(p.discount?2:0));let chosen=[];
 const required=Math.max(0,event.required-(p.discount?2:0));
 for(let i=0;i<p.memory.length&&chosen.length<required;i++)if(SONGS[p.memory[i]].owner===event.owner)chosen.push(i);
 need(chosen.length===required,'해당 아이돌의 추억이 부족합니다.');
 for(let i=0;i<p.memory.length&&chosen.length<cost;i++)if(!chosen.includes(i))chosen.push(i);
 need(chosen.length===cost,'추억이 부족합니다.');p.discard.push(...chosen.map(i=>p.memory[i]));p.memory=p.memory.filter((_,i)=>!chosen.includes(i));p.discount=false;
}
function idolAction(s,seat,a,rng){
 const p=s.players[seat];
 if(s.phase==='setup'){
  need(a.type==='center'&&p.center===null&&index(a.id,3),'센터를 선택하세요.');p.center=a.id;p.vol=IDOLS[a.id].vol+(s.players.length>2||seat===1?10:0);drawSongs(p,IDOLS[a.id].hand);
  if(s.players.every(p=>p.center!==null)){s.phase='play';s.players[0].turns=1;if(s.players.length!==2)drawSongs(s.players[0],1);}return;
 }
 need(s.current===seat,'현재 차례가 아닙니다.');
 if(a.type==='song'){
  need(index(a.card,p.hand.length),'손패를 선택하세요.');const c=SONGS[p.hand[a.card]];
  const singers=Array.isArray(a.singers)?a.singers:[];
  need(singers.length===c.voices&&new Set(singers).size===singers.length&&singers.includes(c.owner)&&singers.every(i=>index(i,3)&&!p.used[i]),'필요한 아이돌이 백스테이지에 있어야 합니다.');
  need(['vol','fan'].includes(a.mode),'노래 모드를 선택하세요.');if(a.mode==='fan')need(p.vol>=c.need,'에너지 볼륨이 부족합니다.');
  if(a.mode==='fan'&&a.extra){need(c.owner===0&&c.voices<=2&&p.vol>=10,'추가 비용을 지불할 수 없습니다.');p.vol-=10;}
  p.hand.splice(a.card,1);singers.forEach(i=>p.used[i]=true);
  note(s,`${p.name}: ${c.name} · ${a.mode==='vol'?'VOL':'팬'}`);
  if(a.mode==='vol'){if(c.owner===2)gainCheer(p,1,a.asVol);p.vol+=c.vol;}
  else{
   if(c.id===5)p.vol+=10;if(c.id===8)gainCheer(p,1,a.asVol);
   const count=c.fans+(p.center===0&&c.voices===3?1:0)+(a.extra?1:0)+p.boost+(p.magic?1:0);p.boost=0;p.magic=false;collectFans(s,seat,count,a.asVol);
  }
  p.memory.push(c.id);p.boost=0;p.magic=false;
 }else if(a.type==='service'){
  need(index(a.id,3)&&!p.used[a.id],'이 아이돌은 이미 행동했습니다.');p.used[a.id]=true;gainCheer(p,1,a.asVol);note(s,`${p.name}: ${IDOLS[a.id].name} 팬 서비스`);
 }else if(a.type==='cheer'){
  const costs={draw:2,discount:3,encore:5};need(Object.hasOwn(costs,a.effect)&&p.cheer>=costs[a.effect],'성원이 부족합니다.');p.cheer-=costs[a.effect];if(p.center===2)p.magic=true;
  if(a.effect==='draw')drawSongs(p,1);else if(a.effect==='discount')p.discount=true;else p.used=[false,false,false];note(s,`${p.name}: 성원 효과 ${a.effect}`);
 }else if(a.type==='event'){
  need(p.events.includes(a.id),'사용 가능한 이벤트가 아닙니다.');const e=EVENTS[a.id];if(a.id===2)need(index(a.card,p.hand.length),'추억에 놓을 손패를 선택하세요.');payMemory(p,e);p.events.splice(p.events.indexOf(a.id),1);
  if(a.id===0)p.boost++;if(a.id===1){s.audienceDeck.push(...s.audience.filter(Boolean));s.audience.fill(null);shuffle(s.audienceDeck,rng);refillAudience(s);}if(a.id===2){p.memory.push(p.hand.splice(a.card,1)[0]);drawSongs(p,1);}note(s,`${p.name}: ${e.name}`);
 }else if(a.type==='end'){
  checkIdol(s);if(s.over)return;
  if((s.finalRound&&seat===s.players.length-1)||(s.mode==='solo'&&p.turns>=8)){idolEnd(s);return;}
  s.current=(seat+1)%s.players.length;if(s.current===0)s.round++;const q=s.players[s.current];q.used=[false,false,false];q.boost=0;q.magic=false;q.discount=false;q.turns++;drawSongs(q,1);note(s,`${q.name}의 ${q.turns}번째 차례`);
 }else throw Error('지원하지 않는 행동');checkIdol(s);
}
function drawPatterns(p,n,rng){while(n-->0){if(!p.deck.length){p.deck=shuffle(p.discard.splice(0),rng);}if(!p.deck.length)break;p.hand.push(p.deck.pop());}}
function takeCenter(s,n){need(s.center.length>=n,'공급처 소진');return s.center.splice(-n,n);}
export function nextAlive(s,seat){for(let k=1;k<=s.players.length;k++){const j=(seat+k)%s.players.length;if(!s.players[j].out)return j;}return seat;}
function clearBullets(s,seat,indices){const p=s.players[seat],got=[];for(const i of indices){if(p.board[i]){got.push(p.board[i]);p.board[i]=null;}}p.ap=Math.min(7,p.ap+got.filter(b=>b.star).length);if(s.players.length===1)s.soloCleared.push(...got);else s.players[nextAlive(s,seat)].incoming.push(...got);return got.length;}
export function patternCells(p,id,x,y){
 const c=PATTERNS[id];if(!c||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+c.w>5||y+c.h>6)return null;
 let equal=null;for(const [dx,dy,kind]of c.req){const b=p.board[(y+dy)*5+x+dx];if(kind==='empty'){if(b)return null;}else{if(!b)return null;if(kind==='3'&&b.value!==3)return null;if(kind==='red'&&b.color!==0)return null;if(kind==='yellow'&&b.color!==3)return null;if(kind==='equal'){if(equal!==null&&equal!==b.value)return null;equal=b.value;}}}
 return c.clear.map(([dx,dy])=>(y+dy)*5+x+dx);
}
function placeBullet(s,p){
 let b=p.current.pop();if(!b){if(s.sudden){need(s.center.length,'공급처 소진');b=s.center.pop();}else return;}
 let n=0,at=-1;for(let y=0;y<6;y++)if(!p.board[y*5+b.color]&&++n===b.value){at=y*5+b.color;break;}
 if(at<0){p.life--;p.hit.push(b);if(p.life<=0)p.ready=true;}else p.board[at]=b;
}
function finishBullet(s){s.over=true;s.phase='finished';}
function cleanupBullet(s,rng){
 if(!s.players.every(p=>p.out||p.ready))return;
 const alive=s.players.map((p,i)=>p.life>0&&!p.out?i:-1).filter(i=>i>=0);
 if(s.players.length===1){if(!alive.length){s.winners=[];s.score=s.round-1;finishBullet(s);return;}}
 else if(alive.length===1){s.winners=alive;finishBullet(s);return;}
 else if(!alive.length){
  const contenders=s.players.map((p,i)=>!p.out?i:-1).filter(i=>i>=0),min=Math.min(...contenders.map(i=>s.players[i].current.length));const tied=contenders.filter(i=>s.players[i].current.length===min);
  if(tied.length===1){s.winners=tied;finishBullet(s);return;}
  s.sudden=true;for(let i=0;i<s.players.length;i++){const p=s.players[i];p.out=!tied.includes(i);p.life=p.out?0:1;p.ready=p.out;p.current.push(...p.incoming.splice(0));}note(s,'서든 데스: 총알 배치만 가능합니다.');return;
 }
 let lost=0;
 for(let i=0;i<s.players.length;i++){const p=s.players[i];if(!p.out&&p.life<=0){lost++;p.out=true;const to=nextAlive(s,i);s.center.push(...p.board.filter(Boolean),...p.hit,...p.current,...s.players[to].incoming);p.board.fill(null);p.hit=[];p.current=[];s.players[to].incoming=p.incoming.splice(0);}}
 s.intensity+=1+lost;s.round++;
 for(const p of s.players)if(!p.out){p.current.push(...p.incoming.splice(0));p.ap=7;p.ready=false;}
 if(s.players.length>1)while(s.powerMarket.length<s.players.length){if(!s.powerDeck.length)s.powerDeck=shuffle(s.powerDiscard.splice(0),rng);if(!s.powerDeck.length)break;s.powerMarket.push(s.powerDeck.pop());}
 note(s,`라운드 ${s.round} · 강도 ${s.intensity}`);
}
function power(s,seat,id,a,rng){const p=s.players[seat],cells=a.cells||[],validCell=i=>index(i,30)&&p.board[i];
 if(id===0){need(cells.length===2&&cells[0]!==cells[1]&&cells.every(validCell),'총알 2개를 선택하세요.');for(const i of cells){s.center.push(p.board[i]);p.board[i]=null;}shuffle(s.center,rng);}
 else if(id===1){need(p.discard.length,'버린 패턴이 없습니다.');p.hand.push(p.discard.pop());}
 else if(id===2){need(validCell(cells[0]),'총알을 선택하세요.');clearBullets(s,seat,[cells[0]]);}
 else if(id===3){need(p.powerups.includes(a.copy)&&a.copy!==3,'복사할 다른 강화 타일을 선택하세요.');power(s,seat,a.copy,a,rng);}
 else if(id===4){need(cells.length===2&&cells[0]!==cells[1]&&cells.every(validCell),'총알 2개를 선택하세요.');[p.board[cells[0]],p.board[cells[1]]]=[p.board[cells[1]],p.board[cells[0]]];}
 else if(id===5){need(p.deck.length||p.discard.length,'뽑을 패턴이 없습니다.');drawPatterns(p,1,rng);}
 else if(id===6){need(validCell(cells[0])&&index(a.to,30)&&!p.board[a.to],'총알과 빈 목적지를 선택하세요.');p.board[a.to]=p.board[cells[0]];p.board[cells[0]]=null;}
 else if(id===7){const k=s.center.findIndex(b=>b.star);need(k>=0,'공급처에 별 총알이 없습니다.');s.players[nextAlive(s,seat)].incoming.push(...s.center.splice(k,1));}
 else if(id===8)p.ap=Math.min(7,p.ap+1);
}
function bulletAction(s,seat,a,rng){
 const p=s.players[seat];need(!p.out&&!p.ready,'라운드를 마쳤거나 탈락했습니다.');if(s.sudden)need(a.type==='draw','서든 데스에서는 총알만 뽑습니다.');
 if(a.type==='draw'){need(p.current.length||s.sudden,'현재 주머니가 비었습니다.');placeBullet(s,p);}
 else if(a.type==='move'){
  need(index(a.from,30)&&p.board[a.from]&&index(a.to,30)&&!p.board[a.to],'총알과 빈 목적지를 선택하세요.');const dx=a.to%5-a.from%5,dy=Math.floor(a.to/5)-Math.floor(a.from/5);need((dx===0)!==(dy===0),'한 방향으로만 이동합니다.');
  const cost=dy<0?-dy*2:dy>0?(a.drop?2:dy):Math.abs(dx);need(p.ap>=cost,'AP가 부족합니다.');p.ap-=cost;p.board[a.to]=p.board[a.from];p.board[a.from]=null;
 }else if(a.type==='pattern'){
  need(index(a.card,p.hand.length),'패턴을 선택하세요.');const cells=patternCells(p,p.hand[a.card],a.x,a.y);need(cells,'패턴 조건에 맞지 않습니다.');const id=p.hand.splice(a.card,1)[0];p.discard.push(id);const n=clearBullets(s,seat,cells);note(s,`${p.name}: ${PATTERNS[id].name} · ${n}발 제거`);
 }else if(a.type==='patternDraw'){need(p.ap>=2&&(p.deck.length||p.discard.length),'AP 또는 패턴이 부족합니다.');p.ap-=2;drawPatterns(p,1,rng);}
 else if(a.type==='discardPattern'){need(p.current.length===0&&p.hand.length>4,'주머니를 비운 뒤 초과 패턴만 버립니다.');need(index(a.card,p.hand.length),'패턴을 선택하세요.');p.discard.push(p.hand.splice(a.card,1)[0]);}
 else if(a.type==='power'){need(p.powerups.includes(a.id),'보유한 강화가 아닙니다.');power(s,seat,a.id,a,rng);p.powerups.splice(p.powerups.indexOf(a.id),1);s.powerDiscard.push(a.id);}
 else if(a.type==='end'){
  need(p.current.length===0,'현재 주머니의 총알을 모두 배치하세요.');need(p.hand.length<=4,'패턴을 4장 이하로 버리세요.');
  if(s.players.length>1&&s.powerMarket.length){need(index(a.power,s.powerMarket.length),'가져올 강화를 선택하세요.');const id=s.powerMarket.splice(a.power,1)[0];let keep=true;if(p.powerups.length>=3){need(index(a.replace,4),'교체하거나 버릴 강화를 선택하세요.');if(a.replace===3){s.powerDiscard.push(id);keep=false;}else s.powerDiscard.push(p.powerups.splice(a.replace,1)[0]);}if(keep)p.powerups.push(id);}
  drawPatterns(p,4-p.hand.length,rng);const n=s.intensity+(s.players.length===1?s.soloCleared.length:0);p.current=takeCenter(s,n);if(s.players.length===1)s.center.push(...s.soloCleared.splice(0));p.ready=true;
 }else throw Error('지원하지 않는 행동');cleanupBullet(s,rng);
}
export function applyAction(state,seat,a,rng=Math.random){
 const s=clone(state);need(!s.over,'종료된 게임입니다.');need(index(seat,s.players.length),'참가자가 아닙니다.');need(a&&typeof a==='object','행동이 필요합니다.');
 if(s.game==='idolalive')idolAction(s,seat,a,rng);else{try{bulletAction(s,seat,a,rng);}catch(e){if(e.message!=='공급처 소진')throw e;s.winners=[];s.reason='공급처 소진 · 무승부';finishBullet(s);}}return s;
}
export function viewGame(s,seat){const v=clone(s);if(v.game==='idolalive'){v.audienceDeckCount=v.audienceDeck.length;delete v.audienceDeck;v.players.forEach((p,i)=>{p.deckCount=p.deck.length;delete p.deck;if(i!==seat){p.handCount=p.hand.length;delete p.hand;}});}else{v.centerCount=v.center.length;delete v.center;v.soloClearedCount=v.soloCleared.length;delete v.soloCleared;delete v.powerDeck;v.players.forEach(p=>{p.currentCount=p.current.length;p.incomingCount=p.incoming.length;delete p.current;delete p.incoming;delete p.deck;});}return v;}
export function aiAction(state,seat){
 const s=viewGame(state,seat),p=s.players[seat];
 if(s.game==='idolalive'){
  if(s.phase==='setup')return {type:'center',id:seat%3};
  if(s.current!==seat||s.over)return null;
  const free=p.used.map((x,i)=>x?-1:i).filter(i=>i>=0),choices=[];
  for(let i=0;i<p.hand.length;i++){const c=SONGS[p.hand[i]];if(!free.includes(c.owner)||free.length<c.voices)continue;const singers=[c.owner,...free.filter(j=>j!==c.owner)].slice(0,c.voices);const fan=p.vol>=c.need;choices.push({type:'song',card:i,singers,mode:fan?'fan':'vol',extra:fan&&c.owner===0&&c.voices<=2,asVol:p.vol<100,value:fan?20+c.fans*4:c.vol/5+c.voices});}
  if(choices.length)return choices.sort((a,b)=>b.value-a.value)[0];
  if(p.events.includes(0)&&p.memory.filter(id=>SONGS[id].owner===0).length>=2&&p.memory.length>=3&&!p.boost&&free.length)return {type:'event',id:0};
  if(p.cheer>=5&&p.hand.length&&!free.length)return {type:'cheer',effect:'encore'};
  if(p.cheer>=2&&p.deckCount&&free.length)return {type:'cheer',effect:'draw'};
  if(free.length)return {type:'service',id:free[0],asVol:p.vol<100};return {type:'end'};
 }
 if(p.out||p.ready||s.over)return null;if(s.sudden)return {type:'draw'};
 let best=null,bestN=0;for(let card=0;card<p.hand.length;card++)for(let y=0;y<6;y++)for(let x=0;x<5;x++){const cells=patternCells(p,p.hand[card],x,y),n=cells?.filter(i=>p.board[i]).length||0;if(n>bestN){bestN=n;best={type:'pattern',card,x,y};}}if(best)return best;
 // Search legal movements that create an immediately useful printed pattern.
 if(p.ap>0){let move=null,efficiency=0;for(let from=0;from<30;from++)if(p.board[from])for(let to=0;to<30;to++)if(!p.board[to]){const dx=to%5-from%5,dy=Math.floor(to/5)-Math.floor(from/5);if((dx===0)===(dy===0))continue;const cost=dy<0?-dy*2:dy>0?Math.min(2,dy):Math.abs(dx);if(cost>p.ap)continue;const q={...p,board:p.board.slice()};q.board[to]=q.board[from];q.board[from]=null;for(const id of p.hand)for(let y=0;y<6;y++)for(let x=0;x<5;x++){const c=patternCells(q,id,x,y),value=c?.filter(i=>q.board[i]).length||0;if(value/cost>efficiency){efficiency=value/cost;move={type:'move',from,to,drop:dy>1};}}}if(move)return move;}
 if(p.powerups.includes(2)){const at=p.board.findLastIndex(Boolean);if(at>=0)return {type:'power',id:2,cells:[at]};}
 if(p.currentCount)return {type:'draw'};
 if(p.hand.length>4)return {type:'discardPattern',card:0};
 return {type:'end',power:0,replace:0};
}
