import {smokeBlocks} from './smoke-physics.js?v=campus-334&rev=465';
import {chalkStaminaCost,canThrowWithStamina} from './round-settings55.js?v=campus-271&rev=464';
import {enableRadar,recordNoise,deploySurveillance,viewSurveillance,closeSurveillance} from './surveillance54.js?v=campus-334&rev=465';
import {ClassroomRound,chalkHit} from './classroom-rules.js?v=campus-337&rev=465';
import {teacherViewHeight} from './camera-height58.js?v=campus-83&rev=372';
import {DETENTION,teacherSpawnFor,TEACHER_SPAWN,BOARD,mapKind,OFFICE_CHAIR,clearWallSegment,actorFloorHeight} from './classroom-layout.js?v=campus-334&rev=465';
// Shared with the AI teacher: a visible projectile must hit before it can stun.
export {chalkHit,segmentBox} from './classroom-rules.js?v=campus-337&rev=465';
import {PLAYGROUND_BOARD} from './playground-layout70.js?v=campus-299&rev=464';
import {facesDormBoard} from './dorm-layout70.js?v=campus-299&rev=461';
import {BOARD_SECONDS} from './board-lesson93.js?v=campus-93&rev=196';
import {castTeacherAttack} from './teacher-attacks129.js?v=campus-334&rev=465';
export class TeacherRound extends ClassroomRound{
  reset(seed){
    super.reset(seed);
    const pool=this.students.slice();
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(this._random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    this._team=new Set(pool.slice(0,5).map(s=>s.id));
    for(const s of this.students){
      s.isPlayer=false;s.isTeammate=this._team.has(s.id);s.name='同学';
      s._profile=s.isTeammate?{caution:this._range(.3,.85),helpful:.5,distraction:this._range(0,.7)}:null;
      s._slots=s.isTeammate&&mapKind(this.map)!=='playground'?Array.from({length:this._deskItemCount()},(_,id)=>this._deskSlot(id)):[];
      s._decisionAt=this._range(1,6);s._chalkUntil=0;
    }
    this.classSlotsBySeat=new Map(this.students.filter(a=>a._slots.length).map(a=>[a.seatId,a._slots]));
    this.player={id:-1,...(this.layout.tierPlan?{tierPlan:this.layout.tierPlan}:{}),...teacherSpawnFor(this.map),seated:false,crouched:false,caught:false,captivity:'free',seatId:null,holding:false,
      _slots:[],_selectedSlot:0,_drawnSlot:null,_drawerOpen:false};
    this.selected='chalk';this.chalks=[];this._chalkId=0;this._nextThrow=0;this._lastThrow=-100;this.wrongGrabs=0;this._writing=false;this._writeTime=0;
    Object.assign(this.teacher,{...(this.map==='bus'?{busDeck:this.player.busDeck||0}:{}),x:this.player.x,z:this.player.z,yaw:this.player.yaw,phase:'watching',intent:'player',warning:false,stamina:100,writing:false,writeProgress:0});
    return this.snapshot();
  }
  snapshot(){
    const s=super.snapshot();
    if(this.player.id!==-1)return s; // Base reset calls snapshot before teacher initialization.
    s.teacher.seated=s.player.seated;s.teacher.seatYaw=s.player.seatYaw;
    s.role='teacher';const aim=this.aimedStudent();s.teacherAim=aim?{id:aim.id,grabReady:!this.player.seated&&!this._writing&&this.teacher.carriedId==null&&!this._restrained(this.player)&&Math.hypot(aim.x-this.player.x,aim.z-this.player.z)<1.55&&aim.captivity==='stunned'}:null;s.bindPost=this.bindTarget()?.id??null;s.chalks=this.chalks.map(c=>({...c}));s.throwAge=this._sessionElapsed-this._lastThrow;
    if(this._workshop&&!this.player.seated&&!this._writing&&this.teacher.carriedId==null&&!this._restrained(this.player)&&this._workshop.cloneInReach(this.player))s.teacherAim={id:-2,grabReady:true};
    s.wrongGrabs=this.wrongGrabs;s.writeBoardAvailable=this.canWriteBoard();s.releaseStudent=this.releaseTarget(aim)?.id??null;
    s.students=s.students.map(p=>({...p,chalked:this.elapsed<(this.students[p.id]._chalkUntil||0)}));
    return s;
  }
  toggleTorch(){
    if(!this._classInputAllowed()||this.player.id!==-1||this.teacher.torchOn==null||
       this._restrained(this.player)||this.player._stillUntil>this.elapsed||this.player._computerActive)return false;
    this.teacher.torchOn=!this.teacher.torchOn;
    return true;
  }
  enableRadar(){return enableRadar(this);}
  deploySurveillance(id){return deploySurveillance(this,id);}
  viewSurveillance(id){return viewSurveillance(this,id);}
  closeSurveillance(){return closeSurveillance(this);}
  hold(value){if(!value){this.holding=false;return false;}return this.throwChalk();}
  releaseUse(){this.holding=false;return false;}
  setDrawerOpen(){return false;} setBookRaised(){return false;}
  toggleDrawer(){return false;} toggleBook(){return false;} takeSlot(){return false;}
  returnItem(){return false;} interact(seatId=null){if(this.player.seated)return super.interact(seatId);return typeof seatId==='string'&&seatId.endsWith('chair')?this.sitOfficeChair(seatId):false;} startComputer(){return false;}
  _perceive(){} // The human observes. No evidence meter, memory-based aim or auto-capture.
  _hear(actor){recordNoise(this,actor);}
  teacherSkill(){
    if(this.stage!=='class'||this._restrained(this.player))return false;
    return castTeacherAttack(this,this.player,this.teacher.variant==='doubao'?'vertical':'eraser');
  }
  throwChalk(){
    if(this._workshop&&this._restrained())return false;
    if(this.teacher.variant==='doubao')return castTeacherAttack(this,this.player,'horizontal');
    if(this._sessionElapsed<this.attackLockedUntil)return false;
    if(this.paused||this.status==='ready'||this._sessionElapsed+1e-9<this._nextThrow)return false;
    if(!canThrowWithStamina(this)){if(this._workshop)return this._workshop.fail(this.player,'咒力不足');if(!this._restrained(this.player))this._events.push({type:'stamina-low'});return false;}
    if(this._writing)this.setWriting(false);
    const p=this.player,cp=Math.cos(p.pitch),d={x:Math.sin(p.yaw)*cp,y:-Math.sin(p.pitch),z:Math.cos(p.yaw)*cp};
    this.chalks.push({id:this._chalkId++,throwerId:p.id,x:p.x,y:actorFloorHeight(p,this.map)+teacherViewHeight(p),z:p.z,vx:d.x*28.8,vy:d.y*28.8,vz:d.z*28.8,age:0});
    this.teacher.stamina=Math.max(0,this.teacher.stamina-chalkStaminaCost(this));this._lastThrow=this._sessionElapsed;this._nextThrow=this._sessionElapsed+this.tuning.chalkInterval/1000;this._events.push({type:'chalk-throw',x:this.player.x,z:this.player.z});return true;
  }
  aimedStudent(range=9,eyeDrop=0){
    if(this.stage!=='class')return null;
    const p=this.player,a={x:p.x,y:actorFloorHeight(p,this.map)+teacherViewHeight(p)-eyeDrop,z:p.z},cp=Math.cos(p.pitch);
    const rayRange=Math.hypot(range,teacherViewHeight(p));
    const b={x:a.x+Math.sin(p.yaw)*cp*rayRange,y:a.y-Math.sin(p.pitch)*rayRange,z:a.z+Math.cos(p.yaw)*cp*rayRange};
    const hit=chalkHit(a,b,this.students,this.books,this.map,this.layout);
    if(hit?.kind!=='student'||this.students[hit.id].invisible||Math.hypot(this.students[hit.id].x-p.x,this.students[hit.id].z-p.z)>range+.24)return null;
    if(!clearWallSegment(a,this.students[hit.id],this.layout))return null;
    // Opaque smoke masks the intervening part of the ray, not the whole room.
    const end={x:a.x+(b.x-a.x)*hit.t,y:a.y+(b.y-a.y)*hit.t,z:a.z+(b.z-a.z)*hit.t};
    for(const s of this.smokes)if((s.density??1)>=.3&&smokeBlocks(s,a,end,this.layout))return null;
    return this.students[hit.id];
  }
  bindTarget(){
    if(this.teacher.carriedId==null||this._restrained(this.player))return null;
    const p=this.player;
    let nearest=null,best=.85;
    for(const post of this.posts){
      const dx=post.x-p.x,dz=post.z-p.z,delta=Math.atan2(dx,dz)-p.yaw;
      const angle=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
      if(angle>=best||Math.hypot(dx,dz)>=1.55||!clearWallSegment(p,post,this.layout))continue;
      if(this.students.some(s=>s.captivity==='bound'&&s.postId===post.id))continue;
      nearest=post;best=angle;
    }
    return nearest;
  }
  grabStudent(expectedId){
    if(!this._classInputAllowed()||this.player.seated||this._restrained(this.player)||this._writing||this.teacher.carriedId!==null)return false;
    if(this._workshop?.grabClone(this.player))return true;
    const s=this.aimedStudent(1.55);
    if(!s||s.captivity!=='stunned'||expectedId!==undefined&&s.id!==expectedId||
       Math.hypot(s.x-this.player.x,s.z-this.player.z)>=1.55)return false;
    Object.assign(this.teacher,{...(this.map==='bus'?{busDeck:this.player.busDeck||0}:{}),x:this.player.x,z:this.player.z,yaw:this.player.yaw});const grabbed=this._grab(s);if(grabbed)this.player.crouched=false;return grabbed;
  }
  bindStudent(expectedPost,expectedStudent){
    const post=this.bindTarget();
    if(!this._classInputAllowed()||!post||expectedPost!==undefined&&post.id!==expectedPost||
       expectedStudent!==undefined&&this.teacher.carriedId!==expectedStudent)return false;
    return this._bind(post.id);
  }
  dropStudent(expectedId){if(!this._classInputAllowed()||expectedId!==undefined&&this.teacher.carriedId!==expectedId)return false;const s=this.students[this.teacher.carriedId];if(!s)return false;this._release(s);return true;}
  // Binding feedback and stamina use the shared AI/human implementation.
  releaseTarget(aim=this.aimedStudent()){
    const p=this.player;
    if(p.id!==-1||this.stage!=='class'||this.teacher.carriedId!==null||this._restrained(p))return null;
    const reach=1.65,nearBound=s=>s?.captivity==='bound'&&Math.hypot(s.x-p.x,s.z-p.z)<reach;
    // A pupil directly under the crosshair takes precedence over nearby posts.
    // At level gaze the teacher's eye is 19 cm above the student's hitbox.
    // Use a parallel ray just below it, with the same wall and smoke checks.
    if(!aim&&p.pitch>=-.025&&p.pitch<.4&&this.students.some(nearBound)){
      aim=this.aimedStudent(reach,.24);
    }
    return nearBound(aim)&&!this._workshop?.cloneInReach(p)?aim:null;
  }
  releaseBoundStudent(expectedId){
    const s=this.releaseTarget();
    if(!this._classInputAllowed()||!s||expectedId!==undefined&&s.id!==expectedId)return false;
    return this._release(s);
  }
  canWriteBoard(){
    if(this._restrained())return false;
    const p=this.player,yaw=Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw));
    if(this.map==='dorm')return this._classInputAllowed()&&!p.seated&&!p.crouched&&this.teacher.carriedId===null&&
      facesDormBoard(p,actorFloorHeight(p,this.map)+teacherViewHeight(p));
    if(this.map==='bus')return this._classInputAllowed()&&!p.seated&&!p.crouched&&!p.busDeck&&this.teacher.carriedId===null&&Math.abs(p.x-this.board.x)<1.25&&p.z>this.board.faceZ&&Math.abs(p.z-this.board.z)<1.25&&Math.abs(yaw)>Math.PI-.85&&Math.abs(p.pitch)<.72;
    const facing=this.board.yaw||0,depth=(p.z-this.board.z)*Math.cos(facing);
    const forward=Math.cos(yaw-facing);
    if(this.stage!=='class'||p.crouched||this.teacher.carriedId!==null||!(depth> -1&&depth<.65&&forward>Math.cos(.85)))return false;
    if(mapKind(this.map)!=='playground')return Math.abs(p.x-this.board.x)<3.5&&p.pitch<.45&&p.pitch>-.85;
    // The outdoor board is lower and free-standing. Project the teacher's
    // gaze onto its face. Allow a level glance just above the upper frame.
    const b=PLAYGROUND_BOARD,reach=(p.z-b.z-b.faceOffset)/forward;
    const aimX=p.x+Math.sin(yaw)*reach;
    const aimY=actorFloorHeight(p,this.map)+teacherViewHeight(p)-Math.tan(p.pitch)*reach;
    return Math.abs(p.x-b.x)<b.width/2-.40&&Math.abs(aimX-b.x)<=b.width/2&&
      aimY>=b.y-b.height/2&&aimY<=b.y+b.height/2+.15;
  }
  setWriting(value){
    if(!value){this._writing=false;this.teacher.writing=false;this.teacher.writeProgress=0;return false;}
    if(!this._inputAllowed()||!this.canWriteBoard())return false;
    if(this._writing)return true;
    this.teacher.markingBoard=false;this._writing=true;this._writeTime=0;this.teacher.writing=true;this.holding=false;return true;
  }
  pause(value=true){if(value)this.setWriting(false);return super.pause(value);}
  _advanceTeacher(dt){
    const p=this.player,t=this.teacher;
    if((t._chalkUntil||0)>this.elapsed+1e-9){this.closeSurveillance();t.phase='stunned';t.writing=false;this._writing=false;p.captivity='stunned';return;}if(p.captivity==='stunned'){p.captivity='free';t.captivity='free';}
    if(this._writing&&(!this.canWriteBoard()||Math.hypot(this._movement.x,this._movement.z)>.01))this.setWriting(false);
    // Resting is free. Walking fatigue is charged from actual displacement
    // once in the shared step, including network-controlled teachers.
    if(this._writing&&this._writeTime+1e-7>=BOARD_SECONDS)this.setWriting(false);
    if(this._writing){const spent=Math.min(dt,BOARD_SECONDS-this._writeTime);this._writeTime+=spent;if(!this._workshop)t.stamina=Math.min(100,t.stamina+spent*this.tuning.writingRegen);}
    Object.assign(t,{...(this.map==='bus'?{busDeck:p.busDeck||0}:{}),x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch,sprinting:Boolean(p.sprinting),phase:this._writing?'board':'watching',intent:this._writing?'write':'player',warning:false,looking:!this._writing,castProgress:0,writing:this._writing,writeProgress:this._writing?Math.min(1,this._writeTime/BOARD_SECONDS):0});
  }
}
