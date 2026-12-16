import {BOSSES,bossPatterns,bossProfile,bossBonus,bossRound,bossForbidden,sendBoss,startBoss} from './boss.js?v=11.4.100';
export {BOSSES,bossPatterns,bossProfile,bossForbidden};
import {IDOLS,SONGS,EVENTS,FANS,PATTERNS,HEROES} from './data.js?v=11.4.100';
export const clone=x=>JSON.parse(JSON.stringify(x));
const need=(yes,message)=>{if(!yes)throw Error(message);};
export function shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const note=(s,message)=>{s.log.push(message);s.log=s.log.slice(-70);};
const index=(n,length)=>Number.isInteger(n)&&n>=0&&n<length;
export function score(p){return p.fans.reduce((v,c)=>v+(c.kind===7?(p.unit?.includes(6)?1:0):FANS[c.kind].points),0);}
export function createGame(game,people,{mode='ai',boss,count=2}={},rng=Math.random){
 need(['idolalive','bullet'].includes(game),'지원하지 않는 게임');need(people.length>=1&&people.length<=4,'1~4인 게임입니다.');
 const soloAI=game==='idolalive'&&(people.length===1||mode==='solo');
 if(soloAI){
  if(people.length>1)count=people.length;
  need((mode==='solo'||mode==='ai')&&[2,3,4].includes(count),'AI를 포함해 총 2~4명입니다.');
  mode='ai';
  people=[people[0],...Array.from({length:count-1},(_,i)=>({name:'AI '+(i+1),user_id:'local-'+(i+1),ai:true}))];
 }
 if(mode==='boss'||game==='bullet'&&mode==='solo')need(game==='bullet'&&people.length===1,'보스전은 1인 전용입니다.');
 if(['hotseat','online'].includes(mode))need(people.length>=2,'다인플은 2~4명입니다.');
 const s={version:1,game,mode,phase:game==='idolalive'?'setup':'play',round:1,current:0,over:false,winners:[],log:[]};
 if(game==='idolalive'){
  s.audienceDeck=shuffle(Array.from({length:people.length>2?56:28},(_,id)=>{let n=id%28;const kind=n<6?0:n<12?1:n<18?2:n<24?3:n<27?4:5;return {id,kind};}),rng);
  s.audience=Array(people.length<=2?3:people.length*2).fill(null);s.reporter=false;s.reportersSeen=[];s.finalRound=false;
  s.players=people.map((p,i)=>({...p,center:null,vol:0,cheer:0,used:[false,false,false],hand:[],deck:shuffle(Array.from({length:18},(_,j)=>j%9),rng),memory:[],discard:[],fans:[],events:[0,1,2],boost:0,magic:false,discount:false,turns:0}));
  refillAudience(s);note(s,'유닛 3명과 센터를 선택하세요.');
  if(soloAI)for(let i=1;i<people.length;i++){
   const unit=shuffle(IDOLS.map((_,j)=>j),rng).slice(0,3);
   idolAction(s,i,{type:'center',unit,id:unit[0]},rng);
  }
 }else{
  s.intensity=1;s.soloCleared=[];s.powerDeck=shuffle(Array.from({length:27},(_,i)=>i%9),rng);s.powerDiscard=[];s.powerMarket=people.length>1?s.powerDeck.splice(0,people.length):[];
  s.center=shuffle(Array.from({length:140},(_,id)=>{const n=id%28;return {id,color:Math.floor(id/28),value:n<8?1:n<16?2:n<24?3:4,star:n%8>=6||n>=26};}),rng);
  s.players=people.map(p=>({...p,life:4,ap:7,board:Array(30).fill(null),hit:[],current:s.center.splice(0,10),incoming:[],hand:[],deck:[],discard:[],powerups:[],ready:false,out:false}));
  for(const p of s.players)assignHero(p,p.hero??0,rng);
  if(people.length===1)startBoss(s,boss??BOSSES.find(c=>c.hero!==s.players[0].hero).hero,rng);
  else note(s,'시간 제한 없는 개인전 · 캐릭터별 패턴 덱');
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
function collectFans(s,seat,count,asVol,pick=null){
 const p=s.players[seat],got=[],slots=audienceSlots(s,seat);
 for(let k=0;k<count;k++){
  const at=slots.find(i=>s.audience[i]?.id===pick&&[seat,undefined].includes(s.audience[i].reserved))??slots.find(i=>s.audience[i]&&[seat,undefined].includes(s.audience[i].reserved));const c=at==null?s.audienceDeck.pop():s.audience[at];if(!c)break;
  if(at!=null)s.audience[at]=null;delete c.reserved;got.push(c);reporter(s,c);
 }
 // Resolve a legal order: cheer, voltage loss, then troublesome fans.
 for(const c of got.filter(c=>!c.muted))if(c.kind===2)gainCheer(p,1,asVol);else if(c.kind===4)p.vol=Math.max(0,p.vol-10);
 const kept=[...got];for(const c of got.filter(c=>!c.muted&&c.kind===3)){
  if(!kept.includes(c))continue;const others=kept.filter(k=>k!==c);if(!others.length)continue;
  const max=Math.max(...others.map(k=>FANS[k.kind].points)),back=others.find(k=>FANS[k.kind].points===max);kept.splice(kept.indexOf(back),1);s.audienceDeck.unshift(back);shuffle(s.audienceDeck);
 }
 for(const c of got)delete c.muted;p.fans.push(...kept);refillAudience(s,slots);note(s,`${p.name}: 팬 ${kept.length}장 획득 · ${score(p)}점`);
}
function drawSongs(p,n){while(n-->0&&p.deck.length)p.hand.push(p.deck.pop());}
function idolEnd(s){s.over=true;s.phase='finished';const best=Math.max(...s.players.map(score));s.winners=s.players.map((p,i)=>score(p)===best?i:-1).filter(i=>i>=0);if(s.mode==='solo')s.winners=best>=20?[0]:[];}
function checkIdol(s){
 if(s.players.length<=2&&s.players.some(p=>score(p)>=20))idolEnd(s);
 if(s.players.length>2&&s.players.some(p=>score(p)>=20))s.finalRound=true;
 if(s.players.every(p=>p.deck.length===0&&p.hand.length===0))idolEnd(s);
}
function payMemory(p,event){
 const drinks=Math.min(p.drinks||0,Math.max(0,event.cost-(p.discount?2:0)));if(drinks)p.drinks-=drinks;
 const cost=Math.max(0,event.cost-(p.discount?2:0)-drinks);let chosen=[];
 const required=Math.max(0,event.required-(p.discount?2:0)-drinks);
 for(let i=0;i<p.memory.length&&chosen.length<required;i++)if(SONGS[p.memory[i]].owner===event.owner)chosen.push(i);
 need(chosen.length===required,'해당 아이돌의 추억이 부족합니다.');
 for(let i=0;i<p.memory.length&&chosen.length<cost;i++)if(!chosen.includes(i))chosen.push(i);
 need(chosen.length===cost,'추억이 부족합니다.');p.discard.push(...chosen.map(i=>p.memory[i]));p.memory=p.memory.filter((_,i)=>!chosen.includes(i));p.discount=false;
}
export function members(p){return p.unit||[0,1,2];}
function idle(p){return Array.from({length:Math.max(...members(p))+1},(_,i)=>!members(p).includes(i));}
function enterTurn(p){
 p.used=idle(p);p.turns++;p.opening=true;p.refrain=false;p.recharged=false;
 p.boost=0;p.magic=false;p.discount=false;
 if(p.center===8)gainCheer(p,1,false);
}
function metal(s){
 const ids=[...s.players.flatMap(q=>q.fans),...s.audience,...s.audienceDeck].filter(c=>c?.kind===7).map(c=>c.id);
 for(let id=2000;id<2006;id++)if(!ids.includes(id)){s.audienceDeck.push({id,kind:7});return;}
}
function idolAction(s,seat,a,rng){
 const p=s.players[seat];
 if(s.phase==='setup'){
  const unit=a.unit===undefined?[0,1,2]:a.unit;
  need(Array.isArray(unit)&&unit.length===3&&unit.every(i=>index(i,IDOLS.length))&&new Set(unit).size===3,'서로 다른 아이돌 3명을 선택하세요.');
  need(a.type==='center'&&p.center===null&&unit.includes(a.id),'유닛 안에서 센터를 선택하세요.');
  p.unit=[...unit];p.used=idle(p);
  if(unit.join(',')!=='0,1,2')p.deck=shuffle(unit.flatMap(i=>[0,1,2,0,1,2].map(j=>i*3+j)),rng);
  p.center=a.id;p.vol=IDOLS[a.id].vol+(s.players.length>2||seat===1?10:0);if(a.id===3)p.cheer=1;drawSongs(p,IDOLS[a.id].hand);
  note(s,p.name+' · 센터 '+IDOLS[a.id].name);
  if(s.players.every(p=>p.center!==null)){s.phase='play';enterTurn(s.players[0]);if(s.players.length!==2)drawSongs(s.players[0],1);}return;
 }
 need(s.current===seat,'현재 차례가 아닙니다.');
 const opening=p.opening;p.opening=false;
 const valid=i=>audienceSlots(s,seat).includes(i)&&s.audience[i]&&[seat,undefined].includes(s.audience[i].reserved);
 if(a.type==='reserve'){
  need(p.center===3&&p.cheer&&valid(a.slot)&&!s.audience.some(c=>c?.reserved===seat),'독점할 관객과 성원 1개가 필요합니다.');p.cheer--;s.audience[a.slot].reserved=seat;
 }else if(a.type==='bottom'){
  need(p.center===4&&opening&&s.audienceDeck.length,'차례를 시작할 때만 가능합니다.');s.audienceDeck.unshift(s.audienceDeck.pop());
 }else if(a.type==='arrange'){
  need(p.center===5&&opening&&p.memory.length>=10&&valid(a.slot),'추억 10장과 관객이 필요합니다.');collectFans(s,seat,1,false,s.audience[a.slot].id);
 }else if(a.type==='song'){
  need(index(a.card,p.hand.length),'손패를 선택하세요.');
  const replay=a.replay!=null;
  if(replay)need(p.center===6&&!p.refrain&&index(a.replay,p.discard.length),'리프레인을 사용할 수 없습니다.');
  const c=SONGS[replay?p.discard[a.replay]:p.hand[a.card]];
  const singers=Array.isArray(a.singers)?a.singers:[];
  need(singers.length===c.voices&&new Set(singers).size===singers.length&&singers.includes(c.owner)&&singers.every(i=>members(p).includes(i)&&!p.used[i]),'필요한 아이돌이 백스테이지에 있어야 합니다.');
  need(['vol','fan'].includes(a.mode),'노래 모드를 선택하세요.');if(a.mode==='fan')need(p.vol>=c.need,'에너지 볼륨이 부족합니다.');
  if(a.mode==='fan'&&a.extra){need(c.owner===0&&c.voices<=2&&p.vol>=10,'추가 비용을 지불할 수 없습니다.');p.vol-=10;}
  if(replay){p.refrain=true;p.discard.splice(a.replay,1);p.discard.push(p.hand[a.card]);}
  p.hand.splice(a.card,1);singers.forEach(i=>p.used[i]=true);
  note(s,`${p.name}: ${c.name} · ${a.mode==='vol'?'VOL':'팬'}`);
  if(c.owner===7&&(a.mode==='vol'||c.voices===3))p.drinks=(p.drinks||0)+1;
  if(c.owner===6&&((c.voices===3)===(a.mode==='vol'))&&a.metal!==false)metal(s);
  if(a.mode==='vol'){
   if(c.owner===2)gainCheer(p,1,a.asVol);
   if(c.owner===4||c.id===17&&singers.includes(4))drawSongs(p,1);
   p.vol+=c.vol;
  }
  else{
   if(c.id===5)p.vol+=10;if(c.id===8)gainCheer(p,1,a.asVol);
   let count=c.fans+(p.center===0&&c.voices===3?1:0)+(a.extra?1:0)+p.boost+(p.magic?1:0);
   if(c.id===20&&p.fans.filter(f=>f.kind===7).length>=2)count++;
   if(c.owner===5||c.id===14&&singers.includes(5))for(const q of s.players)if(q!==p&&q.fans.length)s.audienceDeck.unshift(q.fans.pop());
   let pick=null;
   if(c.owner===3&&c.voices<3&&a.slot!=null){
    need(valid(a.slot)&&(! (c.id===9)||p.cheer>0),'선택 가능한 관객과 성원을 확인하세요.');
    if(c.id===9)p.cheer--;count=1;pick=s.audience[a.slot].id;
   }
   if(c.id===11&&a.spotlight){
    const pool=audienceSlots(s,seat).filter(valid).map(i=>s.audience[i]).concat(s.audienceDeck.splice(-2).reverse());
    const best=pool.slice().sort((a,b)=>FANS[b.kind].points-FANS[a.kind].points).slice(0,2);
    const slots=audienceSlots(s,seat).filter(valid);
    const ordered=best.concat(pool.filter(c=>!best.includes(c)));
    for(const i of slots)s.audience[i]=ordered.shift();s.audienceDeck.push(...ordered.reverse());count=2;
   }
   if(c.owner===8&&a.slot!=null){need(valid(a.slot)&&(c.voices===3||p.fans.length>=3),'관객 효과를 지울 수 없습니다.');s.audience[a.slot].muted=true;}
   p.boost=0;p.magic=false;collectFans(s,seat,count,a.asVol,pick);
  }
  if(replay)p.deck.unshift(c.id);else p.memory.push(c.id);p.boost=0;p.magic=false;
 }else if(a.type==='service'){
  need(members(p).includes(a.id)&&!p.used[a.id],'이 아이돌은 이미 행동했습니다.');p.used[a.id]=true;gainCheer(p,1,a.asVol);note(s,`${p.name}: ${IDOLS[a.id].name} 팬 서비스`);
 }else if(a.type==='cheer'){
  const costs={draw:2,discount:3,encore:5};need(Object.hasOwn(costs,a.effect)&&p.cheer>=costs[a.effect],'성원이 부족합니다.');p.cheer-=costs[a.effect];if(p.center===2)p.magic=true;
  if(a.effect==='draw')drawSongs(p,1);else if(a.effect==='discount')p.discount=true;else p.used=idle(p);note(s,`${p.name}: 성원 효과 ${a.effect}`);
 }else if(a.type==='event'){
  need(p.events.includes(a.id),'사용 가능한 이벤트가 아닙니다.');const e=EVENTS[a.id];if(a.id===2)need(index(a.card,p.hand.length),'추억에 놓을 손패를 선택하세요.');payMemory(p,e);
  if(p.center===7&&!p.recharged){const i=members(p).find(i=>p.used[i]);if(i!==undefined){p.used[i]=false;p.recharged=true;}}
  p.events.splice(p.events.indexOf(a.id),1);
  if(a.id===0)p.boost++;if(a.id===1){for(const c of s.audience)if(c)delete c.reserved;s.audienceDeck.push(...s.audience.filter(Boolean));s.audience.fill(null);shuffle(s.audienceDeck,rng);refillAudience(s);}if(a.id===2){p.memory.push(p.hand.splice(a.card,1)[0]);drawSongs(p,1);}note(s,`${p.name}: ${e.name}`);
 }else if(a.type==='end'){
  checkIdol(s);if(s.over)return;
  if((s.finalRound&&seat===s.players.length-1)||(s.mode==='solo'&&p.turns>=8)){idolEnd(s);return;}
  for(const c of [...s.audience,...s.audienceDeck])if(c)delete c.muted;
  s.current=(seat+1)%s.players.length;if(s.current===0)s.round++;const q=s.players[s.current];enterTurn(q);drawSongs(q,1);note(s,`${q.name}의 ${q.turns}번째 차례`);
 }else throw Error('지원하지 않는 행동');checkIdol(s);
}
export function profile(p){return HEROES[p.hero??0];}
function assignHero(p,id,rng){
 need(index(id,HEROES.length),'캐릭터를 선택하세요.');
 const h=HEROES[id];p.hero=id;p.ap=h.ap;p.life=h.life;p.deck=shuffle(h.deck.slice(),rng);p.hand=[];p.combo=0;
 if(id===2)p.markers=[12];if(id===4)p.markers=[11,13];if(id===11)p.colors=[0,1,2,3,4];if(id===13)p.die=1+Math.floor(rng()*6);if(id===14)p.mood=0;
 drawPatterns(p,h.hand,rng);
}
function drawPatterns(p,n,rng){while(n-->0){if(!p.deck.length){p.deck=shuffle(p.discard.splice(0),rng);}if(!p.deck.length)break;p.hand.push(p.deck.pop());}}
function takeCenter(s,n){need(s.center.length>=n,'공급처 소진');return s.center.splice(-n,n);}
export function nextAlive(s,seat){for(let k=1;k<=s.players.length;k++){const j=(seat+k)%s.players.length;if(!s.players[j].out)return j;}return seat;}
function clearBullets(s,seat,indices){
 const p=s.players[seat],got=[];
 for(const i of indices)if(p.board[i]){got.push(p.board[i]);p.board[i]=null;}
 const stars=got.filter(b=>b.star&&!b.wild&&!b.blank&&!bossForbidden(s,b)).length;
 p.ap=Math.min(profile(p).ap,p.ap+stars);
 if(s.boss)sendBoss(s,got);
 else{
  for(const b of got)delete b.wild;
  if(s.players.length===1)s.soloCleared.push(...got);
  else s.players[nextAlive(s,seat)].incoming.push(...got);
 }
 return got.length;
}
function pushResult(p,c,x,y){
 const board=p.board.slice(),cleared=[];
 const jobs=c.push.map(([dx,dy,k])=>({x:x+dx,y:y+dy,k,b:board[(y+dy)*5+x+dx]})).filter(j=>j.b);
 for(const j of jobs)board[j.y*5+j.x]=null;
 for(const j of jobs){
  const dx='<↖'.includes(j.k)?-1:'>↗'.includes(j.k)?1:0,dy='^↖↗'.includes(j.k)?-1:0;
  let b=j.b,tx=j.x,ty=j.y;
  while(b){tx+=dx;ty+=dy;if(tx<0||tx>4||ty<0){cleared.push(b);break;}const at=ty*5+tx;[board[at],b]=[b,board[at]];}
 }
 return {board,cleared};
}
export function patternCells(p,id,x,y){
 const c=PATTERNS[id];if(!c||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+c.w>5||y+c.h>6)return null;
 const at=(dx,dy)=>(y+dy)*5+x+dx;
 if(c.columns){
  const hits=[];if(y!==0)return null;
  for(let i=0;i<c.w;i++){
   const col=[5,4,3,2,1,0].map(row=>row*5+x+i).filter(k=>p.board[k]);
   if(c.columns[i]!==null&&col.length!==c.columns[i])return null;
   hits.push(...col.slice(0,c.clear.filter(([dx])=>dx===i).length));
  }
  return hits;
 }
 let equal=null,total=0;
 for(const [dx,dy,kind]of c.req){
  const i=at(dx,dy),b=p.board[i],marker=p.markers?.includes(i);
  if(kind==='target'||kind==='scope'){if(!marker||kind==='target'&&!b)return null;continue;}
  if(kind==='empty'){if(b||p.hero===2&&marker)return null;continue;}
  if(kind==='sum'||kind==='add'){if(!b&&kind==='add')return null;total+=b?.blank?0:(b?.value||0);continue;}
  if(!b){if(p.hero===2&&marker&&kind==='any')continue;return null;}
  if(b.blank&&kind!=='any'&&kind!=='both')return null;
  const color=['red','blue','green','yellow','pink'].indexOf(kind);
  if(color!==-1&&!b.wild&&b.color!==color)return null;
  if(/^[1-4]$/.test(kind)&&(b.wild||b.value!==Number(kind))&&!(p.hero===5&&b.value===3))return null;
  if(kind==='equal'){if(b.wild||!b.value||equal!==null&&equal!==b.value)return null;equal=b.value;}
 }
 if(p.hero===3){
  const hits=[];if(total<6)return null;
  for(let i=29;i>=0&&hits.length<(total<10?2:3);i--)if(p.board[i]&&(total>=13||i%5<x||i%5>=x+c.w||Math.floor(i/5)<y||Math.floor(i/5)>=y+c.h))hits.push(i);
  return hits;
 }
 if(c.push?.length)return pushResult(p,c,x,y).cleared.map(b=>p.board.indexOf(b));
 const hits=c.clear.map(([dx,dy])=>at(dx,dy));
 if(c.also)hits.push(at(...c.also));
 if(p.hero===5&&p.combo===2)for(let i=0;i<30;i++)if(p.board[i]?.value===3&&!p.board[i].blank&&!hits.includes(i))hits.push(i);
 if(p.hero===14&&p.mood===1){const i=p.board.findLastIndex((b,k)=>b?.value===2&&!b.blank&&!hits.includes(k));if(i>=0)hits.push(i);}
 return hits;
}
function placeBullet(s,p,forcedColor){
 let b=p.current.pop();if(!b){if(s.sudden){need(s.center.length,'공급처 소진');b=s.center.pop();}else return;}
 const color=forcedColor??b.color,col=p.colors?p.colors.indexOf(color):color;
 let n=0,at=-1;for(let y=0;y<6;y++)if(!p.board[y*5+col]&&!(p.hero===2&&p.markers.includes(y*5+col))&&++n===(p.hero===14&&p.mood===3?4:b.value)+(s.boss?.depth||0)){at=y*5+col;break;}
 if(at<0){
  if(p.hero===7&&PATTERNS[p.discard.at(-1)]?.shield===b.color){if(s.boss)sendBoss(s,[b]);else if(s.players.length===1)s.soloCleared.push(b);else s.players[nextAlive(s,s.players.indexOf(p))].incoming.push(b);}
  else if(p.hero===14&&p.mood===2&&b.value===3)s.center.unshift(b);
  else{p.life--;p.hit.push(b);if(p.life<=0)p.ready=true;}
 }else p.board[at]=b;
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
 for(let i=0;i<s.players.length;i++){const p=s.players[i];if(!p.out&&p.life<=0){lost++;p.out=true;for(const b of p.board)if(b)delete b.wild;const to=nextAlive(s,i);s.center.push(...p.board.filter(Boolean),...p.hit,...p.current,...s.players[to].incoming);p.board.fill(null);p.hit=[];p.current=[];s.players[to].incoming=p.incoming.splice(0);}}
 s.intensity+=1+lost;s.round++;
 for(const p of s.players)if(!p.out){p.current.push(...p.incoming.splice(0));p.ap=profile(p).ap;p.combo=0;if(p.hero===13)p.die=1+Math.floor(rng()*6);p.ready=false;}
 if(s.players.length>1)while(s.powerMarket.length<s.players.length){if(!s.powerDeck.length)s.powerDeck=shuffle(s.powerDiscard.splice(0),rng);if(!s.powerDeck.length)break;s.powerMarket.push(s.powerDeck.pop());}
 note(s,`라운드 ${s.round} · 강도 ${s.intensity}`);
}
function power(s,seat,id,a,rng){const p=s.players[seat],cells=a.cells||[],validCell=i=>index(i,30)&&p.board[i];
 if(id===0){need(cells.length===2&&cells[0]!==cells[1]&&cells.every(validCell),'총알 2개를 선택하세요.');for(const i of cells){delete p.board[i].wild;s.center.push(p.board[i]);p.board[i]=null;}shuffle(s.center,rng);}
 else if(id===1){need(p.discard.length,'버린 패턴이 없습니다.');p.hand.push(p.discard.pop());}
 else if(id===2){need(validCell(cells[0]),'총알을 선택하세요.');clearBullets(s,seat,[cells[0]]);}
 else if(id===3){need(p.powerups.includes(a.copy)&&a.copy!==3,'복사할 다른 강화 타일을 선택하세요.');power(s,seat,a.copy,a,rng);}
 else if(id===4){need(cells.length===2&&cells[0]!==cells[1]&&cells.every(validCell),'총알 2개를 선택하세요.');[p.board[cells[0]],p.board[cells[1]]]=[p.board[cells[1]],p.board[cells[0]]];}
 else if(id===5){need(p.deck.length||p.discard.length,'뽑을 패턴이 없습니다.');drawPatterns(p,1,rng);}
 else if(id===6){need(validCell(cells[0])&&index(a.to,30)&&!p.board[a.to]&&!(p.hero===2&&p.markers.includes(a.to)),'총알과 빈 목적지를 선택하세요.');p.board[a.to]=p.board[cells[0]];p.board[cells[0]]=null;}
 else if(id===7){const k=s.center.findIndex(b=>b.star);need(k>=0,'공급처에 별 총알이 없습니다.');s.players[nextAlive(s,seat)].incoming.push(...s.center.splice(k,1));}
 else if(id===8)p.ap=Math.min(profile(p).ap,p.ap+1);
}
function bulletAction(s,seat,a,rng){
 const p=s.players[seat];
 if(s.phase==='setup'){need(a.type==='hero'&&p.hero===null,'캐릭터를 선택하세요.');assignHero(p,a.id,rng);if(s.players.every(q=>q.hero!=null))s.phase='play';return;}
 const h=profile(p),startAP=p.ap;need(!p.out&&!p.ready,'라운드를 마쳤거나 탈락했습니다.');if(s.sudden)need(a.type==='draw','서든 데스에서는 총알만 뽑습니다.');
 if(a.type==='order'){
  const active=s.boss?.active;need(active&&index(a.card,active.length)&&a.card>0,'처리할 패턴을 선택하세요.');
  active.unshift(...active.splice(a.card,1));return;
 }
 if(a.type==='draw'){need(p.current.length||s.sudden,'현재 주머니가 비었습니다.');placeBullet(s,p);}
 else if(a.type==='skill'){
  const i=a.from,j=a.to,b=index(i,30)&&p.board[i];
  if(p.hero===1){need(b&&!b.wild&&!b.blank&&p.ap>=1,'뒤집을 탄환과 AP가 필요합니다.');p.ap--;b.wild=true;}
  else if(p.hero===2||p.hero===4){const k=p.hero===2?0:a.marker;need(index(k,p.markers.length)&&p.ap&&index(j,30)&&!p.markers.includes(j)&&(!p.board[j]||p.hero===4),'마커를 옮길 칸을 선택하세요.');p.ap--;p.markers[k]=j;}
  else if(p.hero===8){need(b&&p.discard.length>=2,'버린 패턴 2장과 탄환을 선택하세요.');p.discard.splice(-2);clearBullets(s,seat,[i]);}
  else if(p.hero===11){need(p.ap&&index(i,5)&&index(j,5)&&i!==j,'서로 다른 두 열을 선택하세요.');p.ap--;[p.colors[i],p.colors[j]]=[p.colors[j],p.colors[i]];}
  else if(p.hero===13){need(p.ap,'AP가 부족합니다.');p.ap--;p.die=1+Math.floor(rng()*6);}
  else if(p.hero===14){need(index(a.mood,4)&&p.combo===0&&p.ap===h.ap,'라운드 시작에 기분을 고르세요.');p.mood=a.mood;}
  else throw Error('사용할 수 없는 능력입니다.');
 }
 else if(a.type==='move'){
  need(index(a.from,30)&&p.board[a.from]&&index(a.to,30)&&!p.board[a.to],'총알과 빈 목적지를 선택하세요.');const dx=a.to%5-a.from%5,dy=Math.floor(a.to/5)-Math.floor(a.from/5);const diagonal=p.hero===1&&Math.abs(dx)===Math.abs(dy),free=p.hero===14&&p.mood===0&&!p.board[a.from].blank&&p.board[a.from].value===1;
  need(((dx===0)!==(dy===0)||diagonal||free)&&!(p.hero===2&&p.markers.includes(a.to)),'한 방향으로만 이동합니다.');
  const cost=free?1:Math.max(1,(diagonal?Math.abs(dx):dy<0?-dy*(p.hero===15?1:2):dy>0?(a.drop?2:dy):Math.abs(dx))-(p.hero===13&&p.die>=4?1:0));need(p.ap>=cost,'AP가 부족합니다.');p.ap-=cost;p.board[a.to]=p.board[a.from];p.board[a.from]=null;
 }else if(a.type==='pattern'){
  need(index(a.card,p.hand.length),'패턴을 선택하세요.');const cells=patternCells(p,p.hand[a.card],a.x,a.y);need(cells,'패턴 조건에 맞지 않습니다.');const id=p.hand.splice(a.card,1)[0];p.discard.push(id);const pushed=PATTERNS[id].push?.length?pushResult(p,PATTERNS[id],a.x,a.y):null;
  const n=clearBullets(s,seat,cells);if(pushed)p.board=pushed.board;p.combo=(p.combo||0)+1;
  if(p.hero===10&&p.deck.length)drawPatterns(p,1,rng);
  note(s,`${p.name}: ${PATTERNS[id].name} · ${n}발 제거`);
 }else if(a.type==='patternDraw'){const price=p.hero===9?1:p.hero===15?4:2;need(p.hero!==10&&p.ap>=price&&(p.deck.length||p.discard.length),'AP 또는 패턴이 부족합니다.');p.ap-=price;drawPatterns(p,p.hero===15?3:1,rng);}
 else if(a.type==='discardPattern'){need(p.current.length===0&&p.hand.length>h.hand,'주머니를 비운 뒤 초과 패턴만 버립니다.');need(index(a.card,p.hand.length),'패턴을 선택하세요.');p.discard.push(p.hand.splice(a.card,1)[0]);}
 else if(a.type==='power'){need(p.powerups.includes(a.id),'보유한 강화가 아닙니다.');power(s,seat,a.id,a,rng);p.powerups.splice(p.powerups.indexOf(a.id),1);s.powerDiscard.push(a.id);}
 else if(a.type==='end'){
  need(p.current.length===0,'현재 주머니의 총알을 모두 배치하세요.');need(p.hand.length<=h.hand,'초과 패턴을 버리세요.');
  if(p.hero===10&&p.combo){const count=p.combo>=10?14:p.combo>=7?10:p.combo>=4?7:5;clearBullets(s,seat,Array.from({length:30},(_,i)=>29-i).filter(i=>p.board[i]).slice(0,count));p.deck=shuffle(p.deck.concat(p.discard.splice(0)),rng);}
  if(s.players.length>1&&s.powerMarket.length){need(index(a.power,s.powerMarket.length),'가져올 강화를 선택하세요.');const id=s.powerMarket.splice(a.power,1)[0];let keep=true;if(p.powerups.length>=3){need(index(a.replace,4),'교체하거나 버릴 강화를 선택하세요.');if(a.replace===3){s.powerDiscard.push(id);keep=false;}else s.powerDiscard.push(p.powerups.splice(a.replace,1)[0]);}if(keep)p.powerups.push(id);}
  drawPatterns(p,h.hand-p.hand.length,rng);
  if(s.boss){bossRound(s,rng,placeBullet,h.ap);return;}
  const n=s.intensity+(s.players.length===1?s.soloCleared.length:0);p.current=takeCenter(s,n);if(s.players.length===1)s.center.push(...s.soloCleared.splice(0));p.ready=true;
 }else throw Error('지원하지 않는 행동');
 if(s.boss){
  if(!p.life)bossRound(s,rng,placeBullet,h.ap);
  else bossBonus(s,Math.max(0,startAP-p.ap));
  return;
 }
 cleanupBullet(s,rng);
}
export function applyAction(state,seat,a,rng=Math.random){
 const s=clone(state);need(!s.over,'종료된 게임입니다.');need(index(seat,s.players.length),'참가자가 아닙니다.');need(a&&typeof a==='object','행동이 필요합니다.');
 if(s.game==='idolalive')idolAction(s,seat,a,rng);else{try{bulletAction(s,seat,a,rng);}catch(e){if(e.message!=='공급처 소진')throw e;s.winners=[];s.reason='공급처 소진 · 무승부';finishBullet(s);}}return s;
}
export function viewGame(s,seat){const v=clone(s);if(v.game==='idolalive'){if(s.current===seat&&s.players[seat].center===4&&s.players[seat].opening)v.peek=s.audienceDeck.at(-1)?.kind;
 v.audienceDeckCount=v.audienceDeck.length;delete v.audienceDeck;v.players.forEach((p,i)=>{p.deckCount=p.deck.length;delete p.deck;if(i!==seat){p.handCount=p.hand.length;delete p.hand;}});}else{v.centerCount=v.center.length;delete v.center;v.soloClearedCount=v.soloCleared.length;delete v.soloCleared;delete v.powerDeck;if(v.boss){v.boss.remaining=v.boss.deck.length;delete v.boss.deck;}v.players.forEach(p=>{p.currentCount=p.current.length;p.incomingCount=p.incoming.length;delete p.current;delete p.incoming;delete p.deck;});}return v;}
export function aiAction(state,seat){
 const s=viewGame(state,seat),p=s.players[seat];
 if(s.game==='idolalive'){
  if(s.phase==='setup'){const unit=p.ai?shuffle(IDOLS.map((_,i)=>i)).slice(0,3):[0,1,2];return {type:'center',id:unit[seat%3],unit};}
  if(s.current!==seat||s.over)return null;
  if(p.center===5&&p.opening&&p.memory.length>=10){const slot=audienceSlots(s,seat).find(i=>s.audience[i]&&[seat,undefined].includes(s.audience[i].reserved));if(slot!==undefined)return {type:'arrange',slot};}
  const free=p.used.map((x,i)=>x?-1:i).filter(i=>i>=0),choices=[];
  for(let i=0;i<p.hand.length;i++){const c=SONGS[p.hand[i]];if(!free.includes(c.owner)||free.length<c.voices)continue;const singers=[c.owner,...free.filter(j=>j!==c.owner)].slice(0,c.voices);const fan=p.vol>=c.need;choices.push({type:'song',card:i,singers,mode:fan?'fan':'vol',extra:fan&&c.owner===0&&c.voices<=2,asVol:p.vol<100,value:fan?20+c.fans*4:c.vol/5+c.voices});}
  if(choices.length)return choices.sort((a,b)=>b.value-a.value)[0];
  if(p.events.includes(0)&&p.memory.filter(id=>SONGS[id].owner===0).length>=2&&p.memory.length>=3&&!p.boost&&free.length)return {type:'event',id:0};
  if(p.cheer>=5&&p.hand.length&&!free.length)return {type:'cheer',effect:'encore'};
  if(p.cheer>=2&&p.deckCount&&free.length)return {type:'cheer',effect:'draw'};
  if(free.length)return {type:'service',id:free[0],asVol:p.vol<100};return {type:'end'};
 }
 if(s.phase==='setup')return p.hero==null?{type:'hero',id:seat}:null;
 if(p.out||p.ready||s.over)return null;if(s.sudden)return {type:'draw'};
 let best=null,bestN=0;for(let card=0;card<p.hand.length;card++)for(let y=0;y<6;y++)for(let x=0;x<5;x++){const cells=patternCells(p,p.hand[card],x,y),n=p.hero===10&&cells?1:cells?.filter(i=>p.board[i]).length||0;if(n>bestN){bestN=n;best={type:'pattern',card,x,y};}}if(best)return best;
 // Search legal movements that create an immediately useful printed pattern.
 if(p.ap>0&&p.hero!==6&&p.hero!==10){let move=null,efficiency=0;for(let from=0;from<30;from++)if(p.board[from])for(let to=0;to<30;to++)if(!p.board[to]&&!(p.hero===2&&p.markers.includes(to))){const dx=to%5-from%5,dy=Math.floor(to/5)-Math.floor(from/5);if((dx===0)===(dy===0))continue;const cost=dy<0?-dy*2:dy>0?Math.min(2,dy):Math.abs(dx);if(cost>p.ap)continue;const q={...p,board:p.board.slice()};q.board[to]=q.board[from];q.board[from]=null;for(const id of p.hand)for(let y=0;y<6;y++)for(let x=0;x<5;x++){const c=patternCells(q,id,x,y),value=c?.filter(i=>q.board[i]).length||0;if(value/cost>efficiency){efficiency=value/cost;move={type:'move',from,to,drop:dy>1};}}}if(move)return move;}
 if(p.powerups.includes(2)){const at=p.board.findLastIndex(Boolean);if(at>=0)return {type:'power',id:2,cells:[at]};}
 if(p.currentCount)return {type:'draw'};
 if(p.hand.length>profile(p).hand)return {type:'discardPattern',card:0};
 return {type:'end',power:0,replace:0};
}
