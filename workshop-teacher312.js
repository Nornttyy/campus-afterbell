import {createWorkshopArms} from './workshop-arms312.js?v=campus-312&rev=312';
import {createWorkshopTeacherFace} from './workshop-teacher-face312.js?v=campus-312&rev=312';

// Gameplay keeps the original hands, hit boxes and item anchors. All three
// views (world, lobby and cut-in) decorate their own copy of the teacher.
const views=new WeakMap();
export function setWorkshopTeacher(actor,enabled){
 if(!actor)return false;
 let view=views.get(actor);
 if(!view){
  if(!enabled)return false;
  const face=createWorkshopTeacherFace(actor),arms=createWorkshopArms(actor);
  const update=actor.update,dispose=actor.dispose;
  view={face,arms,enabled:false};
  views.set(actor,view);
  actor.update=function(t,...args){
   update.call(this,t,...args);
   if(view.enabled){
    arms.update(t);
    face.update?.(t);
   }
  };
  actor.dispose=function(){
   arms.dispose();face.dispose();views.delete(actor);
   dispose?.call(this);
  };
 }
 if(view.enabled===enabled)return false;
 view.enabled=enabled;
 view.arms.setEnabled(enabled);
 view.face.setEnabled(enabled);
 actor.characterLighting=null;
 return true;
}
