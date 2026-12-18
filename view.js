import * as T from 'three';
import {buildEnvironment} from './environment.js';
import {preloadActors,makeActor,updateActor,makeHands,updateHands,makePickup} from './actors.js';
import {getMissionMap,floorY,roomAt,mapDetails} from './maps.js';
import {candidates,clamp,distance} from './rules.js';
import {FilmPass,makeMirror,roomRadiance} from './optics.js';

export class GameView{
  constructor(canvas,s,self,settings,sound){
    this.canvas=canvas;this.s=s;this.self=self;this.map=getMissionMap(s.map,s.seed);this.sound=sound;
    this.renderer=new T.WebGLRenderer({canvas,antialias:settings.quality!=='low',powerPreference:'high-performance'});
    this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.25;
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(74,1,.035,100);
    this.camera.rotation.order='YXZ';this.scene.add(this.camera);
    this.players=new Map();this.drops=new Map();this.remoteLights=new Map();
    this.time=0;this.spectate=0;this.feed=-1;this.night=false;this.omen=0;this.scare=0;
    const me=s.players.find(p=>p.id===self);this.yaw=me.yaw;this.pitch=me.pitch;
    this.eye=1.55;this.pos=new T.Vector3(me.x,0,me.z);
    this.config(settings);this.env=buildEnvironment(this.scene,this.map,settings);
    this.lamp=new T.SpotLight(0xffedc7,43,29,.47,.76,1.25);
    this.lamp.position.set(.16,-.13,-.28);this.lamp.target.position.set(.02,-.12,-9);this.camera.add(this.lamp,this.lamp.target);
    this.lamp.shadow.mapSize.set(512,512);this.lamp.shadow.bias=-.001;this.lamp.shadow.normalBias=.035;this.lamp.shadow.camera.near=.25;
    this.glow=new T.PointLight(0xcadacd,1.6,5,1.1);this.camera.add(this.glow);
    this.shaft=this.makeShaft();this.camera.add(this.shaft);
    this.motes=this.makeMotes();this.camera.add(this.motes);
    this.camera.add(this.hands=makeHands(me));this.hands.traverse(node=>node.layers.set(1));this.camera.layers.enable(1);
    this.radiance=roomRadiance(this.renderer,this.map.outdoors);this.scene.environment=this.radiance.texture;this.scene.environmentIntensity=.24;
    this.mirror=makeMirror(this.scene,this.map,me);this.film=this.renderer.extensions.has('EXT_color_buffer_float')?new FilmPass():null;
    this.steps=new Map();this.lastMode='patrol';this.scene.add(this.enemy=makeActor('creature'));
    this.scene.add(this.apparition=makeActor('creature'));this.apparition.visible=false;
    this.enemy.position.set(s.creature.x,floorY(this.map,s.creature.x,s.creature.z),s.creature.z);
    this.set(s);this.resize();this.config(settings);
  }
  static async load(){await preloadActors();}
  config(settings){
    this.settings=settings;const quality={low:.65,medium:.9,high:1.15,ultra:1.65}[settings.quality]||1;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality));this.camera.fov=Number(settings.fov);this.camera.far=Number(settings.range);this.camera.updateProjectionMatrix();
    this.renderer.shadowMap.enabled=settings.shadow!=='off';this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    if(this.lamp){this.lamp.castShadow=settings.shadow!=='off';const n=settings.shadow==='high'?1024:512;if(this.lamp.shadow.mapSize.x!==n){this.lamp.shadow.mapSize.set(n,n);this.lamp.shadow.map?.dispose();this.lamp.shadow.map=null;}}
    this.resize();
  }
  resize(){const w=innerWidth,h=innerHeight;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  makeShaft(){
    const geo=new T.ConeGeometry(1.5,5.8,30,1,true);geo.translate(0,-2.9,0);geo.rotateX(Math.PI/2);
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      uniforms:{power:{value:.045}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float power;varying vec2 v;void main(){gl_FragColor=vec4(.78,.82,.66,power*pow(v.y,1.8));}'});
    const beam=new T.Mesh(geo,mat);beam.position.set(.18,-.16,-.5);return beam;
  }
  makeMotes(){
    const coords=Array.from({length:135},(_,i)=>i%3===2?-Math.random()*6:(Math.random()-.5)*4);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    return new T.Points(geo,new T.PointsMaterial({color:0xbdb9a1,size:.009,transparent:true,opacity:.36,depthWrite:false}));
  }
  set(s){
    const previous=this.me;
    this.s=s;this.me=s.players.find(p=>p.id===this.self);if(!this.me)return;
    if(this.me.hidden!=null&&previous?.hidden!==this.me.hidden){
      this.yaw=this.me.yaw;this.pitch=0;
    }
    if(this.me.status!=='alive'||this.me.hidden!=null){this.feed=-1;this.night=false;}
    for(const p of s.players)if(p.id!==this.self&&!this.players.has(p.id)){
      const body=makeActor('player',p);body.position.set(p.x,floorY(this.map,p.x,p.z),p.z);
      const light=new T.PointLight(0xffdb9d,1,5,1.4);light.position.y=1.15;body.add(light);this.remoteLights.set(p.id,light);
      this.players.set(p.id,body);this.scene.add(body);
    }
    for(const item of s.items)if(!this.drops.has(item.id)){
      const object=new T.Group(),mesh=makePickup(item.type);mesh.scale.setScalar(1.55);object.add(mesh);
      const ring=new T.Mesh(new T.RingGeometry(.16,.18,28),new T.MeshBasicMaterial({color:item.archive?0x8dc9dc:0xc4a56e,transparent:true,opacity:.76,side:T.DoubleSide}));
      ring.rotation.x=-Math.PI/2;ring.position.y=.015;object.add(ring);
      object.position.set(item.x,floorY(this.map,item.x,item.z)+.045,item.z);this.drops.set(item.id,object);this.scene.add(object);
    }
    for(const [id,obj] of this.drops)if(!s.items.some(q=>q.id===id)){
      this.scene.remove(obj);obj.children[1].geometry.dispose();obj.children[1].material.dispose();this.drops.delete(id);
    }
  }
  look(dx,dy){
    const scale=.0014*this.settings.sensitivity;
    this.yaw-=dx*scale;this.pitch=clamp(this.pitch-dy*scale,-1.32,1.32);
    if(this.me?.hidden!=null){
      this.yaw=clamp(this.yaw,this.me.yaw-.64,this.me.yaw+.64);
      this.pitch=clamp(this.pitch,-.29,.29);
    }
  }
  interactions(){
    if(!this.me||this.me.status!=='alive'||this.feed>=0)return [];
    const options=candidates(this.map,this.s,this.me),yaw=this.yaw;
    if(this.me.hidden!=null)return options;
    return options.map(c=>{
      const dot=(-(c.x-this.me.x)*Math.sin(yaw)-(c.z-this.me.z)*Math.cos(yaw))/Math.max(.01,c.d);
      return {...c,score:c.d+(1-dot)*1.2-(c.kind==='rescue'?5:0),front:dot>.06||c.d<1.15||c.kind==='rescue'};
    }).filter(c=>c.front).sort((a,b)=>a.score-b.score);
  }
  cameraFeed(){this.feed=this.feed<0?0:(this.feed+1)%3;}
  render(dt,playing){
    const s=this.s,me=this.me,settings=this.settings;this.time+=dt;const time=this.time;
    let subject=me;
    if(me.status!=='alive'){const alive=s.players.filter(p=>p.status==='alive'&&p.connected);subject=alive[this.spectate%Math.max(1,alive.length)]||me;}
    if(this.subject?.id!==subject.id){this.pos.x=subject.x;this.pos.z=subject.z;}
    this.subject=subject;
    const follow=1-Math.exp(-dt*20),eye=subject.crouch?.95:1.57;
    this.eye+=(eye-this.eye)*(1-Math.exp(-dt*10));this.pos.x+=(subject.x-this.pos.x)*follow;this.pos.z+=(subject.z-this.pos.z)*follow;
    const y=floorY(this.map,this.pos.x,this.pos.z),motion=settings.shake&&subject.speed>.1?Math.sin(time*(subject.run?13:8))*.021:0;
    this.camera.position.set(this.pos.x,y+this.eye+subject.jump+motion,this.pos.z);
    this.camera.rotation.set(subject===me?this.pitch:subject.pitch,subject===me?this.yaw:subject.yaw,0,'YXZ');
    const hiding=subject.hidden!=null;
    if(hiding){
      const spot=mapDetails(this.map).lockers[subject.hidden];
      this.camera.position.set(spot.wx-.79*spot.dx,y+1.65,spot.wz-.79*spot.dz);
    }
    this.canvas.parentElement.classList.toggle('hiding',hiding);
    if(this.feed>=0){
      const target=this.map.sites[[1,4,7][this.feed]],room=roomAt(this.map,target.x,target.z);
      const cx=room?(room.x1+room.x2)*this.map.cell/2:target.x+1,cz=room?(room.z1+room.z2)*this.map.cell/2:target.z-2;
      this.camera.position.set(target.x,floorY(this.map,target.x,target.z)+2.45,target.z);this.camera.lookAt(cx,.8+floorY(this.map,cx,cz),cz);
    }
    const darken=this.omen>time&&this.omenType==='lamp';
    const night=this.night&&me.bag[me.slot]==='nightcam';
    const lit=subject.lit&&!darken&&this.feed<0;
    this.lamp.visible=lit;this.lamp.intensity=subject.charge<15?29+12*Math.sin(time*29)*Math.sin(time*7):45;
    this.glow.intensity=night?8:this.feed>=0?2.2:lit?1.35:.4;
    this.glow.color.setHex(night?0x74ff84:0xd3d9c6);this.shaft.visible=lit&&settings.quality!=='low';this.motes.visible=lit&&settings.quality!=='low';
    this.motes.rotation.z=Math.sin(time*.06)*.13;this.hands.visible=this.feed<0&&me.status==='alive'&&!hiding;
    const action=me.action>0?clamp(1-(s.time-me.action)*2.5,0,1):0;
    updateHands(this.hands,{time,speed:subject.speed/4.5,crouch:subject.crouch,item:me.bag[me.slot]||'empty',action,light:lit,shake:settings.shake});
    for(const p of s.players){
      const obj=this.players.get(p.id);if(!obj)continue;
      obj.visible=p.id!==subject.id&&p.hidden==null&&p.connected&&['alive','down'].includes(p.status)&&distance(this.camera.position,p)<settings.range;
      if(!obj.visible)continue;
      obj.position.lerp(new T.Vector3(p.x,floorY(this.map,p.x,p.z)+p.jump,p.z),follow);obj.rotation.y=p.yaw;
      updateActor(obj,{time,speed:p.speed/4.5,crouch:p.crouch||p.status==='down',action:p.action>0?clamp(1-(s.time-p.action)*2,0,1):0,item:p.bag[p.slot]});
      this.remoteLights.get(p.id).visible=p.lit;
      if(playing&&p.speed>.2&&time>(this.steps.get(p.id)||0)){
        this.steps.set(p.id,time+(p.run?.32:p.crouch?.72:.50));this.sound.play('step',{x:p.x,z:p.z},p.run?.84:p.crouch?.22:.48);
      }
    }
    const c=s.creature;this.enemy.position.lerp(new T.Vector3(c.x,floorY(this.map,c.x,c.z),c.z),follow);this.enemy.rotation.y=c.yaw;
    this.enemy.visible=distance(this.camera.position,c)<settings.range;updateActor(this.enemy,{time,speed:c.speed/3,action:c.mode==='chase'?.5:0});
    if(playing&&c.mode==='chase'&&this.lastMode!==c.mode)this.sound.play('howl',c,.56);
    this.lastMode=c.mode;
    const scare=this.scare>time,shadow=this.omen>time&&this.omenType==='shadow';
    this.apparition.visible=(scare||shadow)&&settings.scare>0;
    if(this.apparition.visible){
      const dist=scare?1.6+(this.scare-time)*.8:5;
      const dir=this.camera.getWorldDirection(new T.Vector3());this.apparition.position.copy(this.camera.position).addScaledVector(dir,dist);this.apparition.position.y=this.camera.position.y-1.63;
      this.apparition.rotation.y=this.camera.rotation.y+Math.PI;updateActor(this.apparition,{time,speed:scare?.7:0,action:scare?.9:0});
    }
    const room=roomAt(this.map,subject.x,subject.z);
    this.env.update({time,doors:s.doors,power:s.flags.power&&!darken,player:this.feed>=0?this.camera.position:subject,players:s.players,quality:settings.quality});
    this.sound.listener({x:subject.x,y:y+this.eye,z:subject.z,yaw:this.camera.rotation.y});
    this.sound.tick({dt,time,speed:subject.speed,running:subject.run,stamina:subject.stamina,danger:clamp((13-distance(subject,c))/12,0,1),surface:this.map.surface,roomSize:room?Math.max(room.x2-room.x1,room.z2-room.z)*this.map.cell:this.map.outdoors?50:4,playing:playing&&!s.paused});
    this.canvas.classList.toggle('nv',night);this.canvas.classList.toggle('cctv',this.feed>=0);
    this.mirror.update(this);
    if(this.film&&['high','ultra'].includes(settings.quality))this.film.render(this.renderer,this.scene,this.camera,time);
    else this.renderer.render(this.scene,this.camera);
  }
  event(kind,data){
    if(kind==='caught'&&data.id===this.self){this.scare=this.time+1.25*this.settings.scare;this.sound.play('scare',null,.25+.45*this.settings.scare);}
    if(kind==='omen'&&this.settings.scare>0){this.omen=this.time+1.3*this.settings.scare;this.omenType=data.effect;this.sound.play('howl',{x:data.x+3,z:data.z-5},.3*this.settings.scare);}
  }
  dispose(){
    this.env?.dispose();this.shaft.geometry.dispose();this.shaft.material.dispose();this.motes.geometry.dispose();this.motes.material.dispose();
    for(const obj of this.drops.values()){obj.children[1].geometry.dispose();obj.children[1].material.dispose();}
    this.mirror.dispose();this.film?.dispose();this.radiance.dispose();
    this.lamp.shadow.dispose();this.renderer.dispose();this.canvas.className='';this.canvas.parentElement.classList.remove('hiding');
  }
}

