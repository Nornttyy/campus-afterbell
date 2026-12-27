import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from '../dist/vendor/three.module.js';
import {createPlaygroundRoom,createPlaygroundLayout} from '../dist/playground-room70.js';

test('each vending notice presents two upright, unmirrored sheets from both sides',()=>{
 for(const size of [{},{width:43,length:78}]){
  const layout=createPlaygroundLayout(size);
  const room=createPlaygroundRoom({layout,includeBackground:false,includeSky:false});
  try{
   room.group.updateMatrixWorld(true);
   const boards=layout.notices.filter(n=>n.id.startsWith('playground-vending-notice-'));
   assert.equal(boards.length,layout.vending.length);
   for(const board of boards)for(const side of [-1,1]){
    const outward=new Vector3(Math.sin(board.yaw)*side,0,Math.cos(board.yaw)*side);
    const right=new Vector3(outward.z,0,-outward.x);
    function read(x,y){
     const eye=new Vector3(board.x,board.centerY+y,board.z);
     eye.addScaledVector(right,x).addScaledVector(outward,.3);
     const ray=new Raycaster(eye,outward.clone().negate(),0,.3);
     const [hit]=ray.intersectObject(room.group,true);
     assert.ok(hit?.object.material.userData.printAspect,'printed face must be in front of the backing');
     return hit.uv;
    }
    for(const half of [-1,1]){
     const x=half*board.width*.25,uv=read(x,0);
     assert.ok(Math.abs(uv.x-(.5+half*.25))<.001);
     assert.ok(read(x+.2,0).x>uv.x);
     assert.ok(read(x,.2).y>uv.y);
    }
   }
  }finally{room.dispose();}
 }
});
