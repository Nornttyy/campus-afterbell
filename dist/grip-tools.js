import * as T from './vendor/three.module.js';

// Locate the rear end of the chalk at the same finger pad in the editor,
// the cast wind-up and a board stroke. Only the wrist path changes.
export function seatChalkInHand(chalk,hand){
  chalk.position.copy(hand.indexTip());
  chalk.position.x-=.028;
  chalk.position.y+=.024;
  chalk.position.z+=.004;
}

export function teacherGripProps({box,cylinder,materials:M,rightPalm,leftPalm}){
  const chalk=cylinder(M.paper,[.035,.075,-.025],[.007,.073,.007],[0,0,.8],rightPalm);
  const torch=new T.Group();leftPalm.add(torch);
  cylinder(M.dark,[0,0,0],[.027,.13,.027],null,torch);
  cylinder(M.steel,[0,.077,0],[.038,.034,.038],null,torch);
  cylinder(M.paper,[0,.096,0],[.03,.005,.03],null,torch);
  const eraser=box(M.dark,[0,0,0],[.16,.055,.084],null,rightPalm);
  box(M.wood,[0,.58,0],[1,.27,1],null,eraser);
  eraser.visible=false;
  return {chalk,torch,eraser};
}
