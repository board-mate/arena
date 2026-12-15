const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('./arcade-ui-fixture.cjs');
test('actual local UI starts Idol solo, plays a song, persists and resumes the same state',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');const ui=await fixture().load(E,D);assert.match(ui.html(),/공식 솔로 규칙이 아닙니다/);await ui.click('#newGame');await ui.click('[data-center]',0);assert.match(ui.html(),/관객석/);await ui.click('[data-card]',0);await ui.click('#songVol');assert.equal(ui.run('raw.players[0].memory.length'),1);assert.equal(ui.store.size,1);const before=ui.run('JSON.stringify(raw)');
 const next=await fixture({store:ui.store}).load(E,D);await next.click('#resume');assert.equal(next.run('JSON.stringify(raw)'),before);await next.click('#private');assert.match(next.html(),/손패를 가렸습니다/);
 for(const m of next.html().matchAll(/src="(\.\/assets\/[^"?]+)/g))assert.ok(fs.existsSync(path.resolve(__dirname,'..',m[1])),m[1]);
});
test('actual Bullet solo UI draws, ends a round, renders pattern choices and resumes',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');const ui=await fixture({game:'bullet'}).load(E,D);await ui.click('#newGame');for(let i=0;i<10;i++)await ui.click('#draw');assert.equal(ui.run('raw.players[0].current.length'),0);await ui.click('#end');assert.equal(ui.run('raw.round'),2);await ui.click('[data-pattern]',0);assert.match(ui.html(),/패턴 선택 해제/);const saved=ui.run('JSON.stringify(raw)');const next=await fixture({game:'bullet',store:ui.store}).load(E,D);await next.click('#resume');assert.equal(next.run('JSON.stringify(raw)'),saved);assert.equal(next.app.querySelectorAll('[data-cell]').length,30);
 for(const m of next.html().matchAll(/src="(\.\/assets\/[^"?]+)/g))assert.ok(fs.existsSync(path.resolve(__dirname,'..',m[1])),m[1]);
});
test('hotseat UI uses a handover curtain before revealing the next player',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');const ui=await fixture({query:'?mode=hotseat'}).load(E,D);await ui.click('#newGame');await ui.click('[data-center]',0);assert.match(ui.html(),/기기를 넘기세요/);assert.doesNotMatch(ui.html(),/data-card=/);await ui.click('#reveal');await ui.click('[data-center]',1);assert.match(ui.html(),/기기를 넘기세요/);await ui.click('#reveal');assert.match(ui.html(),/관객석/);
});

test('only portraits are packaged and the Idol hand and fan effects are readable as text',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 for(const [game,files] of [['idolalive',['idol-0.jpg','idol-1.jpg','idol-2.jpg']],['bullet',['esfir.jpg']]]){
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
test('all ten text pattern grids show the same requirements and removal cells as the rules engine',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 const ui=await fixture({game:'bullet'}).load(E,D);
 for(const [id,p] of D.PATTERNS.entries()){
  const grid=ui.run(`patternGrid(${id})`),slots=[...grid.matchAll(/class="slot slot-(\w+)"/g)].map(m=>m[1]);
  assert.equal(slots.length,p.w*p.h);
  for(const [x,y,kind] of p.req)assert.equal(slots[y*p.w+x],kind);
  for(const [x,y] of p.clear)assert.equal(slots[y*p.w+x],'clear');
  assert.doesNotMatch(grid,/<img/);assert.match(grid,/aria-label="1행/);
 }
});
test('online Bullet retains my selected pattern when a different member acts and restores after rejoining',async()=>{
 const E=await import('../arcade/engine.js'),D=await import('../arcade/data.js');
 let s=E.createGame('bullet',[{name:'A',user_id:'a'},{name:'B',user_id:'b'},{name:'C',user_id:'c'}],{mode:'online'});
 let revision=1;s.powerMarket=[0,1,2];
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
 await ui.click('[data-market]',2);await ui.click('[data-pattern]',1);s=E.applyAction(s,1,{type:'draw'});revision++;
 await ui.run('refresh()');assert.equal(ui.run('chosenCard'),1);
 s.players[1].out=true;s.powerMarket.shift();revision++;await ui.run('refresh()');assert.equal(ui.run('market'),1);
 assert.ok(ui.html().includes('보내는 대상: C'));await ui.click('#draw');
 assert.equal(ui.run('chosenCard'),null);assert.equal(ui.run('revision'),4);
 const next=await fixture(opts).load(E,D);assert.equal(next.run('person().currentCount'),9);assert.equal(next.run('revision'),4);assert.equal(opts.store.size,1);
});
