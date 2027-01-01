import * as T from './vendor/three.module.js';

export function hallPrintTexture(sheet='hall'){
 const map=typeof Image==='undefined'||typeof document==='undefined'?new T.Texture():
  new T.TextureLoader().load(new URL('./assets/posters/'+sheet+'448.webp',import.meta.url).href);
 map.name=sheet+'448.webp';
 map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;
 return map;
}

// Load on first visit only. A second floor or new seating plan can share
// the existing texture without keeping a session alive after exit.
export function createHallPrints(){
 let hall,dining;
 return {
  get hall(){return hall??=hallPrintTexture();},
  get dining(){return dining??=hallPrintTexture('dining');},
  dispose(){hall?.dispose();dining?.dispose();hall=dining=null;}
 };
}

// UV bounds in pixels, top to bottom. Keep a few texels of bleed outside
// each row for linear filtering. One material can display multiple signs.
const rows={
 sports:[1254,1254,4,498],ratings:[1254,1254,507,965],quiet:[1254,1254,977,1249],
 menu:[1173,1341,3,757],canteen:[1173,1341,770,1337]
};
export function hallPrintUV(geometry,print){
 const [width,height,top,bottom]=rows[print],uv=geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)
  uv.setXY(i,(5+(width-10)*uv.getX(i))/width,1-(bottom-(bottom-top)*uv.getY(i))/height);
 return geometry;
}
