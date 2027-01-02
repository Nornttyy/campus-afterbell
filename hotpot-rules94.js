import {actorEyeHeight,actorEyePosition} from './classroom-layout.js?v=campus-334&rev=458';
import {diningPlanForSeats,HOTPOT_TABLE_HEIGHT} from './hotpot-layout70.js?v=campus-298&rev=424';
export const HOTPOT_RECIPES=Object.freeze({beef:3,cabbage:3,meatball:2,lotus:3,luncheon:1,shiitake:3});
export const COOK_SECONDS=10;
const dishes=Object.keys(HOTPOT_RECIPES);
export function drawIngredient(draw){return dishes[Math.min(dishes.length-1,Math.floor(draw*dishes.length))];}
export function makeCookingRound(seats){
 return diningPlanForSeats(seats).tables.map(t=>({id:t.id,x:t.x,z:t.z,centreScale:t.centreScale,nextPiece:0,pieces:[]}));
}
function inReach(round,actor,pot){
 return pot&&Math.hypot(actor.x-pot.x,actor.z-pot.z)<POT_MOUTH.reach&&round._clearWallSegment(actor,pot);
}
// Taking food still requires aiming into the opening. K 00:14.89 shows
// the pour cue with the reticle on the near metal wall below the stock.
export const POT_MOUTH={height:1.15,radius:.73,reach:2.55};
export const STOCK_LEVEL=.214;
// The open rim is the interaction target. Splashes start at the liquid.
function splash(round,pot,studentId,x,z,poured){
 round._events.push({type:'hotpot-splash',studentId,potId:pot.id,x,y:HOTPOT_TABLE_HEIGHT+STOCK_LEVEL,z,poured});
}
// Outer profile of the spun bowl, measured from its rim. The selector
// and the host use the same tapered sections, including the smaller tables.
export const POUR_PROFILE=Object.freeze([
 [.545,-.275],[.56,-.267],[.565,-.258],[.613,-.253],[.661,-.233],[.698,-.204],[.727,-.165],
 [.746,-.125],[.758,-.066],[.761,-.024],[.765,-.008],[.766,0]
].map(Object.freeze));
function hitsBasin(actor,pot,run,slope){
 const x=actor.x-pot.x,z=actor.z-pot.z,scale=pot.centreScale??1;
 const sx=Math.sin(actor.yaw||0),sz=Math.cos(actor.yaw||0);
 const along=-(x*sx+z*sz),across=x*sz-z*sx;
 if(along<=0||Math.abs(across)>POUR_PROFILE.at(-1)[0]*scale)return false;
 // The signed squared distance from the ray to each truncated cone is
 // quadratic. Its minimum is an endpoint or the interior vertex.
 for(let i=1;i<POUR_PROFILE.length;i++){
  const [r0,h0]=POUR_PROFILE[i-1],[r1,h1]=POUR_PROFILE[i];
  const d=run-h0/slope-along,v=(h0-h1)/slope,r=r0*scale,w=(r1-r0)*scale;
  const q=v*v-w*w,b=d*v-r*w;
  const t=q>0?Math.max(0,Math.min(1,-b/q)):(q+2*b<0?1:0);
  if(Math.hypot(d+t*v,across)<=r+t*w+.001)return true;
 }
 return false;
}
export function pointingAtPot(actor,pot,pouring=false){
 if(!pot||Math.hypot(actor.x-pot.x,actor.z-pot.z)>=POT_MOUTH.reach)return false;
 const slope=Math.tan(actor.pitch||0);
 if(slope<=0)return false;
 const eye=actorEyeHeight(actor,'hotpot')+(actor.jumpHeight||0);
 const run=(eye-POT_MOUTH.height)/slope;
 if(run<0)return false;
 if(pouring)return hitsBasin(actor,pot,run,slope);
 const x=actor.x+Math.sin(actor.yaw||0)*run,z=actor.z+Math.cos(actor.yaw||0)*run;
 return Math.hypot(x-pot.x,z-pot.z)<=POT_MOUTH.radius*(pot.centreScale??1)+.001;
}
export function aimedPot(round,actor){
 if(round.map!=='hotpot'||round._restrained(actor))return null;
 for(const pot of round.hotpots){
  if(!inReach(round,actor,pot))continue;
  if(actor.isPlayer||actor.networkHuman||actor===round.player){
   const pouring=actor._slots?.[actor._drawnSlot]?.action==='hotpotPlate';
   if(pointingAtPot(actor,pot,pouring))return pot;
  }else{
   const dx=pot.x-actor.x,dz=pot.z-actor.z,sin=Math.sin(actor.yaw||0),cos=Math.cos(actor.yaw||0);
   if(dx*sin+dz*cos>0&&Math.abs(dx*cos-dz*sin)<=.79)return pot;
  }
 }
 return null;
}
export function pourPlate(round,actor,slot,pot){
 const count=HOTPOT_RECIPES[slot.dish];
 if(!pot||!count||pot.pieces.length+count>48)return false;
 for(let i=0;i<count;i++)pot.pieces.push({id:pot.nextPiece++,dish:slot.dish,readyAt:round.elapsed+COOK_SECONDS});
 if(actor){
  // A plate tips towards the near side. Airborne food instead uses its
  // actual crossing point and emits a single impact in catchIngredient.
  const x=actor.x-pot.x,z=actor.z-pot.z;
  const fraction=.38*POT_MOUTH.radius*(pot.centreScale??1)/Math.max(.01,Math.hypot(x,z));
  splash(round,pot,actor.id,pot.x+x*fraction,pot.z+z*fraction,true);
 }
 return true;
}
// The reticle supplies a launch direction, never a client-selected destination.
// Prefer the bowl closest to that ray in angle: two tables can line up.
export function ingredientAim(round,actor){
 const eye=actorEyePosition(actor,round.map),sx=Math.sin(actor.yaw),sz=Math.cos(actor.yaw);
 let selected=null,best=Infinity;
 for(const pot of round.hotpots){
  const x=pot.x-eye.x,z=pot.z-eye.z,along=x*sx+z*sz,cross=x*sz-z*sx;
  if(along<.35||along>10||Math.abs(cross)>POT_MOUTH.radius*pot.centreScale)continue;
  const vertical=eye.y-POT_MOUTH.height-along*Math.tan(actor.pitch||0);
  if(Math.abs(vertical)>.20+along*.015)continue;
  const error=(cross*cross+vertical*vertical)/(along*along);
  if(error<best&&round._clearWallSegment(actor,pot)){selected=pot;best=error;}
 }
 return selected;
}
// Only a real descending crossing of the open rim counts. A loose cooked
// piece keeps its doneness and cannot create a second raw plate of food.
export function catchIngredient(round,item,x,z){
 const cooked=item.action==='hotpotBite';
 const pot=round.hotpots.find(p=>Math.hypot(p.x-x,p.z-z)<POT_MOUTH.radius*p.centreScale);
 if(!pot)return false;
 if(cooked){
  if(pot.pieces.length>=48)return false;
  pot.pieces.push({id:pot.nextPiece++,dish:item.dish,readyAt:round.elapsed});
 }else if(!pourPlate(round,null,item,pot))return false;
 splash(round,pot,item.ownerId,x,z,false);
 return true;
}

export function takeCookedPiece(round,id,pieceId,p=round.player){
 const pot=round.hotpots?.[id];
 if(!round._classInputAllowed()||p.id<0||round._restrained(p)||p._drawnSlot!==null||!pot||aimedPot(round,p)!==pot)return false;
 const index=pot.pieces.findIndex(v=>v.id===pieceId&&v.readyAt<=round.elapsed+1e-8);
 if(index<0)return false;
 const [piece]=pot.pieces.splice(index,1);
 p._slots=[{id:0,action:'hotpotBite',dish:piece.dish,temporary:true,progress:0,heldBy:p.id}];
 p._selectedSlot=p._drawnSlot=0;p._heldSource={pot:id,pieceId:piece.id,dish:piece.dish};
 p.action='hotpotBite';p._drawerOpen=false;p.holding=false;p.progress=0;
 if(p===round.player){round.selected=p.action;round.holding=false;}
 return true;
}
export function canReplacePiece(round,actor){
 const source=actor._heldSource,pot=round.hotpots?.[source?.pot];
 return inReach(round,actor,pot)&&pot.pieces.length<48&&!pot.pieces.some(piece=>piece.id===source.pieceId);
}
