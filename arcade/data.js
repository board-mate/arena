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
