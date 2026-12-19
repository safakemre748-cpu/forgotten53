import {Match} from '../server/game.js';
import {MAPS} from '../public/maps.js';
import {DIFFICULTIES} from '../public/rules.js';
import '../public/vendor/peerjs.min.js';

const prefix='theforgotten-v14-';
const digits=()=>String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
const token=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('');
const nameOf=(s,fallback)=>String(s||'').trim().slice(0,20)||fallback;
const profile=(d,id,slot)=>({id,name:nameOf(d.name,'Oyuncu '+slot),variant:[0,1,2,3].includes(d.variant)?d.variant:0,
  skin:d.skin===1?1:0,lamp:d.lamp===1?1:0,connected:true,ready:true});
const say=(link,data)=>{
  if(!link?.open)return;
  if(data.t==='state'&&link.dataChannel?.bufferedAmount>65536)return;
  try{link.send(data);}catch{link.close();}
};

// The owner runs the same authoritative match as the dedicated server.
// Only connection setup goes through the signalling service.
export function startParty(request,receive){
  const owner=request.t==='create',localId=token(),ticket=token();
  let code=owner?digits():request.code,peer,upstream,sim,closed=false,started=false;
  let connectTimer,retryTimer,beat,watch,retries=0,attempts=0,loadDeadline=0,lastTick=0,frame=0;
  const host=owner?localId:null;
  const members=new Map(),channels=new Map(),tokens=new Map(),loaded=new Set(),lastInput=new Map();
  const map=MAPS.find(m=>m.id===request.map)?.id||'hospital';
  const level=Object.hasOwn(DIFFICULTIES,request.level)?request.level:'normal';
  const room={map,level,members};
  function emit(data,id){
    if(closed)return;
    for(const [key,connection] of channels)if(!id||key===id)say(connection,data);
    if(!id||id===localId)receive(structuredClone(data));
  }
  function update(){
    emit({t:'room',code,host,map,level,name:'Ekip odası',members:[...members.values()],
      private:true,solo:false,peer:true,phase:sim?.s.phase||'lobby'});
  }
  function snapshot(){if(sim)emit({t:'state',s:sim.snapshot()});}
  function drop(id){
    const conn=channels.get(id);
    members.delete(id);channels.delete(id);tokens.delete(id);loaded.delete(id);lastInput.delete(id);
    if(sim){
      const p=sim.s.players.find(p=>p.id===id);
      if(p){sim.release(p);p.connected=false;if(p.status!=='escaped')p.status='spectator';sim.finish();}
    }
    conn?.close();update();
  }
  function dispose(){
    if(closed)return;
    closed=true;clearInterval(beat);clearTimeout(retryTimer);clearTimeout(connectTimer);clearInterval(watch);
    peer?.destroy();
  }
  function fail(text){
    if(closed)return;
    dispose();receive({t:'partyError',text});
  }
  function ready(){
    if(!sim?.s.paused)return;
    const waiting=[...members.values()].some(m=>m.connected&&!loaded.has(m.id));
    if(waiting&&performance.now()<loadDeadline)return;
    sim.s.paused=false;lastTick=performance.now();snapshot();
  }
  function tick(){
    if(!sim||closed)return;
    if(sim.s.paused){ready();return;}
    if(sim.s.phase!=='playing')return;
    const now=performance.now();
    if(++frame%6===0)for(const p of sim.s.players){
      if(now-(lastInput.get(p.id)||0)>700)sim.input(p,{yaw:p.yaw,pitch:p.pitch});
    }
    sim.tick(Math.min(.15,(now-lastTick)/1000));lastTick=now;
    if(frame%3===0||sim.s.phase!=='playing')snapshot();
  }
  function command(id,d){
    const member=members.get(id);
    if(!member?.connected||!d||typeof d!=='object')return;
    if(d.t==='leave'){if(id===host){emit({t:'ended'});dispose();}else drop(id);return;}
    if(d.t==='start'&&id===host&&!sim){
      for(const m of members.values())if(!m.connected)drop(m.id);
      loaded.clear();sim=new Match(room,(event,target)=>emit(event,target));sim.s.paused=true;
      loadDeadline=performance.now()+45000;update();snapshot();return;
    }
    if(d.t==='loaded'&&sim&&d.match===sim.s.match){loaded.add(id);ready();return;}
    if(d.t==='rematch'&&id===host&&sim&&sim.s.phase!=='playing'){
      sim=null;emit({t:'reset'});update();return;
    }
    if(d.t==='chat'){
      const text=String(d.text||'').trim().slice(0,220);
      if(text)emit({t:'chat',from:member.name,text});return;
    }
    if(d.t==='voice'&&members.has(d.to)&&d.to!==id){
      emit({t:'voice',from:id,data:d.data},d.to);return;
    }
    if(!sim||sim.s.paused||sim.s.phase!=='playing')return;
    const p=sim.s.players.find(q=>q.id===id);
    if(!p)return;
    if(d.t==='input'){lastInput.set(id,performance.now());sim.input(p,d);}
    if(d.t==='act')sim.action(p,d);
  }
  function listen(conn){
    if(!owner||closed){conn.close();return;}
    const id=conn.peer;
    let accepted=false,rate=0,windowAt=performance.now();
    const unanswered=setTimeout(()=>{if(!accepted)conn.close();},15000);
    const refuse=text=>{say(conn,{t:'denied',text});setTimeout(()=>conn.close(),450);};
    conn.on('data',d=>{
      if(closed||!d||typeof d!=='object')return;
      if(performance.now()-windowAt>1000){rate=0;windowAt=performance.now();}
      if(++rate>150){conn.close();return;}
      if(accepted){if(channels.get(id)===conn)command(id,d);return;}
      if(d.t!=='join'||d.code!==code||!/^tfp-[a-f0-9]{32}$/.test(id)||!/^[a-f0-9]{32}$/.test(d.ticket))return conn.close();
      const old=members.get(id);
      if(old&&tokens.get(id)!==d.ticket)return refuse('Oturum doğrulanamadı.');
      if(!old&&sim)return refuse('Maç başladı. Oda sahibinin lobiye dönmesini bekle.');
      if(!old&&members.size>=4)return refuse('Oda dolu. En fazla dört kişi katılabilir.');
      clearTimeout(unanswered);accepted=true;
      const prev=channels.get(id);
      channels.set(id,conn);tokens.set(id,d.ticket);prev?.close();
      const person=old||profile(d,id,members.size+1);
      if(!old&&[...members.values()].some(m=>m.name===person.name))person.name=person.name.slice(0,17)+' '+(members.size+1);
      person.connected=true;members.set(id,person);
      const p=sim?.s.players.find(v=>v.id===id);if(p)p.connected=true;
      say(conn,{t:'joined',id,code});update();
      if(sim)say(conn,{t:'state',s:sim.snapshot()});
    });
    function offline(){
      clearTimeout(unanswered);
      if(closed||channels.get(id)!==conn)return;
      channels.delete(id);
      if(!sim){members.delete(id);tokens.delete(id);}
      else{
        const member=members.get(id);if(member)member.connected=false;
        const player=sim.s.players.find(p=>p.id===id);if(player){player.connected=false;sim.input(player,{});}
      }
      update();
    }
    conn.on('error',offline);conn.on('close',offline);
  }
  function retry(){
    if(closed||owner||retryTimer)return;
    if(!started)return fail('Odaya ulaşılamadı. Kodu ve oda sahibinin bağlantısını kontrol et.');
    if(++retries>6)return fail('Oda sahibiyle bağlantı kesildi. Yeniden katılmayı dene.');
    receive({t:'event',kind:'note',text:'Bağlantı kesildi. Odaya yeniden bağlanılıyor…'});
    retryTimer=setTimeout(()=>{retryTimer=null;join();},Math.min(4000,retries*900));
  }
  function join(){
    if(closed)return;
    if(peer.disconnected){retry();return;}
    const link=peer.connect(prefix+code,{reliable:true,serialization:'json'});
    if(!link)return retry();
    upstream=link;
    clearTimeout(connectTimer);
    connectTimer=setTimeout(()=>{if(upstream===link){link.close();retry();}},16000);
    link.on('open',()=>say(link,{...request,t:'join',code,ticket}));
    link.on('data',data=>{
      if(closed||link!==upstream||!data||typeof data!=='object')return;
      if(data.t==='denied')return fail(data.text);
      if(data.t==='ended')return fail('Oda sahibi odadan ayrıldı.');
      if(data.t==='joined'){
        started=true;retries=0;clearTimeout(connectTimer);clearTimeout(retryTimer);retryTimer=null;
      }
      if(started)receive(data);
    });
    const lost=()=>{if(link===upstream&&!closed){upstream=null;clearTimeout(connectTimer);retry();}};
    link.on('error',lost);link.on('close',lost);
  }
  function init(){
    if(closed)return;
    if(!window.RTCPeerConnection||!window.Peer)return fail('Bu tarayıcı WebRTC bağlantısını desteklemiyor.');
    const current=peer=new window.Peer(owner?prefix+code:'tfp-'+localId,{secure:true,debug:0});
    clearTimeout(connectTimer);connectTimer=setTimeout(()=>fail('Oda servisine ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'),18000);
    current.on('connection',listen);
    current.on('open',()=>{
      if(current!==peer||closed)return;
      if(started)return;
      clearTimeout(connectTimer);
      if(!owner){join();return;}
      started=true;members.set(host,profile(request,host,1));
      receive({t:'joined',id:host,code});update();
      beat=setInterval(tick,1000/30);
    });
    current.on('error',err=>{
      if(current!==peer||closed)return;
      if(owner&&!started&&err.type==='unavailable-id'&&++attempts<5){
        current.destroy();code=digits();init();return;
      }
      if(err.type==='peer-unavailable'){
        if(started)retry();else fail('Bu kodla açık oda bulunamadı. Altı rakamı kontrol et.');
      }else if(!started)fail('Bağlantı kurulamadı. İnterneti kontrol edip yeniden dene.');
    });
  }
  queueMicrotask(()=>{try{init();}catch{fail('Oda bağlantısı açılamadı. Tarayıcını kontrol et.');}});
  watch=setInterval(()=>{
    if(!closed&&peer?.disconnected&&!peer.destroyed){try{peer.reconnect();}catch{}}
  },3000);
  return {
    handle(data){
      if(closed)return;
      if(data.t==='leave'){
        if(owner)for(const link of channels.values())say(link,{t:'ended'});
        else say(upstream,data);
        dispose();receive({t:'left'});return;
      }
      if(owner)command(localId,data);else say(upstream,data);
    },
    dispose
  };
}

