const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('./arcade-ui-fixture.cjs');
test('actual local UI starts Idol solo, plays a song, persists and resumes the same state',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');const ui=await fixture().load(E,D);assert.match(ui.html(),/나 1명 \+ AI 1명/);await ui.click('#newGame');await ui.click('[data-center]',0);assert.match(ui.html(),/관객석/);await ui.click('[data-card]',0);await ui.click('#songVol');assert.equal(ui.run('raw.players[0].memory.length'),1);assert.equal(ui.store.size,1);const before=ui.run('JSON.stringify(raw)');
 const next=await fixture({store:ui.store}).load(E,D);await next.click('#resume');assert.equal(next.run('JSON.stringify(raw)'),before);await next.click('#private');assert.match(next.html(),/손패를 가렸습니다/);
 for(const m of next.html().matchAll(/src="(\.\/assets\/[^"?]+)/g))assert.ok(fs.existsSync(path.resolve(__dirname,'..',m[1])),m[1]);
});
test('actual Bullet solo UI draws, ends a round, renders pattern choices and resumes',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');const ui=await fixture({game:'bullet'}).load(E,D);await ui.click('#newGame');for(let i=0;i<10;i++)await ui.click('#draw');assert.equal(ui.run('raw.players[0].current.length'),0);await ui.click('#end');assert.equal(ui.run('raw.round'),2);await ui.click('[data-pattern]',0);assert.match(ui.html(),/패턴 선택 해제/);const saved=ui.run('JSON.stringify(raw)');const next=await fixture({game:'bullet',store:ui.store}).load(E,D);await next.click('#resume');assert.equal(next.run('JSON.stringify(raw)'),saved);assert.equal(next.app.querySelectorAll('[data-cell]').length,30);
 for(const m of next.html().matchAll(/src="(\.\/assets\/[^"?]+)/g))assert.ok(fs.existsSync(path.resolve(__dirname,'..',m[1])),m[1]);
});
test('Bullet shows discarded patterns newest first and keeps the pile open as it changes',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 const ui=await fixture({game:'bullet'}).load(E,D);
 await ui.click('#newGame');
 assert.match(ui.html(),/버린 패턴 <span class="tag">0장/);
 assert.match(ui.html(),/아직 버린 패턴이 없습니다/);
 ui.app.querySelector('#patternDiscard').open=true;
 ui.run(`{
  const p=raw.players[0];
  p.deck=[0,1,2,4];
  p.discard=[5];
  p.hand=[7,6,8,9,3];
  p.board[2]=raw.center.pop();
  raw.center.push(...p.current.splice(0));
  snapshot();render();
 }`);
 await ui.click('[data-pattern]',0);
 await ui.click('[data-cell]',0);
 assert.match(ui.html(),/<details class="pattern-discard" id="patternDiscard" open>/);
 let pile=ui.html().split('id="patternDiscard"')[1].split('</details>')[0];
 assert.match(pile,/버린 패턴 <span class="tag">2장/);
 assert.ok(pile.indexOf(D.PATTERNS[7].name)<pile.indexOf(D.PATTERNS[5].name));
 assert.match(pile,/class="pattern-grid"/);
 assert.doesNotMatch(pile,/data-pattern=|<button/);

 ui.run('raw.players[0].hand.push(raw.players[0].deck.pop());snapshot();render()');
 await ui.click('[data-pattern]',0);
 await ui.click('#discardPattern');
 pile=ui.html().split('id="patternDiscard"')[1].split('</details>')[0];
 assert.match(pile,/버린 패턴 <span class="tag">3장/);
 assert.match(pile,new RegExp('맨 위 · '+D.PATTERNS[6].name));
 await ui.click('#private');
 assert.doesNotMatch(ui.html(),/id="patternDiscard"/);
 await ui.click('#private');
 assert.match(ui.html(),/버린 패턴 <span class="tag">3장/);
 const resumed=await fixture({game:'bullet',store:ui.store}).load(E,D);
 await resumed.click('#resume');
 assert.match(resumed.html(),new RegExp('맨 위 · '+D.PATTERNS[6].name));
});
test('hotseat UI uses a handover curtain before revealing the next player',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');const ui=await fixture({query:'?mode=hotseat'}).load(E,D);await ui.click('#newGame');await ui.click('[data-center]',0);assert.match(ui.html(),/기기를 넘기세요/);assert.doesNotMatch(ui.html(),/data-card=/);await ui.click('#reveal');await ui.click('[data-center]',1);assert.match(ui.html(),/기기를 넘기세요/);await ui.click('#reveal');assert.match(ui.html(),/관객석/);
});

test('only portraits are packaged and the Idol hand and fan effects are readable as text',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 for(const [game,files] of [['idolalive',D.IDOLS.map((_,i)=>`idol-${i}.jpg`)],['bullet',D.HEROES.map(h=>h.id+'.jpg').sort()]]){
  assert.deepEqual(fs.readdirSync(path.resolve(__dirname,'../assets',game)).sort(),files);
 }
 const ui=await fixture().load(E,D);
 await ui.click('#newGame');await ui.click('[data-center]',0);
 for(const c of D.SONGS){
  const html=ui.run(`songTile(${c.id})`);assert.ok(html.includes(c.name));assert.ok(html.includes(D.IDOLS[c.owner].name.split(' ').pop()));
  for(const label of [`VOL +${c.vol}%`,`${c.voices}인곡`,`팬 ${c.fans}장`,`VOL ${c.need}% 이상`])assert.ok(html.includes(label));
  assert.doesNotMatch(html,/<img/);
 }
 for(const [id,fan] of D.FANS.entries()){
  const html=ui.run(`fanTile(${id})`);assert.ok(html.includes(fan.name));assert.doesNotMatch(html,/<img/);
 }
 for(const e of D.EVENTS)assert.ok(ui.html().includes(e.effect));
 await ui.click('[data-card]',0);await ui.click('[data-card]',0);assert.equal(ui.run('chosenCard'),null);
});
test('all text pattern grids show the same requirements and removal cells as the rules engine',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 const ui=await fixture({game:'bullet'}).load(E,D);
 for(const [id,p] of D.PATTERNS.entries()){
  const grid=ui.run(`patternGrid(${id})`),slots=[...grid.matchAll(/class="slot slot-([^"]+)"/g)].map(m=>m[1]);
  assert.equal(slots.length,p.w*p.h);
  for(const [x,y,kind] of p.req)assert.equal(slots[y*p.w+x],kind);
  for(const [x,y] of p.clear)assert.ok(['clear','both'].includes(slots[y*p.w+x]));
  for(const [x,y,k] of p.push||[])assert.equal(slots[y*p.w+x],k);
  assert.doesNotMatch(grid,/<img/);assert.match(grid,/aria-label="1행/);
 }
});
test('online Bullet retains my selected pattern when a different member acts and restores after rejoining',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 let s=E.createGame('bullet',[{name:'A',user_id:'a'},{name:'B',user_id:'b'},{name:'C',user_id:'c'}],{mode:'online'});
 let revision=1;s.powerMarket=[0,1,2];
 s.players[0].discard=[0];s.players[1].discard=[1,2];
 const fetch=async(url,req)=>{
  const method=url.split('/').pop(),args=JSON.parse(req.body);let data;
  assert.equal(args.p_token,'local-test-only');
  if(method==='boardmate_me')data={user_id:'a'};
  else if(method==='boardmate_get_room')data={room:{host_id:'a',game:'bullet'}};
  else if(method==='touch_boardmate_room')return{ok:true,status:204};
  else{
   if(method==='boardmate_arcade_action'){
    assert.equal(args.p_expected_revision,revision);s=E.applyAction(s,0,args.p_action);revision++;
   }else assert.equal(method,'boardmate_arcade_view');
   data={revision,seat:0,state:E.viewGame(s,0)};
  }
  return{ok:true,json:async()=>data};
 };
 const opts={game:'bullet',query:'?room=test',store:new Map([['boardmate:member_session','local-test-only']]),fetch};
 const ui=await fixture(opts).load(E,D);
 assert.match(ui.html(),new RegExp('맨 위 · '+D.PATTERNS[0].name));
 assert.match(ui.html(),/버린 패턴 <span class="tag">1장/);
 await ui.click('[data-market]',2);await ui.click('[data-pattern]',1);s=E.applyAction(s,1,{type:'draw'});revision++;
 await ui.run('refresh()');assert.equal(ui.run('chosenCard'),1);
 s.players[1].out=true;s.powerMarket.shift();revision++;await ui.run('refresh()');assert.equal(ui.run('market'),1);
 assert.ok(ui.html().includes('보내는 대상: C'));await ui.click('#draw');
 assert.equal(ui.run('chosenCard'),null);assert.equal(ui.run('revision'),4);
 const next=await fixture(opts).load(E,D);assert.equal(next.run('person().currentCount'),9);assert.equal(next.run('revision'),4);assert.equal(opts.store.size,1);
});

test('only the supplied 16 Bullet characters are offered and each can start solo',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 assert.deepEqual(D.HEROES.map(h=>h.name),'에스퍼 볼코바|아델하이드 베켄바워|마리엘 마틴|링-링 샤오|센카 카순|에코루 카파카히|김영자|리에 아카기|베헤모스|앤 클레어 포스위드|주리|브리짓|샤우트★|다이|엘루로스|윔지'.split('|'));
 for(const [id,h] of D.HEROES.entries()){
  const ui=await fixture({game:'bullet'}).load(E,D);assert.equal(ui.app.querySelectorAll('[data-hero]').length,16);
  await ui.click('[data-hero]',id);await ui.click('#newGame');assert.equal(ui.run('person().hero'),id);
  assert.ok(ui.html().includes(h.name));assert.equal(ui.app.querySelectorAll('[data-pattern]').length,h.hand);
 }
 for(const query of ['?mode=hotseat']){
  const ui=await fixture({game:'bullet',query}).load(E,D);
  await ui.click('[data-hero]',5);await ui.click('[data-pick-seat]',1);await ui.click('[data-hero]',12);await ui.click('#newGame');
  assert.equal(ui.run("raw.players.map(p=>p.hero).join(',')"),'5,12');
 }
});
test('all nine idols are selectable, mixed units get the right songs and stage controls',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 const ui=await fixture().load(E,D);await ui.click('#newGame');
 assert.equal(ui.app.querySelectorAll('[data-unit]').length,9);
 assert.deepEqual(D.IDOL_ORDER.map(i=>D.IDOLS[i].name),'아이자와 히요리|시노다 사키|히메노 에리|루리카와 오토하|히이라기 료코|코즈키 후미노|시노미야 쥬리|타카나시 츠카사|아마우 카논'.split('|'));
 await ui.click('[data-preset]',3);
 for(const i of [0,3,8])await ui.click('[data-unit]',i);
 await ui.click('[data-center]',2);
 assert.equal(ui.run("person().unit.join(',')"),'0,4,8');assert.equal(ui.run("person().center"),8);
 assert.equal(ui.app.querySelectorAll('[data-idol]').length,3);
 await ui.click('[data-card]',0);await ui.click('#songVol');assert.equal(ui.run("person().memory.length"),1);
});

test('online character selection waits for the other seat and survives a reload',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 for(const game of ['bullet','idolalive']){
  let s=E.createGame(game,[{name:'A',user_id:'a'},{name:'B',user_id:'b'}],{mode:'online'}),revision=1;
  if(game==='bullet'){s.phase='setup';for(const p of s.players){p.hero=null;p.hand=[];p.deck=[];}}
  const fetch=async(url,req)=>{
   const method=url.split('/').pop(),args=JSON.parse(req.body);let data;
   if(method==='boardmate_me')data={user_id:'a'};
   else if(method==='boardmate_get_room')data={room:{host_id:'a',game}};
   else if(method==='touch_boardmate_room')return{ok:true,status:204};
   else{
    if(method==='boardmate_arcade_action'){assert.equal(args.p_expected_revision,revision);s=E.applyAction(s,0,args.p_action);revision++;}
    data={revision,state:E.viewGame(s,0),seat:0};
   }
   return {ok:true,json:async()=>data};
  };
  const opts={game,query:'?room=test',store:new Map([['boardmate:member_session','local-test-only']]),fetch};
  const setup=await fixture(opts).load(E,D);
  if(game==='bullet'){await setup.click('[data-hero]',14);await setup.click('#confirmHero');}
  else{await setup.click('[data-preset]',2);await setup.click('[data-center]',2);}
  assert.match(setup.html(),/다른 참가자의 (캐릭터 )?선택을 기다/);assert.equal(revision,2);
  const ui=await fixture(opts).load(E,D);assert.match(ui.html(),/다른 참가자의 (캐릭터 )?선택을 기다/);
  s=E.applyAction(s,1,game==='bullet'?{type:'hero',id:15}:{type:'center',id:4,unit:[3,4,5]});revision++;
  await ui.run('refresh()');assert.equal(ui.run('state.phase'),'play');
  if(game==='bullet'){assert.equal(ui.run('person().hero'),14);await ui.click('[data-mood]',2);await ui.click('#draw');assert.equal(ui.run('person().currentCount'),9);}
  else{assert.equal(ui.run('person().center'),8);await ui.click('[data-card]',0);await ui.click('#songVol');assert.equal(ui.run('person().memory.length'),1);}
 }
});
