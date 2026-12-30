// Native renderer target selection. All mutations are carried out by the same
// interactionIntent + simulation methods as the web client. No client-side hit IDs.
import {interactionIntent} from 'web/interaction-intent54.js';
import {actorEyePosition, segmentBox, OFFICE_CHAIRS, OFFICE_DESKS, withinSeatReach, seatInteractionPoint, floorHeight, clearWallSegment} from 'web/classroom-layout.js';
import {FOOD_ACTIONS, EATING_PITCH} from 'web/classroom-rules.js';
import {OPEN_CAMPUS_MAPS} from 'web/campus-destinations.js';
import {destinations} from 'web/reference-notices55.js';
import {radioAnchor, reachesRadio} from 'web/campus-radio93.js';
import {surveillanceMounts, reachesSurveillance} from 'web/surveillance54.js';
import {broomHooks, cleaningBins, cleanupTarget} from 'web/cleanup215.js';
import {canPick, withinPickupReach, coolerPoint} from 'web/field-items116.js';
import {canReachVending, vendingPoint, PLAYGROUND_LAYOUT} from 'web/playground-layout70.js';
import {toiletDoorPose, toiletDoorReach, toiletPlanForSeats, TOILET_DOOR} from 'web/toilet-layout70.js';
import {BUS_RESTROOM} from 'web/bus-layout86.js';
import {dormDoorPose} from 'web/dorm-layout70.js';
import {mealInReach, MEAL_COUNT, mealPortion} from 'web/upper-floors85.js';
import {aimedPot} from 'web/hotpot-rules94.js';
import {COMPUTER_APPS, computerControls} from 'web/computer-rules55.js';

const command = (method, label, ...args) => ({method, label, args});
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const angle = (v) => Math.atan2(Math.sin(v), Math.cos(v));
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

export function meals(s) {
  if (s.map !== 'cafeteria') return [];
  return Array.from({length: MEAL_COUNT}, (_, id) => mealPortion(id, s.sceneElapsed))
    .filter(m => s.mealsTaken[m.id] !== m.lap);
}

function doorway(s, add) {
  if (s.stage === 'gathering') return;
  if (s.map === 'toilet' || (s.map === 'bus' && !s.player.busDeck)) {
    const stalls = s.map === 'bus' ? BUS_RESTROOM.stalls : toiletPlanForSeats(s.seats).stalls;
    for (const stall of stalls) {
      const id = stall.id, t = s.toiletDoors[id] || 0;
      const leaf = toiletDoorPose(stall, t);
      const handle = {
        x: leaf.x + Math.cos(leaf.angle) * TOILET_DOOR.handleX,
        y: 1.05 + (s.seats[id].supportHeight || 0),
        z: leaf.z - Math.sin(leaf.angle) * TOILET_DOOR.handleX,
      };
      if (distance(s.player, handle) <= toiletDoorReach(s.player, id)) {
        add(handle, {kind: 'toilet-door', id, open: t > .5}, .81);
      }
    }
  }
  if (s.map === 'dorm' && !s.player.seated) {
    for (const [key, t] of Object.entries(s.dormDoors)) {
      const id = Number(key), handle = dormDoorPose(id, t)?.handle;
      if (handle && distance(s.player, handle) <= 2.45) add(handle, {kind:'dorm-door', id, open:t > .5}, .80);
    }
  }
}

// Approximate the centre ray with the actual fixture coordinates. Reach,
// barriers, availability and ownership are still enforced by the rules.
export function worldTarget(round, s) {
  const p = s.player, teacher = s.role === 'teacher';
  const eye = actorEyePosition(p, s.map), cp = Math.cos(p.pitch);
  const dx = Math.sin(p.yaw) * cp, dy = -Math.sin(p.pitch), dz = Math.cos(p.yaw) * cp;
  let best = null, rank = -Infinity;
  function add(q, target, limit = .91, bonus = 0) {
    const x = q.x - eye.x, y = q.y - eye.y, z = q.z - eye.z;
    const length = Math.hypot(x, y, z);
    if (!length || length > 4.5) return;
    const dot = (x * dx + y * dy + z * dz) / length;
    const score = dot - .038 * length + bonus;
    if (dot >= limit && score > rank) {best = target; rank = score;}
  }
  if (teacher) {
    if (s.bindPost != null) return {kind: 'post', id: s.bindPost};
    if (s.releaseStudent != null) return {kind: 'release', id: s.releaseStudent};
    if (s.teacherAim?.grabReady) return {kind: 'student', ...s.teacherAim};
    for (const {id} of surveillanceMounts(s.map)) {
      if (reachesSurveillance(round, id)) return {kind:'surveillance', id,
        installed: s.surveillance.devices.some(d => d.id === id), ready: s.surveillance.available};
    }
    if (s.writeBoardAvailable) return {kind:'blackboard'};
  }
  if (s.rescueAim != null) return {kind: 'rescue', id: s.rescueAim};
  if (!p.seated) {
    for (const doorId of ['front', 'rear']) {
      const door = {kind: 'rear-door', doorId};
      if (s[doorId + 'DoorClosed'] && interactionIntent(s, door, 'E')) return door;
    }
  }
  if (reachesRadio(s.map, p, s.radioCorner)) add(radioAnchor(s.map, s.radioCorner), {kind:'radio'}, .83);
  doorway(s, add);
  if (!teacher) {
    for (const item of s.groundItems) {
      if ((round.network?withinPickupReach(p,s.map,item)&&!(p.seated&&item.action==='plunger'):canPick(round,round.player,item))) add(item, {kind:'ground-item', ...item}, .94, .12);
    }
    if (s.cleanup) {
      const check = (kind, id, open) => {
        const q = cleanupTarget(round, round.player, id, eye,segmentBox,withinPickupReach);
        if (q) add(q, {kind, id, open}, .87, kind === 'clean-stock' ? .12 : 0);
      };
      broomHooks.forEach((_, i) => check('clean-hook', 'hook-' + i));
      cleaningBins.forEach((_, i) => check('clean-bin', 'bin-' + i));
      for (const seat of s.seats) {
        if (distance(p, seat) > 3) continue;
        const d = s.cleanup.drawers[seat.id];
        if (d?.stock && d.open) check('clean-stock', 'clean-stock-' + seat.id);
        check('clean-drawer', 'clean-drawer-' + seat.id, !!d?.open);
      }
    }
    if (s.map === 'playground') {
      for (const m of PLAYGROUND_LAYOUT.vending) {
        if (canReachVending(p, m, 'button')) add(vendingPoint(m, 'button'), {kind:'vending', id:m.id, ready:true}, .77);
      }
      for (const [id, open] of s.coolerLids.entries()) {
        const center = coolerPoint(3 * id + 1);
        if (distance(p, center) > 2.5) continue;
        add(center, {kind:'cooler-lid', id}, .83);
        if (open) for (let k = id*3; k < id*3+3; k++) {
          if (s.coolerSlots[k]) add(coolerPoint(k), {kind:'cooler-item', id:k}, .91, .05);
        }
      }
      for (const b of PLAYGROUND_LAYOUT.bars) {
        if (distance(p,b) <= 1.55) add({...b, y:b.height}, {kind:'sports-bar', id:b.id}, .78);
      }
    }
    if (s.map === 'hotpot') {
      const pot = aimedPot(round, round.player);
      if (pot) {
        const cooked = pot.pieces.find(piece => piece.readyAt <= s.elapsed);
        if (cooked && s.drawer.drawnSlot == null) return {kind:'cooked-piece', id:pot.id, piece:cooked.id};
        if (pot.pieces.length || s.drawer.drawnSlot != null) return {kind:'hotpot', id:pot.id};
      }
    }
    for (const m of meals(s)) {
      if (mealInReach(p,m)) add(m, {kind:'meal', id:m.id, lap:m.lap}, .90, .07);
    }
    for (const seat of s.seats) {
      if (s.map === 'bus' && (p.busDeck || 0) !== seat.busDeck) continue;
      if (seat.surface === 'toilet' && s.drawer.drawnSlot != null && distance(p,seat) <= 1.5) {
        const clogged = !!s.toiletClogs[seat.id];
        add({...seat, y:(seat.supportHeight || 0)+.43}, {kind:'toilet-bowl', id:seat.id, clogged, blocked:clogged}, .81);
      }
      if (p.seated || !withinSeatReach(p,seat)) continue;
      const target = {kind:seat.surface === 'bed' ? 'bed' : 'chair', id:seat.id};
      if (!interactionIntent(s,target,'E') || !clearWallSegment(p,seatInteractionPoint(seat),round.layout)) continue;
      const y = seat.surface === 'bed' ? seat.supportHeight + .2 : floorHeight(seat.x, seat.z, s.map, seat.busDeck, round.layout) + .77;
      add({...seat,y}, target, .37);
    }
  }
  if (!p.seated) {
    for (const chair of OFFICE_CHAIRS) {
      const target = {kind:'office-chair', id:chair.id};
      if (interactionIntent(s,target,'E')) add({...chair,y:.8}, target, .42);
    }
    for (const desk of OFFICE_DESKS) {
      const target = {kind:'office-desk', id:desk.id};
      if (interactionIntent(s,target,'E')) add({x:desk.drawerX,y:.72,z:desk.drawerZ}, target, .79);
    }
  }
  return best;
}

// Numeric shortcuts and E share these slot indices. Positive yaw faces left.
export function seatTarget(s) {
  const p = s.player, d = s.drawer, seat = s.seats[p.seatId];
  if (!p.seated || p.lying || s.stage !== 'class' || d.drawnSlot != null) return null;
  const delta = angle(p.seatYaw - p.yaw);
  if (Math.abs(delta) > 1.65 && !p.onBed) return null;
  if (d.open) {
    const cards = s.exam && !s.exam.complete;
    const slots = cards ? s.exam.cards : d.slots;
    const n = slots.length;
    const eligible = i => cards ? slots[i] != null : slots[i]?.action;
    let slot = clamp(Math.floor(n / 2 + delta * 1.55), 0, n - 1);
    if (!eligible(slot)) slot = slots.findIndex((_,i) => eligible(i));
    if (slot < 0) return null;
    return cards ? {kind:'exam-card', id:slot} : {kind:'item', slot};
  }
  if (p.officeChair) return {kind:'office-desk', id:p.officeDeskId};
  if (s.exam) return {kind:'desk'};
  if (!seat?.hideBook && s.map !== 'computer' && p.pitch > .34 && p.pitch < .78) {
    if (delta > .20 && !seat?.hidePen) return {kind:'pen'};
    if (Math.abs(delta) < .40) return {kind:'book'};
  }
  return {kind:'desk'};
}

