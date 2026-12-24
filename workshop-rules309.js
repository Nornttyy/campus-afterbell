// Optional classroom rules. Only the simulation (solo or room host) resolves
// aim, movement, costs and contacts. Clients send a skill index, never a hit.
import {KITS} from './workshop-kits309.js?v=campus-309&rev=309';
import {actorFloorHeight,clearWallSegment,moveInRoom} from './classroom-layout.js?v=campus-313&rev=313';
import {dropLoose} from './field-items116.js?v=campus-313&rev=313';
import {driveLoose} from './loose-rigid-body200.js?v=campus-313&rev=313';

const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const forward=a=>({x:Math.sin(a.yaw||0),z:Math.cos(a.yaw||0)});
const offset=(a,v,d)=>({x:a.x+v.x*d,z:a.z+v.z*d,busDeck:a.busDeck??0});
const delta=(a,b)=>{const d=dist(a,b)||1;return {x:(b.x-a.x)/d,z:(b.z-a.z)/d};};
const near=(a,b,r)=>(a.busDeck??0)===(b.busDeck??0)&&dist(a,b)<=r;
const kit=a=>a.id===-1?'teacher':['boy','girl','ponytail','glasses'].includes(a.character)?a.character:'boy';
const disabled=(a,t)=>a.caught||a._stillUntil>t+1e-8||a.captivity&&a.captivity!=='free';
const inZone=(a,z)=>z&&near(a,z,z.r);
const ready=(a,t)=>!disabled(a,t)&&!a.mapActivity&&!a._computerActive;
const endShield=a=>{a._shield=false;};
const gain=(a,n)=>a.stamina=Math.min(100,a.stamina+n);
function along(a,b,dir,range,width){
  const dx=b.x-a.x,dz=b.z-a.z,d=dx*dir.x+dz*dir.z;
  return d>=-.05&&d<=range&&Math.abs(dx*dir.z-dz*dir.x)<=width;
}

export class WorkshopRound {
  constructor(round){
    this.r=round;
    this.effects=[];this.tasks=[];this.serial=0;this.shots=new Map();
    this.aiAt=4;
  }
  get time(){return this.r.elapsed;}
  get teacher(){return this.r.teacher;}
  get body(){const r=this.r;return r.room?.teacherActor??(r.player.id===-1?r.player:r.teacher);}
  clear(a,b){return (a.busDeck??0)===(b.busDeck??0)&&clearWallSegment(a,b,this.r.layout);}
  point(a,height=0){return {x:a.x,z:a.z,busDeck:a.busDeck??0,y:actorFloorHeight(a,this.r.map)+height};}
  effect(kind,a,duration,r=0,b=a,owner=null){
    const e={id:++this.serial,kind,x:a.x,y:a.y??0,z:a.z,tx:b.x,ty:b.y??0,tz:b.z,busDeck:a.busDeck??0,r,left:duration,duration,owner};
    this.effects.push(e);
    return e;
  }
  remove(e){if(e)e.left=0;}
  active(kind,id){return this.effects.filter(e=>e.left>0&&e.kind===kind&&(id===undefined||e.owner===id));}
  later(seconds,run){this.tasks.push({at:this.time+seconds,run});}
  fail(p,note){p._skillNote=note;p._noteUntil=this.time+1.7;return false;}
  target(a,range,width,actors){
    const f=forward(a);
    return actors.filter(b=>b!==a&&b.visible!==false&&along(a,b,f,range,width)&&this.clear(a,b)).sort((l,r)=>dist(a,l)-dist(a,r))[0];
  }
  aim(p,range,actors=[]){
    const hit=this.target(p,range,.48,actors);
    if(hit)return this.point(hit,1);
    const f=forward(p),goal=Math.min(range,p.pitch>.08?1.45/Math.tan(p.pitch):range);
    let d=goal;
    if(!this.clear(p,offset(p,f,d))){
      let lo=0;
      for(let i=0;i<12;i++){
        const mid=(lo+d)/2;
        if(this.clear(p,offset(p,f,mid)))lo=mid;else d=mid;
      }
      d=Math.max(0,lo-.02);
    }
    return this.point(offset(p,f,d));
  }
  // Resolve pushes against the same geometry as walking, including bus decks.
  move(actor,dir,meters){
    const t=actor.id===-1,a=t?this.body:actor;
    if(a.seated||a.caught||a._stillUntil>this.time)return 0;
    const end=moveInRoom(a,dir.x*meters,dir.z*meters,.18,this.r.layout);
    const actual=dist(a,end);
    Object.assign(a,end);
    if(t)Object.assign(this.teacher,end);
    return actual;
  }
  scatter(center,range,speed){
    for(const item of this.r.groundItems.values()){
      if(!near(center,item,range)||!this.clear(center,item))continue;
      const d=delta(center,item);
      driveLoose(this.r,item,d.x*speed,2.6,d.z*speed);
    }
  }
  drop(a){
    if(a._drawnSlot==null)return null;
    const r=this.r,id=r.nextGroundId;
    if(a===r.player)dropLoose(r);
    else if(a.networkHuman){
      const m=[...r.room.members.values()].find(m=>m.context.player===a);
      if(m)r.room.withMember(m,dropLoose);
    }else{
      const {player,holding,selected}=r;
      try{r.player=a;dropLoose(r);}finally{Object.assign(r,{player,holding,selected});}
    }
    return r.groundItems.get(id);
  }
  stunTeacher(seconds){
    if(this.teacher._stillUntil>this.time)return;
    this.r._stunAny(this.teacher,seconds,'workshop');
    this.body._chalkUntil=this.teacher._chalkUntil;
  }
  stop(p){
    endShield(p);p._echo=null;p._shadow=false;
    if(p.id===-1&&this.charge){this.remove(this.charge.effect);this.charge=null;}
  }
  finish(){
    for(const a of [this.teacher,this.body,...this.r.students]){
      this.stop(a);delete a._stillUntil;delete a._haste;a._energySpeed=1;
    }
    this.zone=null;this.tasks=[];this.effects=[];this.shots.clear();
  }
  freeze(caster){
    const r=this.r,t=this.teacher;
    if(t.carriedId!=null)r._release(r.students[t.carriedId]);
    r.setWriting?.(false);r.closeSurveillance?.();r._cast=null;
    t._chalkUntil=0;if(t.captivity==='stunned')t.captivity='free';
    t.writing=t.markingBoard=t.sprinting=false;t.attackKind=null;t.castProgress=0;
    r.chalks=r.chalks.filter(c=>!(c.windup>0));
    // Separate from chalk stun: no hit sound, slump, camera bob or particles.
    for(const a of [this.body,...r.students]){
      if(a===caster)continue;
      if(a!==t)r._stopActor(a);
      this.stop(a);
      const until=this.time+(a.id===-1?8:3);
      a._stillUntil=until;a._chalkUntil=0;
      if(a.captivity==='stunned')a.captivity='free';
      if(a.id===-1){t._stillUntil=until;t.phase='watching';t.intent='idle';}
      if(!a.isPlayer&&!a.networkHuman&&a.seated)a._stunSeat=a.seatId;
      a.seated=false;a.seatId=null;a.crouched=false;a.lying=false;a.bedId=null;
      a._drawerOpen=false;a.mood='standing';a._energySpeed=1;
    }
  }
  cast(p,index){
    const r=this.r,t=this.teacher,id=p.id,name=kit(p);
    if(!Number.isInteger(index)||index<0||index>3||!r._classInputAllowed()||!ready(p,this.time)||p._shadow||p._echo||p._examMode==='card'||(id===-1&&(this.charge||r.surveillance?.viewing!=null)))return false;
    if(name==='glasses'&&!index&&p._shield){endShield(p);return true;}
    const cost=KITS[name].skills[index].cost;
    if((id===-1?t.stamina:p._energy||0)+1e-7<cost)return this.fail(p,'咒力不足');
    if(name==='teacher'&&index===2&&this.fireReady!==3)return this.fail(p,'先施放「解」和「捌」');
    if(name==='boy'&&(index===1||index===3)&&p.seated)return this.fail(p,'先离开座位');
    if(name==='boy'&&index===2&&(!p._slots[p._drawnSlot]?.action||p.action==='plunger'))return this.fail(p,'需要可投掷的物品');
    if(name==='girl'&&index===1&&!this.active('nail',id).length)return this.fail(p,'先放置咒钉');
    if(name==='girl'&&index===2&&!p._marks)return this.fail(p,'靠近落地的粉笔或板擦印记');
    if(name==='ponytail'&&index===2&&!this.rescue(p))return this.fail(p,'瞄准可拉回的同学或物品');
    if(id===-1){r.setWriting?.(false);t.stamina=Math.max(0,t.stamina-cost);}
    else p._energy=Math.max(0,p._energy-cost);
    p._noteUntil=0;
    if(name==='teacher')this.patrol(p,index);
    if(name==='glasses')this.space(p,index);
    if(name==='boy')this.strike(p,index);
    if(name==='girl')this.traps(p,index);
    if(name==='ponytail')this.summon(p,index);
    // Emit once after validation, independent of hits and delayed pulses.
    if(index===3)r._events.push({type:'workshop-ultimate',kit:name,at:this.time,recipientId:p.id});
    return true;
  }
  patrol(p,index){
    const r=this.r,src=this.point(p,1.32),f=forward(p);
    const students=r.students.filter(s=>s.visible!==false&&s.captivity!=='carried'&&!s._shadow);
    if(index===0){
      this.fireReady=(this.fireReady||0)|1;
      const b=this.aim(p,15);
      this.effect('slash',src,.46,.45,{...b,y:src.y});
      for(const s of students){
        if(s._shield||!along(p,s,f,dist(src,b)+.08,.51)||!this.clear(p,s))continue;
        this.drop(s);r._stun(s,1.5);
        this.effect('cleave',this.point(s,1),.36,.57,src);
      }
    }else if(index===1){
      this.fireReady=(this.fireReady||0)|2;
      const s=this.target(p,2.5,.95,students);
      this.effect('cleave',s?this.point(s,1):this.point(offset(p,f,1.45),1),.52,1,src);
      if(s){endShield(s);s._haste=0;s._dispelUntil=this.time+2.5;r._stun(s,2.5);}
    }else if(index===2){
      this.fireReady=0;
      const b=this.aim(p,15,students),point=this.point(b);
      const charge=this.charge={};
      charge.effect=this.effect('fire',src,1.2,.45,point);
      this.later(1.2,()=>{
        if(this.charge!==charge)return;
        this.charge=null;
        this.effect('fire',point,.65,4);
        this.effect('fireZone',point,6,4);
        this.scatter(point,4,5);
        for(const s of students)if(near(s,point,4)&&this.clear(s,point))r._stun(s,2);
      });
    }else{
      this.remove(this.zone);
      this.zone=this.effect('fireZone',this.point(p),15,12,undefined,-1);
      this.zone.next=this.time+2;
    }
  }
  space(p,index){
    const t=this.teacher;
    if(!index){p._shield=true;return;}
    if(index===3){this.freeze(p);return;}
    if(index===1){
      const point=this.aim(p,15,[t]);
      this.effect('pull',{...point,y:Math.max(this.point(point).y+.65,point.y)},2,4,undefined,p.id);return;
    }
    const a=this.point(p,1.2),ball=this.target(p,15,.8,this.active('pull',p.id));
    if(ball&&p._energy>=15){
      p._energy-=15;this.remove(ball);
      const f=forward(p),b=this.aim({...p,pitch:0},28);
      this.effect('fusion',{...ball},1,1.2,{...b,y:a.y});
      this.later(1,()=>{
        for(let d=dist(a,ball);d<=dist(a,b);d+=1.5)this.scatter(offset(a,f,d),2,5);
        if(along(a,t,f,dist(a,b)+.1,1.35)&&dist(a,t)>=dist(a,ball)-1.2&&this.clear(ball,t)){
          this.stunTeacher(3);this.move(t,f,9);
        }
      });
    }else{
      const b=this.aim(p,16,[t]);
      this.effect('push',a,.5,3,b);this.scatter(b,3,5);
      if(!near(t,b,3)||!this.clear(t,b))return;
      if(t.carriedId!=null&&dist(b,t)<.5)this.r._release(this.r.students[t.carriedId]);
      if(this.move(t,dist(t,b)<.3?forward(p):delta(b,t),7)<6.85)this.stunTeacher(1.5);
    }
  }
  strike(p,index){
    const t=this.teacher,d=forward(p),a=this.point(p,1);
    if(!index){p._haste=this.time+5;return;}
    if(index===1){
      const hit=this.target(p,2.15,.82,[t]);
      this.effect('punch',a,.35,.65,this.point(hit||offset(p,d,1.5),1));
      if(hit){
        if(t.carriedId!=null)this.r._release(this.r.students[t.carriedId]);
        this.move(t,d,2);
        this.later(.4,()=>{
          this.effect('punch',this.point(t,1),.4,1);
          this.stunTeacher(1.5);this.move(t,d,4);
        });
      }
    }else if(index===2){
      const item=this.drop(p);
      if(!item){p._energy+=15;return;}
      const speed=3*5.2,flat=Math.cos(p.pitch||0)*speed;
      driveLoose(this.r,item,d.x*flat,1.65-Math.sin(p.pitch||0)*speed,d.z*flat);
      p._lastItemThrowAt=this.time;this.shots.set(item,this.time+1.5);
    }else{
      const before=this.point(p,1),hit=this.target(p,10,.75,[t]);
      this.move(p,d,hit?Math.max(0,dist(p,t)-.45):10);
      this.effect('rush',before,.32,.5,this.point(p,1));
      if(hit&&near(t,p,1.1)){
        this.stunTeacher(6);
        const center=this.point(t,1);
        this.move(t,d,12);this.scatter(center,4,5);
        this.effect('smash',center,.72,3,this.point(t,1));
      }
    }
  }
  traps(p,index){
    const t=this.teacher,nails=this.active('nail',p.id);
    if(!index){
      if(nails.length>=10)this.remove(nails[0]);
      const pos=this.aim(p,18,[t]),onTeacher=dist(pos,t)<.3&&this.clear(p,t);
      const nail=this.effect('nail',pos,Math.max(1,Number.isFinite(this.r.duration)?this.r.duration:86400),.08,undefined,p.id);
      if(onTeacher){this.stunTeacher(.5);nail.attached=true;}
    }else if(index===1){
      let hits=0;
      for(const nail of nails){
        this.remove(nail);this.effect('burst',nail,.5,2.5);this.scatter(nail,2.5,3);
        if(near(nail,t,2.5)&&this.clear(nail,t))hits++;
      }
      if(hits)this.stunTeacher(Math.min(5,hits+1));
    }else if(index===2){
      p._marks--;this.stunTeacher(3);
      this.effect('echo',this.point(t,1),.62,1.2);
    }else{
      const seq=p._echo={};
      const pulse=i=>{
        if(p._echo!==seq||disabled(p,this.time))return;
        this.stunTeacher(.8);
        this.effect('echo',this.point(t,1),.66,1.25);
        if(i<4)this.later(1.5,()=>pulse(i+1));else p._echo=null;
      };
      pulse(0);
    }
  }
  rescue(p){
    const r=this.r,t=this.teacher,held=r.students[t.carriedId];
    const peers=r.students.filter(s=>s!==p&&!s.seated&&!s.caught&&s.visible!==false&&r._team.has(s.id));
    const ally=held&&this.target(p,12,.75,[t])?held:this.target(p,12,.65,peers);
    const item=!ally&&this.target(p,12,.52,[...r.groundItems.values()].filter(b=>b.action!=='plunger'&&!b.litterSite));
    if(!ally&&!item)return false;
    const target=ally||item,a=this.point(p,.85),b=ally?this.point(ally,.9):item;
    this.effect('tether',a,.42,.22,b);
    if(ally){
      if(ally===held)r._release(ally,p);
      this.move(ally,delta(ally,p),Math.max(0,dist(ally,p)-.6));
    }else{
      const dest=offset(p,delta(p,item),.52);
      this.remove(this.active('reel').find(e=>e.itemId===item.id));
      const reel=this.effect('reel',dest,.55);reel.itemId=item.id;
    }
    return true;
  }
  summon(p,index){
    const pos=this.point(p);
    if(!index){
      this.remove(this.active('hound',p.id)[0]);
      this.effect('hound',pos,15,.6,undefined,p.id);
    }else if(index===1)this.effect('flock',pos,7,4,undefined,p.id);
    else if(index===3){
      for(const k of ['shadows','clone'])for(const e of this.active(k,p.id))this.remove(e);
      this.effect('shadows',pos,15,12,undefined,p.id);
      for(let i=0;i<3;i++){
        const e=this.effect('clone',pos,15,.5,undefined,p.id);e.yaw=p.yaw+i*2.094;
      }
    }
  }
  cloneInReach(p){return this.target(p,1.55,.5,this.active('clone'));}
  grabClone(p){
    const e=this.cloneInReach(p);
    if(!e)return false;
    this.remove(e);this.effect('burst',e,.34,.5);return true;
  }
  mark(c){
    if(c.throwerId!=null&&c.throwerId!==-1)return;
    const marks=this.active('mark');if(marks.length>=16)this.remove(marks[0]);
    this.effect('mark',this.point(c,.15),25,.15);
  }
  updateEffects(dt){
    const r=this.r,t=this.teacher,now=this.time;
    const due=this.tasks;this.tasks=[];
    for(const task of due)if(task.at<=now+1e-7)task.run();else this.tasks.push(task);
    this.effects=this.effects.filter(e=>e.left>1e-7);
    for(const e of this.effects.slice()){
      e.left=Math.max(0,e.left-dt);
      if(e.kind==='mark'){
        const a=r.students.find(a=>kit(a)==='girl'&&r._team.has(a.id)&&ready(a,now)&&near(a,e,1.65)&&this.clear(a,e));
        if(a){a._marks=(a._marks||0)+1;this.remove(e);}
      }
      if(e.kind==='nail'&&e.attached)Object.assign(e,this.point(t,1));
      if(e.kind==='reel'){
        const b=r.groundItems.get(e.itemId);
        if(b){const left=Math.max(dt,e.left+dt);driveLoose(r,b,(e.x-b.x)/left,Math.max(0,2.3-5*(e.duration-e.left)),(e.z-b.z)/left);}
      }
      if(e.kind==='hound'&&!e.pounced){
        const dir=delta(e,t);
        e.yaw=Math.atan2(dir.x,dir.z);
        if(near(e,t,.65)&&this.clear(e,t)){this.slow=now+3;e.pounced=true;}
        else{
          if(!this.clear(e,t)&&!(e.path?.length)&&!(e.retry>now)){e.path=r._walkRoute(e,t,.14);e.retry=now+1;}
          if(e.path?.length&&dist(e,e.path[0])<.25)e.path.shift();
          const step=delta(e,e.path?.[0]||t);
          Object.assign(e,moveInRoom(e,step.x*dt*5.7,step.z*dt*5.7,.14,r.layout));
          e.y=actorFloorHeight(e,r.map);
        }
      }
      if(e.kind==='clone'){
        const d=forward(e),pos=moveInRoom(e,d.x*dt*1.85,d.z*dt*1.85,.17,r.layout);
        if(dist(e,pos)<dt*.7||dist(pos,this.effects.find(z=>z.kind==='shadows'&&z.owner===e.owner)||e)>11.5)e.yaw+=1.85;
        Object.assign(e,pos);e.y=actorFloorHeight(e,r.map);
      }
      if(e.kind==='pull'){
        if(near(t,e,4)&&this.clear(t,e))this.move(t,delta(t,e),Math.min(3.4*dt,dist(t,e)));
        for(const item of r.groundItems.values()){
          if(near(item,e,4)&&this.clear(item,e))driveLoose(r,item,3.8*(e.x-item.x),1,3.8*(e.z-item.z));
        }
        for(const c of r.chalks)if(near(c,e,4)&&this.clear(c,e)){
          c.vx+=(e.x-c.x)*dt*87-c.vx*dt*8;c.vz+=(e.z-c.z)*dt*87-c.vz*dt*8;
        }
      }
    }
    for(const [shot,expires] of this.shots){
      if(!r.groundItems.has(shot.id)||shot.settled||now>=expires)this.shots.delete(shot);
      else if(near(shot,t,.56)&&Math.abs(shot.y-this.point(t,.95).y)<1.05&&this.clear(shot,t)){
        this.stunTeacher(2);this.shots.delete(shot);driveLoose(r,shot,0,1,0);
      }
    }
    if(this.zone?.left<=0)this.zone=null;
    if(this.zone&&now+1e-7>=this.zone.next){
      this.zone.next+=2;
      for(const s of r.students)if(inZone(s,this.zone)&&s.visible!==false)r._stun(s,.4);
    }
  }
  step(dt){
    const t=this.teacher,r=this.r,now=this.time;
    this.updateEffects(dt);
    const zones=this.active('shadows'),flames=this.active('fireZone').filter(e=>e.owner!==-1);
    let shieldSlow=false;
    for(const a of r.students){
      if(a._stillUntil!=null&&a._stillUntil<=now+1e-8){
        delete a._stillUntil;
        if(a._stunSeat!=null&&a.captivity==='free')r._recoverStunnedStudent(a);
      }
      if(a._shield){
        a._energy=Math.max(0,a._energy-4*dt);
        if(a._energy<1e-7||disabled(a,now))endShield(a);
        else if(near(t,a,2))shieldSlow=true;
      }
      const z=zones.find(e=>inZone(a,e));
      const shadow=Boolean(a.crouched&&z&&z.owner===a.id&&!disabled(a,now));
      if(shadow&&!a._shadow){
        const motion=r._movement;
        r._stopActor(a);
        if(a===r.player)r._movement=motion;
      }
      a._shadow=shadow;
      a._energySpeed=(a._haste>now?1.6:1)*(z&&!(a._dispelUntil>now)?1.3:1)*(flames.some(e=>inZone(a,e))?.6:1);
    }
    t._energySpeed=this.body._energySpeed=(this.zone?1.25:1)*(this.slow>now?.7:1)*(shieldSlow?.45:1);
    if(t.stamina<.05)this.body.sprinting=t.sprinting=false;
    // The solo teacher spends only on an actual pursuit, never on a random pupil.
    if(t===this.body&&now>=this.aiAt&&t.carriedId==null&&t.intent==='catch'){
      const a=r.students[t.targetId];
      if(a&&r._team.has(a.id)&&!disabled(a,now)&&this.clear(t,a)&&this.target(t,12,1,[a])){
        this.aiAt=now+2.5;
        this.cast(t,t.stamina>99&&dist(t,a)<8?3:dist(a,t)<2.4?1:this.fireReady===3?2:0);
      }
    }
  }
  recharge(dt,before){
    const t=this.teacher;
    if(t.sprinting&&dist(t,before)>1e-6)t.stamina=Math.max(0,t.stamina-3*dt);
    else gain(t,dt*(t.writing||t.phase==='board'?10:5));
  }
  snapshot(p){
    const t=this.teacher,fx=[],now=this.time;
    const isTeacher=p.id===-1;
    const cue=(kind,a,height,n,r=.25)=>fx.push({id:-n,kind,...this.point(a,height),duration:1,left:.6,r});
    for(const e of this.effects){
      if(e.left<=0||e.kind==='reel')continue;
      if(e.kind==='nail'&&e.owner!==p.id)continue;
      if(e.kind==='hound'&&!isTeacher)cue('locate',t,2.56,900+e.id);
      fx.push({...e});
    }
    for(const a of this.r.students){
      if(a._haste>now&&!a._stillUntil)fx.push({id:-400-a.id,kind:'haste',...this.point(a),duration:5,left:a._haste-now,owner:a.id,r:.45});
      if(a._shield&&a!==p)cue('shield',a,0,1+a.id,.94);
      if(isTeacher&&inZone(a,this.zone)&&a.visible!==false)cue('locate',a,2.18,110+a.id);
    }
    for(const [item,end] of this.shots){
      const dt=.066;
      fx.push({id:-5000-item.id,kind:'throw',duration:1.5,left:end-now,x:item.x-(item.vx||0)*dt,y:item.y-(item.vy||0)*dt,z:item.z-(item.vz||0)*dt,tx:item.x,ty:item.y,tz:item.z,r:.14});
    }
    const domain=isTeacher?this.zone:this.effects.find(e=>e.kind==='shadows'&&e.owner===p.id);
    const note=p._noteUntil>now?p._skillNote:p._shield?'无下限已开启 · 再按关闭':p._shadow?'潜行中':p._echo?'共鸣连击中':p._haste>now?'强化中':isTeacher&&this.fireReady===3?'灶「开」就绪':'';
    return {kit:kit(p),energy:Math.floor((isTeacher?t.stamina:p._energy||0)+1e-7),
      frozen:Math.max(0,(p._stillUntil||0)-now),marks:p._marks||0,shield:!!p._shield,left:domain?.left||0,note,fx};
  }
}
