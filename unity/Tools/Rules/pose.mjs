import {sampleActorMotion,sampleActorHeading,captureHeadLook,captureBodyYaw} from 'web/classroom.js';
import {normalWalkCycleRate, NORMAL_WALK_SPEEDS} from 'web/movement55.js';
import {actorEyePosition, actorFloorHeight, PLAYER_SEAT} from 'web/classroom-layout.js';
import {teacherViewHeight} from 'web/camera-height58.js';
import {DORM_REST_VIEW} from 'web/dorm-layout70.js';
import {cameraOptics, surveillanceMounts} from 'web/surveillance54.js';
import {soundForEvent} from 'web/audio-events69.js';
import {referenceNotice} from 'web/reference-notices55.js';

// Reference speed belongs to the clip, not the actor's current movement.
const authored={boy:.8076247413254897,girl:.7883113168786257,glasses:.7954463207347592,ponytail:.8110858245683317,teacher:1.02805899694154};
function eased(a,b,x) {const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
function gaitPhase(variant, prior, a, motion, s, now) {
  const teacher=a.id===-1, seed=teacher?0:a.id===PLAYER_SEAT?4:3+(a.id*7+Math.floor(a.id/6))%6;
  const time=prior?.variant===variant&&now>=prior.now?prior.gait:seed*.17%.8;
  const speed=motion.speed;
  if(!prior||a.still||s.paused||speed<=.03||a.seated||a.captivity==='stunned')return time;
  const nominal=authored[variant]||authored.boy;
  const dt=Math.max(0,Math.min(now-prior.now,.08));
  let rate=normalWalkCycleRate(teacher?'teacher':'student',speed,nominal);
  if(teacher){
    const stride=eased(nominal,NORMAL_WALK_SPEEDS.teacher,speed);
    rate*=(1+.28*stride)*(a.sprinting?1+.42*eased(2.2,3.35,speed):1);
  }else if((s.map==='playground'||s.radio?.studentSpeedBoost)&&!a.crouched){
    rate*=1+.46*eased(2.10,3.05,speed);
  }
  return (time+.8+dt*rate*(motion.backwards?-1:1))%.8;
}
const variants = ['boy', 'girl', 'glasses', 'ponytail'];
export function meter(s) {
  if (s.fixtureUse) return s.fixtureUse.progress;
  if (s.role === 'teacher' && s.teacher.writing) return s.teacher.writeProgress;
  if (s.exam?.using) return s.exam.progress;
  if (s.player.mapActivity?.kind === 'plunge') return s.player.mapActivity.progress;
  if (s.player.bubble.blowing) return s.player.bubble.progress;
  if (s.interaction.kind) return s.interaction.progress;
  if (s.rescue.id != null) return s.rescue.progress;
  return s.drawer.drawnSlot != null ? s.actionProgress : 0;
}

export function actorRecord(game, s, a, local = false) {
  const teacher = a.id === -1, t = s.teacher;
  const prev = game.positions.get(a.id);
  const prior=prev?.map===s.map?prev:null;
  const motion=sampleActorMotion(prior?.motion,a,s.sceneElapsed,!s.paused);
  const heading=sampleActorHeading(prior?.heading,teacher?{...a,captivity:t.phase==='stunned'?'stunned':'free'}:a,s.sceneElapsed,captureBodyYaw(a,s));
  const look=captureHeadLook(a,heading.yaw);
  const bodyYaw=a.mapActivity?.bodyYaw??heading.yaw;
  const speed=motion.speed;
  const walk = speed > .05 && (a.captivity || 'free') === 'free' && !s.paused;
  const variant = !teacher && a.previewRole==='teacher' ? 'teacher' : teacher ? (t.variant === 'doubao' ? 'doubao' : 'teacher') : a.character || (local ? 'boy' : variants[a.id % variants.length]);
  const now=s.actorsFrozenAt??s.sceneElapsed;
  const gait=gaitPhase(variant,prior,a,motion,s,now);
  game.positions.set(a.id,{motion,heading,map:s.map,variant,now,gait});
  const progress = local ? meter(s) : teacher ? t.castProgress || t.writeProgress : a.progress;
  const held = local ? (s.exam?.mode === 'paper' ? 'pen' : s.drawer.drawnSlot != null ? s.selected : '') : a.heldAction || '';
  const using = !!(local ? s.holding || s.exam?.using || s.fixtureUse : a.holding);
  const writing = teacher ? t.writing || t.markingBoard || (t.phase==='board' && t.intent==='write') : a.penWriting || a.mood === 'writing';
  const carried = a.captivity === 'carried' && t.carriedId === a.id;
  const y = (actorFloorHeight(a, s.map, t)) + (carried ? .79 : a.captivity === 'bound' ? .20 : 0);
  const eyeHeight = a.stunLeft > 0 || a.captivity === 'stunned' ? (teacher ? 1.12 : 1.05) :
    teacher ? teacherViewHeight(a) : a.eyeHeight;
  const x = a.x + (carried ? -.115 * Math.cos(t.yaw) + .18 * Math.sin(t.yaw) : 0);
  const z = a.z + (carried ?  .115 * Math.sin(t.yaw) + .18 * Math.cos(t.yaw) : 0);
  const rec = {
    id:a.id, kind:teacher ? 'teacher' : 'student', variant, x, y, z, eye:y + eyeHeight, yaw:a.yaw || 0, pitch:a.pitch || 0,
    bodyYaw,lookYaw:look.yaw||0,lookPitch:look.pitch||0,backwards:motion.backwards,
    flash:a.flashLeft||0,blow:a.bubble?.progress||0,radius:a.bubble?.radius,orange:a.bubble?.kind==='orange',ink:a.inkLeft||0,stun:a.stunLeft||0,still:!!a.still,
    examWritten:a.examWritten||0,readingAnswer:!!a.readingAnswer,pen:!!a.penTaken,twirling:!!a.penTwirling,office:!!a.officeChair,breathing:!!a.bubble?.blowing,
    sweeping:!!a.broomPose?.target,carrying:teacher?t.carriedId!=null:!!held,
    casting:teacher?t.castProgress||0:0,eating:!!a.eating,
    gait:Math.round(gait*100000)/100000,walk, speed:Math.round(speed * 100) / 100, sit:!!a.seated, run:walk && (!!a.sprinting || speed > 2.74),
    crouch:!!a.crouched,held,dish:local?(s.drawer.source?.dish??s.drawer.slots[s.drawer.drawnSlot]?.dish):a.heldDish, using, usingItem:using, activity:a.mapActivity?.kind || (!a.broomPose?.occupied&&a.broomPose?.kind) || '',
    action:held || a.action || '', progress:progress || 0, seat:a.seatId ?? -1, seatYaw:a.seatYaw || 0,
    captivity:a.captivity || 'free', mood:a.mood || '', sleep:!!(a.sleeping || a.lying), lying:!!a.lying,
    raisedBook:!!(a.bookRaised || a.studyBookHeld || a.mood==='reading' || s.books?.[a.seatId]?.amount>.6), writing:!!writing, phase:teacher ? t.phase : '',
    attackKind:teacher ? t.attackKind || '' : '', seatSurface:s.seats[a.seatId]?.surface || '', classDesk:!local && s.seats[a.seatId]?.map==='classroom', onBed:!!a.onBed,
    throwAge:teacher ? (s.throwAge ?? 999) : a.itemThrowAge ?? 999, attackAge:teacher ? t.attackAge ?? 999 : 999,
    jumpHeight:a.jumpHeight || 0, drawerOpen:local ? s.drawer.open : !!a.drawerOpen,
  };
  if (local) {
    const eye = actorEyePosition(a, s.map);
    rec.camX = a.lying ? eye.x : x;
    rec.camZ = a.lying ? eye.z : z;
    rec.roll = a.lying ? DORM_REST_VIEW.roll : 0;
    rec.reading = rec.raisedBook;
    rec.pen = a.penTaken;
    rec.carrying = teacher ? t.carriedId != null : !!held;
    const camera = s.surveillance.devices.find(d => d.id === s.surveillance.viewing);
    if (camera) {
      const mount = surveillanceMounts(s.map).find(m => m.id === camera.id);
      const optics = cameraOptics(mount, s.map, camera.yaw, camera.pitch);
      Object.assign(rec, {camX:optics.x, camZ:optics.z, eye:optics.y, yaw:camera.yaw, pitch:camera.pitch});
    }
  }
  return rec;
}

