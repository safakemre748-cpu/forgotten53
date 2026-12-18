// Coordinates in this file are local to a wall, with +Z into the room.
const PI=Math.PI;
function legs(a,w,d,h,mat='iron',y=0,z=.44){
  for(const x of [-w/2,w/2])for(const dz of [-d/2,d/2])a.b(mat,x,y+h/2,z+dz,.048,h,.048);
}
function bottles(a,y,z,count=4){
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*.18,h=.115+.044*(i%3),m=['glass','porcelain','brass'][i%3];
    a.c(m,x,y+h/2,z,.058,.061,h);a.c('charcoal',x,y+h+.018,z,.031,.033,.043);
    a.b('paper',x,y+h*.51,z+.05,.067,.055,.012);
  }
}
function stool(a,x=0,z=.64,y=0){
  for(const dx of [-.17,.17])for(const dz of [-.16,.16])a.b('iron',x+dx,y+.23,z+dz,.034,.45,.034);
  a.c('leather',x,y+.47,z,.235,.22,.064);
}
function bed(a,trolley=false){
  const m=trolley?'steel':'paint';legs(a,1.76,.54,.43,m,0,.4);
  for(const x of [-.88,.88])for(const z of [.13,.67]){
    a.e('charcoal',x,.085,z,.092,.095,.043);a.b(m,x,.71,z,.045,.85,.045);
  }
  a.b(m,0,.43,.40,1.93,.095,.7);
  if(trolley){
    a.b('enamel',0,.51,.40,1.90,.055,.69);
    for(const z of [.08,.72])a.b('steel',0,.56,z,1.88,.052,.025);
  }else{
    a.b('cloth',0,.54,.40,1.86,.16,.69);a.e('sheet',-.62,.658,.4,.26,.09,.285);
    a.b('sheet',.18,.635,.4,1.06,.055,.71);a.b('cloth',.52,.647,.4,.41,.07,.737);
    for(const x of [-.88,.88]){a.b(m,x,1.1,.4,.052,.052,.595);a.b(m,x,.89,.4,.035,.038,.56);}
    for(let i=0;i<6;i++)a.b('cloth',-.22+i*.12,.645,.74,.024,.05,.023,0,0,.22);
  }
}
function locker(a,files=false){
  for(const x of [-.39,.39]){
    a.b(files?'wood':'iron',x,.98,.26,.74,1.89,.50);
    if(files){for(let j=0;j<5;j++){
      const y=.26+j*.337;a.b('paint',x,y,.53,.66,.311,.035);
      a.b('brass',x,y+.028,.565,.17,.055,.022);a.b('paper',x,y+.028,.58,.11,.03,.008);
      a.b('charcoal',x,y-.055,.565,.135,.028,.035);
    }}else{
      a.b('paint',x,1,.528,.703,1.79,.045);
      for(let i=0;i<5;i++)a.b('charcoal',x,1.60+i*.042,.553,.34,.013,.009);
      a.b('steel',x+.20,.95,.565,.038,.166,.045);a.b('paper',x,1.42,.554,.16,.066,.011);
    }
  }
}
function desk(a,variation=0) {
  legs(a,1.55,.52,.79,'iron',0,.39);a.b('wood',0,.82,.39,1.76,.083,.71);
  a.b('paint',.52,.60,.37,.52,.36,.56);a.b('steel',.52,.62,.662,.17,.025,.024);
  for(let j=0;j<5;j++)a.b('paper',-.30+j*.011,.874+j*.007,.43,.37,.007,.24,0,.12+j*.03);
  if(variation%2){a.b('charcoal',.26,.89,.28,.26,.06,.18);a.b('dark',.26,1.02,.26,.065,.25,.06);a.b('iron',.26,1.18,.26,.44,.31,.085);a.b('glass',.26,1.18,.308,.37,.238,.012);}
  else bottles(a,.867,.31,3);
}
function bench(a){
  for(const x of [-.68,.68]){a.b('iron',x,.24,.38,.07,.47,.08);a.b('iron',x,.68,.11,.048,.58,.055);}
  for(const z of [.25,.40,.55])a.b('wood',0,.49,z,1.7,.066,.13);
  for(const y of [.71,.87])a.b('wood',0,y,.11,1.7,.13,.055);
}
function bookcase(a,boxes=false){
  for(const x of [-.71,.71])a.b(boxes?'iron':'wood',x,1.03,.24,.065,2.05,.46);
  for(let j=0;j<4;j++){
    const y=.15+j*.49;a.b(boxes?'steel':'wood',0,y,.24,1.48,.05,.47);
    if(boxes){for(const [i,xx] of [-.40,.09,.49].entries()){
      a.b(i===1?'leather':'paper',xx,y+.155,.28,.32,.26,.31);
      a.b('ink',xx,y+.16,.442,.12,.046,.007);
    }}else for(let i=0;i<9;i++){
      const x=-.59+i*.132,h=.23+Math.abs(Math.sin(i*19+j))* .12;
      a.b(['leather','ink','rust','moss'][(i+j)%4],x,y+.029+h/2,.29,.10,h,.27,0,0,(i%5===0?.07:0));
      a.b('brass',x,y+.09,.429,.07,.012,.008);
    }
  }
}
function curtains(a) {
  a.b('steel',0,2.68,.28,1.95,.035,.035);
  for(let i=0;i<19;i++){
    const x=-.82+i*.073,h=1.88+.055*Math.cos(i*2.1),z=.29+.052*Math.sin(i*1.4);
    a.b(i%3?'cloth':'sheet',x,2.56-h/2,z,.085,h,.036,0,Math.cos(i)*.15);
    if(i%2===0)a.c('steel',x,2.62,z,.015,.014,.085);
  }
}
function sink(a){
  a.b('porcelain',0,.84,.31,1.14,.115,.54);a.e('enamel',0,.78,.32,.41,.19,.20);
  a.b('iron',0,.49,.26,.091,.50,.091);a.b('steel',0,1.00,.13,.038,.25,.038);
  a.b('steel',0,1.11,.20,.041,.041,.17);a.b('glass',0,1.68,.075,.86,.65,.041);
  for(const x of [-.46,.46])a.b('steel',x,1.68,.081,.036,.71,.05);
  a.b('steel',0,2.025,.081,.96,.031,.05);a.b('steel',0,1.33,.081,.96,.031,.05);
}
function pipes(a) {
  for(let i=0;i<3;i++){const x=-.32+i*.32;a.c(i===1?'rust':'iron',x,1.55,.18,.065,.065,3.1);
    for(const y of [.33,1.9,2.82])a.c('steel',x,y,.18,.095,.095,.07);
    a.b('iron',x,1.12,.28,.07,.07,.22);
  }
  for(let i=0;i<8;i++){const phase=i*PI/4;
    a.b('red',Math.sin(phase)*.145,1.12+Math.cos(phase)*.145,.4,.128,.035,.03,0,0,phase);}
}
function server(a) {
  for(const x of [-.39,.39]){
    a.b('charcoal',x,1.1,.30,.73,2.18,.56);
    for(let j=0;j<11;j++){
      const y=.18+j*.171;a.b('iron',x,y,.605,.62,.143,.051);
      a.b('dark',x,y,.637,.39,.068,.015);a.b(j%3===0?'amber':'glow',x-.222,y,.641,.018,.018,.008);
    }
  }
}
function tanks(a) {
  for(const x of [-.45,.45]){
    a.c('steel',x,.87,.33,.29,.29,1.5);a.e('iron',x,1.63,.33,.291,.22,.291);
    a.c('rust',x,1.90,.33,.061,.061,.22);a.b('paper',x,1.08,.625,.19,.26,.012);
    for(const y of [.34,1.42])a.c('iron',x,y,.33,.309,.309,.043);
  }
}
function crate(a,x,y,z,w=.7){
  a.b('wood',x,y+w*.43,z,w,w*.86,w*.69);
  for(const dx of [-w*.41,w*.41])a.b('iron',x+dx,y+w*.43,z+w*.35,.045,w*.86,.028);
  a.b('wood',x,y+w*.43,z+w*.37,w*.92,.076,.035,0,0,.52);
}
function rolledLogs(a){
  for(const [y,z] of [[.19,.22],[.19,.52],[.44,.37]]){a.c('bark',0,y,z,.145,.17,1.85,0,0,PI/2);
    a.c('wood',.931,y,z,.139,.143,.018,0,0,PI/2);}
}
function cot(a){
  legs(a,1.6,.48,.31,'wood');a.b('moss',0,.34,.41,1.82,.09,.66);
  a.e('cloth',-.40,.43,.41,.40,.13,.27);
  for(const x of [-.86,.86]){a.rod('wood',x,0,.08,x,1.2,.41,.035);a.rod('wood',x,0,.76,x,1.2,.41,.035);}
  a.b('moss',0,.81,.25,1.88,.8,.035,-.32);a.b('moss',0,.81,.59,1.88,.8,.035,.32);
}
function dining(a) {
  legs(a,1.45,.46,.75,'wood');a.b('wood',0,.79,.39,1.65,.08,.64);
  for(const x of [-.4,.4]){a.c('porcelain',x,.848,.42,.135,.11,.021);a.c('iron',x+.20,.886,.29,.048,.045,.10);}
}
function radiator(a){
  for(let i=0;i<12;i++){a.e('enamel',-.55+i*.098,.45,.17,.058,.34,.105);}
  for(const y of [.21,.69])a.b('iron',0,y,.14,1.42,.055,.072);
}
const catalog={
  ward:[bed,curtains,bed,locker,bed,radiator],surgery:[a=>bed(a,true),sink,desk,curtains,locker],
  morgue:[a=>bed(a,true),a=>locker(a,true),sink,a=>locker(a,true)],
  hydro:[sink,pipes,curtains,radiator],records:[a=>locker(a,true),bookcase,desk,bookcase],
  plant:[pipes,tanks,a=>bookcase(a,true),pipes],isolation:[bed,sink,curtains,locker],
  canteen:[dining,bench,dining,sink],reception:[desk,bench,a=>locker(a,true),bookcase],
  guest:[bed,desk,curtains,bookcase],kitchen:[sink,desk,a=>bookcase(a,true),tanks],dining:[dining,curtains,bench],
  library:[bookcase,bookcase,bench,desk],cottage:[dining,bed,bookcase],chapel:[bench,bench,curtains],smith:[pipes,desk,rolledLogs],
  barn:[rolledLogs,a=>crate(a,0,0,.35),a=>bookcase(a,true)],tavern:[dining,bench,bookcase],
  camp:[cot,rolledLogs,a=>crate(a,0,0,.32)],clearing:[rolledLogs,a=>crate(a,0,0,.32)],logging:[rolledLogs,a=>crate(a,0,0,.33)],
  watch:[desk,bookcase,bench],cabin:[bed,desk,rolledLogs],storage:[tanks,a=>bookcase(a,true),locker],
  control:[server,desk,locker],wetlab:[desk,tanks,sink,a=>bookcase(a,true)],server:[server,server,tanks]
};
export function furnish(a,kind,idx) {
  const set=catalog[kind]||[bench,desk];
  set[Math.abs(idx)%set.length](a,idx);
}
export function plantTree(a,r){
  const h=4.2+r()*5.4,w=.14+r()*.18,lean=(r()-.5)*.38;
  a.rod('bark',0,0,0,lean,h*.68,.1,w);
  a.rod('bark',lean,h*.65,.1,lean*1.8,h,.18,w*.45);
  for(let j=0;j<5;j++){
    const angle=r()*PI*2,level=.33+j*.095,length=(1-level)*2.6;
    const x=Math.cos(angle)*length,z=Math.sin(angle)*length;
    a.rod('bark',lean*level,h*level,.1,x,h*level+.55,z,w*.24);
  }
  if(r()>.14){
    for(let j=0;j<4;j++){
      const f=j/4,rad=(1-.68*f)*(1.0+h*.063);
      a.c(j%2?'needles':'moss',lean*(1+f),h*(.44+f*.59),.11,.05,rad,h*(.38-.13*f),0,r()*2);
    }
  }
}
export function station(a,kind) {
  if(kind==='generator'){
    a.b('charcoal',0,.13,.49,1.76,.20,.92);a.b('yellow',0,.58,.49,1.57,.80,.77);
    a.b('iron',0,1.01,.49,1.6,.075,.8);a.b('charcoal',-.41,.60,.89,.64,.53,.05);
    a.c('steel',-.41,.60,.93,.23,.23,.052,PI/2);
    for(let j=0;j<8;j++)a.b('charcoal',-.41,.60,.964,.025,.44,.018,0,0,j*PI/8);
    a.b('iron',.40,.67,.89,.48,.39,.052);
    for(const x of [.29,.49]){a.c('paper',x,.73,.928,.065,.065,.02,PI/2);a.b('ink',x,.73,.948,.075,.01,.009,0,0,.75);}
    a.b('redlight',.28,.55,.926,.044,.042,.014);a.b('glow',.49,.55,.926,.044,.042,.014);
    a.c('iron',.61,1.19,.28,.063,.063,.36);a.b('iron',.68,1.36,.28,.19,.11,.11);
    a.sign('JENERATÖR','MOTOR / SERVİS',0,1.85,.09,1.34,.37,'warning');
  }else if(kind==='panel'){
    a.b('iron',0,1.35,.13,.91,1.25,.22);a.b('paint',0,1.35,.26,.82,1.14,.064);
    for(let i=0;i<3;i++){const x=-.24+i*.24;a.b('dark',x,1.33,.31,.16,.33,.033);
      a.b('red',x,1.34,.354,.135,.065,.083,-.35);a.b('paper',x,1.10,.316,.125,.055,.012);}
    a.sign('ANA DAĞITIM','ŞEBEKE / RÖLE',0,1.82,.308,.70,.19,'warning');
    a.b('amber',.28,1.61,.312,.046,.046,.021);
    for(const x of [-.24,0,.24])a.c('iron',x,.38,.12,.029,.029,.76);
  }else if(kind==='keypad'){
    a.b('charcoal',0,1.38,.12,.47,.71,.17);a.b('steel',0,1.39,.219,.413,.66,.04);
    a.b('glass',0,1.59,.246,.32,.14,.012);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      a.b('dark',(i-1)*.095,1.43-j*.083,.253,.075,.062,.026);
    }
    a.b('redlight',.12,1.69,.25,.03,.024,.01);a.sign('ERİŞİM','YETKİLİ PERSONEL',0,1.98,.065,1.02,.28);
  }else if(kind==='camera'){
    desk(a);a.b('charcoal',0,1.17,.28,.84,.55,.29);
    a.sign('KAMERA 01','GÜVENLİK • CANLI',0,1.20,.441,.73,.42,'screen');
    a.b('charcoal',0,.89,.63,.54,.055,.19,-.1);
    a.b('iron',.66,2.23,.19,.10,.20,.25);
    a.b('enamel',.66,2.15,.43,.25,.21,.43,.17);
    a.c('dark',.66,2.12,.65,.075,.075,.060,PI/2+.17);a.b('redlight',.75,2.13,.648,.019,.019,.01);
  }else if(kind==='exit'){
    a.b('iron',0,1.19,.108,1.71,2.38,.15);a.b('paint',0,1.14,.197,1.52,2.22,.062);
    a.b('steel',0,.97,.259,1.34,.077,.074);a.b('glass',0,1.74,.239,.72,.38,.018);
    a.b('wire',0,1.74,.254,.029,.38,.012);a.sign('ÇIKIŞ','TAHLİYE KAPISI',0,2.51,.197,1.06,.295,'exit');
    a.b('glow',0,2.74,.173,.65,.032,.08);
  }
}
