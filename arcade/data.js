// Starter decks transcribed from the supplied Korean component sheets.
export const IDOLS=[
 {id:'hiyori',name:'아이자와 히요리',vol:30,hand:5,skill:'3인곡의 팬 획득 +1'},
 {id:'saki',name:'시노다 사키',vol:40,hand:5,skill:'성원 획득 대신 VOL +10% 선택 가능'},
 {id:'fumino',name:'코즈키 후미노',vol:30,hand:4,skill:'성원 효과 사용 후 다음 곡의 팬 획득 +1 (중첩 없음)'}
];
export const SONGS=[
 {id:0,name:'Magic Time!',owner:0,voices:1,vol:10,fans:1,need:60,effect:'추가 VOL -10%로 팬 +1'},
 {id:1,name:'GO 스트레이트!!',owner:0,voices:2,vol:20,fans:2,need:80,effect:'추가 VOL -10%로 팬 +1'},
 {id:2,name:'ROCKET DASH!!!',owner:0,voices:3,vol:30,fans:4,need:100,effect:'효과 없음'},
 {id:3,name:'emotions!',owner:1,voices:1,vol:20,fans:1,need:60,effect:'효과 없음'},
 {id:4,name:'#토라져 잠든 다음날',owner:1,voices:2,vol:30,fans:2,need:80,effect:'효과 없음'},
 {id:5,name:'들뜨고 싶지 않Night?',owner:1,voices:3,vol:40,fans:3,need:100,effect:'팬 모드: VOL +10%'},
 {id:6,name:'점선 말풍선',owner:2,voices:1,vol:10,fans:1,need:60,effect:'VOL 모드: 성원 +1'},
 {id:7,name:'사랑해주지 않는 왕자님',owner:2,voices:2,vol:20,fans:2,need:80,effect:'VOL 모드: 성원 +1'},
 {id:8,name:'BRAND NEW MY STORY',owner:2,voices:3,vol:30,fans:3,need:100,effect:'VOL / 팬 모드: 성원 +1'}
];
export const EVENTS=[
 {id:0,name:'무엇과도 맞바꿀 수 없는 순간',cost:3,owner:0,required:2,effect:'이번 턴 다음 노래의 팬 획득 +1'},
 {id:1,name:'셔플!',cost:3,owner:null,required:0,effect:'관객석을 관객 덱에 돌려 섞고 보충'},
 {id:2,name:'임기응변',cost:0,owner:null,required:0,effect:'손패 1장을 추억에 놓고 1장 뽑기'}
];
export const FANS=[
 {name:'라이트 팬',points:1,count:6}, {name:'코어 팬',points:3,count:6},
 {name:'응원단장',points:1,count:6}, {name:'성가신 팬',points:1,count:6},
 {name:'애정이 과한 팬',points:2,count:3}, {name:'기자',points:1,count:1},
 {name:'인플루언서',points:5,count:0}
];
// Coordinates are [column,row] with the upper-left of the printed pattern at 0,0.
export const PATTERNS=[
 {name:'탈출 속도',en:'Escape Velocity',w:5,h:1,req:[[0,0,'any'],[4,0,'any']],clear:[[1,0],[2,0],[3,0]]},
 {name:'검은 송곳니',en:'Black Fang',w:3,h:3,req:[[0,0,'any'],[2,0,'any'],[0,1,'any'],[2,1,'any']],clear:[[0,2],[1,2],[2,2]]},
 {name:'중력 우물',en:'Gravity Well',w:3,h:2,req:[[0,1,'empty'],[1,1,'3'],[2,1,'empty']],clear:[[0,0],[1,0],[2,0]]},
 {name:'자유 부유',en:'Free Floating',w:3,h:2,req:[[1,0,'any'],[0,1,'any'],[2,1,'any']],clear:[[0,0],[2,0],[1,1]]},
 {name:'압쇄력',en:'Crushing Force',w:2,h:3,req:[[1,0,'any'],[1,1,'any'],[1,2,'any']],clear:[[0,0],[0,1],[0,2]]},
 {name:'별빛 폭발',en:'Starlight Buster',w:4,h:3,req:[[0,0,'any'],[0,1,'any'],[0,2,'any']],clear:[[1,1],[2,1],[3,1]]},
 {name:'유성',en:'Shooting Star',w:1,h:5,req:[[0,0,'yellow'],[0,1,'any']],clear:[[0,2],[0,3],[0,4]]},
 {name:'190,000 충돌기',en:'190,000 Collider',w:5,h:1,req:[[0,0,'empty'],[1,0,'empty']],clear:[[2,0],[3,0],[4,0]]},
 {name:'초신성',en:'Supernova',w:2,h:3,req:[[0,1,'any'],[0,2,'red']],clear:[[1,0],[1,1],[1,2]]},
 {name:'중력자 장막',en:'Graviton Curtain',w:3,h:2,req:[[0,0,'equal'],[2,0,'equal']],clear:[[0,1],[1,1],[2,1]]}
];
export const POWERUPS=[
 {name:'재정비',effect:'총알 2개를 공급처로 돌려 섞기'},
 {name:'재사용',effect:'버린 패턴 맨 위 1장 가져오기'},
 {name:'제거',effect:'총알 1개 제거'},
 {name:'복사',effect:'다른 보유 강화 효과 복사'},
 {name:'교환',effect:'총알 2개의 위치 바꾸기'},
 {name:'드로',effect:'패턴 1장 뽑기'},
 {name:'재배치',effect:'총알 1개를 빈 칸으로 옮기기'},
 {name:'별 탄환',effect:'공급처의 별 총알 1개를 상대에게 보내기'},
 {name:'충전',effect:'AP +1'}
];

// IDs 0..2, songs 0..8 and patterns 0..9 are preserved for v11.4.97 saves.
IDOLS.push(
 {id:'eri',name:'히메노 에리',vol:30,hand:5,skill:'성원 1개로 시작. 성원 1개로 관객 한 명을 독점'},
 {id:'otoha',name:'루리카와 오토하',vol:30,hand:6,skill:'차례 시작에 관객 덱 맨 위를 보고 맨 아래로 보낼 수 있음'},
 {id:'ryoko',name:'히이라기 료코',vol:30,hand:5,skill:'차례 시작에 추억 10장 이상이면 관객 한 명 획득'},
 {id:'juri',name:'시노미야 쥬리',vol:40,hand:5,skill:'매 차례 한 번 손패 1장을 버려 버린 곡을 공연한 뒤 덱 맨 아래로'},
 {id:'tsukasa',name:'타카나시 츠카사',vol:30,hand:4,skill:'매 차례 첫 이벤트에 행동한 아이돌 한 명 복귀'},
 {id:'kanon',name:'아마우 카논',vol:20,hand:4,skill:'차례 시작마다 성원 1개 획득'}
);
export const IDOL_ORDER=[0,1,3,4,5,2,6,7,8];
const addSongs=(owner,names,effects)=>names.forEach((name,i)=>{
 SONGS.push({id:SONGS.length,name,owner,voices:i+1,vol:10*(i+1),fans:i+1,need:60+20*i,effect:effects[i]});
});
addSongs(3,['짜증러브','순정 포이즌','내가 스타라이트'],['팬 모드에서 성원 1개로 원하는 관객 1명 획득','팬 모드에서 원하는 관객 1명 획득 가능','팬 모드에서 관객석과 덱 위 2장 중 고득점 2명 선택 가능']);
addSongs(4,['자줏빛 음색 ~SHION~','Part of You','DETERMINATION'],['VOL 모드에 노래 1장 뽑기','VOL 모드에 노래 1장 뽑기','오토하 참여 시 VOL 모드에 1장 뽑기, 료코 참여 시 팬 모드에 상대 팬 1장 반환']);
addSongs(5,['Deal with','Apart from You','DETERMINATION'],['팬 모드에 상대 팬 1장 반환','팬 모드에 상대 팬 1장 반환',SONGS[14].effect]);
addSongs(6,['그려가던 꿈','금단 자기암시','RE:RAISE IN FLAMES'],['팬 모드에 메탈 팬 1장 추가','팬 모드에 메탈 팬 1장 추가','VOL 모드에 메탈 팬 추가, 팬 모드에 메탈 팬 2명 이상이면 팬 +1']);
addSongs(7,['나는 나를 오해하고 있어','Break Your World','QUEST DIVER'],['VOL 모드에 드링크 +1','VOL 모드에 드링크 +1','두 모드 모두 드링크 +1']);
addSongs(8,['귀여움♡의 대가를 요구합니닷!','Travel Music ..zzZ','카논☆ 쇼 타임!'],['내 팬 3명 이상이면 팬 한 명의 효과 무효화','내 팬 3명 이상이면 팬 한 명의 효과 무효화','관객 한 명의 효과 무효화']);
FANS.push({name:'메탈 팬',points:0,count:6});
export const HEROES=[{id:'esfir',name:'에스퍼 볼코바',life:4,ap:7,hand:4,skill:'최대 화력 · 패턴 4장, 위로 이동과 급강하',deck:[0,1,2,3,4,5,6,7,8,9]}];
// A pattern's zero point is its upper-left corner. @ means a required bullet also clears.
const glyphs={o:'any',_:'empty',R:'red',B:'blue',G:'green',Y:'yellow',P:'pink','=':'equal',T:'target',t:'scope',1:'1',2:'2',3:'3',4:'4','@':'both','+':'sum','%':'add'};
function hero(id,name,skill,tiles,options={}){
 const h={id,name,skill,life:4,ap:7,hand:3,deck:[],...options};
 for(const [title,grid,params] of tiles){
  const rows=grid.split('/'),w=Math.max(...rows.map(r=>r.length)),req=[],clear=[],push=[];
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{
   if(glyphs[k])req.push([x,y,glyphs[k]]);
   if('*@'.includes(k))clear.push([x,y]);
   if('^<>↖↗'.includes(k))push.push([x,y,k]);
  }));
  h.deck.push(PATTERNS.length);PATTERNS.push({name:title,w,h:rows.length,req,clear,push,...params});
 }
 HEROES.push(h);
}
hero('adel','아델하이드 베켄바워','총알의 선율 · 대각선 이동 1 AP, 뒤집은 탄환은 모든 색으로 사용',[
 ['녹아내린 선율','R*P/***'],['나무 왈츠','GGo/***'],['불꽃 악구','*./*P/*P'],['지휘','*.../.*../..@_/...Y'],['촉매 화음','.G./*@*/.o.'],['드롭','.o/.P/*P/**'],['크로스페이드','.*/Y@/.*'],['열의 고조','RB*/R**'],['불타는 다리','***/RR*'],['베토벤','o.*/.3*/o.*']
]);
hero('mariel','마리엘 마틴','행동파 · 마리엘 마커는 무색 탄환 역할. 빈칸을 선택해 1 AP로 이동',[
 ['종이 칼','R*./o**/o..'],['천 마리 학','o.o/.o./***'],['종이 폭탄','.*./o*o/o*o'],['클레이모어','***/o3o'],['꽃놀이','.*./*o*/.o./.o.'],['매그넘','oo***/o....'],['탄환 열차','B/o/o/*/*/*'],['떨어지는 선인장꽃','o.o/*o*/.*.'],['테이저','.*/**/oo/__'],['종이비행기','***/.o./o.o']
]);
hero('ling','링-링 샤오','계산 · +칸의 합이 6 / 10 / 13 이상이면 2 / 3 / 3발 자동 제거. 13부터 패턴 안도 포함',[
 ['핑거 건','+.+/+.+/=.='],['자석 광선','%.../.%../..%./...%'],['AR 폭탄','%%/%%'],['변환기','%%%/.%./._.'],['부스터','%/%/%/%/%'],['방출 레이저','%%%%%'],['과부하','+.+/._./+.+'],['반발 광선','...%/..%./.%../%...'],['솔리그램','+/+/+/o'],['경례','%...%/..%..']
]);
hero('senka','센카 카순','조준 · 조준점 두 개를 빈칸이나 탄환 위에 배치. 선택한 칸으로 1 AP에 이동',[
 ['레벨 7','.T./.../*.*'],['더블 배럴','oto/*.*'],['이방인','*.*/.../.T.'],['별빛','..*/.T./*..'],['중화기','**..t'],['캐서린','*.*/oto'],['M30','t..**'],['A10','*../.T./..*'],['마법사','*/T/*'],['보물 사냥꾼','*T*']
]);
hero('ekoru','에코루 카파카히','신성한 형상 · 숫자 3은 만능. 매 라운드 세 번째 패턴으로 시야의 3을 전부 제거',[
 ['삼중 공격','*./*./*./o./oo'],['몰리의 오만','.o./***/o.o'],['플로이드의 배신','1**/23*'],['아폴로니우스의 탐욕','..o../.***./o...o'],['피타고라스의 조급함','o../.../o.o/***'],['삼각법','..o../...../...../...../o***o'],['파스칼의 태만','1*1/*2*'],['오노의 허영','.o*./oo**'],['헤론의 수치','.o./o.o/***']
],{life:3,ap:6});
hero('youngja','김영자','공중 부양 · 화살표 방향으로 밀고 시야 밖으로 나간 탄환을 제거',[
 ['네 뒤에','._./<<<'],['도착과 동시에','>>>/._.'],['기습 폭우','.^./↖_↗'],['오싹한 등골','._./^^^'],['헤드뱅어','_>/_>/_>'],['통곡','<_/<_/<_'],['충격 비명','^./_>'],['공포의 소음','.^/<_'],['깜짝 놀라기','^/^/^/_'],['망자를 깨워라','^^^/._.']
]);
hero('rie','리에 아카기','어딜 감히! · 버린 패턴 맨 위 색과 같은 탄환에 맞으면 피해 대신 제거',[
 ['폭발','o/o/o/*/*/*',{shield:0}],['우천 취소','*o*o*',{shield:3}],['소행성대','oo@@@',{shield:4}],['암 바주카','RB***',{shield:1}],['더블헤더','_***_',{shield:2}],['문샷','*/*/*/o/o/o',{shield:1}],['강타자','1/2/*/*/*',{shield:2}],['만루 홈런','*/*/*/o/3',{shield:4}],['커브볼','o/*/*/*/o',{shield:3}],['버스터 너클','***__',{shield:0}]
],{life:2});
hero('behemoth','베헤모스','꼬리 무기고 · 패턴 20장. 버린 패턴 2장을 소모해 선택한 탄환 제거',[
 ['신성한 지팡이','***/.o./o.o'],['북극성','.o./.../.o./***'],['검과 권총','Ro***'],['포획 장치','o*o*o/..*..'],['구형 카메라','_*_/_*_/_*_'],['블랙홀','.*/o*/o*/o.'],['고양이 검','.o./o*o/.*./.*.'],['헤어드라이어','***oo/....o'],['레이서','o..../.***o/o....'],['마법의 펜','oo***'],['빛의 구조물','*/@/@/o'],['소리의 연금술','...*/..*./_@../B...'],['확성기','.o./***/.o.'],['야구 방망이','*/*/*/3/o'],['새로운 무기','R***o'],['블래스터','*../*../*o./o.o'],['인형','..*/.o./*../.o./..*'],['창','*.*/.@./.o./.o.'],['나뭇잎','..*/o*./o*./o..'],['엘루로스','o.*./.3.*/o.*.']
]);
hero('anne','앤 클레어 포스위드','공방 · 조건과 제거 패턴 10쌍을 미리 겹쳐 쓰는 Arena 방식',[
 ['산화 피막','@../.@./..@'],['도선','.*./.o./@.@'],['나선','.o*/..@/.o*'],['맞물림','.o*/o*./.o*'],['몰리브덴','***/o.o/.o.'],['소멸기','*.*/.@o/.oo'],['위상 이동','o.o/.o./***'],['외장재','*../o@o/*..'],['강화재','.o*/o*o/*..'],['쌍둥이','*.o/*o./@..']
]);
hero('juri','주리','끝내주는 콤보 · 패턴 손패 1장. 성공 시 새로 뽑고 라운드 끝에 콤보로 자동 제거',[
 ['720','.oo./_..o'],['본리스','ooo/.../.../...'],['페이키','_._../...../.o...'],['360','_..o/.oo.'],['노 컴플라이','..o../...../...oo'],['노즈그라인드','o._/.o./_.o'],['올리','...o./...../.._._'],['파워슬라이드','.../.../.../ooo'],['틱택','o./o./.o'],['트리플 킥플립','..o../...../oo...']
],{hand:1});
hero('bridget','브리짓','예술적인 자유 · 열 두 개의 색 마커를 바꾸면 새 탄환의 착지 열이 바뀜',[
 ['불운의 연속','****/B___'],['유혹의 부름','oBo/***'],['경고','o.o/*Y*',{also:[1,1]}],['책략','o.o/*.*/.*.'],['교훈','@R@/*.*'],['섬','.*./.*./.*./_Y_'],['개구리','..G/oo*/..*/..*'],['네스','oP/*./*./*.'],['흰 토끼','o_o/***'],['황도대','Ro./.*./.**']
]);
hero('shout','샤우트★','볼륨 조절 · 각 열의 탄환 개수가 일치하면 해당 열의 아래쪽 탄환부터 제거',[
 ['아카펠라','*/*/*',{columns:[5]}],['코러스','***',{columns:[2,3,2]}],['목 풀기','*..*',{columns:[null,0,0,null]}],['프리스타일','*.*.*',{columns:[null,3,null,3,null]}],['울림','***',{columns:[null,5,null]}],['라이브','*.*.*',{columns:[3,null,null,null,3]}],['스피커','*../**.',{columns:[3,2,1]}],['발성','..*/.**',{columns:[1,2,3]}],['방음벽','.*./.*./.*.',{columns:[4,null,4]}],['음파','.*./.*./.*.',{columns:[1,4,1]}]
]);
hero('die','다이','운에 맡겨봐! · 라운드마다 주사위. 4 이상이면 이동 비용 1 감소(최소 1)',[
 ['던전맨','@../o*./o.*'],['경비병 Ⅰ','.o.*/o.o*/...*'],['경비병 Ⅱ','*.o./*o.o/*...'],['다이아몬드 잭','*../*o./*.o/.o.'],['감옥','o*o/.*./o*o'],['함정','o...o/.***.'],['퀸 메이커','o@./o@*'],['규칙의 왕','R.../R***'],['모래시계','ooo/.*./.*./.*.'],['해자','o.o/*@*']
]);
hero('ailouros','엘루로스','그림자 꼭두각시 · 기분에 따라 1의 자유 이동, 2 추가 제거, 3 피격 무효, 4로 배치',[
 ['변신','.*/.*/.*/oo/oo'],['전격','oo***/oo...'],['화염구','.**/oo*/oo.'],['돌진','oo./@@*'],['마법','*./*./*./oo/oo'],['산성 물보라','*.../*.oo/*.oo'],['가시 채찍','*..../.*.../..*../...oo/...oo'],['저주','***oo/...oo'],['깨물기','*./**/oo/oo'],['변신술','***/oo./oo.']
]);
hero('whimsy','윔지','변화무쌍 · 잡동사니 조건과 제거를 색상 격자로 간소화. 상하좌우 1 AP 이동',[
 ['하루 종일','B*/Y*/.*'],['오래된 쿠키','Y*P/**.'],['상한 우유','R.Y/***'],['쇼핑하는 날','G*Y/**.'],['보름달 쿠키','B.P/***'],['취침 시간','R*B/**.'],['달에서 쓰는 돈','B.G/***'],['쿠키와 우유','R.P/***'],['제과류','GGP/***'],['점심값','R.G/***']
]);
