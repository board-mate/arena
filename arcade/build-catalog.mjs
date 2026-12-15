import fs from 'node:fs';
import {IDOLS,SONGS,EVENTS,PATTERNS,HEROES} from './data.js';
const url=new URL('../database/SUPABASE_IDOL_BULLET_V11_4_98.sql',import.meta.url);
const base=fs.readFileSync(url,'utf8').split('-- GENERATED CATALOG')[0];
const data=JSON.stringify({idols:IDOLS,songs:SONGS,events:EVENTS,patterns:PATTERNS,heroes:HEROES});
fs.writeFileSync(url,base+`-- GENERATED CATALOG\ncreate or replace function public.boardmate_arcade_catalog() returns jsonb language sql immutable set search_path=pg_catalog,public as $fn$ select $catalog$${data}$catalog$::jsonb $fn$;\nrevoke all on function public.boardmate_arcade_catalog() from public,anon,authenticated;\nnotify pgrst,'reload schema';\ncommit;\n`);
