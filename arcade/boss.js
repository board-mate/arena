// Local one-player encounters. hero is the matching portrait/board in HEROES.
// Each shield has a threshold and an intensity before breaking. No final draw.
export const bossColors=['빨강','파랑','초록','노랑','분홍'];
const shapes=(rows)=>rows.map(([name,grid,effect,arg])=>({name,grid:grid.split('/'),effect,arg}));
const fall='모든 탄환 아래로 2칸';
const hitLabel='보스에게 보낸 탄환 1발 피격';
const triangle='서로 다른 탄환 3발을 아래로 3칸';
const flip='탄환을 뒷면으로';
const pull='보스에게 보낸 탄환 1발 반환';
const FIVE=[5,5,5,5,5], NORMAL=[7,7,8,9,10];
export const BOSSES=[
 {hero:4,name:'바우크',goal:[10],intensity:[1],ability:'보호막은 하나입니다. 매 라운드 보스 패턴에 실패하면 생명력 1을 잃습니다.',
  cards:shapes([['케인 M30','ooooo/ooooo/ooooo/ooooo/ooooo/ooooo','공급처에서 1발 피격']])},
 {hero:0,name:'사나운 태양',goal:[6,6,4,4,4],intensity:NORMAL,ability:'보호막을 깬 수만큼 다음 라운드에 패턴이 추가됩니다. 마지막 보호막 파괴 시 모든 탄환이 아래로 2칸 이동합니다.',
  cards:shapes([['검은 송곳니','o.o/o.o'],['최후의 별빛 폭발','Rooo'],['강력한 검은 송곳니','o_o/o_o'],['중력 장막','==/oo'],['중력 망치','==='],['별똥별','Y/P/o'],['별빛 폭발','ooo'],['초신성','R/o']].map(row=>[...row,fall]))},
 {hero:1,name:'푸가 D단조',goal:FIVE,intensity:[12,12,13,13,15],ability:'뒤집힌 탄환은 색·숫자·별을 잃습니다. 보호막이 깨지면 모든 뒷면 탄환에 맞습니다.',
  cards:shapes([['고조되는 열기','R../RRR',0],['촉발하는 화음','GGG/.G.',2],['전율이 흐르는 지휘','Y../.Y./..Y',3],['근질근질한 악절','..P/.P./P..',4],['드랍','B/B/B/B/B',1]].map(([n,g,c])=>[n,g,bossColors[c]+' '+flip,c]))},
 {hero:2,name:'메카 메리',goal:FIVE,intensity:[10,11,12,13,14],ability:'다섯 패턴이 동시에 시작됩니다. 보호막마다 활성 패턴 하나를 제거합니다. 위에서부터 순서대로 처리합니다.',
  cards:shapes([['일본도','R/o/o','보스에게 보낸 탄환 2발 반환'],['원자 폭탄','o.o/o.o','다음 강도 +4'],['클레이모어','_G_','모든 숫자 4에 피격'],['매그넘','oo/o.','모든 탄환 아래로 1칸'],['테이저','oo/__','다음 라운드 5 AP']])},
 {hero:3,name:'기계 속 유령',goal:FIVE,intensity:[9,9,10,11,12],ability:'정확히 5발이면 보호막 한 개를 깹니다. 초과하면 보낸 탄환이 모두 공급처로 돌아갑니다.',
  cards:shapes([['AR 폭탄 V1.0','oo/oo',2],['섬광 실명','o.o/._./o.o',4],['자기력선 V2','oooo',1],['척력선 V2','o/o/o',3],['솔리그램 총알','o/o/o/o/o/o',0]].map(([n,g,c])=>[n,g,bossColors[c]+' '+pull,c]))},
 {hero:5,name:'3 - 바로 그 삼각형',goal:[6,6,6,6,6],intensity:NORMAL,ability:'한 라운드에 패턴 3회, AP 3 소모 또는 피격 3회에 도달할 때마다 각각 3발을 추가로 보냅니다. 패턴 덱이 끝나면 남은 공격이 초기화됩니다. 두 번째 보호막은 3을 아래로 3칸, 마지막은 모든 3을 피격시킵니다.',
  cards:shapes([['삼각형 Ⅰ','..o../...../...../...../...../o...o',triangle],['삼각형 Ⅱ','1.1/.2.',triangle],['삼각형 Ⅲ','o../.../o.o',triangle]])},
 {hero:6,name:'휠체어 위의 지옥',goal:FIVE,intensity:NORMAL,ability:'시야의 어느 방향으로든 밀려 나간 탄환에 맞습니다. 두 번째 보호막부터 왼쪽, 위, 오른쪽, 아래 순서로 1칸씩 밀어냅니다.',
  cards:shapes([['죽음의 흐느낌','.o.o./o.o.o','모두 왼쪽 2칸',[-2,0]],['귀신의 헤드뱅','o.o/.o./.o.',fall,[0,2]],['깜짝 놀래기','o.o./...o/o.o.','모두 오른쪽 2칸',[2,0]],['어디선가 흘러나오는 물','oo/o./o.',fall,[0,2]],['망자를 깨우다','o/o/o/o','모두 위로 1칸',[0,-1]]])},
 {hero:7,name:'야쿠자',goal:[5,5,5,5],intensity:[7,8,9,10],ability:'금지색의 탄환은 제거하는 즉시 피격됩니다. 마지막 보호막이 깨질 때도 공급처에서 한 발에 맞습니다.',
  cards:shapes([['바주카포','RBG',hitLabel,[1,2]],['아스테로이즈 기념 벨트','oo_oo',hitLabel,[0,4]],['버스터 너클','____',hitLabel,[0,1]],['커브볼','o/./././o',hitLabel,[3,4]],['난타전','11/22',hitLabel,[2,3]]])},
 {hero:12,name:'샤우트★라이브!',goal:FIVE,intensity:NORMAL,ability:'연속한 열의 탄환 개수를 맞추세요. 실패하면 다음 라운드의 모든 탄환을 숫자보다 한 칸 깊이 배치합니다.',
  cards:[['아카펠라',[4]],['다 함께 부르자',[1,2,1]],['목 가다듬기',[0,0]],['스피커를 더 크게',[3,2]],['소리 방벽',[2,null,2]]].map(([name,columns])=>({name,columns,effect:'다음 라운드 배치 깊이 +1'}))},
 {hero:10,name:'독재 파괴자',goal:FIVE,intensity:[9,9,10,10,11],ability:'패턴 5장을 견디면 승리합니다. 실패할 때마다 보호막이 하나 사라지고 5발을 추가 배치합니다. 보호막이 모두 사라지면 패배합니다.',
  cards:shapes([['1440','o...o/_..._/_..._/o...o'],['백사이드 테일 슬라이드','____./____./....o'],['더블 레이저 플립','.o./o.o/.o./o.o'],['불가능','.._../...../...../..o../oo.oo'],['미도전 기술','_____/_____/_____/_____/_____/__o__']].map(row=>[...row,'보호막 −1 · 5발 배치']))},
 {hero:11,name:'로어마스터',goal:FIVE,intensity:NORMAL,ability:'보호막이 깨질 때 그 색의 열에 공급처 탄환 2발을 배치합니다. 패턴에 실패하면 파괴한 보호막 하나가 무작위로 복원됩니다.',
  cards:shapes([['불행의 연속','RRo'],['유혹의 부름','oBo'],['속임수의 왕','o.o/.G.'],['섬','_Y_'],['네스호의 괴물','o_P']].map(row=>[...row,'보호막 1개 복원']))},
 {hero:15,name:'구현된 혼돈',goal:FIVE,intensity:NORMAL,ability:'보호막마다 해당 조건의 탄환에 맞습니다. 순서는 빨강 열의 홀수 빨강, 맨 아래 파랑, 중앙 열 초록, 맨 위 노랑, 분홍 열의 짝수 분홍입니다.',
  cards:[['하루종일','파랑·노랑 같은 열',1,3,'column'],['보름달 쿠키','파랑·분홍 같은 행',1,4,'row'],['쿠키와 우유','별 없는 빨강·분홍',0,4,'plain'],['점심값','다른 숫자 빨강·초록',0,2,'different'],['쇼핑하는 날','다른 숫자 초록·노랑',2,3,'different']].map(([name,condition,a,b,kind])=>({name,condition,a,b,kind,effect:'공급처에서 2발 배치'}))},
 {hero:13,name:'게임 마스터 다이',goal:[5],intensity:[3],ability:'5발 이상을 보내면 주사위를 한 번 굴려 전진합니다. 지나온 칸의 강도를 합산합니다. 18번 칸에 도달하거나 넘어갈 때 짝수가 나오면 승리하고, 홀수면 제자리에 멈춥니다.',cards:[]}
];

// Cards stay as indices in the save. Views expose only active patterns.
const ids=cards=>cards.map((_,i)=>i);
const roll=rng=>Math.floor(rng()*6)+1;
function shuffle(values,rng){
 for(let i=values.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1));[values[i],values[j]]=[values[j],values[i]];
 }
 return values;
}
export function bossProfile(s){return BOSSES.find(c=>c.hero===s.boss.hero);}
function reveal(s,n,rng){
 const b=s.boss,c=bossProfile(s);
 if(c.hero===2&&s.round>1)return;
 b.active=[];
 while(b.active.length<n&&c.cards.length){
  if(!b.deck.length)b.deck=shuffle(ids(c.cards).filter(i=>!b.active.includes(i)),rng);
  b.active.push(b.deck.pop());
 }
}
export function startBoss(s,hero,rng){
 const c=BOSSES.find(b=>b.hero===hero);
 if(!c||s.players[0].hero===hero)throw Error('플레이어와 다른 보스를 골라 주세요.');
 s.mode='boss';s.intensity=c.intensity[0];
 s.boss={hero,broken:0,active:[],deck:[],depth:0,spent:0,bonuses:[],position:0};
 if(hero===11)s.boss.colors=shuffle([0,1,2,3,4],rng);
 reveal(s,hero===2?5:1,rng);
 s.log=['보스전 · '+c.name+' · 강도 '+s.intensity];
}
function cell(p,i){
 return p.board[i]||(p.hero===2&&p.markers.includes(i)?{blank:true}:null);
}
function junk(p,b,i,color){
 if(!b||b.blank||b.wild||b.color!==color)return false;
 const col=i%5;
 return [col===0&&b.value%2===1,i>=25,col===2,i<5,col===4&&b.value%2===0][color];
}
function matches(p,c){
 if(c.columns){
  const totals=Array.from({length:5},(_,x)=>p.board.filter((b,i)=>b&&i%5===x).length);
  return totals.some((_,x)=>x+c.columns.length<=5&&c.columns.every((v,k)=>v==null||totals[x+k]===v));
 }
 if(c.condition)return p.board.some((a,i)=>junk(p,a,i,c.a)&&p.board.some((b,j)=>junk(p,b,j,c.b)&&
   (c.kind==='plain'?!a.star&&!b.star:c.kind==='column'?i%5===j%5:c.kind==='row'?Math.floor(i/5)===Math.floor(j/5):a.value!==b.value)));
 const grid=c.grid;
 for(let y=0;y<=6-grid.length;y++)for(let x=0;x<=5-grid[0].length;x++){
  let same=null;
  const ok=grid.every((row,dy)=>[...row].every((k,dx)=>{
   const b=cell(p,(y+dy)*5+x+dx);
   if(k==='.')return true;
   if(k==='_')return !b;
   if(!b)return false;
   if(k==='o')return true;
   if(b.blank)return false;
   const color='RBGYP'.indexOf(k);
   if(color>=0)return b.wild||color===b.color;
   if(b.wild)return false;
   if(k==='='){same??=b.value;return b.value===same;}
   return b.value===Number(k)||(p.hero===5&&b.value===3);
  }));
  if(ok)return true;
 }
 return false;
}
export function bossPatterns(s){
 const c=bossProfile(s);
 return s.boss.active.map(id=>({...c.cards[id],id,met:matches(s.players[0],c.cards[id])}));
}
export function bossForbidden(s,bullet){
 return s.boss?.hero===7&&(bullet.wild||bossProfile(s).cards[s.boss.active[0]].arg.includes(bullet.color));
}
function clean(b){delete b.wild;delete b.blank;return b;}
function hit(p,b){
 if(!b)return;
 p.hit.push(clean(b));p.life=Math.max(0,p.life-1);
}
export function sendBoss(s,bullets){
 const p=s.players[0];
 for(const b of bullets){
  if(bossForbidden(s,b))hit(p,b);
  else if(s.boss.hero===10)s.center.unshift(clean(b));
  else s.soloCleared.push(clean(b));
 }
}
function take(s){
 if(!s.center.length)throw Error('공급처 소진');
 return s.center.pop();
}
export function bossBonus(s,spent){
 const b=s.boss,p=s.players[0];
 if(b.hero!==5||!p.life)return;
 b.spent+=spent;
 for(const [key,value] of [['AP',b.spent],['패턴',p.combo],['피격',p.hit.length]]){
  if(value<3||b.bonuses.includes(key))continue;
  b.bonuses.push(key);
  for(let i=0;i<3;i++)s.soloCleared.push(take(s));
  s.log.push('신성한 진리 · '+key+' 3회 달성 · 3발 추가');
 }
}
function attackBoard(p,condition){
 for(const [i,b] of p.board.entries())if(b&&condition(b,i)){hit(p,b);p.board[i]=null;}
}
// Move the frontmost pieces first. The Mariel marker is never displaced.
function move(p,dx,dy,condition=()=>true){
 const delta=dx+dy*5;
 const selected=p.board.map((b,i)=>b&&condition(b,i)?i:-1).filter(i=>i>=0);
 if(delta>0)selected.reverse();
 for(const i of selected){
  const b=p.board[i];p.board[i]=null;
  const x=i%5+dx,y=Math.floor(i/5)+dy;let to=i+delta;
  if(x<0||x>4||y<0||y>5){hit(p,b);continue;}
  while(to>=0&&to<30&&(p.board[to]||p.hero===2&&p.markers.includes(to))){
   if(dx&&to%5===(dx<0?0:4)){to=-1;break;}
   to+=Math.sign(delta)*(dy?5:1);
  }
  if(to<0||to>=30)hit(p,b);else p.board[to]=b;
 }
}
function finish(s,win,reason){
 s.winners=win?[0]:[];s.phase='finished';s.over=true;s.reason=reason;s.log.push(reason);
}
function place(s,n,placeBullet,color){
 const p=s.players[0];
 for(let i=0;i<n&&p.life;i++){
  p.current.push(take(s));placeBullet(s,p,color);
 }
}
function patternEffect(s,id,placeBullet,rng){
 const p=s.players[0],b=s.boss,card=bossProfile(s).cards[id];
 switch(b.hero){
 case 0:move(p,0,2);break;
 case 1:for(const item of p.board)if(item&&!item.wild&&item.color===card.arg)item.blank=true;break;
 case 2:
  if(id===0)s.center.unshift(...s.soloCleared.splice(-2));
  if(id===1)b.extra=4;
  if(id===2)attackBoard(p,t=>!t.blank&&!t.wild&&t.value===4);
  if(id===3)move(p,0,1);
  if(id===4)p.ap=Math.min(p.ap,5);
  break;
 case 3:{
  const i=s.soloCleared.findIndex(t=>t.color===card.arg);
  if(i>=0)s.center.unshift(...s.soloCleared.splice(i,1));break;
 }
 case 4:hit(p,take(s));break;
 case 5:{
  // Arena automatically chooses the first three bullets in reading order.
  const chosen=p.board.filter(Boolean).slice(0,3);
  move(p,0,3,t=>chosen.includes(t));break;
 }
 case 6:move(p,...card.arg);break;
 case 7:hit(p,s.soloCleared.pop());break;
 case 10:b.broken++;place(s,5,placeBullet);break;
 case 11:
  if(b.broken){
   const i=Math.floor(rng()*b.broken);
   b.broken--;[b.colors[b.broken],b.colors[i]]=[b.colors[i],b.colors[b.broken]];
  }
  break;
 case 12:b.depth=1;break;
 case 15:place(s,2,placeBullet);break;
 }
}
function shieldEffect(s,index,placeBullet){
 const p=s.players[0],b=s.boss;
 switch(b.hero){
 case 0:if(index===4)move(p,0,2);break;
 case 1:attackBoard(p,t=>t.blank||t.wild);break;
 case 2:b.active.shift();break;
 case 5:
  if(index===1)move(p,0,3,t=>t.value===3&&!t.wild);
  if(index===4)attackBoard(p,t=>t.value===3&&!t.wild);break;
 case 6:if(index>0)move(p,...[[-1,0],[0,-1],[1,0],[0,1]][index-1]);break;
 case 7:if(index===3)hit(p,take(s));break;
 case 11:place(s,2,placeBullet,b.colors[index]);break;
 case 15:attackBoard(p,(t,i)=>junk(p,t,i,index));break;
 }
}
function advanceDie(s,rng,placeBullet){
 const b=s.boss,p=s.players[0],n=roll(rng);
 b.roll=n;let next=b.position+n;
 s.log.push('게임 마스터 다이 · 주사위 '+n);
 if(next>=17){
  if(n%2===0)b.broken=1;
  else s.log.push('홀수로 도착 · 제자리에 멈춤');
  return;
 }
 if(next===3)next=5;
 else if(next===11)next=5;
 else if(next===16)next=15;
 b.position=next;
 if(next===2||next===7||next===13)place(s,1,placeBullet);
 if((next===6||next===9)&&p.hand.length)p.discard.push(p.hand.pop());
 if(next===8)p.ap=Math.max(0,p.ap-2);
 if(next===10)place(s,roll(rng),placeBullet);
 if(next===14&&roll(rng)===6&&p.hit.length){s.center.unshift(p.hit.pop());p.life++;}
 if(next===15)hit(p,take(s));
 s.log.push('도착 · '+(next+1)+'번 칸');
}
export function bossRound(s,rng,placeBullet,maxAP){
 const p=s.players[0],b=s.boss,c=bossProfile(s);
 if(!p.life)return finish(s,false,'생명력이 모두 소진되었습니다.');
 const logStart=s.log.length;
 b.depth=0;b.extra=0;p.ap=maxAP;
 for(const id of b.active){
  const card=c.cards[id],safe=matches(p,card);
  s.log.push(card.name+' · '+(safe?'방어 성공':card.effect));
  if(!safe)patternEffect(s,id,placeBullet,rng);
  if(!p.life)return finish(s,false,card.name+' · 생명력이 모두 소진되었습니다.');
 }
 bossBonus(s,0);
 const total=s.soloCleared.length,first=b.broken;
 let remaining=total;
 if(c.hero===10){
  if(b.broken>=c.goal.length)return finish(s,false,'마지막 보호막이 깨졌습니다.');
  if(!b.deck.length)return finish(s,true,'다섯 패턴을 모두 견뎠습니다.');
 }else if(c.hero===13){
  if(total>=5){s.center.unshift(...s.soloCleared.splice(0));advanceDie(s,rng,placeBullet);}
 }else{
  // Resolve all thresholds before executing newly uncovered slots.
  if(c.hero!==3||total===c.goal[first]){
   while(b.broken<c.goal.length&&remaining>=c.goal[b.broken])remaining-=c.goal[b.broken++];
  }
  if(b.broken>first||c.hero===3&&total>5){
   s.center.unshift(...s.soloCleared.splice(0));
   if(b.broken===first)s.log.push('5발 초과 · 공격 초기화');
   else s.log.push('보호막 '+(b.broken-first)+'개 파괴');
  }
  for(let i=first;i<b.broken&&p.life;i++)shieldEffect(s,i,placeBullet);
  if(c.hero===5&&!b.deck.length)s.center.unshift(...s.soloCleared.splice(0));
 }
 if(!p.life)return finish(s,false,'보스의 최종 효과로 생명력이 모두 소진되었습니다.');
 if(b.broken===c.goal.length)return finish(s,true,c.name+' · 모든 보호막 돌파');
 s.intensity=c.hero===13?3+b.position+Number(b.position>12):c.intensity[b.broken]+b.extra;
 if(s.center.length<s.intensity)throw Error('공급처 소진');
 p.current=s.center.splice(-s.intensity);
 p.combo=0;p.ready=false;b.bonuses=[];b.spent=0;
 if(p.hero===13)p.die=roll(rng);
 s.round++;
 reveal(s,c.hero===0?1+b.broken-first:1,rng);
 b.last=s.log.slice(logStart);
 s.log.push('라운드 '+s.round+' · 강도 '+s.intensity);
 s.log=s.log.slice(-70);
}
