import * as T from './vendor/three.module.js';
import {wallRuns} from './wall-finish190.js?v=campus-296&rev=423';
import {setWallSurfaceUV} from './surface-materials.js?v=campus-270&rev=442';

// The outer sash beside the sports gate sits in a shorter, higher opening
// than the teaching floors. Use the same wall thickness and pier endpoints.
export function fitFieldLanding({group,box,mat,texture,assets,cream,skirting,veneer,
 bounds,hall,openings,top,windowStart,windowEnd,wallHeight,portalWidth}){
 const {minX,maxX,minZ,maxZ}=bounds;
 // The low school sill finishes at .978 m. Leave it unobstructed on
 // both sides of the corridor, including under the higher landing sash.
 const cap=.923,railHeight=.104;
 const build=(name,m,p,s)=>{
  const part=box(m,p,s,group);part.name=name;return part;
 };
 function surface(name){
  const file='landing-'+name+'377.webp';
  const canLoad=typeof document!=='undefined'&&typeof Image!=='undefined';
  const map=canLoad?new T.TextureLoader().load(new URL('./assets/materials/'+file,import.meta.url).href):new T.Texture();
  map.name=file;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
  assets.add(map);return map;
 }
 const plaster=surface('green'),stone=surface('terrazzo');
 const green=mat('#a8beb6',{map:plaster,roughness:.83,emissiveMap:plaster,emissive:'#719895'});
 // Deep, narrow shade at the timber edge with a second, wider penumbra
 // on the plaster. UVs run in metres around both returns at the lift.
 green.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float y=vMapUv.y*1.32;
   vec3 world=cameraPosition-vViewPosition*mat3(viewMatrix);
   float gap=max(0.,${(cap-railHeight*.5).toFixed(3)}-y);
   float endGap=min(abs(world.z-${maxZ.toFixed(3)}),abs(world.z - ${hall.minZ.toFixed(3)}));
   float grain=clamp((texture2D(map,vMapUv).g-.216)*4.2,-.26,.26);
   outgoingLight=(outgoingLight+vec3(.037,.018,.039))*(.98+grain)*(.26+.74*smoothstep(.0,.17,gap));
   outgoingLight*=(.69+.31*smoothstep(.095,.32,y))*(.54+.46*smoothstep(.0,.53,endGap));
   #include <opaque_fragment>`);
 };
 green.customProgramCacheKey=()=>'field-dado422';
 const rail=mat('#c0824e',{map:veneer||null,roughness:.57,emissive:'#783927'});
 const underside=mat('#442819',{roughness:.9});
 const foot=mat('#606d5a',{roughness:.64,emissive:'#20332c'});
 const highlight=mat('#abbd90',{metalness:.13,roughness:.54});
 // A single profile runs along the full corridor. Measure every face
 // in metres, including the short returns between jambs and corners.
 for(const [name,m,y,thick,reach] of [
  ['dado',green,cap*.5,cap,.056],['cap',rail,cap,railHeight,.106],
  ['lip',underside,cap-railHeight*.5-.010,.020,.088],
  ['foot',foot,.067,.134,.070],['rim',highlight,.140,.012,.074]
 ]){
  for(const {side,alongZ,x,z,w,d,sign} of wallRuns(hall,openings,reach)){
   const prefix=side==='north'?'return-':side==='south'?'office-':side==='west'&&z<minZ?'gate-':'';
   const panel=build('landing-'+prefix+name,m,[x,y,z],[w,thick,d]);
   if(!m.map)continue;
   const repeat=m===green?1.32:1;
   setWallSurfaceUV(panel,assets,repeat);
   // Continue the same U coordinate on both sides of each inside corner.
   const {uv,normal}=panel.geometry.attributes;
   const shift=((alongZ?x:z)+sign*reach*.5)/repeat;
   for(let i=0;i<uv.count;i++)if(Math.abs(normal.getY(i))<.5)uv.setX(i,uv.getX(i)+shift);
  }
 }
 // The high trim still belongs only to the lift bay.
 for(const side of [-1,1]){
  const x=side>0?maxX:minX;
  const span=(maxX-minX-portalWidth)/2-.246;
  for(const [name,m,y,thick,reach] of [
   ['cove',skirting,top-.147,.294,.122],['crown',foot,top-.269,.039,.143]
  ]){
   const start=side>0?windowStart-.05:minZ;
   build('landing-'+name,m,[x-side*(reach+.016)*.5,y,(start+maxZ)/2],[reach-.016,thick,maxZ-start]);
   build('landing-return-'+name,m,[x-side*(reach+span)*.5,y,maxZ-reach*.5],[span-reach,thick,reach]);
  }
 }
 // The jamb leaves the width of one narrow wall notice on the pier.
 const end=8.88,w=end-windowStart,z=(end+windowStart)/2;
 const sill=1.42,head=3.19,sillHeight=.052,sillBase=sill-.011-sillHeight,sashHeight=.059;
 for(const [lo,hi,base,y] of [[end,windowEnd,0,wallHeight],[windowStart,end,0,sillBase],[windowStart,end,head+sashHeight/2,wallHeight]]){
  build('landing-window-reveal',cream,[maxX+.1,(y+base)/2,(lo+hi)/2],[.2,y-base,hi-lo]);
 }
 const frame=mat('#49615c',{roughness:.45,metalness:.15,emissive:'#233332'});
 const trim=mat('#829792',{roughness:.41,metalness:.21,emissive:'#313f3c'});
 const rubber=mat('#2d433e',{roughness:.81});
 // Recess the panes inside two tracks. The transom catches skylight while
 // the lower glass borrows the reflected green of the wall opposite.
 function glass(stops){
  const tint=texture(128,192,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   for(const [i,color] of stops)g.addColorStop(i,color);
   c.fillStyle=g;c.fillRect(0,0,w,h);
   const shade=c.createLinearGradient(0,0,w,0);
   for(const [i,alpha] of [[0,.38],[.07,.06],[.45,0],[.91,.04],[1,.4]])shade.addColorStop(i,'rgba(19,42,41,'+alpha+')');
   c.fillStyle=shade;c.fillRect(0,0,w,h);
  });
  return mat('#535a58',{map:tint,emissiveMap:tint,emissive:'#e2e9e8',roughness:.29,metalness:.12});
 }
 const low=glass([[0,'#5b8483'],[.14,'#93b3ad'],[.76,'#79a49f'],[1,'#638985']]);
 const sky=glass([[0,'#628892'],[.20,'#91c4d2'],[.86,'#a6cbd1'],[1,'#779ea3']]);
 const bars=[sill,1.98,2.24,head],split=end-.275;
 for(const a of [windowStart,split,end]){
  const mullion=a===split;
  build('landing-window-jamb',frame,[maxX+.063,(head+sill)/2,a],[mullion?.088:.168,head-sill+.05,mullion?.035:.054]);
  build('landing-window-bead',trim,[maxX+(mullion?.013:-.026),(head+sill)/2,a+.008],[.017,head-sill+.042,mullion?.01:.024]);
  if(mullion)build('landing-sash-latch',trim,[maxX-.017,1.645,a-.01],[.064,.097,.032]);
 }
 for(const y of bars){
  build('landing-sash',frame,[maxX+.066,y,z],[.123,sashHeight,w]);
  build('landing-sash-seal',rubber,[maxX+.028,y-.031,z],[.036,.012,w]);
  build('landing-sash-bead',trim,[maxX,y+.013,z],[.014,.013,w]);
 }
 for(const [start,stop,offset] of [[windowStart,split,.032],[split,end,.083]]){
  for(let i=0;i<bars.length-1;i++){
   const cy=(bars[i]+bars[i+1])/2;
   const pane=build('landing-glass',i?sky:low,[maxX+offset,cy,(start+stop)/2],[.011,bars[i+1]-bars[i],stop-start]);
   pane.castShadow=false;
  }
 }
 // The wall stops beneath the sill, including along the outside face.
 // Only the projecting lip crosses the jambs.
 const sillY=sillBase+sillHeight/2;
 build('landing-sill-seat',frame,[maxX+.1,sillY,z],[.2,sillHeight,w]);
 build('landing-sill',frame,[maxX-.0505,sillY,z],[.101,sillHeight,w+.098]);
 build('landing-sill-edge',trim,[maxX-.102,sill-.015,z],[.015,.012,w+.101]);
 return stone;
}

// Keep the existing floor triangles, foot shadows and lighting. Blend from
// classroom slabs to poured aggregate in the corridor, before shading.
export function bindLandingFloor(floor,field,stone,bounds,opening={value:1}){
 const base=floor.onBeforeCompile,key=floor.customProgramCacheKey();
 const {minX,maxX,minZ,maxZ}=bounds;
 floor.onBeforeCompile=function(shader,renderer){
  base.call(this,shader,renderer);
  shader.uniforms.liftOpening378=opening;
  shader.uniforms.fieldLanding=field;shader.uniforms.landingStone={value:stone};
  shader.fragmentShader='uniform float liftOpening378;uniform bool fieldLanding;uniform sampler2D landingStone;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    vec2 foyer=vCampusPosition88.xz;
    float landingWeight=(nightClass?0.:1.)*smoothstep(${(minZ-2).toFixed(3)},${(minZ+.2).toFixed(3)},foyer.y)
       *step(${minX.toFixed(3)},foyer.x)*step(foyer.x,${maxX.toFixed(3)});
    if(campusDay88 && !fieldLanding && !nightClass && foyer.x>=${minX.toFixed(3)} && foyer.x<=${maxX.toFixed(3)})landingWeight=max(landingWeight,.82*smoothstep(-12.3,-10.9,foyer.y));
    if(diningCounters && foyer.x>=${minX.toFixed(3)} && foyer.x<=${maxX.toFixed(3)})landingWeight=max(landingWeight,smoothstep(-5.,2.,foyer.y));
    if(landingWeight>0.){
     vec2 p=foyer*.49;
     vec3 chips=texture2D(landingStone,p).rgb;
     vec3 fines=texture2D(landingStone,vec2(p.x-p.y,p.x+p.y)*.94).rgb;
     // The scan has both dark aggregate and sparse pale stone. Retain
     // their edge contrast after the floor is minified at eye height.
     vec3 mean=vec3(.493,.445,.343);
     vec3 grit=(chips-mean)*1.62+(fines-mean)*1.27;
     vec3 poured=mean+clamp(grit,vec3(-.34),vec3(.35));
     diffuseColor.rgb=mix(diffuseColor.rgb,poured,landingWeight*(fieldLanding?1.:.69));
    }
    #include <roughnessmap_fragment>`)
   .replace('#include <opaque_fragment>',`
    if(landingWeight>0.){
     float edge=min(foyer.x-${minX.toFixed(3)},${maxX.toFixed(3)}-foyer.x);
     float portal=${maxZ.toFixed(3)}-foyer.y;
     float contact=(.71+.29*smoothstep(.05,.65,edge))*(.71+.29*smoothstep(.0,.47,portal));
     vec3 bounce=fieldLanding?vec3(.688,.674,.605):vec3(.72,.73,.70);
     if(fieldLanding)bounce+=.118*(1.-smoothstep(.02,1.54,portal));
     if(diningCounters)bounce=vec3(.645,.67,.63);
     outgoingLight*=mix(vec3(1.),bounce*contact,landingWeight);
    }
    // The car stays lit at night. Let the door leaves cut off this small
    // pool of light at the threshold instead of lifting the entire floor.
    if(nightClass && foyer.y<=${(maxZ+.20).toFixed(3)}){
     float run=${(maxZ+.20).toFixed(3)}-foyer.y;
     float across=abs(foyer.x-${((minX+maxX)*.5).toFixed(3)});
     float spill=(1.-smoothstep(0.,7.9,run))*(1.-smoothstep(liftOpening378,1.65+.19*run,across));
     outgoingLight+=diffuseColor.rgb*vec3(.075,.126,.153)*spill*liftOpening378;
     if(foyer.x>=${minX.toFixed(3)} && foyer.x<=${maxX.toFixed(3)}){
      float sides=smoothstep(.0,.75,min(foyer.x-${minX.toFixed(3)},${maxX.toFixed(3)}-foyer.x));
      outgoingLight+=diffuseColor.rgb*vec3(.025,.028,.026)*sides*smoothstep(-12.,-6.,foyer.y);
     }
    }
    #include <opaque_fragment>`);
 };
 floor.customProgramCacheKey=()=>key+'-lift-landing377';
}
