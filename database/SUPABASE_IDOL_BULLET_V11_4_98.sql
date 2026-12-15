-- BoardMate Arena v11.4.98. Apply after SUPABASE_IDOL_BULLET_V11_4_97.sql.
-- Keep the RPC signatures, room locks, existing games and starter card IDs intact.
begin;
create or replace function boardmate_arcade_internal.boardmate_arcade_view(p_token text,p_room_id uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$declare uid uuid;g public.boardmate_arcade_games%rowtype;s jsonb;p jsonb;seat int;i int;begin
 uid:=public.boardmate_session_user(p_token);if uid is null or not exists(select 1 from public.boardmate_room_members where room_id=p_room_id and user_id=uid) then raise exception '이 방의 참가자가 아닙니다.';end if;
 if not exists(select 1 from public.boardmate_rooms where id=p_room_id and game in ('idolalive','bullet')) then raise exception '게임 방이 아닙니다.';end if;
 select * into g from public.boardmate_arcade_games where room_id=p_room_id;if not found then return jsonb_build_object('state',null,'revision',0);end if;
 select ord::int-1 into seat from jsonb_array_elements(g.state->'players') with ordinality t(value,ord) where value->>'user_id'=uid::text;if seat is null then raise exception '게임 참가자가 아닙니다.';end if;
 s:=g.state;
 p:=s->'players'->seat;
 if (s->>'current')::int=seat and p->>'center'='4' and (p->>'opening')::boolean and jsonb_array_length(s->'audienceDeck')>0 then
  s:=s||jsonb_build_object('peek',s->'audienceDeck'->-1->'kind');
 end if;
 if s->>'game'='idolalive' then s:=(s-'audienceDeck')||jsonb_build_object('audienceDeckCount',jsonb_array_length(g.state->'audienceDeck'));
 else s:=(s-'center'-'powerDeck'-'soloCleared')||jsonb_build_object('centerCount',jsonb_array_length(g.state->'center'),'soloClearedCount',jsonb_array_length(g.state->'soloCleared'));end if;
 for i in 0..jsonb_array_length(s->'players')-1 loop
  p:=s->'players'->i;
  if s->>'game'='idolalive' then p:=(p-'deck')||jsonb_build_object('deckCount',jsonb_array_length(p->'deck'));if i<>seat then p:=(p-'hand')||jsonb_build_object('handCount',jsonb_array_length(p->'hand'));end if;
  else p:=(p-'current'-'incoming'-'deck')||jsonb_build_object('currentCount',jsonb_array_length(p->'current'),'incomingCount',jsonb_array_length(p->'incoming'));end if;s:=public.boardmate_arcade_player(s,i,p);
 end loop;return jsonb_build_object('state',s,'revision',g.revision,'seat',seat);
end $$;
create or replace function boardmate_arcade_internal.boardmate_arcade_init(p_token text,p_room_id uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$declare uid uuid;r public.boardmate_rooms%rowtype;s jsonb;p jsonb;people jsonb;players jsonb:='[]';d jsonb;c jsonb;board jsonb;n int;i int;j int;k int;kind int;begin
 uid:=public.boardmate_session_user(p_token);select * into r from public.boardmate_rooms where id=p_room_id for update;
 if uid is null or uid is distinct from r.host_id or r.game not in ('idolalive','bullet') or r.status<>'playing' then raise exception '방장만 진행 중인 방을 준비할 수 있습니다.';end if;
 if exists(select 1 from public.boardmate_arcade_games where room_id=p_room_id) then return boardmate_arcade_internal.boardmate_arcade_view(p_token,p_room_id);end if;
 select jsonb_agg(jsonb_build_object('user_id',m.user_id,'name',p.nickname) order by m.seat) into people from public.boardmate_room_members m join public.boardmate_profiles p on p.user_id=m.user_id where m.room_id=p_room_id;
 n:=jsonb_array_length(people);if n<2 or n>4 then raise exception '2~4인이 필요합니다.';end if;
 s:=jsonb_build_object('version',1,'game',r.game,'mode','online','phase','setup','round',1,'current',0,'over',false,'winners','[]'::jsonb,'log','[]'::jsonb);
 if r.game='idolalive' then
  d:='[]';for i in 0..case when n>2 then 55 else 27 end loop j:=i%28;kind:=case when j<6 then 0 when j<12 then 1 when j<18 then 2 when j<24 then 3 when j<27 then 4 else 5 end;d:=d||jsonb_build_array(jsonb_build_object('id',i,'kind',kind));end loop;
  s:=s||jsonb_build_object('audienceDeck',public.boardmate_arcade_shuffle(d),'audience',(select jsonb_agg('null'::jsonb) from generate_series(1,case when n<=2 then 3 else 2*n end)),'reporter',false,'reportersSeen','[]'::jsonb,'finalRound',false);
  for i in 0..n-1 loop
   select jsonb_agg(z.num%9) into d from generate_series(0,17) z(num);
   p:=(people->i)||jsonb_build_object('center',null,'vol',0,'cheer',0,'used','[false,false,false]'::jsonb,'hand','[]'::jsonb,'deck',public.boardmate_arcade_shuffle(d),'memory','[]'::jsonb,'discard','[]'::jsonb,'fans','[]'::jsonb,'events','[0,1,2]'::jsonb,'boost',0,'magic',false,'discount',false,'turns',0);players:=players||jsonb_build_array(p);
  end loop;s:=jsonb_set(s,'{players}',players);s:=public.boardmate_arcade_refill(s);s:=public.boardmate_arcade_log(s,'유닛 3명과 센터를 선택하세요.');
 else
  d:='[]';for i in 0..139 loop j:=i%28;d:=d||jsonb_build_array(jsonb_build_object('id',i,'color',i/28,'value',case when j<8 then 1 when j<16 then 2 when j<24 then 3 else 4 end,'star',j%8>=6 or j>=26));end loop;d:=public.boardmate_arcade_shuffle(d);
  select jsonb_agg(z.num%9) into c from generate_series(0,26) z(num);c:=public.boardmate_arcade_shuffle(c);s:=s||jsonb_build_object('intensity',1,'soloCleared','[]'::jsonb,'powerDeck',(select jsonb_agg(value order by ord) from jsonb_array_elements(c) with ordinality t(value,ord) where ord>n),'powerDiscard','[]'::jsonb,'powerMarket',(select jsonb_agg(value order by ord) from jsonb_array_elements(c) with ordinality t(value,ord) where ord<=n));
  select jsonb_agg('null'::jsonb) into board from generate_series(1,30);
  for i in 0..n-1 loop
   p:=(people->i)||jsonb_build_object('life',4,'ap',7,'board',board,'hit','[]'::jsonb,'current',(select jsonb_agg(value order by ord) from jsonb_array_elements(d) with ordinality t(value,ord) where ord>i*10 and ord<=(i+1)*10),'incoming','[]'::jsonb,'hand','[]'::jsonb,'deck','[]'::jsonb,'hero',null,'discard','[]'::jsonb,'powerups','[]'::jsonb,'ready',false,'out',false);players:=players||jsonb_build_array(p);
  end loop;s:=s||jsonb_build_object('players',players,'center',(select jsonb_agg(value order by ord) from jsonb_array_elements(d) with ordinality t(value,ord) where ord>n*10));s:=public.boardmate_arcade_log(s,'각자 캐릭터를 선택하세요.');
 end if;
 insert into public.boardmate_arcade_games(room_id,state) values(p_room_id,s);update public.boardmate_rooms set turn_user_id=null,turn_updated_at=now() where id=p_room_id;return boardmate_arcade_internal.boardmate_arcade_view(p_token,p_room_id);
end $$;
create or replace function public.boardmate_arcade_score(p jsonb) returns integer language sql immutable set search_path=pg_catalog,public as $$select coalesce(sum(case (value->>'kind')::int when 1 then 3 when 4 then 2 when 6 then 5 when 7 then case when p->'unit' @> '6'::jsonb then 1 else 0 end else 1 end),0)::int from jsonb_array_elements(p->'fans')$$;
create or replace function public.boardmate_arcade_fans(s jsonb,seat int,n int,as_vol boolean) returns jsonb language plpgsql volatile set search_path=pg_catalog,public as $$declare p jsonb:=s->'players'->seat;a jsonb:=s->'audience';d jsonb:=s->'audienceDeck';got jsonb:='[]';kept jsonb;slots int[];i int;j int;at int;c jsonb;b jsonb;best int;points int;back int;begin
 if jsonb_array_length(s->'players')<=2 then slots:=array[0,1,2];else slots:=array[(2*seat+2)%jsonb_array_length(a),(2*seat+1)%jsonb_array_length(a),2*seat];end if;
 for i in 1..n loop
  at:=null;
  foreach j in array slots loop
   if a->j<>'null'::jsonb and coalesce((a->j->>'reserved')::int,seat)=seat then
    if at is null then at:=j;end if;
    if j=(s->>'fanSlot')::int then at:=j;exit;end if;
   end if;
  end loop;
  if at is null then if jsonb_array_length(d)=0 then exit;end if;c:=d->-1;d:=d-(-1);else c:=a->at;a:=jsonb_set(a,array[at::text],'null');end if;
  c:=c-'reserved';got:=got||jsonb_build_array(c);
  if (c->>'kind')::int=5 and not coalesce(s->'reportersSeen','[]') @> jsonb_build_array(c->'id') then d:=jsonb_build_array(jsonb_build_object('id',999+jsonb_array_length(coalesce(s->'reportersSeen','[]')),'kind',6))||d;s:=s||jsonb_build_object('reporter',true,'reportersSeen',coalesce(s->'reportersSeen','[]')||jsonb_build_array(c->'id'));end if;
 end loop;
 for c in select value from jsonb_array_elements(got) where not value?'muted' loop
  if (c->>'kind')::int=2 then p:=public.boardmate_arcade_cheer(p,1,as_vol);elsif (c->>'kind')::int=4 then p:=jsonb_set(p,'{vol}',to_jsonb(greatest(0,(p->>'vol')::int-10)));end if;
 end loop;
 kept:=got;
 for c in select value from jsonb_array_elements(got) where not value?'muted' and (value->>'kind')::int=3 loop
  if not kept @> jsonb_build_array(c) then continue;end if;best:=-1;back:=null;
  for b,j in select value,ord::int-1 from jsonb_array_elements(kept) with ordinality t(value,ord) loop
   if b=c then continue;end if;points:=case (b->>'kind')::int when 1 then 3 when 4 then 2 when 6 then 5 when 7 then 0 else 1 end;
   if points>best then best:=points;back:=j;end if;
  end loop;
  if back is not null then d:=public.boardmate_arcade_shuffle(jsonb_build_array((kept->back)-'muted')||d);kept:=kept-back;end if;
 end loop;
 s:=s-'fanSlot';
 select coalesce(jsonb_agg(value-'muted' order by ord),'[]') into kept from jsonb_array_elements(kept) with ordinality t(value,ord);
 p:=jsonb_set(p,'{fans}',(p->'fans')||kept);s:=public.boardmate_arcade_player(s,seat,p);s:=jsonb_set(jsonb_set(s,'{audience}',a),'{audienceDeck}',d);s:=public.boardmate_arcade_refill_order(s,slots);
 return public.boardmate_arcade_log(s,(p->>'name')||': 팬 '||jsonb_array_length(kept)||'장 획득 · '||public.boardmate_arcade_score(p)||'점');
end $$;
create or replace function boardmate_arcade_internal.rested(team jsonb) returns jsonb
language sql immutable set search_path=pg_catalog as $$
 select jsonb_agg(not team @> to_jsonb(idx) order by idx)
 from generate_series(0,(select max(value::int) from jsonb_array_elements_text(team))) idx
$$;
revoke all on function boardmate_arcade_internal.rested(jsonb) from public,anon,authenticated;
create or replace function boardmate_arcade_internal.enter_turn(p jsonb) returns jsonb
language sql immutable set search_path=pg_catalog as $$
 select p||jsonb_build_object('used',boardmate_arcade_internal.rested(coalesce(p->'unit','[0,1,2]')),
  'boost',0,'magic',false,'discount',false,'turns',(p->>'turns')::int+1,
  'opening',true,'recharged',false,'refrain',false,
  'cheer',least(7,(p->>'cheer')::int+case when p->>'center'='8' then 1 else 0 end))
$$;
revoke all on function boardmate_arcade_internal.enter_turn(jsonb) from public,anon,authenticated;

create or replace function public.boardmate_arcade_idol(s jsonb,seat int,a jsonb) returns jsonb language plpgsql volatile set search_path=pg_catalog,public as $$declare p jsonb:=s->'players'->seat;c jsonb;e jsonb;cat jsonb:=public.boardmate_arcade_catalog();n int:=jsonb_array_length(s->'players');id int;owner int;voices int;singers jsonb;i int;j int;cost int;required int;chosen int[]:='{}';mem jsonb;dis jsonb;as_vol boolean:=coalesce((a->>'asVol')::boolean,false);typ text:=a->>'type';
 team jsonb:=coalesce(p->'unit','[0,1,2]');slot int:=(a->>'slot')::int;slots int[];valid boolean;
 opening boolean:=coalesce((p->>'opening')::boolean,false);replay int:=(a->>'replay')::int;
 drinks int;pool jsonb;d jsonb;best jsonb;k int;other jsonb;
begin
 if s->>'phase'='setup' then
  team:=coalesce(a->'unit','[0,1,2]');
  if jsonb_typeof(team)<>'array' or jsonb_array_length(team)<>3 or
    (select count(distinct value) from jsonb_array_elements(team) where jsonb_typeof(value)='number' and value::text ~ '^[0-8]$')<>3 then
   raise exception '서로 다른 아이돌 3명을 선택하세요.';
  end if;
  id:=(a->>'id')::int;
  if typ is distinct from 'center' or p->>'center' is not null or id is null or not team @> to_jsonb(id) then raise exception '유닛 안에서 센터를 선택하세요.';end if;
  p:=p||jsonb_build_object('unit',team,'used',boardmate_arcade_internal.rested(team),'cheer',case when id=3 then 1 else 0 end);
  if team<>'[0,1,2]'::jsonb then
   select jsonb_agg(value::int*3+num%3) into d from jsonb_array_elements_text(team),generate_series(0,5) t(num);
   p:=jsonb_set(p,'{deck}',public.boardmate_arcade_shuffle(d));
  end if;
  c:=cat->'idols'->id;p:=p||jsonb_build_object('center',id,'vol',(c->>'vol')::int+case when n>2 or seat=1 then 10 else 0 end);p:=public.boardmate_arcade_draw(p,(c->>'hand')::int);s:=public.boardmate_arcade_player(s,seat,p);
  if not exists(select 1 from jsonb_array_elements(s->'players') q where q->'center'='null'::jsonb) then
   s:=jsonb_set(s,'{phase}','"play"');p:=s->'players'->0;p:=boardmate_arcade_internal.enter_turn(p);if n<>2 then p:=public.boardmate_arcade_draw(p,1);end if;s:=public.boardmate_arcade_player(s,0,p);
  end if;return s;
 end if;
 if (s->>'current')::int<>seat then raise exception '현재 차례가 아닙니다.';end if;
 slots:=case when n<=2 then array[0,1,2] else array[(2*seat+2)%(2*n),(2*seat+1)%(2*n),2*seat] end;
 valid:=slot is not null and slot=any(slots) and s->'audience'->slot<>'null'::jsonb and coalesce((s->'audience'->slot->>'reserved')::int,seat)=seat;
 p:=jsonb_set(p,'{opening}','false');
 if typ='reserve' then
  if p->>'center'<>'3' or (p->>'cheer')::int<1 or not valid or exists(select 1 from jsonb_array_elements(s->'audience') where (value->>'reserved')::int=seat) then raise exception '독점할 관객과 성원 1개가 필요합니다.';end if;
  p:=jsonb_set(p,'{cheer}',to_jsonb((p->>'cheer')::int-1));s:=jsonb_set(s,array['audience',slot::text,'reserved'],to_jsonb(seat));
 elsif typ='bottom' then
  d:=s->'audienceDeck';
  if p->>'center'<>'4' or not opening or jsonb_array_length(d)=0 then raise exception '차례를 시작할 때만 가능합니다.';end if;
  s:=jsonb_set(s,'{audienceDeck}',jsonb_build_array(d->-1)||(d-(-1)));
 elsif typ='arrange' then
  if p->>'center'<>'5' or not opening or not valid or jsonb_array_length(p->'memory')<10 then raise exception '추억 10장과 관객이 필요합니다.';end if;
  s:=public.boardmate_arcade_fans(public.boardmate_arcade_player(s,seat,p)||jsonb_build_object('fanSlot',slot),seat,1,false);p:=s->'players'->seat;
 elsif typ='song' then
  id:=(a->>'card')::int;if id is null or id<0 or id>=jsonb_array_length(p->'hand') then raise exception '손패를 선택하세요.';end if;
  if replay is not null then
   if p->>'center'<>'6' or (p->>'refrain')::boolean or replay<0 or replay>=jsonb_array_length(p->'discard') then raise exception '리프레인을 사용할 수 없습니다.';end if;
   c:=cat->'songs'->((p->'discard'->>replay)::int);
   p:=p||jsonb_build_object('refrain',true,'discard',((p->'discard')-replay)||jsonb_build_array(p->'hand'->id));
  else c:=cat->'songs'->((p->'hand'->>id)::int);end if;
  owner:=(c->>'owner')::int;voices:=(c->>'voices')::int;singers:=a->'singers';
  if jsonb_typeof(singers) is distinct from 'array' then raise exception '아이돌을 선택하세요.';end if;
  if exists(select 1 from jsonb_array_elements(singers) where not team @> value or jsonb_typeof(value)<>'number') or jsonb_array_length(singers)<>voices or (select count(distinct value) from jsonb_array_elements(singers))<>voices or not singers @> to_jsonb(owner) then raise exception '필요한 아이돌을 선택하세요.';end if;
  for i in select value::int from jsonb_array_elements_text(singers) loop if not team @> to_jsonb(i) or (p->'used'->>i)::boolean then raise exception '백스테이지 아이돌이 필요합니다.';end if;end loop;
  if coalesce(a->>'mode','') not in ('vol','fan') then raise exception '노래 모드를 선택하세요.';end if;
  if a->>'mode'='fan' and (p->>'vol')::int<(c->>'need')::int then raise exception '에너지 볼륨이 부족합니다.';end if;
  if a->>'mode'='fan' and coalesce((a->>'extra')::boolean,false) then
   if owner<>0 or voices>2 or (p->>'vol')::int<10 then raise exception '추가 비용을 지불할 수 없습니다.';end if;p:=jsonb_set(p,'{vol}',to_jsonb((p->>'vol')::int-10));
  end if;
  p:=jsonb_set(p,'{hand}',(p->'hand')-id);for i in select value::int from jsonb_array_elements_text(singers) loop p:=jsonb_set(p,array['used',i::text],'true');end loop;
  s:=public.boardmate_arcade_log(s,(p->>'name')||': '||(c->>'name')||' · '||(a->>'mode'));
  if owner=7 and (a->>'mode'='vol' or voices=3) then p:=p||jsonb_build_object('drinks',coalesce((p->>'drinks')::int,0)+1);end if;
  if owner=6 and (voices=3)=(a->>'mode'='vol') and coalesce((a->>'metal')::boolean,true) then
   for i in 2000..2005 loop
    if not ((s->'audience')||(s->'audienceDeck')) @> jsonb_build_array(jsonb_build_object('id',i)) and not exists(select 1 from jsonb_array_elements(s->'players') where value->'fans' @> jsonb_build_array(jsonb_build_object('id',i))) then
     s:=jsonb_set(s,'{audienceDeck}',(s->'audienceDeck')||jsonb_build_array(jsonb_build_object('id',i,'kind',7)));exit;
    end if;
   end loop;
  end if;
  if a->>'mode'='vol' then if owner=2 then p:=public.boardmate_arcade_cheer(p,1,as_vol);end if;p:=jsonb_set(p,'{vol}',to_jsonb((p->>'vol')::int+(c->>'vol')::int));
   if owner=4 or c->>'id'='17' and singers @> '4'::jsonb then p:=public.boardmate_arcade_draw(p,1);end if;
  else
   if (c->>'id')::int=5 then p:=jsonb_set(p,'{vol}',to_jsonb((p->>'vol')::int+10));end if;
   if (c->>'id')::int=8 then p:=public.boardmate_arcade_cheer(p,1,as_vol);end if;
   j:=(c->>'fans')::int+case when (p->>'center')::int=0 and voices=3 then 1 else 0 end+case when coalesce((a->>'extra')::boolean,false) then 1 else 0 end+(p->>'boost')::int+case when (p->>'magic')::boolean then 1 else 0 end;
   if c->>'id'='20' and (select count(*) from jsonb_array_elements(p->'fans') where value->>'kind'='7')>=2 then j:=j+1;end if;
   if owner=5 or c->>'id'='14' and singers @> '5'::jsonb then
    for i in 0..n-1 loop
     other:=s->'players'->i;
     if i<>seat and jsonb_array_length(other->'fans')>0 then
      s:=jsonb_set(s,'{audienceDeck}',jsonb_build_array(other->'fans'->-1)||(s->'audienceDeck'));
      s:=public.boardmate_arcade_player(s,i,jsonb_set(other,'{fans}',(other->'fans')-(-1)));
     end if;
    end loop;
   end if;
   if owner=3 and voices<3 and slot is not null then
    if not valid or voices=1 and (p->>'cheer')::int<1 then raise exception '관객과 성원을 확인하세요.';end if;
    if voices=1 then p:=jsonb_set(p,'{cheer}',to_jsonb((p->>'cheer')::int-1));end if;
    s:=s||jsonb_build_object('fanSlot',slot);j:=1;
   end if;
   if c->>'id'='11' and (a->>'spotlight')::boolean then
    pool:='[]';d:=s->'audienceDeck';chosen:='{}';
    foreach i in array slots loop
     if s->'audience'->i<>'null'::jsonb and coalesce((s->'audience'->i->>'reserved')::int,seat)=seat then
      chosen:=array_append(chosen,i);pool:=pool||jsonb_build_array(s->'audience'->i);
     end if;
    end loop;
    for i in 1..least(2,jsonb_array_length(d)) loop pool:=pool||jsonb_build_array(d->-1);d:=d-(-1);end loop;
    best:='[]';
    for i in 1..least(2,jsonb_array_length(pool)) loop
     select ord::int-1 into k from jsonb_array_elements(pool) with ordinality t(value,ord)
      order by case value->>'kind' when '6' then 5 when '1' then 3 when '4' then 2 when '7' then 0 else 1 end desc,ord limit 1;
     best:=best||jsonb_build_array(pool->k);pool:=pool-k;
    end loop;
    pool:=best||pool;
    foreach i in array chosen loop s:=jsonb_set(s,array['audience',i::text],pool->0);pool:=pool-0;end loop;
    s:=jsonb_set(s,'{audienceDeck}',d||(select coalesce(jsonb_agg(value order by ord desc),'[]') from jsonb_array_elements(pool) with ordinality t(value,ord)));j:=2;
   end if;
   if owner=8 and slot is not null then
    if not valid or voices<>3 and jsonb_array_length(p->'fans')<3 then raise exception '관객 효과를 지울 수 없습니다.';end if;
    s:=jsonb_set(s,array['audience',slot::text,'muted'],'true');
   end if;
   p:=p||'{"boost":0,"magic":false}'::jsonb;s:=public.boardmate_arcade_player(s,seat,p);s:=public.boardmate_arcade_fans(s,seat,j,as_vol);p:=s->'players'->seat;
  end if;
  if replay is not null then p:=jsonb_set(p,'{deck}',jsonb_build_array(c->'id')||(p->'deck'));
  else p:=jsonb_set(p,'{memory}',(p->'memory')||jsonb_build_array(c->'id'));end if;
  p:=p||'{"boost":0,"magic":false}'::jsonb;
 elsif typ='service' then
  id:=(a->>'id')::int;if id is null or not team @> to_jsonb(id) or (p->'used'->>id)::boolean then raise exception '이 아이돌은 이미 행동했습니다.';end if;p:=jsonb_set(p,array['used',id::text],'true');p:=public.boardmate_arcade_cheer(p,1,as_vol);s:=public.boardmate_arcade_log(s,(p->>'name')||': 팬 서비스');
 elsif typ='cheer' then
  cost:=case a->>'effect' when 'draw' then 2 when 'discount' then 3 when 'encore' then 5 else null end;if cost is null or (p->>'cheer')::int<cost then raise exception '성원이 부족합니다.';end if;
  p:=jsonb_set(p,'{cheer}',to_jsonb((p->>'cheer')::int-cost));if (p->>'center')::int=2 then p:=jsonb_set(p,'{magic}','true');end if;
  if a->>'effect'='draw' then p:=public.boardmate_arcade_draw(p,1);elsif a->>'effect'='discount' then p:=jsonb_set(p,'{discount}','true');else p:=jsonb_set(p,'{used}',boardmate_arcade_internal.rested(team));end if;
 elsif typ='event' then
  id:=(a->>'id')::int;if id is null or not (p->'events') @> to_jsonb(id) then raise exception '사용 가능한 이벤트가 아닙니다.';end if;e:=cat->'events'->id;
  if id=2 and ((a->>'card') is null or (a->>'card')::int<0 or (a->>'card')::int>=jsonb_array_length(p->'hand')) then raise exception '손패를 선택하세요.';end if;
  cost:=greatest(0,(e->>'cost')::int-case when (p->>'discount')::boolean then 2 else 0 end);required:=greatest(0,(e->>'required')::int-case when (p->>'discount')::boolean then 2 else 0 end);mem:='[]';dis:=p->'discard';
  drinks:=least(cost,coalesce((p->>'drinks')::int,0));
  if drinks>0 then p:=jsonb_set(p,'{drinks}',to_jsonb((p->>'drinks')::int-drinks));cost:=cost-drinks;required:=greatest(0,required-drinks);end if;
  for i in 0..jsonb_array_length(p->'memory')-1 loop if cardinality(chosen)<required and (cat->'songs'->((p->'memory'->>i)::int)->>'owner')::int=(e->>'owner')::int then chosen:=array_append(chosen,i);end if;end loop;
  if cardinality(chosen)<>required then raise exception '해당 아이돌의 추억이 부족합니다.';end if;
  for i in 0..jsonb_array_length(p->'memory')-1 loop if cardinality(chosen)<cost and not i=any(chosen) then chosen:=array_append(chosen,i);end if;end loop;
  if cardinality(chosen)<>cost then raise exception '추억이 부족합니다.';end if;
  foreach i in array chosen loop dis:=dis||jsonb_build_array(p->'memory'->i);end loop;
  for i in 0..jsonb_array_length(p->'memory')-1 loop if not i=any(chosen) then mem:=mem||jsonb_build_array(p->'memory'->i);end if;end loop;
  if p->>'center'='7' and not coalesce((p->>'recharged')::boolean,false) then
   for i in select value::int from jsonb_array_elements_text(team) loop
    if (p->'used'->>i)::boolean then p:=jsonb_set(p,array['used',i::text],'false')||'{"recharged":true}'::jsonb;exit;end if;
   end loop;
  end if;
  p:=p||jsonb_build_object('memory',mem,'discard',dis,'discount',false,'events',(select coalesce(jsonb_agg(value),'[]') from jsonb_array_elements(p->'events') where value<>to_jsonb(id)));
  if id=0 then p:=jsonb_set(p,'{boost}',to_jsonb((p->>'boost')::int+1));
  elsif id=1 then s:=jsonb_set(s,'{audienceDeck}',public.boardmate_arcade_shuffle((s->'audienceDeck')||(select coalesce(jsonb_agg(value-'reserved'),'[]'::jsonb) from jsonb_array_elements(s->'audience') where value<>'null'::jsonb)));s:=jsonb_set(s,'{audience}',(select jsonb_agg('null'::jsonb) from generate_series(1,jsonb_array_length(s->'audience'))));s:=public.boardmate_arcade_refill(s);
  else j:=(a->>'card')::int;p:=jsonb_set(p,'{memory}',(p->'memory')||jsonb_build_array(p->'hand'->j));p:=jsonb_set(p,'{hand}',(p->'hand')-j);p:=public.boardmate_arcade_draw(p,1);end if;
  s:=public.boardmate_arcade_log(s,(p->>'name')||': '||(e->>'name'));
 elsif typ='end' then
  if (s->>'finalRound')::boolean and seat=n-1 then return public.boardmate_arcade_idol_finish(s);end if;
  i:=(seat+1)%n;s:=jsonb_set(s,'{current}',to_jsonb(i));if i=0 then s:=jsonb_set(s,'{round}',to_jsonb((s->>'round')::int+1));end if;
  s:=s||jsonb_build_object(
   'audience',(select jsonb_agg(case when value='null'::jsonb then value else value-'muted' end order by ord) from jsonb_array_elements(s->'audience') with ordinality t(value,ord)),
   'audienceDeck',(select coalesce(jsonb_agg(value-'muted' order by ord),'[]') from jsonb_array_elements(s->'audienceDeck') with ordinality t(value,ord)));
  p:=boardmate_arcade_internal.enter_turn(s->'players'->i);
  p:=public.boardmate_arcade_draw(p,1);s:=public.boardmate_arcade_player(s,i,p);s:=public.boardmate_arcade_log(s,(p->>'name')||' 차례');
  p:=s->'players'->seat;
 else raise exception '지원하지 않는 행동';end if;
 s:=public.boardmate_arcade_player(s,seat,p);
 if exists(select 1 from jsonb_array_elements(s->'players') q where public.boardmate_arcade_score(q)>=20) then if n<=2 then return public.boardmate_arcade_idol_finish(s);else s:=jsonb_set(s,'{finalRound}','true');end if;end if;
 if not exists(select 1 from jsonb_array_elements(s->'players') q where jsonb_array_length(q->'deck')>0 or jsonb_array_length(q->'hand')>0) then s:=public.boardmate_arcade_idol_finish(s);end if;
 return s;
end $$;
-- First 30 entries are board indices. The tail records ejections in push order.
create or replace function boardmate_arcade_internal.push_map(p jsonb,c jsonb,x int,y int) returns int[]
language plpgsql immutable set search_path=pg_catalog as $$
declare board int[];r jsonb;i int;pos int;tx int;ty int;dx int;dy int;carry int;other int;
begin
 select array_agg(case when value<>'null'::jsonb then ord::int-1 end order by ord) into board from jsonb_array_elements(p->'board') with ordinality t(value,ord);
 for r in select value from jsonb_array_elements(c->'push') loop
  board[1+(y+(r->>1)::int)*5+x+(r->>0)::int]:=null;
 end loop;
 for r in select value from jsonb_array_elements(c->'push') loop
  tx:=x+(r->>0)::int;ty:=y+(r->>1)::int;i:=ty*5+tx;
  if p->'board'->i='null'::jsonb then continue;end if;
  dx:=case when r->>2 in ('<','↖') then -1 when r->>2 in ('>','↗') then 1 else 0 end;
  dy:=case when r->>2 in ('^','↖','↗') then -1 else 0 end;
  if dx=0 and dy=0 then raise exception '알 수 없는 패턴 방향'; end if;
  carry:=i;
  while carry is not null loop
   tx:=tx+dx;ty:=ty+dy;if tx not between 0 and 4 or ty<0 then board:=array_append(board,carry);exit;end if;
   pos:=1+ty*5+tx;other:=board[pos];board[pos]:=carry;carry:=other;
  end loop;
 end loop;
 return board;
end $$;
revoke all on function boardmate_arcade_internal.push_map(jsonb,jsonb,int,int) from public,anon,authenticated;

create or replace function public.boardmate_arcade_pattern(p jsonb,id int,x int,y int) returns integer[] language plpgsql stable set search_path=pg_catalog,public as $$declare c jsonb:=public.boardmate_arcade_catalog()->'patterns'->id;r jsonb;b jsonb;k text;v int;eq int;result int[]:='{}';
 hero int:=coalesce((p->>'hero')::int,0);i int;j int;col int;amount int;hits int[];total int:=0;marker boolean;
begin
 if c is null or x is null or y is null or x<0 or y<0 or x+(c->>'w')::int>5 or y+(c->>'h')::int>6 then return null;end if;
 if c?'columns' then
  if y<>0 then return null;end if;
  for i in 0..(c->>'w')::int-1 loop
   hits:=array(select q*5+x+i from generate_series(5,0,-1) q where p->'board'->(q*5+x+i)<>'null'::jsonb);
   if cardinality(hits)<>(c->'columns'->>i)::int then return null;end if;
   select count(*) into amount from jsonb_array_elements(c->'clear') where (value->>0)::int=i;
   result:=result||hits[1:amount];
  end loop;
  return result;
 end if;
 for r in select value from jsonb_array_elements(c->'req') loop
  i:=(y+(r->>1)::int)*5+x+(r->>0)::int;b:=p->'board'->i;k:=r->>2;
  marker:=coalesce(p->'markers' @> to_jsonb(i),false);
  if k in ('scope','target') then
   if not marker or k='target' and b='null'::jsonb then return null;end if;
  elsif k='empty' then
   if b<>'null'::jsonb or hero=2 and marker then return null;end if;
  elsif k in ('sum','add') then
   if k='add' and b='null'::jsonb then return null;end if;
   total:=total+coalesce((b->>'value')::int,0);
  elsif b='null'::jsonb then
   if not (hero=2 and marker and k='any') then return null;end if;
  else
   col:=array_position(array['red','blue','green','yellow','pink'],k)-1;
   if col<>(b->>'color')::int and not (b?'wild') then return null;end if;
   v:=(b->>'value')::int;
   if k in ('1','2','3','4') and (b?'wild' or k<>v::text) and not (hero=5 and v=3) then return null;end if;
   if k='equal' then if b?'wild' or eq<>v then return null;end if;eq:=v;end if;
  end if;
 end loop;
 if hero=3 then
  if total<6 then return null;end if;
  return array(select q from generate_series(29,0,-1) q where p->'board'->q<>'null'::jsonb and
   (total>=13 or q%5<x or q%5>=x+(c->>'w')::int or q/5<y or q/5>=y+(c->>'h')::int) limit case when total<10 then 2 else 3 end);
 end if;
 if jsonb_array_length(c->'push')>0 then
  hits:=boardmate_arcade_internal.push_map(p,c,x,y);
  return hits[31:cardinality(hits)];
 end if;
 for r in select value from jsonb_array_elements(c->'clear') loop result:=array_append(result,(y+(r->>1)::int)*5+x+(r->>0)::int);end loop;
 if c?'also' then r:=c->'also';result:=array_append(result,(y+(r->>1)::int)*5+x+(r->>0)::int);end if;
 if hero=5 and p->>'combo'='2' then
  result:=result||array(select q from generate_series(0,29) q where p->'board'->q->>'value'='3' and not q=any(result));
 elsif hero=14 and p->>'mood'='1' then
  result:=result||array(select q from generate_series(29,0,-1) q where p->'board'->q->>'value'='2' and not q=any(result) limit 1);
 end if;
 return result;
end $$;

create or replace function public.boardmate_arcade_clear(s jsonb,seat int,cells int[]) returns jsonb language plpgsql immutable set search_path=pg_catalog,public as $$declare p jsonb:=s->'players'->seat;q jsonb;b jsonb;got jsonb:='[]';i int;stars int:=0;j int;begin
 foreach i in array cells loop b:=p->'board'->i;if b<>'null'::jsonb then got:=got||jsonb_build_array(b-'wild');p:=jsonb_set(p,array['board',i::text],'null');if (b->>'star')::boolean and not b?'wild' then stars:=stars+1;end if;end if;end loop;
 p:=jsonb_set(p,'{ap}',to_jsonb(least((public.boardmate_arcade_catalog()->'heroes'->coalesce((p->>'hero')::int,0)->>'ap')::int,(p->>'ap')::int+stars)));s:=public.boardmate_arcade_player(s,seat,p);j:=public.boardmate_arcade_next(s,seat);q:=s->'players'->j;q:=jsonb_set(q,'{incoming}',(q->'incoming')||got);return public.boardmate_arcade_player(s,j,q);
end $$;
create or replace function public.boardmate_arcade_power(s jsonb,seat int,id int,a jsonb) returns jsonb language plpgsql volatile set search_path=pg_catalog,public as $$declare p jsonb:=s->'players'->seat;q jsonb;i int;j int;k int;b jsonb;cells int[];begin
 select array_agg(value::int) into cells from jsonb_array_elements_text(coalesce(a->'cells','[]'));i:=cells[1];j:=cells[2];
 if id in (0,2,4,6) and (i is null or i not between 0 and 29 or p->'board'->i='null'::jsonb) then raise exception '총알을 선택하세요.';end if;
 if id in (0,4) and (cardinality(cells)<>2 or j is null or i=j or j not between 0 and 29 or p->'board'->j='null'::jsonb) then raise exception '총알 2개를 선택하세요.';end if;
 if id=0 then s:=jsonb_set(s,'{center}',public.boardmate_arcade_shuffle((s->'center')||jsonb_build_array((p->'board'->i)-'wild',(p->'board'->j)-'wild')));p:=jsonb_set(jsonb_set(p,array['board',i::text],'null'),array['board',j::text],'null');
 elsif id=1 then if jsonb_array_length(p->'discard')=0 then raise exception '버린 패턴이 없습니다.';end if;p:=jsonb_set(p,'{hand}',(p->'hand')||jsonb_build_array(p->'discard'->-1));p:=jsonb_set(p,'{discard}',(p->'discard')-(-1));
 elsif id=2 then return public.boardmate_arcade_clear(s,seat,array[i]);
 elsif id=3 then k:=(a->>'copy')::int;if k is null or k=3 or not (p->'powerups') @> to_jsonb(k) then raise exception '복사할 다른 강화를 선택하세요.';end if;return public.boardmate_arcade_power(s,seat,k,a);
 elsif id=4 then b:=p->'board'->i;p:=jsonb_set(jsonb_set(p,array['board',i::text],p->'board'->j),array['board',j::text],b);
 elsif id=5 then if jsonb_array_length(p->'deck')+jsonb_array_length(p->'discard')=0 then raise exception '뽑을 패턴이 없습니다.';end if;p:=public.boardmate_arcade_draw(p,1,true);
 elsif id=6 then k:=(a->>'to')::int;if k is null or k not between 0 and 29 or p->'board'->k<>'null'::jsonb or p->>'hero'='2' and p->'markers' @> to_jsonb(k) then raise exception '빈 목적지를 선택하세요.';end if;p:=jsonb_set(jsonb_set(p,array['board',k::text],p->'board'->i),array['board',i::text],'null');
 elsif id=7 then select ord::int-1 into k from jsonb_array_elements(s->'center') with ordinality t(value,ord) where (value->>'star')::boolean limit 1;if k is null then raise exception '별 총알이 없습니다.';end if;j:=public.boardmate_arcade_next(s,seat);q:=s->'players'->j;q:=jsonb_set(q,'{incoming}',(q->'incoming')||jsonb_build_array(s->'center'->k));s:=public.boardmate_arcade_player(s,j,q);s:=jsonb_set(s,'{center}',(s->'center')-k);
 elsif id=8 then p:=jsonb_set(p,'{ap}',to_jsonb(least((public.boardmate_arcade_catalog()->'heroes'->coalesce((p->>'hero')::int,0)->>'ap')::int,(p->>'ap')::int+1)));
 else raise exception '지원하지 않는 강화';end if;return public.boardmate_arcade_player(s,seat,p);
end $$;
create or replace function public.boardmate_arcade_bullet_cleanup(s jsonb) returns jsonb language plpgsql volatile set search_path=pg_catalog,public as $$declare i int;j int;n int:=jsonb_array_length(s->'players');alive int[];tied int[];min_count int;lost int:=0;p jsonb;q jsonb;market jsonb:=s->'powerMarket';deck jsonb:=s->'powerDeck';begin
 if exists(select 1 from jsonb_array_elements(s->'players') q0 where not (q0->>'out')::boolean and not (q0->>'ready')::boolean) then return s;end if;
 select array_agg(ord::int-1) into alive from jsonb_array_elements(s->'players') with ordinality t(value,ord) where (value->>'life')::int>0 and not (value->>'out')::boolean;
 if cardinality(alive)=1 then return s||jsonb_build_object('over',true,'phase','finished','winners',to_jsonb(alive));end if;
 if coalesce(cardinality(alive),0)=0 then
  select min(jsonb_array_length(value->'current')) into min_count from jsonb_array_elements(s->'players') where not (value->>'out')::boolean;
  select array_agg(ord::int-1) into tied from jsonb_array_elements(s->'players') with ordinality t(value,ord) where not (value->>'out')::boolean and jsonb_array_length(value->'current')=min_count;
  if cardinality(tied)=1 then return s||jsonb_build_object('over',true,'phase','finished','winners',to_jsonb(tied));end if;
  s:=jsonb_set(s,'{sudden}','true');for i in 0..n-1 loop p:=s->'players'->i;p:=p||jsonb_build_object('out',not i=any(tied),'ready',not i=any(tied),'life',case when i=any(tied) then 1 else 0 end,'current',(p->'current')||(p->'incoming'),'incoming','[]'::jsonb);s:=public.boardmate_arcade_player(s,i,p);end loop;return public.boardmate_arcade_log(s,'서든 데스: 총알 배치만 가능합니다.');
 end if;
 for i in 0..n-1 loop
  p:=s->'players'->i;if not (p->>'out')::boolean and (p->>'life')::int<=0 then
   lost:=lost+1;p:=jsonb_set(p,'{out}','true');s:=public.boardmate_arcade_player(s,i,p);j:=public.boardmate_arcade_next(s,i);q:=s->'players'->j;
   s:=jsonb_set(s,'{center}',(s->'center')||(select coalesce(jsonb_agg(value-'wild'),'[]') from jsonb_array_elements(p->'board') where value<>'null'::jsonb)||(p->'hit')||(p->'current')||(q->'incoming'));
   q:=jsonb_set(q,'{incoming}',p->'incoming');s:=public.boardmate_arcade_player(s,j,q);p:=p||jsonb_build_object('board',(select jsonb_agg('null'::jsonb) from generate_series(1,30)),'hit','[]'::jsonb,'current','[]'::jsonb,'incoming','[]'::jsonb);s:=public.boardmate_arcade_player(s,i,p);
  end if;
 end loop;
 s:=s||jsonb_build_object('intensity',(s->>'intensity')::int+1+lost,'round',(s->>'round')::int+1);
 for i in 0..n-1 loop p:=s->'players'->i;if not (p->>'out')::boolean then p:=p||jsonb_build_object('current',(p->'current')||(p->'incoming'),'incoming','[]'::jsonb,'ap',public.boardmate_arcade_catalog()->'heroes'->coalesce((p->>'hero')::int,0)->'ap','combo',0,'ready',false);if p->>'hero'='13' then p:=p||jsonb_build_object('die',1+floor(random()*6)::int);end if;s:=public.boardmate_arcade_player(s,i,p);end if;end loop;
 while jsonb_array_length(market)<n loop
  if jsonb_array_length(deck)=0 then deck:=public.boardmate_arcade_shuffle(s->'powerDiscard');s:=jsonb_set(s,'{powerDiscard}','[]');end if;if jsonb_array_length(deck)=0 then exit;end if;market:=market||jsonb_build_array(deck->-1);deck:=deck-(-1);
 end loop;s:=s||jsonb_build_object('powerMarket',market,'powerDeck',deck);return public.boardmate_arcade_log(s,'라운드 '||(s->>'round')||' · 강도 '||(s->>'intensity'));
end $$;
create or replace function public.boardmate_arcade_bullet(s jsonb,seat int,a jsonb) returns jsonb language plpgsql volatile set search_path=pg_catalog,public as $$declare p jsonb:=s->'players'->seat;typ text:=a->>'type';b jsonb;id int;i int;j int;x int;y int;dx int;dy int;cost int;at int:=null;cnt int:=0;n int;cells int[];
 hero int:=coalesce((p->>'hero')::int,0);h jsonb:=public.boardmate_arcade_catalog()->'heroes'->hero;
 hand_max int:=(h->>'hand')::int;combo int:=coalesce((p->>'combo')::int,0);
 free boolean;diagonal boolean;shifted jsonb;q jsonb;
begin
 if s->>'phase'='setup' then
  id:=(a->>'id')::int;
  if typ is distinct from 'hero' or p->>'hero' is not null or id is null or id<0 or id>=jsonb_array_length(public.boardmate_arcade_catalog()->'heroes') then raise exception '캐릭터를 선택하세요.';end if;
  h:=public.boardmate_arcade_catalog()->'heroes'->id;
  p:=p||jsonb_build_object('hero',id,'deck',public.boardmate_arcade_shuffle(h->'deck'),'ap',h->'ap','life',h->'life','combo',0);
  if id=2 then p:=p||'{"markers":[12]}'::jsonb;
  elsif id=4 then p:=p||'{"markers":[11,13]}'::jsonb;
  elsif id=11 then p:=p||'{"colors":[0,1,2,3,4]}'::jsonb;
  elsif id=13 then p:=p||jsonb_build_object('die',1+floor(random()*6)::int);
  elsif id=14 then p:=p||'{"mood":0}'::jsonb;end if;
  s:=public.boardmate_arcade_player(s,seat,public.boardmate_arcade_draw(p,(h->>'hand')::int,true));
  if not exists(select 1 from jsonb_array_elements(s->'players') where value->>'hero' is null) then s:=jsonb_set(s,'{phase}','"play"');end if;
  return s;
 end if;
 if (p->>'out')::boolean or (p->>'ready')::boolean then raise exception '라운드를 마쳤거나 탈락했습니다.';end if;
 if coalesce((s->>'sudden')::boolean,false) and typ<>'draw' then raise exception '서든 데스에서는 총알만 뽑습니다.';end if;
 if typ='draw' then
  if jsonb_array_length(p->'current')>0 then b:=p->'current'->-1;p:=jsonb_set(p,'{current}',(p->'current')-(-1));
  elsif coalesce((s->>'sudden')::boolean,false) then if jsonb_array_length(s->'center')=0 then return s||'{"over":true,"phase":"finished","winners":[],"reason":"공급처 소진 · 무승부"}'::jsonb;end if;b:=s->'center'->-1;s:=jsonb_set(s,'{center}',(s->'center')-(-1));
  else raise exception '현재 주머니가 비었습니다.';end if;
  x:=(b->>'color')::int;
  if hero=11 then select ord::int-1 into x from jsonb_array_elements(p->'colors') with ordinality t(value,ord) where value=b->'color';end if;
  n:=case when hero=14 and p->>'mood'='3' then 4 else (b->>'value')::int end;
  for y in 0..5 loop
   i:=y*5+x;
   if p->'board'->i='null'::jsonb and not (hero=2 and p->'markers' @> to_jsonb(i)) then
    cnt:=cnt+1;if cnt=n then at:=i;exit;end if;
   end if;
  end loop;
  if at is null and hero=7 and public.boardmate_arcade_catalog()->'patterns'->((p->'discard'->>-1)::int)->'shield'=b->'color' then
   j:=public.boardmate_arcade_next(s,seat);q:=s->'players'->j;
   s:=public.boardmate_arcade_player(s,j,jsonb_set(q,'{incoming}',(q->'incoming')||jsonb_build_array(b)));
  elsif at is null and hero=14 and p->>'mood'='2' and b->>'value'='3' then
   s:=jsonb_set(s,'{center}',jsonb_build_array(b)||(s->'center'));
  elsif at is null then p:=p||jsonb_build_object('life',(p->>'life')::int-1,'hit',(p->'hit')||jsonb_build_array(b));if (p->>'life')::int<=0 then p:=jsonb_set(p,'{ready}','true');end if;
  else p:=jsonb_set(p,array['board',at::text],b);end if;
 elsif typ='skill' then
  i:=(a->>'from')::int;j:=(a->>'to')::int;
  if hero in (1,2,4,11,13) then
   if (p->>'ap')::int<1 then raise exception 'AP가 부족합니다.';end if;
   p:=jsonb_set(p,'{ap}',to_jsonb((p->>'ap')::int-1));
  end if;
  if hero in (1,8) then
   if i is null or i not between 0 and 29 or p->'board'->i='null'::jsonb then raise exception '탄환을 선택하세요.';end if;
   if hero=1 then
    if p->'board'->i?'wild' then raise exception '이미 뒤집었습니다.';end if;
    p:=jsonb_set(p,array['board',i::text,'wild'],'true');
   else
    if jsonb_array_length(p->'discard')<2 then raise exception '버린 패턴이 부족합니다.';end if;
    p:=jsonb_set(p,'{discard}',(p->'discard')-(-1)-(-1));
    s:=public.boardmate_arcade_clear(public.boardmate_arcade_player(s,seat,p),seat,array[i]);p:=s->'players'->seat;
   end if;
  elsif hero in (2,4) then
   i:=case when hero=2 then 0 else (a->>'marker')::int end;
   if i is null or i<0 or i>=jsonb_array_length(p->'markers') or j is null or j not between 0 and 29 or p->'markers' @> to_jsonb(j) or hero=2 and p->'board'->j<>'null'::jsonb then raise exception '마커를 옮길 칸을 선택하세요.';end if;
   p:=jsonb_set(p,array['markers',i::text],to_jsonb(j));
  elsif hero=11 then
   if i is null or j is null or i not between 0 and 4 or j not between 0 and 4 or i=j then raise exception '두 열을 선택하세요.';end if;
   p:=jsonb_set(jsonb_set(p,array['colors',i::text],p->'colors'->j),array['colors',j::text],p->'colors'->i);
  elsif hero=13 then p:=p||jsonb_build_object('die',1+floor(random()*6)::int);
  elsif hero=14 then
   i:=(a->>'mood')::int;
   if i is null or i not between 0 and 3 or combo<>0 or p->'ap'<>h->'ap' then raise exception '라운드 시작에 기분을 고르세요.';end if;
   p:=jsonb_set(p,'{mood}',to_jsonb(i));
  else raise exception '사용할 수 없는 능력입니다.';end if;
 elsif typ='move' then
  i:=(a->>'from')::int;j:=(a->>'to')::int;if i is null or j is null or i not between 0 and 29 or j not between 0 and 29 or p->'board'->i='null'::jsonb or p->'board'->j<>'null'::jsonb then raise exception '총알과 빈 목적지를 선택하세요.';end if;
  dx:=j%5-i%5;dy:=j/5-i/5;
  diagonal:=hero=1 and abs(dx)=abs(dy);
  free:=hero=14 and p->>'mood'='0' and p->'board'->i->>'value'='1';
  if (dx=0)=(dy=0) and not diagonal and not free or hero=2 and p->'markers' @> to_jsonb(j) then raise exception '한 방향으로만 이동합니다.';end if;
  cost:=case when free then 1 when diagonal then abs(dx) when dy<0 then -dy*(case when hero=15 then 1 else 2 end)
   when dy>0 then case when (a->>'drop')::boolean then 2 else dy end else abs(dx) end;
  if hero=13 and (p->>'die')::int>=4 then cost:=greatest(1,cost-1);end if;
  if (p->>'ap')::int<cost then raise exception 'AP가 부족합니다.';end if;
  p:=jsonb_set(jsonb_set(p,array['board',j::text],p->'board'->i),array['board',i::text],'null');p:=jsonb_set(p,'{ap}',to_jsonb((p->>'ap')::int-cost));
 elsif typ='pattern' then
  i:=(a->>'card')::int;if i is null or i<0 or i>=jsonb_array_length(p->'hand') then raise exception '패턴을 선택하세요.';end if;id:=(p->'hand'->>i)::int;cells:=public.boardmate_arcade_pattern(p,id,(a->>'x')::int,(a->>'y')::int);if cells is null then raise exception '패턴 조건에 맞지 않습니다.';end if;
  if jsonb_array_length(public.boardmate_arcade_catalog()->'patterns'->id->'push')>0 then
   select jsonb_agg(p->'board'->idx order by ord) into shifted from unnest(boardmate_arcade_internal.push_map(p,public.boardmate_arcade_catalog()->'patterns'->id,(a->>'x')::int,(a->>'y')::int)) with ordinality t(idx,ord) where ord<=30;
  end if;
  p:=p||jsonb_build_object('hand',(p->'hand')-i,'discard',(p->'discard')||to_jsonb(id));s:=public.boardmate_arcade_player(s,seat,p);s:=public.boardmate_arcade_clear(s,seat,cells);p:=s->'players'->seat;s:=public.boardmate_arcade_log(s,(p->>'name')||': '||(public.boardmate_arcade_catalog()->'patterns'->id->>'name'));
  if shifted is not null then p:=jsonb_set(p,'{board}',shifted);end if;
  p:=p||jsonb_build_object('combo',combo+1);
  if hero=10 and jsonb_array_length(p->'deck')>0 then p:=public.boardmate_arcade_draw(p,1,true);end if;
 elsif typ='patternDraw' then
  cost:=case hero when 9 then 1 when 15 then 4 else 2 end;
  if hero=10 or (p->>'ap')::int<cost or jsonb_array_length(p->'deck')+jsonb_array_length(p->'discard')=0 then raise exception 'AP 또는 패턴이 부족합니다.';end if;p:=jsonb_set(p,'{ap}',to_jsonb((p->>'ap')::int-cost));p:=public.boardmate_arcade_draw(p,case when hero=15 then 3 else 1 end,true);
 elsif typ='discardPattern' then
  if jsonb_array_length(p->'current')<>0 or jsonb_array_length(p->'hand')<=hand_max then raise exception '주머니를 비운 뒤 초과 패턴만 버립니다.';end if;
  i:=(a->>'card')::int;if i is null or i<0 or i>=jsonb_array_length(p->'hand') then raise exception '패턴을 선택하세요.';end if;p:=p||jsonb_build_object('hand',(p->'hand')-i,'discard',(p->'discard')||jsonb_build_array(p->'hand'->i));
 elsif typ='power' then
  id:=(a->>'id')::int;if id is null or not (p->'powerups') @> to_jsonb(id) then raise exception '보유한 강화가 아닙니다.';end if;
  s:=public.boardmate_arcade_power(s,seat,id,a);p:=s->'players'->seat;
  select ord::int-1 into i from jsonb_array_elements(p->'powerups') with ordinality t(value,ord) where value=to_jsonb(id) limit 1;p:=jsonb_set(p,'{powerups}',(p->'powerups')-i);s:=jsonb_set(s,'{powerDiscard}',(s->'powerDiscard')||to_jsonb(id));
 elsif typ='end' then
  if jsonb_array_length(p->'current')<>0 then raise exception '주머니의 총알을 모두 배치하세요.';end if;if jsonb_array_length(p->'hand')>hand_max then raise exception '초과 패턴을 버리세요.';end if;
  if hero=10 and combo>0 then
   n:=case when combo>=10 then 14 when combo>=7 then 10 when combo>=4 then 7 else 5 end;
   cells:=array(select k from generate_series(29,0,-1) k where p->'board'->k<>'null'::jsonb limit n);
   s:=public.boardmate_arcade_clear(s,seat,cells);p:=s->'players'->seat;
   p:=p||jsonb_build_object('deck',public.boardmate_arcade_shuffle((p->'deck')||(p->'discard')),'discard','[]'::jsonb);
  end if;
  if jsonb_array_length(s->'powerMarket')>0 then
   i:=(a->>'power')::int;if i is null or i<0 or i>=jsonb_array_length(s->'powerMarket') then raise exception '가져올 강화를 선택하세요.';end if;id:=(s->'powerMarket'->>i)::int;s:=jsonb_set(s,'{powerMarket}',(s->'powerMarket')-i);
   if jsonb_array_length(p->'powerups')>=3 then j:=(a->>'replace')::int;if j is null or j not between 0 and 3 then raise exception '교체하거나 버릴 강화를 선택하세요.';end if;if j=3 then s:=jsonb_set(s,'{powerDiscard}',(s->'powerDiscard')||to_jsonb(id));else s:=jsonb_set(s,'{powerDiscard}',(s->'powerDiscard')||jsonb_build_array(p->'powerups'->j));p:=jsonb_set(p,'{powerups}',(p->'powerups')-j);end if;else j:=0;end if;
   if j<>3 then p:=jsonb_set(p,'{powerups}',(p->'powerups')||to_jsonb(id));end if;
  end if;
  p:=public.boardmate_arcade_draw(p,hand_max-jsonb_array_length(p->'hand'),true);n:=(s->>'intensity')::int;if jsonb_array_length(s->'center')<n then return s||'{"over":true,"phase":"finished","winners":[],"reason":"공급처 소진 · 무승부"}'::jsonb;end if;
  p:=jsonb_set(p,'{current}',(select coalesce(jsonb_agg(value order by ord),'[]') from jsonb_array_elements(s->'center') with ordinality t(value,ord) where ord>jsonb_array_length(s->'center')-n));
  s:=jsonb_set(s,'{center}',(select coalesce(jsonb_agg(value order by ord),'[]') from jsonb_array_elements(s->'center') with ordinality t(value,ord) where ord<=jsonb_array_length(s->'center')-n));p:=jsonb_set(p,'{ready}','true');
 else raise exception '지원하지 않는 행동';end if;
 s:=public.boardmate_arcade_player(s,seat,p);return public.boardmate_arcade_bullet_cleanup(s);
end $$;
-- GENERATED CATALOG
create or replace function public.boardmate_arcade_catalog() returns jsonb language sql immutable set search_path=pg_catalog,public as $fn$ select $catalog${"idols":[{"id":"hiyori","name":"아이자와 히요리","vol":30,"hand":5,"skill":"3인곡의 팬 획득 +1"},{"id":"saki","name":"시노다 사키","vol":40,"hand":5,"skill":"성원 획득 대신 VOL +10% 선택 가능"},{"id":"fumino","name":"코즈키 후미노","vol":30,"hand":4,"skill":"성원 효과 사용 후 다음 곡의 팬 획득 +1 (중첩 없음)"},{"id":"eri","name":"히메노 에리","vol":30,"hand":5,"skill":"성원 1개로 시작. 성원 1개로 관객 한 명을 독점"},{"id":"otoha","name":"루리카와 오토하","vol":30,"hand":6,"skill":"차례 시작에 관객 덱 맨 위를 보고 맨 아래로 보낼 수 있음"},{"id":"ryoko","name":"히이라기 료코","vol":30,"hand":5,"skill":"차례 시작에 추억 10장 이상이면 관객 한 명 획득"},{"id":"juri","name":"시노미야 쥬리","vol":40,"hand":5,"skill":"매 차례 한 번 손패 1장을 버려 버린 곡을 공연한 뒤 덱 맨 아래로"},{"id":"tsukasa","name":"타카나시 츠카사","vol":30,"hand":4,"skill":"매 차례 첫 이벤트에 행동한 아이돌 한 명 복귀"},{"id":"kanon","name":"아마우 카논","vol":20,"hand":4,"skill":"차례 시작마다 성원 1개 획득"}],"songs":[{"id":0,"name":"Magic Time!","owner":0,"voices":1,"vol":10,"fans":1,"need":60,"effect":"추가 VOL -10%로 팬 +1"},{"id":1,"name":"GO 스트레이트!!","owner":0,"voices":2,"vol":20,"fans":2,"need":80,"effect":"추가 VOL -10%로 팬 +1"},{"id":2,"name":"ROCKET DASH!!!","owner":0,"voices":3,"vol":30,"fans":4,"need":100,"effect":"효과 없음"},{"id":3,"name":"emotions!","owner":1,"voices":1,"vol":20,"fans":1,"need":60,"effect":"효과 없음"},{"id":4,"name":"#토라져 잠든 다음날","owner":1,"voices":2,"vol":30,"fans":2,"need":80,"effect":"효과 없음"},{"id":5,"name":"들뜨고 싶지 않Night?","owner":1,"voices":3,"vol":40,"fans":3,"need":100,"effect":"팬 모드: VOL +10%"},{"id":6,"name":"점선 말풍선","owner":2,"voices":1,"vol":10,"fans":1,"need":60,"effect":"VOL 모드: 성원 +1"},{"id":7,"name":"사랑해주지 않는 왕자님","owner":2,"voices":2,"vol":20,"fans":2,"need":80,"effect":"VOL 모드: 성원 +1"},{"id":8,"name":"BRAND NEW MY STORY","owner":2,"voices":3,"vol":30,"fans":3,"need":100,"effect":"VOL / 팬 모드: 성원 +1"},{"id":9,"name":"짜증러브","owner":3,"voices":1,"vol":10,"fans":1,"need":60,"effect":"팬 모드에서 성원 1개로 원하는 관객 1명 획득"},{"id":10,"name":"순정 포이즌","owner":3,"voices":2,"vol":20,"fans":2,"need":80,"effect":"팬 모드에서 원하는 관객 1명 획득 가능"},{"id":11,"name":"내가 스타라이트","owner":3,"voices":3,"vol":30,"fans":3,"need":100,"effect":"팬 모드에서 관객석과 덱 위 2장 중 고득점 2명 선택 가능"},{"id":12,"name":"자줏빛 음색 ~SHION~","owner":4,"voices":1,"vol":10,"fans":1,"need":60,"effect":"VOL 모드에 노래 1장 뽑기"},{"id":13,"name":"Part of You","owner":4,"voices":2,"vol":20,"fans":2,"need":80,"effect":"VOL 모드에 노래 1장 뽑기"},{"id":14,"name":"DETERMINATION","owner":4,"voices":3,"vol":30,"fans":3,"need":100,"effect":"오토하 참여 시 VOL 모드에 1장 뽑기, 료코 참여 시 팬 모드에 상대 팬 1장 반환"},{"id":15,"name":"Deal with","owner":5,"voices":1,"vol":10,"fans":1,"need":60,"effect":"팬 모드에 상대 팬 1장 반환"},{"id":16,"name":"Apart from You","owner":5,"voices":2,"vol":20,"fans":2,"need":80,"effect":"팬 모드에 상대 팬 1장 반환"},{"id":17,"name":"DETERMINATION","owner":5,"voices":3,"vol":30,"fans":3,"need":100,"effect":"오토하 참여 시 VOL 모드에 1장 뽑기, 료코 참여 시 팬 모드에 상대 팬 1장 반환"},{"id":18,"name":"그려가던 꿈","owner":6,"voices":1,"vol":10,"fans":1,"need":60,"effect":"팬 모드에 메탈 팬 1장 추가"},{"id":19,"name":"금단 자기암시","owner":6,"voices":2,"vol":20,"fans":2,"need":80,"effect":"팬 모드에 메탈 팬 1장 추가"},{"id":20,"name":"RE:RAISE IN FLAMES","owner":6,"voices":3,"vol":30,"fans":3,"need":100,"effect":"VOL 모드에 메탈 팬 추가, 팬 모드에 메탈 팬 2명 이상이면 팬 +1"},{"id":21,"name":"나는 나를 오해하고 있어","owner":7,"voices":1,"vol":10,"fans":1,"need":60,"effect":"VOL 모드에 드링크 +1"},{"id":22,"name":"Break Your World","owner":7,"voices":2,"vol":20,"fans":2,"need":80,"effect":"VOL 모드에 드링크 +1"},{"id":23,"name":"QUEST DIVER","owner":7,"voices":3,"vol":30,"fans":3,"need":100,"effect":"두 모드 모두 드링크 +1"},{"id":24,"name":"귀여움♡의 대가를 요구합니닷!","owner":8,"voices":1,"vol":10,"fans":1,"need":60,"effect":"내 팬 3명 이상이면 팬 한 명의 효과 무효화"},{"id":25,"name":"Travel Music ..zzZ","owner":8,"voices":2,"vol":20,"fans":2,"need":80,"effect":"내 팬 3명 이상이면 팬 한 명의 효과 무효화"},{"id":26,"name":"카논☆ 쇼 타임!","owner":8,"voices":3,"vol":30,"fans":3,"need":100,"effect":"관객 한 명의 효과 무효화"}],"events":[{"id":0,"name":"무엇과도 맞바꿀 수 없는 순간","cost":3,"owner":0,"required":2,"effect":"이번 턴 다음 노래의 팬 획득 +1"},{"id":1,"name":"셔플!","cost":3,"owner":null,"required":0,"effect":"관객석을 관객 덱에 돌려 섞고 보충"},{"id":2,"name":"임기응변","cost":0,"owner":null,"required":0,"effect":"손패 1장을 추억에 놓고 1장 뽑기"}],"patterns":[{"name":"탈출 속도","en":"Escape Velocity","w":5,"h":1,"req":[[0,0,"any"],[4,0,"any"]],"clear":[[1,0],[2,0],[3,0]]},{"name":"검은 송곳니","en":"Black Fang","w":3,"h":3,"req":[[0,0,"any"],[2,0,"any"],[0,1,"any"],[2,1,"any"]],"clear":[[0,2],[1,2],[2,2]]},{"name":"중력 우물","en":"Gravity Well","w":3,"h":2,"req":[[0,1,"empty"],[1,1,"3"],[2,1,"empty"]],"clear":[[0,0],[1,0],[2,0]]},{"name":"자유 부유","en":"Free Floating","w":3,"h":2,"req":[[1,0,"any"],[0,1,"any"],[2,1,"any"]],"clear":[[0,0],[2,0],[1,1]]},{"name":"압쇄력","en":"Crushing Force","w":2,"h":3,"req":[[1,0,"any"],[1,1,"any"],[1,2,"any"]],"clear":[[0,0],[0,1],[0,2]]},{"name":"별빛 폭발","en":"Starlight Buster","w":4,"h":3,"req":[[0,0,"any"],[0,1,"any"],[0,2,"any"]],"clear":[[1,1],[2,1],[3,1]]},{"name":"유성","en":"Shooting Star","w":1,"h":5,"req":[[0,0,"yellow"],[0,1,"any"]],"clear":[[0,2],[0,3],[0,4]]},{"name":"190,000 충돌기","en":"190,000 Collider","w":5,"h":1,"req":[[0,0,"empty"],[1,0,"empty"]],"clear":[[2,0],[3,0],[4,0]]},{"name":"초신성","en":"Supernova","w":2,"h":3,"req":[[0,1,"any"],[0,2,"red"]],"clear":[[1,0],[1,1],[1,2]]},{"name":"중력자 장막","en":"Graviton Curtain","w":3,"h":2,"req":[[0,0,"equal"],[2,0,"equal"]],"clear":[[0,1],[1,1],[2,1]]},{"name":"녹아내린 선율","w":3,"h":2,"req":[[0,0,"red"],[2,0,"pink"]],"clear":[[1,0],[0,1],[1,1],[2,1]],"push":[]},{"name":"나무 왈츠","w":3,"h":2,"req":[[0,0,"green"],[1,0,"green"],[2,0,"any"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"불꽃 악구","w":2,"h":3,"req":[[1,1,"pink"],[1,2,"pink"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"지휘","w":4,"h":4,"req":[[2,2,"both"],[3,2,"empty"],[3,3,"yellow"]],"clear":[[0,0],[1,1],[2,2]],"push":[]},{"name":"촉매 화음","w":3,"h":3,"req":[[1,0,"green"],[1,1,"both"],[1,2,"any"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"드롭","w":2,"h":4,"req":[[1,0,"any"],[1,1,"pink"],[1,2,"pink"]],"clear":[[0,2],[0,3],[1,3]],"push":[]},{"name":"크로스페이드","w":2,"h":3,"req":[[0,1,"yellow"],[1,1,"both"]],"clear":[[1,0],[1,1],[1,2]],"push":[]},{"name":"열의 고조","w":3,"h":2,"req":[[0,0,"red"],[1,0,"blue"],[0,1,"red"]],"clear":[[2,0],[1,1],[2,1]],"push":[]},{"name":"불타는 다리","w":3,"h":2,"req":[[0,1,"red"],[1,1,"red"]],"clear":[[0,0],[1,0],[2,0],[2,1]],"push":[]},{"name":"베토벤","w":3,"h":3,"req":[[0,0,"any"],[1,1,"3"],[0,2,"any"]],"clear":[[2,0],[2,1],[2,2]],"push":[]},{"name":"종이 칼","w":3,"h":3,"req":[[0,0,"red"],[0,1,"any"],[0,2,"any"]],"clear":[[1,0],[1,1],[2,1]],"push":[]},{"name":"천 마리 학","w":3,"h":3,"req":[[0,0,"any"],[2,0,"any"],[1,1,"any"]],"clear":[[0,2],[1,2],[2,2]],"push":[]},{"name":"종이 폭탄","w":3,"h":3,"req":[[0,1,"any"],[2,1,"any"],[0,2,"any"],[2,2,"any"]],"clear":[[1,0],[1,1],[1,2]],"push":[]},{"name":"클레이모어","w":3,"h":2,"req":[[0,1,"any"],[1,1,"3"],[2,1,"any"]],"clear":[[0,0],[1,0],[2,0]],"push":[]},{"name":"꽃놀이","w":3,"h":4,"req":[[1,1,"any"],[1,2,"any"],[1,3,"any"]],"clear":[[1,0],[0,1],[2,1]],"push":[]},{"name":"매그넘","w":5,"h":2,"req":[[0,0,"any"],[1,0,"any"],[0,1,"any"]],"clear":[[2,0],[3,0],[4,0]],"push":[]},{"name":"탄환 열차","w":1,"h":6,"req":[[0,0,"blue"],[0,1,"any"],[0,2,"any"]],"clear":[[0,3],[0,4],[0,5]],"push":[]},{"name":"떨어지는 선인장꽃","w":3,"h":3,"req":[[0,0,"any"],[2,0,"any"],[1,1,"any"]],"clear":[[0,1],[2,1],[1,2]],"push":[]},{"name":"테이저","w":2,"h":4,"req":[[0,2,"any"],[1,2,"any"],[0,3,"empty"],[1,3,"empty"]],"clear":[[1,0],[0,1],[1,1]],"push":[]},{"name":"종이비행기","w":3,"h":3,"req":[[1,1,"any"],[0,2,"any"],[2,2,"any"]],"clear":[[0,0],[1,0],[2,0]],"push":[]},{"name":"핑거 건","w":3,"h":3,"req":[[0,0,"sum"],[2,0,"sum"],[0,1,"sum"],[2,1,"sum"],[0,2,"equal"],[2,2,"equal"]],"clear":[],"push":[]},{"name":"자석 광선","w":4,"h":4,"req":[[0,0,"add"],[1,1,"add"],[2,2,"add"],[3,3,"add"]],"clear":[],"push":[]},{"name":"AR 폭탄","w":2,"h":2,"req":[[0,0,"add"],[1,0,"add"],[0,1,"add"],[1,1,"add"]],"clear":[],"push":[]},{"name":"변환기","w":3,"h":3,"req":[[0,0,"add"],[1,0,"add"],[2,0,"add"],[1,1,"add"],[1,2,"empty"]],"clear":[],"push":[]},{"name":"부스터","w":1,"h":5,"req":[[0,0,"add"],[0,1,"add"],[0,2,"add"],[0,3,"add"],[0,4,"add"]],"clear":[],"push":[]},{"name":"방출 레이저","w":5,"h":1,"req":[[0,0,"add"],[1,0,"add"],[2,0,"add"],[3,0,"add"],[4,0,"add"]],"clear":[],"push":[]},{"name":"과부하","w":3,"h":3,"req":[[0,0,"sum"],[2,0,"sum"],[1,1,"empty"],[0,2,"sum"],[2,2,"sum"]],"clear":[],"push":[]},{"name":"반발 광선","w":4,"h":4,"req":[[3,0,"add"],[2,1,"add"],[1,2,"add"],[0,3,"add"]],"clear":[],"push":[]},{"name":"솔리그램","w":1,"h":4,"req":[[0,0,"sum"],[0,1,"sum"],[0,2,"sum"],[0,3,"any"]],"clear":[],"push":[]},{"name":"경례","w":5,"h":2,"req":[[0,0,"add"],[4,0,"add"],[2,1,"add"]],"clear":[],"push":[]},{"name":"레벨 7","w":3,"h":3,"req":[[1,0,"target"]],"clear":[[0,2],[2,2]],"push":[]},{"name":"더블 배럴","w":3,"h":2,"req":[[0,0,"any"],[1,0,"scope"],[2,0,"any"]],"clear":[[0,1],[2,1]],"push":[]},{"name":"이방인","w":3,"h":3,"req":[[1,2,"target"]],"clear":[[0,0],[2,0]],"push":[]},{"name":"별빛","w":3,"h":3,"req":[[1,1,"target"]],"clear":[[2,0],[0,2]],"push":[]},{"name":"중화기","w":5,"h":1,"req":[[4,0,"scope"]],"clear":[[0,0],[1,0]],"push":[]},{"name":"캐서린","w":3,"h":2,"req":[[0,1,"any"],[1,1,"scope"],[2,1,"any"]],"clear":[[0,0],[2,0]],"push":[]},{"name":"M30","w":5,"h":1,"req":[[0,0,"scope"]],"clear":[[3,0],[4,0]],"push":[]},{"name":"A10","w":3,"h":3,"req":[[1,1,"target"]],"clear":[[0,0],[2,2]],"push":[]},{"name":"마법사","w":1,"h":3,"req":[[0,1,"target"]],"clear":[[0,0],[0,2]],"push":[]},{"name":"보물 사냥꾼","w":3,"h":1,"req":[[1,0,"target"]],"clear":[[0,0],[2,0]],"push":[]},{"name":"삼중 공격","w":2,"h":5,"req":[[0,3,"any"],[0,4,"any"],[1,4,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"몰리의 오만","w":3,"h":3,"req":[[1,0,"any"],[0,2,"any"],[2,2,"any"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"플로이드의 배신","w":3,"h":2,"req":[[0,0,"1"],[0,1,"2"],[1,1,"3"]],"clear":[[1,0],[2,0],[2,1]],"push":[]},{"name":"아폴로니우스의 탐욕","w":5,"h":3,"req":[[2,0,"any"],[0,2,"any"],[4,2,"any"]],"clear":[[1,1],[2,1],[3,1]],"push":[]},{"name":"피타고라스의 조급함","w":3,"h":4,"req":[[0,0,"any"],[0,2,"any"],[2,2,"any"]],"clear":[[0,3],[1,3],[2,3]],"push":[]},{"name":"삼각법","w":5,"h":5,"req":[[2,0,"any"],[0,4,"any"],[4,4,"any"]],"clear":[[1,4],[2,4],[3,4]],"push":[]},{"name":"파스칼의 태만","w":3,"h":2,"req":[[0,0,"1"],[2,0,"1"],[1,1,"2"]],"clear":[[1,0],[0,1],[2,1]],"push":[]},{"name":"오노의 허영","w":4,"h":2,"req":[[1,0,"any"],[0,1,"any"],[1,1,"any"]],"clear":[[2,0],[2,1],[3,1]],"push":[]},{"name":"헤론의 수치","w":3,"h":3,"req":[[1,0,"any"],[0,1,"any"],[2,1,"any"]],"clear":[[0,2],[1,2],[2,2]],"push":[]},{"name":"네 뒤에","w":3,"h":2,"req":[[1,0,"empty"]],"clear":[],"push":[[0,1,"<"],[1,1,"<"],[2,1,"<"]]},{"name":"도착과 동시에","w":3,"h":2,"req":[[1,1,"empty"]],"clear":[],"push":[[0,0,">"],[1,0,">"],[2,0,">"]]},{"name":"기습 폭우","w":3,"h":2,"req":[[1,1,"empty"]],"clear":[],"push":[[1,0,"^"],[0,1,"↖"],[2,1,"↗"]]},{"name":"오싹한 등골","w":3,"h":2,"req":[[1,0,"empty"]],"clear":[],"push":[[0,1,"^"],[1,1,"^"],[2,1,"^"]]},{"name":"헤드뱅어","w":2,"h":3,"req":[[0,0,"empty"],[0,1,"empty"],[0,2,"empty"]],"clear":[],"push":[[1,0,">"],[1,1,">"],[1,2,">"]]},{"name":"통곡","w":2,"h":3,"req":[[1,0,"empty"],[1,1,"empty"],[1,2,"empty"]],"clear":[],"push":[[0,0,"<"],[0,1,"<"],[0,2,"<"]]},{"name":"충격 비명","w":2,"h":2,"req":[[0,1,"empty"]],"clear":[],"push":[[0,0,"^"],[1,1,">"]]},{"name":"공포의 소음","w":2,"h":2,"req":[[1,1,"empty"]],"clear":[],"push":[[1,0,"^"],[0,1,"<"]]},{"name":"깜짝 놀라기","w":1,"h":4,"req":[[0,3,"empty"]],"clear":[],"push":[[0,0,"^"],[0,1,"^"],[0,2,"^"]]},{"name":"망자를 깨워라","w":3,"h":2,"req":[[1,1,"empty"]],"clear":[],"push":[[0,0,"^"],[1,0,"^"],[2,0,"^"]]},{"name":"폭발","w":1,"h":6,"req":[[0,0,"any"],[0,1,"any"],[0,2,"any"]],"clear":[[0,3],[0,4],[0,5]],"push":[],"shield":0},{"name":"우천 취소","w":5,"h":1,"req":[[1,0,"any"],[3,0,"any"]],"clear":[[0,0],[2,0],[4,0]],"push":[],"shield":3},{"name":"소행성대","w":5,"h":1,"req":[[0,0,"any"],[1,0,"any"],[2,0,"both"],[3,0,"both"],[4,0,"both"]],"clear":[[2,0],[3,0],[4,0]],"push":[],"shield":4},{"name":"암 바주카","w":5,"h":1,"req":[[0,0,"red"],[1,0,"blue"]],"clear":[[2,0],[3,0],[4,0]],"push":[],"shield":1},{"name":"더블헤더","w":5,"h":1,"req":[[0,0,"empty"],[4,0,"empty"]],"clear":[[1,0],[2,0],[3,0]],"push":[],"shield":2},{"name":"문샷","w":1,"h":6,"req":[[0,3,"any"],[0,4,"any"],[0,5,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[],"shield":1},{"name":"강타자","w":1,"h":5,"req":[[0,0,"1"],[0,1,"2"]],"clear":[[0,2],[0,3],[0,4]],"push":[],"shield":2},{"name":"만루 홈런","w":1,"h":5,"req":[[0,3,"any"],[0,4,"3"]],"clear":[[0,0],[0,1],[0,2]],"push":[],"shield":4},{"name":"커브볼","w":1,"h":5,"req":[[0,0,"any"],[0,4,"any"]],"clear":[[0,1],[0,2],[0,3]],"push":[],"shield":3},{"name":"버스터 너클","w":5,"h":1,"req":[[3,0,"empty"],[4,0,"empty"]],"clear":[[0,0],[1,0],[2,0]],"push":[],"shield":0},{"name":"신성한 지팡이","w":3,"h":3,"req":[[1,1,"any"],[0,2,"any"],[2,2,"any"]],"clear":[[0,0],[1,0],[2,0]],"push":[]},{"name":"북극성","w":3,"h":4,"req":[[1,0,"any"],[1,2,"any"]],"clear":[[0,3],[1,3],[2,3]],"push":[]},{"name":"검과 권총","w":5,"h":1,"req":[[0,0,"red"],[1,0,"any"]],"clear":[[2,0],[3,0],[4,0]],"push":[]},{"name":"포획 장치","w":5,"h":2,"req":[[0,0,"any"],[2,0,"any"],[4,0,"any"]],"clear":[[1,0],[3,0],[2,1]],"push":[]},{"name":"구형 카메라","w":3,"h":3,"req":[[0,0,"empty"],[2,0,"empty"],[0,1,"empty"],[2,1,"empty"],[0,2,"empty"],[2,2,"empty"]],"clear":[[1,0],[1,1],[1,2]],"push":[]},{"name":"블랙홀","w":2,"h":4,"req":[[0,1,"any"],[0,2,"any"],[0,3,"any"]],"clear":[[1,0],[1,1],[1,2]],"push":[]},{"name":"고양이 검","w":3,"h":4,"req":[[1,0,"any"],[0,1,"any"],[2,1,"any"]],"clear":[[1,1],[1,2],[1,3]],"push":[]},{"name":"헤어드라이어","w":5,"h":2,"req":[[3,0,"any"],[4,0,"any"],[4,1,"any"]],"clear":[[0,0],[1,0],[2,0]],"push":[]},{"name":"레이서","w":5,"h":3,"req":[[0,0,"any"],[4,1,"any"],[0,2,"any"]],"clear":[[1,1],[2,1],[3,1]],"push":[]},{"name":"마법의 펜","w":5,"h":1,"req":[[0,0,"any"],[1,0,"any"]],"clear":[[2,0],[3,0],[4,0]],"push":[]},{"name":"빛의 구조물","w":1,"h":4,"req":[[0,1,"both"],[0,2,"both"],[0,3,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"소리의 연금술","w":4,"h":4,"req":[[0,2,"empty"],[1,2,"both"],[0,3,"blue"]],"clear":[[3,0],[2,1],[1,2]],"push":[]},{"name":"확성기","w":3,"h":3,"req":[[1,0,"any"],[1,2,"any"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"야구 방망이","w":1,"h":5,"req":[[0,3,"3"],[0,4,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"새로운 무기","w":5,"h":1,"req":[[0,0,"red"],[4,0,"any"]],"clear":[[1,0],[2,0],[3,0]],"push":[]},{"name":"블래스터","w":3,"h":4,"req":[[1,2,"any"],[0,3,"any"],[2,3,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"인형","w":3,"h":5,"req":[[1,1,"any"],[1,3,"any"]],"clear":[[2,0],[0,2],[2,4]],"push":[]},{"name":"창","w":3,"h":4,"req":[[1,1,"both"],[1,2,"any"],[1,3,"any"]],"clear":[[0,0],[2,0],[1,1]],"push":[]},{"name":"나뭇잎","w":3,"h":4,"req":[[0,1,"any"],[0,2,"any"],[0,3,"any"]],"clear":[[2,0],[1,1],[1,2]],"push":[]},{"name":"엘루로스","w":4,"h":3,"req":[[0,0,"any"],[1,1,"3"],[0,2,"any"]],"clear":[[2,0],[3,1],[2,2]],"push":[]},{"name":"산화 피막","w":3,"h":3,"req":[[0,0,"both"],[1,1,"both"],[2,2,"both"]],"clear":[[0,0],[1,1],[2,2]],"push":[]},{"name":"도선","w":3,"h":3,"req":[[1,1,"any"],[0,2,"both"],[2,2,"both"]],"clear":[[1,0],[0,2],[2,2]],"push":[]},{"name":"나선","w":3,"h":3,"req":[[1,0,"any"],[2,1,"both"],[1,2,"any"]],"clear":[[2,0],[2,1],[2,2]],"push":[]},{"name":"맞물림","w":3,"h":3,"req":[[1,0,"any"],[0,1,"any"],[1,2,"any"]],"clear":[[2,0],[1,1],[2,2]],"push":[]},{"name":"몰리브덴","w":3,"h":3,"req":[[0,1,"any"],[2,1,"any"],[1,2,"any"]],"clear":[[0,0],[1,0],[2,0]],"push":[]},{"name":"소멸기","w":3,"h":3,"req":[[1,1,"both"],[2,1,"any"],[1,2,"any"],[2,2,"any"]],"clear":[[0,0],[2,0],[1,1]],"push":[]},{"name":"위상 이동","w":3,"h":3,"req":[[0,0,"any"],[2,0,"any"],[1,1,"any"]],"clear":[[0,2],[1,2],[2,2]],"push":[]},{"name":"외장재","w":3,"h":3,"req":[[0,1,"any"],[1,1,"both"],[2,1,"any"]],"clear":[[0,0],[1,1],[0,2]],"push":[]},{"name":"강화재","w":3,"h":3,"req":[[1,0,"any"],[0,1,"any"],[2,1,"any"]],"clear":[[2,0],[1,1],[0,2]],"push":[]},{"name":"쌍둥이","w":3,"h":3,"req":[[2,0,"any"],[1,1,"any"],[0,2,"both"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"720","w":4,"h":2,"req":[[1,0,"any"],[2,0,"any"],[0,1,"empty"],[3,1,"any"]],"clear":[],"push":[]},{"name":"본리스","w":3,"h":4,"req":[[0,0,"any"],[1,0,"any"],[2,0,"any"]],"clear":[],"push":[]},{"name":"페이키","w":5,"h":3,"req":[[0,0,"empty"],[2,0,"empty"],[1,2,"any"]],"clear":[],"push":[]},{"name":"360","w":4,"h":2,"req":[[0,0,"empty"],[3,0,"any"],[1,1,"any"],[2,1,"any"]],"clear":[],"push":[]},{"name":"노 컴플라이","w":5,"h":3,"req":[[2,0,"any"],[3,2,"any"],[4,2,"any"]],"clear":[],"push":[]},{"name":"노즈그라인드","w":3,"h":3,"req":[[0,0,"any"],[2,0,"empty"],[1,1,"any"],[0,2,"empty"],[2,2,"any"]],"clear":[],"push":[]},{"name":"올리","w":5,"h":3,"req":[[3,0,"any"],[2,2,"empty"],[4,2,"empty"]],"clear":[],"push":[]},{"name":"파워슬라이드","w":3,"h":4,"req":[[0,3,"any"],[1,3,"any"],[2,3,"any"]],"clear":[],"push":[]},{"name":"틱택","w":2,"h":3,"req":[[0,0,"any"],[0,1,"any"],[1,2,"any"]],"clear":[],"push":[]},{"name":"트리플 킥플립","w":5,"h":3,"req":[[2,0,"any"],[0,2,"any"],[1,2,"any"]],"clear":[],"push":[]},{"name":"불운의 연속","w":4,"h":2,"req":[[0,1,"blue"],[1,1,"empty"],[2,1,"empty"],[3,1,"empty"]],"clear":[[0,0],[1,0],[2,0],[3,0]],"push":[]},{"name":"유혹의 부름","w":3,"h":2,"req":[[0,0,"any"],[1,0,"blue"],[2,0,"any"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"경고","w":3,"h":2,"req":[[0,0,"any"],[2,0,"any"],[1,1,"yellow"]],"clear":[[0,1],[2,1]],"push":[],"also":[1,1]},{"name":"책략","w":3,"h":3,"req":[[0,0,"any"],[2,0,"any"]],"clear":[[0,1],[2,1],[1,2]],"push":[]},{"name":"교훈","w":3,"h":2,"req":[[0,0,"both"],[1,0,"red"],[2,0,"both"]],"clear":[[0,0],[2,0],[0,1],[2,1]],"push":[]},{"name":"섬","w":3,"h":4,"req":[[0,3,"empty"],[1,3,"yellow"],[2,3,"empty"]],"clear":[[1,0],[1,1],[1,2]],"push":[]},{"name":"개구리","w":3,"h":4,"req":[[2,0,"green"],[0,1,"any"],[1,1,"any"]],"clear":[[2,1],[2,2],[2,3]],"push":[]},{"name":"네스","w":2,"h":4,"req":[[0,0,"any"],[1,0,"pink"]],"clear":[[0,1],[0,2],[0,3]],"push":[]},{"name":"흰 토끼","w":3,"h":2,"req":[[0,0,"any"],[1,0,"empty"],[2,0,"any"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"황도대","w":3,"h":3,"req":[[0,0,"red"],[1,0,"any"]],"clear":[[1,1],[1,2],[2,2]],"push":[]},{"name":"아카펠라","w":1,"h":3,"req":[],"clear":[[0,0],[0,1],[0,2]],"push":[],"columns":[5]},{"name":"코러스","w":3,"h":1,"req":[],"clear":[[0,0],[1,0],[2,0]],"push":[],"columns":[2,3,2]},{"name":"목 풀기","w":4,"h":1,"req":[],"clear":[[0,0],[3,0]],"push":[],"columns":[null,0,0,null]},{"name":"프리스타일","w":5,"h":1,"req":[],"clear":[[0,0],[2,0],[4,0]],"push":[],"columns":[null,3,null,3,null]},{"name":"울림","w":3,"h":1,"req":[],"clear":[[0,0],[1,0],[2,0]],"push":[],"columns":[null,5,null]},{"name":"라이브","w":5,"h":1,"req":[],"clear":[[0,0],[2,0],[4,0]],"push":[],"columns":[3,null,null,null,3]},{"name":"스피커","w":3,"h":2,"req":[],"clear":[[0,0],[0,1],[1,1]],"push":[],"columns":[3,2,1]},{"name":"발성","w":3,"h":2,"req":[],"clear":[[2,0],[1,1],[2,1]],"push":[],"columns":[1,2,3]},{"name":"방음벽","w":3,"h":3,"req":[],"clear":[[1,0],[1,1],[1,2]],"push":[],"columns":[4,null,4]},{"name":"음파","w":3,"h":3,"req":[],"clear":[[1,0],[1,1],[1,2]],"push":[],"columns":[1,4,1]},{"name":"던전맨","w":3,"h":3,"req":[[0,0,"both"],[0,1,"any"],[0,2,"any"]],"clear":[[0,0],[1,1],[2,2]],"push":[]},{"name":"경비병 Ⅰ","w":4,"h":3,"req":[[1,0,"any"],[0,1,"any"],[2,1,"any"]],"clear":[[3,0],[3,1],[3,2]],"push":[]},{"name":"경비병 Ⅱ","w":4,"h":3,"req":[[2,0,"any"],[1,1,"any"],[3,1,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"다이아몬드 잭","w":3,"h":4,"req":[[1,1,"any"],[2,2,"any"],[1,3,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"감옥","w":3,"h":3,"req":[[0,0,"any"],[2,0,"any"],[0,2,"any"],[2,2,"any"]],"clear":[[1,0],[1,1],[1,2]],"push":[]},{"name":"함정","w":5,"h":2,"req":[[0,0,"any"],[4,0,"any"]],"clear":[[1,1],[2,1],[3,1]],"push":[]},{"name":"퀸 메이커","w":3,"h":2,"req":[[0,0,"any"],[1,0,"both"],[0,1,"any"],[1,1,"both"]],"clear":[[1,0],[1,1],[2,1]],"push":[]},{"name":"규칙의 왕","w":4,"h":2,"req":[[0,0,"red"],[0,1,"red"]],"clear":[[1,1],[2,1],[3,1]],"push":[]},{"name":"모래시계","w":3,"h":4,"req":[[0,0,"any"],[1,0,"any"],[2,0,"any"]],"clear":[[1,1],[1,2],[1,3]],"push":[]},{"name":"해자","w":3,"h":2,"req":[[0,0,"any"],[2,0,"any"],[1,1,"both"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"변신","w":2,"h":5,"req":[[0,3,"any"],[1,3,"any"],[0,4,"any"],[1,4,"any"]],"clear":[[1,0],[1,1],[1,2]],"push":[]},{"name":"전격","w":5,"h":2,"req":[[0,0,"any"],[1,0,"any"],[0,1,"any"],[1,1,"any"]],"clear":[[2,0],[3,0],[4,0]],"push":[]},{"name":"화염구","w":3,"h":3,"req":[[0,1,"any"],[1,1,"any"],[0,2,"any"],[1,2,"any"]],"clear":[[1,0],[2,0],[2,1]],"push":[]},{"name":"돌진","w":3,"h":2,"req":[[0,0,"any"],[1,0,"any"],[0,1,"both"],[1,1,"both"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"마법","w":2,"h":5,"req":[[0,3,"any"],[1,3,"any"],[0,4,"any"],[1,4,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"산성 물보라","w":4,"h":3,"req":[[2,1,"any"],[3,1,"any"],[2,2,"any"],[3,2,"any"]],"clear":[[0,0],[0,1],[0,2]],"push":[]},{"name":"가시 채찍","w":5,"h":5,"req":[[3,3,"any"],[4,3,"any"],[3,4,"any"],[4,4,"any"]],"clear":[[0,0],[1,1],[2,2]],"push":[]},{"name":"저주","w":5,"h":2,"req":[[3,0,"any"],[4,0,"any"],[3,1,"any"],[4,1,"any"]],"clear":[[0,0],[1,0],[2,0]],"push":[]},{"name":"깨물기","w":2,"h":4,"req":[[0,2,"any"],[1,2,"any"],[0,3,"any"],[1,3,"any"]],"clear":[[0,0],[0,1],[1,1]],"push":[]},{"name":"변신술","w":3,"h":3,"req":[[0,1,"any"],[1,1,"any"],[0,2,"any"],[1,2,"any"]],"clear":[[0,0],[1,0],[2,0]],"push":[]},{"name":"하루 종일","w":2,"h":3,"req":[[0,0,"blue"],[0,1,"yellow"]],"clear":[[1,0],[1,1],[1,2]],"push":[]},{"name":"오래된 쿠키","w":3,"h":2,"req":[[0,0,"yellow"],[2,0,"pink"]],"clear":[[1,0],[0,1],[1,1]],"push":[]},{"name":"상한 우유","w":3,"h":2,"req":[[0,0,"red"],[2,0,"yellow"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"쇼핑하는 날","w":3,"h":2,"req":[[0,0,"green"],[2,0,"yellow"]],"clear":[[1,0],[0,1],[1,1]],"push":[]},{"name":"보름달 쿠키","w":3,"h":2,"req":[[0,0,"blue"],[2,0,"pink"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"취침 시간","w":3,"h":2,"req":[[0,0,"red"],[2,0,"blue"]],"clear":[[1,0],[0,1],[1,1]],"push":[]},{"name":"달에서 쓰는 돈","w":3,"h":2,"req":[[0,0,"blue"],[2,0,"green"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"쿠키와 우유","w":3,"h":2,"req":[[0,0,"red"],[2,0,"pink"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"제과류","w":3,"h":2,"req":[[0,0,"green"],[1,0,"green"],[2,0,"pink"]],"clear":[[0,1],[1,1],[2,1]],"push":[]},{"name":"점심값","w":3,"h":2,"req":[[0,0,"red"],[2,0,"green"]],"clear":[[0,1],[1,1],[2,1]],"push":[]}],"heroes":[{"id":"esfir","name":"에스퍼 볼코바","life":4,"ap":7,"hand":4,"skill":"최대 화력 · 패턴 4장, 위로 이동과 급강하","deck":[0,1,2,3,4,5,6,7,8,9]},{"id":"adel","name":"아델하이드 베켄바워","skill":"총알의 선율 · 대각선 이동 1 AP, 뒤집은 탄환은 모든 색으로 사용","life":4,"ap":7,"hand":3,"deck":[10,11,12,13,14,15,16,17,18,19]},{"id":"mariel","name":"마리엘 마틴","skill":"행동파 · 마리엘 마커는 무색 탄환 역할. 빈칸을 선택해 1 AP로 이동","life":4,"ap":7,"hand":3,"deck":[20,21,22,23,24,25,26,27,28,29]},{"id":"ling","name":"링-링 샤오","skill":"계산 · +칸의 합이 6 / 10 / 13 이상이면 2 / 3 / 3발 자동 제거. 13부터 패턴 안도 포함","life":4,"ap":7,"hand":3,"deck":[30,31,32,33,34,35,36,37,38,39]},{"id":"senka","name":"센카 카순","skill":"조준 · 조준점 두 개를 빈칸이나 탄환 위에 배치. 선택한 칸으로 1 AP에 이동","life":4,"ap":7,"hand":3,"deck":[40,41,42,43,44,45,46,47,48,49]},{"id":"ekoru","name":"에코루 카파카히","skill":"신성한 형상 · 숫자 3은 만능. 매 라운드 세 번째 패턴으로 시야의 3을 전부 제거","life":3,"ap":6,"hand":3,"deck":[50,51,52,53,54,55,56,57,58]},{"id":"youngja","name":"김영자","skill":"공중 부양 · 화살표 방향으로 밀고 시야 밖으로 나간 탄환을 제거","life":4,"ap":7,"hand":3,"deck":[59,60,61,62,63,64,65,66,67,68]},{"id":"rie","name":"리에 아카기","skill":"어딜 감히! · 버린 패턴 맨 위 색과 같은 탄환에 맞으면 피해 대신 제거","life":2,"ap":7,"hand":3,"deck":[69,70,71,72,73,74,75,76,77,78]},{"id":"behemoth","name":"베헤모스","skill":"꼬리 무기고 · 패턴 20장. 버린 패턴 2장을 소모해 선택한 탄환 제거","life":4,"ap":7,"hand":3,"deck":[79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98]},{"id":"anne","name":"앤 클레어 포스위드","skill":"공방 · 조건과 제거 패턴 10쌍을 미리 겹쳐 쓰는 Arena 방식","life":4,"ap":7,"hand":3,"deck":[99,100,101,102,103,104,105,106,107,108]},{"id":"juri","name":"주리","skill":"끝내주는 콤보 · 패턴 손패 1장. 성공 시 새로 뽑고 라운드 끝에 콤보로 자동 제거","life":4,"ap":7,"hand":1,"deck":[109,110,111,112,113,114,115,116,117,118]},{"id":"bridget","name":"브리짓","skill":"예술적인 자유 · 열 두 개의 색 마커를 바꾸면 새 탄환의 착지 열이 바뀜","life":4,"ap":7,"hand":3,"deck":[119,120,121,122,123,124,125,126,127,128]},{"id":"shout","name":"샤우트★","skill":"볼륨 조절 · 각 열의 탄환 개수가 일치하면 해당 열의 아래쪽 탄환부터 제거","life":4,"ap":7,"hand":3,"deck":[129,130,131,132,133,134,135,136,137,138]},{"id":"die","name":"다이","skill":"운에 맡겨봐! · 라운드마다 주사위. 4 이상이면 이동 비용 1 감소(최소 1)","life":4,"ap":7,"hand":3,"deck":[139,140,141,142,143,144,145,146,147,148]},{"id":"ailouros","name":"엘루로스","skill":"그림자 꼭두각시 · 기분에 따라 1의 자유 이동, 2 추가 제거, 3 피격 무효, 4로 배치","life":4,"ap":7,"hand":3,"deck":[149,150,151,152,153,154,155,156,157,158]},{"id":"whimsy","name":"윔지","skill":"변화무쌍 · 잡동사니 조건과 제거를 색상 격자로 간소화. 상하좌우 1 AP 이동","life":4,"ap":7,"hand":3,"deck":[159,160,161,162,163,164,165,166,167,168]}]}$catalog$::jsonb $fn$;
revoke all on function public.boardmate_arcade_catalog() from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
