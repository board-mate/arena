const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let E,D;async function engine(){E??=await import('../arcade/engine.js');D??=await import('../arcade/data.js');}
const people=n=>Array.from({length:n},(_,i)=>({name:'P'+i,user_id:`00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`}));
const setupIdol=async(n=2)=>{await engine();let s=E.createGame('idolalive',people(n));for(let i=0;i<n;i++)s=E.applyAction(s,i,{type:'center',id:0});return s;};
const bullet=(id=0,color=0,value=1,star=false)=>({id,color,value,star});
function assertConservation(s){const all=[...s.center,...s.soloCleared];for(const p of s.players)all.push(...p.board.filter(Boolean),...p.current,...p.incoming,...p.hit);assert.equal(all.length,140);assert.equal(new Set(all.map(b=>b.id)).size,140);}
test('Idol starter setup, 3–4 player festival audience, center hands and first draws',async()=>{
 await engine();for(const n of [2,3,4]){let s=E.createGame('idolalive',people(n),{mode:'hotseat'});for(let i=0;i<n;i++)s=E.applyAction(s,i,{type:'center',id:i%3});assert.equal(s.audience.length,n<=2?3:n*2);assert.equal(s.phase,'play');assert.equal(s.players[0].hand.length,n===2?5:6);assert.equal(s.players[1]?.vol,n>1?(n===2?50:50):undefined);for(const p of s.players)assert.equal(p.deck.length+p.hand.length,18);}
});
test('Idol song costs, VOL threshold, center bonus, singer use and immutability',async()=>{
 let s=await setupIdol();const p=s.players[0];p.hand=[2,0];p.deck=[];p.vol=100;s.audience=[{id:70,kind:0},{id:71,kind:0},{id:72,kind:0}];s.audienceDeck=Array.from({length:8},(_,id)=>({id:80+id,kind:0}));
 const v=E.applyAction(s,0,{type:'song',card:0,singers:[0,1,2],mode:'fan'});assert.equal(v.players[0].fans.length,5);assert.equal(v.players[0].vol,100);assert.deepEqual(v.players[0].used,[true,true,true]);assert.equal(s.players[0].hand.length,2);
 assert.throws(()=>E.applyAction(v,0,{type:'song',card:0,singers:[0],mode:'vol'}),/백스테이지/);
 s.players[0].vol=50;assert.throws(()=>E.applyAction(s,0,{type:'song',card:0,singers:[0,1,2],mode:'fan'}),/볼륨/);assert.throws(()=>E.applyAction(s,1,{type:'end'}),/차례/);
});
test('Idol cheer caps, Saki choice, Fumino nonstacking bonus and typed discounted events',async()=>{
 let s=await setupIdol();s.players[0].center=1;s.players[0].cheer=7;s=E.applyAction(s,0,{type:'service',id:0,asVol:true});assert.equal(s.players[0].vol,40);assert.equal(s.players[0].cheer,7);
 s.players[0].center=2;s=E.applyAction(s,0,{type:'cheer',effect:'draw'});assert.equal(s.players[0].magic,true);s.players[0].hand=[6];s=E.applyAction(s,0,{type:'song',card:0,singers:[2],mode:'vol'});assert.equal(s.players[0].magic,false);
 s.players[0].cheer=3;s.players[0].memory=[3];s=E.applyAction(s,0,{type:'cheer',effect:'discount'});s=E.applyAction(s,0,{type:'event',id:0});assert.equal(s.players[0].memory.length,0);assert.equal(s.players[0].boost,1);assert.equal(s.players[0].events.includes(0),false);assert.throws(()=>E.applyAction(s,0,{type:'event',id:0}),/이벤트/);
});
test('Idol troublesome fans return another highest card and reporter inserts influencer once',async()=>{
 let s=await setupIdol();s.players[0].hand=[1];s.players[0].vol=100;s.audience=[{id:1,kind:3},{id:2,kind:5},{id:3,kind:1}];s.audienceDeck=[];s.reporter=false;
 s=E.applyAction(s,0,{type:'song',card:0,singers:[0,1],mode:'fan'});assert.equal(s.players[0].fans.length,1);assert.equal(s.players[0].fans[0].kind,3);assert.equal(s.reporter,true);assert.equal([...s.audience.filter(Boolean),...s.audienceDeck].filter(c=>c.kind===6).length,1);
});
test('Idol shifts remaining audience toward the front before refilling the back',async()=>{
 let s=await setupIdol();s.players[0].hand=[0];s.players[0].vol=60;s.audience=[{id:10,kind:0},{id:11,kind:1},{id:12,kind:0}];s.audienceDeck=[{id:13,kind:0}];s=E.applyAction(s,0,{type:'song',card:0,singers:[0],mode:'fan'});assert.deepEqual(s.audience.map(c=>c.id),[11,12,13]);
});
test('Idol 2p ends at 20; festival finishes equal turns; solo always has AI opponents',async()=>{
 let s=await setupIdol();s.players[0].fans=Array.from({length:20},(_,id)=>({id,kind:0}));s=E.applyAction(s,0,{type:'service',id:0});assert.equal(s.over,true);
 s=await setupIdol(4);s.players[0].fans=Array.from({length:20},(_,id)=>({id,kind:0}));s=E.applyAction(s,0,{type:'service',id:0});assert.equal(s.finalRound,true);assert.equal(s.over,false);for(let i=0;i<4;i++)s=E.applyAction(s,i,{type:'end'});assert.equal(s.over,true);
 s=E.createGame('idolalive',people(1),{mode:'solo'});assert.equal(s.players.length,2);assert.ok(s.players[1].ai);s=E.applyAction(s,0,{type:'center',id:0});for(let i=0;i<8;i++){s=E.applyAction(s,0,{type:'end'});s=E.applyAction(s,1,{type:'end'});}assert.equal(s.over,false);
});
test('Bullet has 140 unique bullets, official value/star distribution, AP, life and hand size',async()=>{
 await engine();for(const n of [1,2,3,4]){const s=E.createGame('bullet',people(n));assertConservation(s);assert.equal(s.center.length,140-10*n);for(const p of s.players){assert.equal(p.hand.length,4);assert.equal(p.life,4);assert.equal(p.ap,7);}const all=[...s.center,...s.players.flatMap(p=>p.current)];assert.deepEqual([1,2,3,4].map(v=>all.filter(b=>b.value===v).length),[40,40,40,20]);assert.equal(all.filter(b=>b.star).length,40);}
});
test('Bullet placement counts empty spaces; overflow hits; movement boundaries and AP are enforced',async()=>{
 await engine();let s=E.createGame('bullet',people(2));s.players[0].board[0]=bullet(900);s.players[0].current=[bullet(901,0,2)];s=E.applyAction(s,0,{type:'draw'});assert.equal(s.players[0].board[10].id,901);
 s=E.applyAction(s,0,{type:'move',from:10,to:25,drop:true});assert.equal(s.players[0].ap,5);assert.throws(()=>E.applyAction(s,0,{type:'move',from:25,to:4}),/한 방향/);s.players[0].ap=0;assert.throws(()=>E.applyAction(s,0,{type:'move',from:25,to:20}),/AP/);
 for(let y=0;y<6;y++)s.players[0].board[y*5]=bullet(910+y);s.players[0].current=[bullet(950)];s=E.applyAction(s,0,{type:'draw'});assert.equal(s.players[0].life,3);
});
test('Bullet patterns enforce printed orientation, empty spaces, colors, equals, and trigger stars',async()=>{
 await engine();let s=E.createGame('bullet',people(2));let p=s.players[0];p.board.fill(null);p.hand=[0];p.board[0]=bullet(900);p.board[4]=bullet(901);p.board[1]=bullet(902,0,1,true);p.ap=6;
 assert.deepEqual(E.patternCells(p,0,0,0),[1,2,3]);assert.equal(E.patternCells(p,0,1,0),null);s=E.applyAction(s,0,{type:'pattern',card:0,x:0,y:0});assert.equal(s.players[0].ap,7);assert.equal(s.players[1].incoming.length,1);assert.equal(s.players[0].board[0].id,900);
 p=s.players[0];p.board.fill(null);p.board[5]=bullet(1,0,1);p.board[10]=bullet(2,1,1);assert.equal(E.patternCells(p,8,0,0),null);p.board[10].color=0;assert.ok(E.patternCells(p,8,0,0));p.board.fill(null);p.board[0]=bullet(1,0,2);p.board[2]=bullet(2,0,3);assert.equal(E.patternCells(p,9,0,0),null);p.board[2].value=2;assert.ok(E.patternCells(p,9,0,0));
});
test('Bullet round barrier, hand cap, boss shield carry-over, conservation and sudden death',async()=>{
 await engine();let s=E.createGame('bullet',people(2));for(const p of s.players){s.center.push(...p.current.splice(0));}s=E.applyAction(s,0,{type:'end',power:0});assert.equal(s.round,1);assert.equal(s.players[0].ready,true);assert.throws(()=>E.applyAction(s,0,{type:'draw'}),/마쳤/);s=E.applyAction(s,1,{type:'end',power:0});assert.equal(s.round,2);assert.equal(s.intensity,2);assertConservation(s);
 s=E.createGame('bullet',people(1),{mode:'solo'});s.center.push(...s.players[0].current.splice(0));s.soloCleared=s.center.splice(0,3);s=E.applyAction(s,0,{type:'end'});assert.equal(s.players[0].current.length,1);assert.equal(s.soloCleared.length,3);assert.equal(s.boss.broken,0);assertConservation(s);
 s=E.createGame('bullet',people(2));for(const p of s.players){p.life=0;p.ready=true;p.current=[];}s.players[0].current=[bullet(1)];s.players[0].ready=false;s.players[0].life=1;s.players[0].board=Array.from({length:30},(_,i)=>bullet(900+i));s=E.applyAction(s,0,{type:'draw'});assert.equal(s.sudden,true);
});
test('views omit other Idol hands and all hidden draw / incoming sequences',async()=>{
 const s=await setupIdol();let v=E.viewGame(s,0);assert.equal(v.audienceDeck,undefined);assert.equal(v.players[1].hand,undefined);assert.equal(v.players[0].deck,undefined);
 v=E.viewGame(E.createGame('bullet',people(2)),0);assert.equal(v.center,undefined);for(const p of v.players){assert.equal(p.current,undefined);assert.equal(p.incoming,undefined);assert.equal(p.deck,undefined);}
});
test('AI games finish across all player counts with no illegal moves or lost components',async()=>{
 await engine();for(const game of ['idolalive','bullet'])for(const n of [1,2,3,4]){
  let s=E.createGame(game,people(n),{mode:n===1?'solo':'ai'}),steps=0;while(!s.over&&steps++<1600){for(let seat=0;seat<s.players.length&&!s.over;seat++){const a=E.aiAction(s,seat);if(a)s=E.applyAction(s,seat,a);}if(game==='bullet')assertConservation(s);}assert.equal(s.over,true,`${game} ${n}p stalled`);
 }
});
test('Postgres migration, private API, authoritative actions, replay rejection and JS agreement',async t=>{
 await engine();const {fixture}=require('./cryptid-fixture.cjs');const f=await fixture();const sql=fs.readFileSync(path.join(__dirname,'../database/SUPABASE_IDOL_BULLET_V11_4_97.sql'),'utf8');
 try{
  await f.db.exec('alter table boardmate_rooms add column started_at timestamptz');
  await f.db.exec(sql);await f.db.exec(sql);
  const rosterSql=fs.readFileSync(path.join(__dirname,'../database/SUPABASE_IDOL_BULLET_V11_4_98.sql'),'utf8');
  await f.db.exec(rosterSql);await f.db.exec(rosterSql);
  const view=async(id,seat=0)=>(await f.db.query('select boardmate_arcade_view($1,$2) as v',['P'+seat,id])).rows[0].v;
  const act=async(id,seat,a,rev)=>(await f.db.query('select boardmate_arcade_action($1,$2,$3,$4) as v',['P'+seat,id,rev??(await view(id,seat)).revision,a])).rows[0].v;
  const raw=async id=>(await f.db.query('select state from boardmate_arcade_games where room_id=$1',[id])).rows[0].state;
  const create=async(game,n=2,pick=true)=>{const id=(await f.db.query("select create_boardmate_arcade_room('P0','',$1) as id",[game])).rows[0].id;for(let i=1;i<n;i++)await f.db.query('insert into boardmate_room_members values($1,$2,$3)',[id,people(n)[i].user_id,i]);await f.db.query("update boardmate_rooms set status='playing' where id=$1",[id]);await f.db.query("select boardmate_arcade_init('P0',$1)",[id]);if(game==='bullet'&&pick)for(let i=0;i<n;i++)await act(id,i,{type:'hero',id:0});return id;};
  const compare=async(id,seat,a)=>{const s=await raw(id),expected=E.applyAction(s,seat,a);await act(id,seat,a);const actual=await raw(id);for(const p of actual.players)delete p.ai;delete actual.log;delete expected.log;assert.deepEqual(actual,expected);};
  await t.test('all sixteen Bullet loadouts are selectable in online rooms, including mixed tables',async()=>{
   for(let start=0;start<16;start+=4){
    const id=await create('bullet',4,false);
    await assert.rejects(act(id,0,{type:'draw'}),/캐릭터/);
    await assert.rejects(act(id,0,{type:'hero',id:16}),/캐릭터/);
    for(let seat=0;seat<4;seat++){
     const hero=start+seat,h=D.HEROES[hero];
     const v=await act(id,seat,{type:'hero',id:hero});
     const p=(await raw(id)).players[seat];
     assert.equal(v.state.phase,seat===3?'play':'setup');
     assert.equal(p.hero,hero);assert.equal(p.ap,h.ap);assert.equal(p.life,h.life);assert.equal(p.hand.length,h.hand);
     assert.deepEqual([...p.hand,...p.deck].sort(),h.deck.slice().sort());assert.ok(!('deck' in v.state.players[seat]));
     if(seat===0)await assert.rejects(act(id,0,{type:'hero',id:0}),/캐릭터/);
    }
    for(let seat=0;seat<4;seat++)await compare(id,seat,{type:'draw'});
   }
  });
  await t.test('all pattern templates can be played and give identical server and local effects',async()=>{
   let count=0;
   for(const [hero,h] of D.HEROES.entries()){
    const base=E.createGame('bullet',[{...people(2)[0],hero},people(2)[1]],{mode:'online'});
    for(const id of h.deck){
     const s=E.clone(base),p=s.players[0],c=D.PATTERNS[id];
     p.hand=[id];p.board=Array.from({length:30},(_,i)=>bullet(i,i%5,3,i%2===0));
     if(hero===4)p.markers=[];
     for(const [x,y,key] of c.req){
      const k=y*5+x;
      if(['scope','target'].includes(key))p.markers.push(k);
      const color=['red','blue','green','yellow','pink'].indexOf(key);
      if(color>=0)p.board[k].color=color;
      if(key==='empty')p.board[k]=null;
      if(/^[1-4]$/.test(key))p.board[k].value=Number(key);
     }
     if(c.columns)c.columns.forEach((n,x)=>{if(n!==null)for(let y=n;y<6;y++)p.board[y*5+x]=null;});
     const a={type:'pattern',card:0,x:0,y:0},expected=E.applyAction(s,0,a);
     const actual=(await f.db.query("select boardmate_arcade_bullet($1,0,$2) as s",[s,a])).rows[0].s;
     delete actual.log;delete expected.log;
     // Order of ejected pieces must be preserved for the next player's incoming bag.
     assert.deepEqual(actual,expected,h.name+' '+c.name);count++;
    }
   }
   assert.equal(count,169);
  });
  await t.test('custom units require distinct members, protect private peeks, and use their own decks',async()=>{
   for(const first of [0,3,6]){
    const id=await create('idolalive',3);
    await assert.rejects(act(id,0,{type:'center',id:0,unit:[0,0,2]}),/서로 다른/);
    await assert.rejects(act(id,0,{type:'center',id:0,unit:[1,2,3]}),/센터/);
    for(let i=0;i<3;i++){
     const unit=[first,first+1,first+2],center=unit[(i+1)%3];
     await act(id,i,{type:'center',id:center,unit});
     const p=(await raw(id)).players[i];
     assert.deepEqual(p.unit,unit);
     const ids=[...p.deck,...p.hand];assert.equal(ids.length,18);
     for(const m of unit)assert.equal(ids.filter(k=>D.SONGS[k].owner===m).length,6);
    }
    if(first===3){
     assert.equal(typeof (await view(id,0)).state.peek,'number');assert.ok(!('peek' in (await view(id,1)).state));
     await compare(id,0,{type:'bottom'});
    }
    await assert.rejects(act(id,0,{type:'service',id:(first+3)%9}),/행동/);
    await compare(id,0,{type:'service',id:first});await compare(id,0,{type:'end'});
   }
  });
  await t.test('both play modes for every song, center skills and character actions agree in both engines',async()=>{
   async function check(s,a){
    const fn=s.game==='bullet'?'bullet':'idol',expected=E.applyAction(s,0,a);
    const actual=(await f.db.query(`select boardmate_arcade_${fn}($1,0,$2) as s`,[s,a])).rows[0].s;
    delete actual.log;delete expected.log;assert.deepEqual(actual,expected,JSON.stringify(a));
   }
   for(const c of D.SONGS){
    const team=[c.owner,Math.floor(c.owner/3)*3+(c.owner+1)%3,Math.floor(c.owner/3)*3+(c.owner+2)%3];
    let s=E.createGame('idolalive',people(2));
    s=E.applyAction(s,0,{type:'center',id:c.owner,unit:team});s=E.applyAction(s,1,{type:'center',id:1});
    const p=s.players[0];p.vol=120;p.hand=[c.id,1];p.memory=Array(10).fill(1);p.fans=[0,1,2].map(id=>({kind:0,id:id+50}));
    s.players[1].fans=[{id:99,kind:0}];s.audience=[0,1,2].map(id=>({id:id+30,kind:id}));s.audienceDeck=[0,1,2,4,6,1].map((kind,id)=>({id:id+40,kind}));
    const song={type:'song',card:0,singers:team.slice(0,c.voices),slot:1,spotlight:true};
    for(const mode of ['vol','fan'])await check(s,{...song,mode});
    if(c.id===9)await check(s,{type:'reserve',slot:2});
    if(c.id===15)await check(s,{type:'arrange',slot:2});
    if(c.id===18){p.discard=[18];await check(s,{...song,mode:'vol',replay:0});}
    if(c.id===21){p.drinks=2;p.used[7]=true;await check(s,{type:'event',id:0});}
   }
   for(const hero of [1,2,4,8,11,14]){
    const s=E.createGame('bullet',[{...people(2)[0],hero},people(2)[1]]);
    s.players[0].board[0]=bullet(9);s.players[0].discard=[1,2];
    await check(s,{type:'skill',marker:1,from:0,to:3,mood:1});
   }
  });
  await t.test('room counts, existing limits, redaction and table/helper ACLs',async()=>{
   for(const game of ['idolalive','bullet'])for(const n of [2,3,4]){const id=await create(game,n),v=await view(id);assert.equal(v.state.players.length,n);if(game==='idolalive'){assert.equal(v.state.players[1].hand,undefined);assert.equal(v.state.audienceDeck,undefined);}else{assert.equal(v.state.center,undefined);assert.equal(v.state.players[0].current,undefined);assert.equal(v.state.players[1].incoming,undefined);}await assert.rejects(view(id,6),/참가자/);}
   const limits=(await f.db.query("select boardmate_game_min('cryptid') as min,boardmate_game_max('cryptid') as max,boardmate_game_max('bullet') as bullet")).rows[0];assert.deepEqual(limits,{min:3,max:5,bullet:4});
   await f.db.exec('set role anon');await assert.rejects(f.db.query('select * from boardmate_arcade_games'),/permission denied/);await assert.rejects(f.db.query("select boardmate_arcade_idol('{}',0,'{}')"),/permission denied/);await f.db.exec('reset role');
  });
  await t.test('Idol center, wrong seat, singer costs, service, cheers, events and finish',async()=>{
   const id=await create('idolalive');await compare(id,0,{type:'center',id:0});await compare(id,1,{type:'center',id:1});await assert.rejects(act(id,1,{type:'end'}),/차례/);
   let s=await raw(id);s.players[0].hand=[0,6];s.players[0].memory=[0,1,3];s.players[0].vol=30;s.players[0].cheer=7;await f.db.query('update boardmate_arcade_games set state=$2 where room_id=$1',[id,s]);
   await compare(id,0,{type:'song',card:0,singers:[0],mode:'vol'});await compare(id,0,{type:'service',id:1});await compare(id,0,{type:'cheer',effect:'encore'});await compare(id,0,{type:'event',id:0});await compare(id,0,{type:'end'});
   const rev=(await view(id)).revision;await act(id,1,{type:'end'},rev);await assert.rejects(act(id,0,{type:'end'},rev),/revision/);
   await assert.rejects(f.db.query('select boardmate_arcade_action($1,$2,null,$3)',['P0',id,{type:'end'}]),/revision/);
  });
  await t.test('Bullet placement, movements, printed patterns, stars and round barrier match JS',async()=>{
   const id=await create('bullet');await compare(id,0,{type:'draw'});let s=await raw(id);s.players[0].board.fill(null);s.players[0].board[0]=bullet(1000);s.players[0].board[4]=bullet(1001);s.players[0].board[1]=bullet(1002,0,1,true);s.players[0].hand=[0];s.players[0].ap=6;await f.db.query('update boardmate_arcade_games set state=$2 where room_id=$1',[id,s]);await compare(id,0,{type:'pattern',card:0,x:0,y:0});await compare(id,0,{type:'move',from:0,to:10});await assert.rejects(act(id,0,{type:'move',from:4,to:30}),/목적지/);
   s=await raw(id);for(const p of s.players){s.center.push(...p.current.splice(0));p.hand=[];}await f.db.query('update boardmate_arcade_games set state=$2 where room_id=$1',[id,s]);await compare(id,0,{type:'end',power:0});await assert.rejects(act(id,0,{type:'draw'}),/마쳤/);await compare(id,1,{type:'end',power:0});
  });
  await t.test('dedicated room start enforces host and player count without a legacy game whitelist',async()=>{
   const id=(await f.db.query("select create_boardmate_arcade_room('P0','','bullet') as id")).rows[0].id;
   await assert.rejects(f.db.query("select boardmate_arcade_start('P0',$1)",[id]),/2~4/);
   await f.db.query('insert into boardmate_room_members values($1,$2,1)',[id,people(2)[1].user_id]);await assert.rejects(f.db.query("select boardmate_arcade_start('P1',$1)",[id]),/방장/);
   await f.db.exec('set role anon');const v=(await f.db.query("select boardmate_arcade_start('P0',$1) as v",[id])).rows[0].v;await f.db.exec('reset role');assert.equal(v.state.players.length,2);assert.equal((await f.db.query('select status from boardmate_rooms where id=$1 and started_at is not null',[id])).rows[0].status,'playing');
  });
  await t.test('all nine powerups and declining a new full-slot powerup match server rules',async()=>{
   const id=await create('bullet'),base=await raw(id);
   for(let power=0;power<9;power++){
    const s=E.clone(base),p=s.players[0];p.board.fill(null);p.board[0]=bullet(900,0,1,true);p.board[1]=bullet(901);p.ap=4;p.powerups=power===3?[3,8]:[power];p.hand=[0];p.discard=[1];await f.db.query('update boardmate_arcade_games set state=$2 where room_id=$1',[id,s]);
    const a={type:'power',id:power,cells:[0,1],to:5,copy:8};if(power===0){const expected=E.applyAction(s,0,a);await act(id,0,a);const actual=await raw(id);assert.equal(actual.center.length,expected.center.length);assert.deepEqual(actual.players,expected.players);}else await compare(id,0,a);
   }
   const s=E.clone(base);s.players[0].powerups=[1,2,3];s.center.push(...s.players[0].current.splice(0));await f.db.query('update boardmate_arcade_games set state=$2 where room_id=$1',[id,s]);await compare(id,0,{type:'end',power:0,replace:3});
  });
  await t.test('festival reporters add each set’s influencer once and typed discounts agree',async()=>{
   const id=await create('idolalive',4);for(let i=0;i<4;i++)await act(id,i,{type:'center',id:0});let s=await raw(id);s.reporter=false;s.reportersSeen=[];s.audience=Array.from({length:8},(_,id)=>({id:100+id,kind:0}));s.audience[2]={id:28,kind:5};s.audience[1]={id:56,kind:5};s.audienceDeck=Array.from({length:10},(_,id)=>({id:200+id,kind:0}));s.players[0].hand=[2];s.players[0].vol=100;await f.db.query('update boardmate_arcade_games set state=$2 where room_id=$1',[id,s]);await compare(id,0,{type:'song',card:0,singers:[0,1,2],mode:'fan'});s=await raw(id);assert.equal(s.reportersSeen.length,2);assert.equal(s.audienceDeck.filter(c=>c.kind===6).length,2);
   s.players[0].memory=[3];s.players[0].discount=true;await f.db.query('update boardmate_arcade_games set state=$2 where room_id=$1',[id,s]);await compare(id,0,{type:'event',id:0});
   s=await raw(id);s.players[0].boost=0;s.players[0].used=[false,false,false];s.players[0].hand=[0];const previous=s.audience[1].id;await f.db.query('update boardmate_arcade_games set state=$2 where room_id=$1',[id,s]);await compare(id,0,{type:'song',card:0,singers:[0],mode:'fan'});assert.equal((await raw(id)).audience[2].id,previous);
  });
 }finally{await f.db.close();}
});

test('each supplied Bullet character can finish an automated solo game',async()=>{
 await engine();
 for(const [hero,h] of D.HEROES.entries()){
  let s=E.createGame('bullet',[{...people(1)[0],hero}],{mode:'solo'});assert.equal(s.mode,'boss');assert.notEqual(s.boss.hero,hero);
  for(let i=0;i<600&&!s.over;i++){
   s=E.applyAction(s,0,E.aiAction(s,0));assertConservation(s);
  }
  assert.ok(s.over,h.name);
 }
});
test('AI games using all nine idols complete without unavailable singers',async()=>{
 await engine();
 for(let i=0;i<9;i++){
  let s=E.createGame('idolalive',people(2).map(p=>({...p,ai:true})));
  s=E.applyAction(s,0,{type:'center',unit:[i,(i+1)%9,(i+5)%9],id:i});s=E.applyAction(s,1,E.aiAction(s,1));
  for(let j=0;j<600&&!s.over;j++)s=E.applyAction(s,s.current,E.aiAction(s,s.current));
  assert.ok(s.over,D.IDOLS[i].name);
 }
});
