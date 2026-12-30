// Pure inventory rules shared by solo and the authoritative room simulation.
export const ENERGY_ITEMS=Object.freeze(['energySmall','energyMedium','energyLarge']);
export const ENERGY_VALUES=Object.freeze({energySmall:15,energyMedium:30,energyLarge:50});
export const ENERGY_LABELS=Object.freeze({energySmall:'微量咒力',energyMedium:'中量咒力',energyLarge:'大量咒力'});
export const isEnergy=action=>Object.hasOwn(ENERGY_VALUES,action);
export function drawEnergy(round){
 const roll=round._drawerRoll();
 return roll<.60?'energySmall':roll<.90?'energyMedium':'energyLarge';
}

// Keep the first hotpot compartment for plates. Single-compartment desks
// alternate between regular provisions and orbs using the seeded stock RNG.
export function energyStock(round,id){
 if(round.workshop!=='curse')return null;
 const single=round.map==='cleanup'||round._deskItemCount()===1;
 // Bus cabins and passenger seats share the second compartment.
 const target=round.map==='bus'?1:Math.max(1,round._deskItemCount()-1);
 if(single?round._drawerRoll()>=.4:id!==target)return null;
 return {id,action:drawEnergy(round),readyAt:0,progress:0};
}

export function absorbEnergy(round,actor,slot){
 const gain=ENERGY_VALUES[slot.action];
 if(!gain||round.workshop!=='curse'||round.stage!=='class'||actor.id<0||
    actor._slots[actor._drawnSlot]!==slot||!actor.holding||slot.progress<1-1e-9||
    round._restrained(actor)||actor._energy>=100){
   slot.progress=actor.progress=0;
 }else{
   actor._energy=Math.min(100,(actor._energy||0)+gain);
   delete slot.heldBy;slot.progress=0;slot.action=null;
   slot.readyAt=round.elapsed+(round.map==='computer'?round.tuning.labRefill:round.tuning.deskRefill);
   actor.progress=0;actor._drawnSlot=null;actor.action=null;
   if(slot.temporary)actor._slots=[];
   round._finishHeldItem(actor);
 }
 actor._eating=actor.holding=false;
 actor._useElapsed=actor._nextUseSound=0;
 if(actor===round.player)round.holding=false;
}
