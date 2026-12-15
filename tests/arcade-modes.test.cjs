const {test}=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./arcade-ui-fixture.cjs');
let E,D;
test.before(async()=>{E=await import('../arcade/engine.js');D=await import('../arcade/data.js');});
function change(ui,id,value){ui.app.querySelector(id).handlers.change({target:{value:String(value)}});}
function encounter(boss,hero=boss===0?1:0){
 return E.createGame('bullet',[{name:'me',hero}],{mode:'boss',boss});
}
function prepare(s,amount=0){
 const p=s.players[0];s.center.push(...p.current.splice(0));s.soloCleared.push(...s.center.splice(0,amount));
}
function conserved(s){
 const p=s.players[0],all=s.center.concat(p.board.filter(Boolean),p.current,p.hit,s.soloCleared);
 assert.equal(all.length,140);assert.equal(new Set(all.map(b=>b.id)).size,140);
}
const end=(s,rng)=>E.applyAction(s,0,{type:'end'},rng);
test('Bullet defaults and legacy solo URLs start a boss fight, not a score counter',async()=>{
 for(const query of ['','?mode=ai','?mode=solo','?mode=boss']){
  const ui=await fixture({game:'bullet',query}).load(E,D);
  assert.match(ui.html(),/보스전 시작/);assert.doesNotMatch(ui.html(),/스코어 어택|data-mode="ai"|id="count"/);
  assert.match(ui.html(),/new-room\/bullet/);
  change(ui,'#bossPick',2);await ui.click('#newGame');assert.equal(ui.run('state.boss.hero'),2);
  assert.equal(ui.run('state.boss.deck'),undefined);assert.equal(ui.run('state.boss.active.length'),5);
  const card=ui.run('state.boss.active[1]');await ui.click('[data-first]',0);assert.equal(ui.run('state.boss.active[0]'),card);
  await ui.click('#draw');assert.equal(ui.run('person().currentCount'),9);
  const again=await fixture({game:'bullet',store:ui.store,query}).load(E,D);
  await again.click('#resume');assert.equal(again.run('JSON.stringify(raw)'),ui.run('JSON.stringify(raw)'));
 }
});
test('A hero cannot face their own boss board, and changing heroes fixes the selection',async()=>{
 assert.throws(()=>encounter(2,2),/다른 보스/);
 const ui=await fixture({game:'bullet'}).load(E,D);await ui.click('[data-hero]',4);
 await ui.click('#newGame');assert.notEqual(ui.run('state.boss.hero'),4);
 assert.equal(E.BOSSES.length,13);assert.equal(new Set(E.BOSSES.map(c=>c.hero)).size,13);
});
test('Idol 1P sets up the requested seats and the AI takes each turn before play returns to me',async()=>{
 for(const count of [2,3,4]){
  const ui=await fixture({query:count===2?'':'?mode=solo'}).load(E,D);
  assert.doesNotMatch(ui.html(),/챌린지|data-mode="solo"/);assert.match(ui.html(),/new-room\/idolalive/);
  change(ui,'#count',count);await ui.click('#newGame');
  assert.equal(ui.run('raw.players.length'),count);
  assert.equal(ui.run('raw.players.filter(p=>p.ai&&p.center!=null).length'),count-1);
  await ui.click('[data-center]',1);assert.equal(ui.run('raw.phase'),'play');
  await ui.click('#end');let ticks=0;while(ui.tick())assert.ok(++ticks<100);
  assert.ok(ticks>0);assert.equal(ui.run('error'),'');assert.equal(ui.run('state.current'),0);
  assert.equal(ui.run('state.round'),2);assert.equal(ui.run('raw.players.slice(1).every(p=>p.turns===1)'),true);
  assert.equal(ui.run('state.players.slice(1).every(p=>!p.hand)'),true);
 }
});
test('2–4 local human seats do not start a boss encounter or add AI',async()=>{
 for(const game of ['bullet','idolalive'])for(const count of [2,3,4]){
  const ui=await fixture({game,query:''}).load(E,D);
  await ui.click('[data-mode]',1);change(ui,'#count',count);await ui.click('#newGame');
  assert.equal(ui.run('state.players.length'),count);assert.equal(ui.run('state.boss'),undefined);
  assert.equal(ui.run('state.players.some(p=>p.ai)'),false);
  if(game==='bullet'){assert.match(ui.html(),/개인전/);assert.equal(ui.run('state.powerMarket.length'),count);}
 }
});
test('Boss patterns resolve before shield destruction and ties go to the boss',()=>{
 const s=encounter(4);prepare(s,10);
 const win=end(s);assert.deepEqual(win.winners,[0]);assert.equal(win.players[0].life,3);conserved(win);
 s.players[0].life=1;const loss=end(s);assert.equal(loss.over,true);assert.deepEqual(loss.winners,[]);conserved(loss);
});
test('Unspent damage carries over until a break, multiple shields change intensity and reveal extra patterns',()=>{
 let s=encounter(0);prepare(s,3);s=end(s);assert.equal(s.soloCleared.length,3);conserved(s);
 prepare(s,10);s=end(s);assert.equal(s.soloCleared.length,0);assert.equal(s.boss.broken,2);
 assert.equal(s.boss.active.length,3);assert.equal(s.players[0].current.length,8);conserved(s);
});
test('Exact threshold, forbidden colors, column requirements and alternate victory conditions',()=>{
 for(const n of [4,5,6]){
  let s=encounter(3);prepare(s,n);s.boss.active=[0];
  for(const b of s.soloCleared)b.color=0;
  s=end(s);assert.equal(s.boss.broken,n===5?1:0);assert.equal(s.soloCleared.length,n===4?4:0);conserved(s);
 }
 let s=encounter(7);s.boss.active=[0];const p=s.players[0];p.hand=[0];
 for(const i of [0,1,4])p.board[i]=s.center.pop();
 p.board[1].color=2;s=E.applyAction(s,0,{type:'pattern',card:0,x:0,y:0});assert.equal(s.players[0].life,3);assert.equal(s.soloCleared.length,0);conserved(s);
 s=encounter(12);s.boss.active=[2];assert.equal(E.bossPatterns(s)[0].met,true);
 s=encounter(10);prepare(s);s.boss.active=[4];s.boss.deck=[];s.players[0].board[27]=s.center.pop();
 assert.deepEqual(end(s).winners,[0]);
 s=encounter(13);prepare(s,5);s.boss.position=16;assert.deepEqual(end(s,()=>0.2).winners,[0]);assert.equal(end(s,()=>0).boss.position,16);
});
test('All supplied boss decks resolve legal rounds without losing pieces or revealing hidden cards',()=>{
 for(const c of E.BOSSES)for(const id of c.cards.length?c.cards.keys():[null]){
  const s=encounter(c.hero);prepare(s,6);if(id!==null)s.boss.active=[id];
  const v=E.viewGame(s,0);assert.equal(v.boss.deck,undefined);
  for(const card of E.bossPatterns(v))if(card.grid)assert.ok(card.grid.every(r=>r.length===card.grid[0].length&&r.length<=5)&&card.grid.length<=6);
  const result=end(s);conserved(result);assert.ok(result.round===2||result.over);
 }
});

test('Solo entry points never create a one-player Idol challenge or a multiplayer boss fight',()=>{
 for(const n of [2,3,4]){
  const players=Array.from({length:n},(_,i)=>({name:'P'+i}));
  const s=E.createGame('idolalive',players,{mode:'solo'});
  assert.equal(s.mode,'ai');assert.equal(s.players.length,n);
  assert.equal(s.players.filter(p=>p.ai).length,n-1);
  assert.throws(()=>E.createGame('bullet',players,{mode:'solo'}),/1인/);
 }
});
