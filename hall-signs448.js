import * as T from './vendor/three.module.js';

export function hallPrintTexture(sheet='hall'){
 const file=sheet+(['campus','decals','school','outing','plates'].includes(sheet)?'449':'448')+'.webp';
 const map=typeof Image==='undefined'||typeof document==='undefined'?new T.Texture():
  new T.TextureLoader().load(new URL('./assets/posters/'+file,import.meta.url).href);
 map.name=file;
 map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;
 return map;
}

// Load on first visit only. A second floor or new seating plan can share
// the existing texture without keeping a session alive after exit.
export function createHallPrints(){
 let hall,dining,campus,decals,school,outing,plates;
 return {
  get hall(){return hall??=hallPrintTexture();},
  get dining(){return dining??=hallPrintTexture('dining');},
  get campus(){return campus??=hallPrintTexture('campus');},
  get decals(){return decals??=hallPrintTexture('decals');},
  get school(){return school??=hallPrintTexture('school');},
  get plates(){return plates??=hallPrintTexture('plates');},
  get outing(){return outing??=hallPrintTexture('outing');},
  dispose(){
   for(const map of [hall,dining,campus,decals,school,outing,plates])map?.dispose();
   hall=dining=campus=decals=school=outing=plates=null;
  }
 };
}

// UV bounds in pixels, top to bottom. Keep a few texels of bleed outside
// each row for linear filtering. One material can display multiple signs.
const rows={
 trip:[1536,1024,11,11,592,1010],route:[1536,1024,609,12,1527,374],
 greens:[1536,1024,609,389,1054,999],beef:[1536,1024,1068,389,1526,999],
 banner:[1536,1024,10,10,1526,178],exam:[1536,1024,11,199,806,543],
 rules:[1536,1024,824,195,1167,547],duty:[1536,1024,1180,196,1528,546],
 inspection:[1536,1024,10,565,807,1014],broth:[1536,1024,908,561,1449,1014],
 ratings:[1254,1254,5,507,1249,965],quiet:[1254,1254,5,977,1249,1249],
 menu:[1173,1341,5,3,1168,757],canteen:[1173,1341,5,770,1168,1337],
 // Opaque signs share campus449. Leave a margin inside each printed edge.
 sports:[1536,1024,18,18,1028,677],wash:[1536,1024,1052,19,1518,996],
 women:[1536,1024,20,704,224,994],men:[1536,1024,249,704,454,994],
 // The two faces on each blue bracket use identical readable lettering.
 classroom:[1254,1254,7,59,621,383],night:[1254,1254,634,59,1248,383],
 tiered:[1254,1254,7,458,621,782],computer:[1254,1254,634,458,1248,782],
 toilet:[1254,1254,7,857,621,1181],cleanup:[1254,1254,634,857,1248,1181],
 // The second sheet holds only ink. Its transparent pixels show the
 // underlying paint, or the yellow moulding on the two warning signs.
 technology:[1536,1024,22,88,751,435],cleaning:[1536,1024,772,58,1490,456],
 tower:[1536,1024,57,584,587,975],usb:[1536,1024,597,704,748,962],
 wet:[1536,1024,919,504,1377,1008]
};
export function hallPrintUV(geometry,print){
 const [width,height,left,top,right,bottom]=rows[print],uv=geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)
  uv.setXY(i,(left+(right-left)*uv.getX(i))/width,1-(bottom-(bottom-top)*uv.getY(i))/height);
 return geometry;
}
