import {inElevator} from './elevator-session.js?v=campus-334&rev=456';
import {playableCampusMap} from './campus-destinations.js?v=campus-334&rev=456';

// A floor key previews the destination locally. Only the red door key sends
// a trip request, which still has to pass the round's departure checks.
export function createLiftSelection(){
 let choice=null;
 const clear=()=>{const hadChoice=!!choice;choice=null;return hadChoice;};
 function available(s){
  return s.stage==='gathering'&&s.status==='playing'&&!s.paused&&s.elevator?.disabled===false&&
   s.elevator.phase==='idle'&&!s.elevator.used&&inElevator(s.player,s.map)&&
   (!s.network||s.room?.selfId!=null&&s.room.selfId===s.room.hostId);
 }
 function selected(s){
  if(choice&&(!available(s)||s.map!==choice.from||s.seed!==choice.seed))clear();
  return choice?.map;
 }
 function view(s){
  const selectedMap=selected(s);
  return selectedMap?{...s,elevator:{...s.elevator,selectedMap}}:s;
 }
 function press(s,target,depart){
  if(!available(s)){clear();return false;}
  if(target?.kind==='lift'){
   const map=playableCampusMap(target.map);
   if(!map)return false;
   if(map===s.map)return clear();
   choice={map,from:s.map,seed:s.seed};
   return true;
  }
  const map=selected(s);
  if(target?.kind!=='lift-confirm'||!map||!s.elevator.canTravel)return false;
  clear();
  return depart(map);
 }
 return {view,press,clear};
}
