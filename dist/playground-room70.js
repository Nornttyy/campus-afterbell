import {MAX_ROOM_PLAYERS} from './room-size464.js?v=campus-464&rev=464';
import {hallPrintTexture,hallPrintUV} from './hall-signs448.js?v=campus-448&rev=450';
import {printedPacket,supplyPacketGeometry} from './snack-pack111.js?v=campus-113&rev=456';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {POST_RADIUS,postGeometry,postTexture} from './post-timber328.js?v=campus-328&rev=328';
import {fieldBlocks,fieldVerge,createCampusSkyline,createPanoramaBinding,anchorPanorama} from './campus-skyline284.js?v=campus-284&rev=430';
import {fitPrint} from './print-fit191.js?v=campus-117&rev=191';
import {OFFICE,CORRIDOR} from './classroom-layout.js?v=campus-334&rev=464';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {createDeskItem} from './game-actors.js?v=campus-334&rev=464';
import {FIELD_HALL_NOTICE,VEND_WELL,PLAYGROUND_LAYOUT,createPlaygroundLayout,playgroundFloorHeight,vendingPoint,VENDING_FALL_SECONDS} from './playground-layout70.js?v=campus-299&rev=464';
export {PLAYGROUND_LAYOUT,createPlaygroundLayout,playgroundFloorHeight} from './playground-layout70.js?v=campus-299&rev=464';

// The reference has an OPEN sports ground, not desks standing on a green floor.
// The track, platform and vending machines share their placement with the rules.
const bendSegments=48;
// The sprint lanes continue past the tangent of the bend. Keep their
// stripes continuous, cutting only the crossing paint out of the bend.
// Everything stays on one surface and uses the same UVs in metres.
function sprintJunction(track,positions,uv,index){
 const {cx,outerRadius,laneWidth,lineWidth,laneCount,cz,straightHalf}=track;
 const spans=Array.from({length:laneCount+1},(_,j)=>{
  const x=cx-outerRadius+laneWidth*j;
  return [x+lineWidth/2,j===laneCount?Infinity:x+laneWidth-lineWidth/2];
 });
 const halfPlane=(points,x,sign)=>{
  const poly=[];
  for(let i=0;i<points.length;i++){
   const [a,z]=points[i],[b,q]=points[(i+1)%points.length];
   if(sign*(a-x)>=0)poly.push(points[i]);
   if((a<x&&b>x)||(a>x&&b<x))poly.push([x,z+(q-z)*(x-a)/(b-a)]);
  }
  return poly;
 };
 const result=[];
 for(let i=0;i<index.length;i+=3){
  const triangle=index.slice(i,i+3);
  if(triangle.every(k=>positions[3*k+2]>=cz-straightHalf-1e-8 || positions[3*k]>=spans[laneCount][0])){
   result.push(...triangle);continue;
  }
  const points=triangle.map(k=>[positions[3*k],positions[3*k+2]]);
  for(const [left,right] of spans){
   const clipped=halfPlane(halfPlane(points,left,1),right,-1);
   if(clipped.length<3)continue;
   const k=positions.length/3;
   for(const [x,z] of clipped){positions.push(x,0,z);uv.push(x/.85,z/.85);}
   for(let j=1;j<clipped.length-1;j++)result.push(k,k+j,k+j+1);
  }
 }
 return result;
}
export function playgroundTrackRing(track,outerRadius,innerRadius,paint=false){
 const positions=[],uv=[],index=[],samples=[];
 for(let half=0;half<2;half++)for(let i=0;i<=bendSegments;i++){const a=half*Math.PI+i/bendSegments*Math.PI;samples.push({a,z:half===0?track.straightHalf:-track.straightHalf});}
 for(const {a,z}of samples)for(const r of[outerRadius,innerRadius]){const x=track.cx+Math.cos(a)*r,zz=track.cz+z+Math.sin(a)*r;positions.push(x,0,zz);uv.push(x/.85,zz/.85);}
 for(let i=0;i<samples.length;i++){const a=i*2,b=((i+1)%samples.length)*2;index.push(a,a+1,b,b,a+1,b+1);}
 const triangles=paint?sprintJunction(track,positions,uv,index):index;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(triangles);g.computeVertexNormals();return g;
}
// Only fill the gap outside the curve. Match each chord of the outer track
// exactly, including the clipped final chord, and share its metre-based UVs.
function sprintApron(t){
 const left=t.cx-t.outerRadius,start=t.cz-t.straightHalf;
 const position=[left,0,start],uv=[left/.85,start/.85],index=[];
 const right=t.cx-t.innerRadius;
 function row(edge,depth){
  const n=position.length/3,z=start-depth;
  position.push(left,0,z,edge,0,z);
  uv.push(left/.85,z/.85,edge/.85,z/.85);
  if(n>1)index.push(n-2,n-1,n);
  index.push(n-1,n+1,n);
 }
 let lastX=left,lastRun=0;
 for(let i=1;i<=bendSegments/2;i++){
  const a=i*Math.PI/bendSegments;
  const x=t.cx-t.outerRadius*Math.cos(a),run=t.outerRadius*Math.sin(a);
  // Stop following the bend exactly where it leaves lane one. The rest
  // of the straight is a four-lane strip all the way to the end wall.
  if(x>=right){
   const split=lastRun+(run-lastRun)*(right-lastX)/(x-lastX);
   row(right,split);
   row(right,t.runout);
   break;
  }
  row(x,run);
  lastRun=run;lastX=x;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}
function playgroundField(track,radius){
 const position=[track.cx,0,track.cz],uv=[track.cx/1.6,track.cz/1.6],index=[];
 for(let half=0;half<2;half++)for(let i=0;i<=bendSegments;i++){
  const a=half*Math.PI+i/bendSegments*Math.PI,x=track.cx+Math.cos(a)*radius,z=track.cz+(half===0?track.straightHalf:-track.straightHalf)+Math.sin(a)*radius;
  position.push(x,0,z);uv.push(x/1.6,z/1.6);
 }
 const count=position.length/3-1;for(let i=0;i<count;i++)index.push(0,1+(i+1)%count,1+i);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}

function surfaceTexture(type){
 if(typeof document!=='undefined'&&['track','grass'].includes(type)){
  const filename=type==='track'?'playground-rubber73.png':'playground-grass73.png';
  const map=new T.TextureLoader().load(new URL('./assets/materials/'+filename,import.meta.url).href);
  if(map){map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=8;return map;}
 }
 const size=256,data=new Uint8Array(size*size*4);let seed=92713;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
 const base=type==='track'?[173,69,48]:type==='grass'?[119,147,47]:[187,185,167];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const fine=(random()-.5)*(type==='track'?24:type==='grass'?17:12);
  const broad=type==='grass'?Math.sin(x*.038+y*.012)*4+Math.cos(x*.11-y*.035)*2:0;
  const i=(y*size+x)*4;for(let c=0;c<3;c++)data[i+c]=Math.max(0,Math.min(255,base[c]+fine+broad));data[i+3]=255;
 }
 const map=new T.DataTexture(data,size,size,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map;
}
// Tiny WebP mip levels of the existing sports prints. Kept with the field
// so a slow first visit needs no extra requests before the artwork is visible.
const printMip={
 campus:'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',
 sun:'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',
 exercise:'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',
 sports:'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',
 advance:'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',
 station:'UklGRsQGAABXRUJQVlA4ILgGAACwHQCdASqQADAAPtFWpUyoJKOiLj1ZmQAaCWwAw6mN/sHO/bm7X5rNsfwW5zUZ5dT7P+I/1Xsg8wDnReYf9ev2M96n0SegB0nnoNeW/7MX+TsCX8Z4O+L8DufpjNZKTlNbp9j7+LUpVpDUfKNp2t9zRF9m2zhaYAB1Fzxf99kV5Cf2zYxvZlR5c1GO87/zIcoE18brQiXBrhmS6eMLXAD0TBJF4r2kwdo4LThpCumv7vSpq3jMDq/F1y6gU3UEop3YDXQ/VGQUZqVHgVmuUQitqegC5TOMhKgm/TF7+zxjil2yJX7Odl/A4j9B1U7CVrsnwOf1MAAA/uKp401FjbXE+lpBjFh6/h4O83JhHc/JbnuPHOjQH8TdN/UB/Vvps2t8YKPvTWH1I7/Ujv8pEAvzZId+zdbOXEvXTCOTAfnJkBlvTC0wQVLDxX//unpB9wavZyHPXEuoJy2WZQtGxcbCEaQtIW/xjq+NRj5WOZ/7v8dYtO5vH+Hz6BYhlLVtVneBKGMuKntE1H6H0WtGwlZQlTOOTJM8aJ1Z1zhfy/alf2JxUeA3obvg5ecf1HmLpAoYha4Z/U//3yiySItbO/ElNeOySDKf8ZTHeVAXy+KOeZw95bZ0citz6Rc/XzWdpmyDIOl+635vlwt4VI4kUjpYf1+MQzyPv3pIDObx65EFaEZD7UZMrfIID9wUe8AeNkRojO3dnzponPkDDKQCxu2BMX0JMDJk7RBxSMbIvpfKy/wxW/q7j7UKn080TadNPD8zJToKR+EM06CBrD+w+5mkbLYtTTWGm+Y7VjFXBUewnV3Cnviyc5v35CrZ6TxtU7Q81e5vkVc3sdpyCdgST9D8OQ1OU84cjHZXt/QfPb/xTBpMMqnqg2FleE616yAQsEFWvrq/v2DFBlC6CBPA+rH0kTLKnWsjTrNqOPm/2L+GNJGtXvNjcmNe1eAbzi1uvAi9i8PU8GtfidhfQlzZbwqVk2g7VKiD91fJKNW1IIqVsXQRMuJ4QuXWzVhMC92i8uPRw0/grmJqaxFOE5V17uD88uc+ctRozH8d/d5L/8KlSJ9q5eOMBqV443G911/IgL9252JAz+gEeAF3CV5GohDhyhbrOKO888u59+b7Wx34pkXm2o9aTPB6WKfxNEATlDQ53e4AyHpgJN4SW3A5YzvVtrQ+6skL1CnYxDucJgA4B7FAIJmA7JBFe8n5sL3s2f6FGlt+IU2Ik0rCBlbBYof4ovojS8rWMly6BOivkh9isfSQrnwvOovsPt8gb1Y3YnBOznWvz1wg+YNyjmD9qPO2IKIDDFAkQXSDXMmNQGtiZNY5OJwaC1mrqCah55SmgSGc02mvuoV8KWQzs09olEkTP6NdQ/jDZE6i9rUaW66IYn/BVd+7gh4d2wE1qIy95oBR0nc6NW9tR5IJMV5sNUETkwdPpQxpsD4bJdPQMlYSjmcRKEJo1Hu5FjhcnD8srpOLBAEhxPHnZnpQ84xXktYoIWDGTBq1B4g78/ElbWcoRjs1PTDfEJ7WPeTwMFcAD2tlyGCRgPihPonufKCAwF1upAmuYBRFfi3c2ZRgd6lPQICB/q9/LvqN3U0xSpnu1QAaBtbsvKr3WFP5na7EOdu6vVqgbhXQ7rKBdTSmFH8Hlpsmi9XA+Q1+H/GP5zDiYi9JTyeXYCAIaGvsRtltEEwXGBiSp+oB6dYuc1Q+Gil57ORNf++spkCovsLY72lAnnTyDqfoe8agIXAblo1aAuU6k6hVU/d1+dePrzBjW+Cy/39UO6KUTzooCkp/D/0z8uQKvf7zSKB7gqmEf++hx60rG/jzXSUYhOFjRvIz0zx8mC2AxuG2QwfeETil+7VUYEgqEGO8lZyVZCPrZSiHzT9dBQpZW7p4rwnCk/BamGSZJzacxoRLBm4JvQVPC8dYzc4gIrg1y+WVSD1aN72UP90zKlvUJRT/RuTPF9DGl9q9PqLF4bQMQgsnfyAO1oZ4iQmjPawMGcNCJmR2XJuKFX/w8oCgNwG8x3B1dR5pFmM5B+DhN4oIES1XlK0IVhl/4o4gQ9007p9ZlHJQPobl2UBaaQ+VzkVSVjHNbfrSRUgPBEGK6BIaxiOkjRtRR04Jeacqo5Z7Mr2AYa4T7wts9vvk5LMuwRlKK5+Vgf/t2BodifMETdTFcDerIlbs5TJyU0wXMlWswZhkb1TLwlOMeBtQ+tcE1yAIal4saEmkoZopFlfD6tIu+CSQQZz2Idu9UMNs6qDDfTgDuordOuDwtun09Vw2uZwSyJ0lFxTbYPVVpmWSNFMGAAAA',
 rules:'UklGRqIKAABXRUJQVlA4IJYKAAAwJQCdASqQADAAPr1Im0unJCIhtUuI4BeJbB9AzQHLQZjB+aw9wS4nlQ+331DjF9z/T+sPbK/1f0D/sx+u3vEeif0AP6r1EXoJ+W17MP9487zQxpEPBbEjzj+647zetqI9sfmnz9/XDxZ+PmoE7X8Lfo/QC7p98vqEShOSf9b/zHsC/n31ZP8D/3+X36x/9fuJdM7ygG/WsF8w4uKHuGMLhy+wgIuf4gH6FTr6wkq2wUCRXe6DhBtNBVUdTPU+C1SvQyJZiQamncK97/61Y7Hy+9TuqUorGAdUkXg4pJaJZfwD2pBQ78b4WW1nlI6WOLafMtU5X0Gp/GBKyAKEZ8IbAdAHLpmV0S29uko6i/5SQj7djwDK28FfOioaiwa8SXShsG+9qc/WNiTAvyxY3IGCbKIA/rjeZv3XsOR5/FiuhMN2de6JbFTD3o02ucnrHENZlvQA4/fxpSSvXFXRwTEvT+SVLUH9/pmrK6fiqmVKlW58nuE7FhQGVitu40h71q9eyjpe/E8V6QWW+r9Eq1/HLrrE3IOBzRND+psD8gGoZW3wNlB+ROHA1c88HQ3jHaJrmb6ermd1tJeyQBZAlRe2Sra3KOujZgAPEUvJXfUVY1Vuyglxbs7jqYyL+6BpPmCGD26TTRAKDVwQxLc7Z6lofJY/Y8H7SFrMttmqrSXTMJStzbBO/odwYaWxjHd8S7l/YyIshSviHIhzO9dNlmRWHN/nXjyo9mHPCFWYKgGWFUq/BiJPo0/e3pjCl9+l3SxbfPW03nMXmGKRIWDocYLu0GifiGnq6sNFutpORU0Qq0OrlGSlkjkye78eA8fJusKwu0CdZQQ19N7LY/WO/Zee5m4EkqQxlpP7f/DRyAfW/t+DWty1zRE38fTVBkvl5CMvvWGd8CzCDORPkD5ehKs+mNLmfX4zx01pf/p9aEsk259QO8RCS1OsDxXT9eancjxHKBglAp09HOuW9wL6e/GnSUDvGqKVyUKdwnC3HEsvjNSUb2QM70m8q6RAt5bl7c6tupctescihzSzef7aBSvu4UhphA+JT6hZgM0o9zPUJCgCnh7/Xmv1DAoR7PNMz33nQGVyQaoUxnX9PsdpjXPUfD2vS8b5VyqBGUFjrCixew7d8KZ8aEZS3lI9hdvSkneou8xKGvgAT2UXgjfRNGdVjbNiWI4e1R9xrjOKMf/AFyaP+U4JFMV+0X3koVobbdygR5uC9R2c6fqgixze/pNJO0KmtS6FvV5gZW0yGbZyLdRIs0pqLtc4gJnF+VKEfbMnlidjwrh/WSj7ZCv5WtbGHKIOE8aX7KoC1z33hkDFhrDn6v1RgdhZNOxH9mSK/Wn3A8Jtiy7NuQI2V4xkRUnocDo5nWhmWrA0XN4YvCBQkOxhZYiWZ9tYjdmtm2N9amstPVVlRPx907QCZd0mc//PLpQETYWxm7jNH9IXc0WNRUGXcXx92xj3hWb29gHCYaAWU5d/+2ohTQIck2uW8VBpJ936h2ZHXNUA5UTTOK+zEa25P8EFaUg3BcgrhhYymwrkvDl4/SkyASqU7iFVJXSHtN1LKHQGtuhtgOOJFAyInAPFPFqS3RYnSrujCWbAL8GkZVu1ntM7V0gQgVdyPUE+9wS+IMsDkPBIeSkcCKfOpOaeaocMGg9wpi5COWAezqnynnm0Aaooe6ufzjANIdwBySjEffYSiwQVIWnWUYeLKY8XPTdARIhE5OCoLRRqBWK7UZeUuO3zFB7X1K8gR/2sfzGa599mLMcdECwZoLGuGqREh9D+rsTTQ0nyJ1OUjQktM1ygK5pLXfEICfy13yLylEIsGA5OZhr+Rrg9VuowrY2K7pDFwezzpaTKQXNOEO6vhwG/GAyv2YOXovZQr1cAnNJ+GdOC/utur6I8Arf1pWUIZvMR/xe9fjCaeNZR6omcrInZs6YEcwaRfKoTxppxrWeqHem8FKvUlAeRN+SvnfUD1LJpY8tyHK4Nki/5+6Ddwh5iTeEItyUSU+VY8UVIsXs2rWrD6D/uQ66yvRufQid8myI5KRbHhxpp7e4GbdBGFCFHPiKtrAAn1HTWPixPSnN+k5HZSSzJzYX8LRGSlCnwmvmxxqyeM29APG5x7HRcDbkgSj5sEEOx8v/HBFJLbzN/dr7odywBYb8ocZyKupQgn9Ho+fjsVZUsFdn2bnojDmv/LlAXCVn1VHWh2kiXawvmj28uuHmgy/WmcHhdjjHkyoxFj9PFeQfCzoS1H76MhZEUQjYEA3+wcKjC/JPOTUobReURc+iPxUuuwdDdUXyp2YRvlZIvHRlM/Ca+bOzCBvNqAw4fEIp9oU0hsDOqC1ykIR5mQJ9u2blsPfrPhfJQiSQ0v0QqLyL27eAfinajuqneuSvhXuVoE1FI1RH9nH866ysVJfxSnTYX8hsUxoK31X5XwiVoTlDXZiFCGWzaAZTA4zVcgF2ivGWfG8RL1YRQ1MUvhz3zOnabgWeliBop8KKLkVqYNibQgXq+ItiV4IKsk8m9ssHAP1L74VKYpAP4lBYleKsKg6vNSGqr6gTPJ7J13gWtiuWFl2QAq80YR5UfE+VVcpiAAQ1PPtbZ27q6dlnBgrfifqg8tkhnESSSqb9wx+mkz8MuasaQGgusASp+ttpAk6XtsZEOj6qYGj5Xh8wmVbzz0Cvyu4LDLIq1zd8rjcF8ukomdiPswHuart7alIUWlretmQlGUl8J10n/19lORpSTm3m3hlKwxyqI/wbEfJ69juI2p69NQBQXDjozjEqn4Ke4v0F8eZ/+o0/9S7h2//1M0fsRf2eU1LA+WbcOLXvyO9v+ltMffvf8lp/P/pcSY6xln+dyWb5cI/k7QlqgQ5RIv2Okwp0uKP6YcBF9R2iv75oCe0X8vVIs/PKI+wH/OMsIhSCIGNxuM/vB6+d7310C8dycs+ztv94EU46dhSJOgZ2RH0dhpOwQHj9lHQn2mlrImpQVZK+Ap/rz6+elgLQi0h2EKfAosLAIwGn87rsprD1uVvpvA/oRp6Szy/RYAOr+QCECdYHEdOqqEpwtvaihhDiL91KxH6fFX8OaPsL2hB1v0qTdnmBoPSp49lG2uPln2fHSroD6npOSfwp97IIxbr8VQ3HgVqV2ztun8YuIIzvnLTO7+oxBAJApu6+V8qkE6EsPBKoWbBCMfOfBQhWqRNxHdt1NdNobIDoJbVl+qlaoqy2snRYbhnmKDVeLcBOUPSDNhOKhuEuPd+igACOb9KdOrFOn/EGdG89mavsJeA2E1m+eOUY2ATOcczWkon347VptRYsq9TOGh1/NJ5EVZ23qGThG/zRo7gCEyYQtDVZrxHgoxqkqFltZboDzSjaF0Uyz//Tynr6W9i61pgBXS5GtM3irVclfoxHPAFYe2XJ8YqZ+HQOVApUa/1ZN+aBvDC6nno4lCSAWcbSfmw5tQuNb5EfkKzrFNH5nmCrwtT6YckdRqb66QGwjLe/KQTCV66WqA3IMg+kE6xg3MCFrbpgZqESzXrkgSbjB/GTIbBJdxd1Uu33/3N4IOOa7a1bVpyated4jWto0qGMVGRmxBEL9lBmGeEJ+faE0rAr0HancBfxPjzx0iEoyXRRwDlrIVU+sPq9bf84oigAA'
};
function paintedTexture(kind){
 if(typeof document==='undefined')return null;
 const printFile={station:'./assets/posters/station190.webp',icecart426:'./assets/posters/cart-label426.webp',foam426:'./assets/materials/cooler-foam426.webp',wrappers426:'./assets/packets111/field-pouches426.webp',advance:'./assets/posters/advance190.webp',sun:'./assets/posters/sun190.webp',exercise:'./assets/posters/exercise190.webp',campus:'./assets/posters/campus190.webp',rules:'./assets/posters/rules190.webp',sports:'./assets/posters/playground-sports73-lossless93.webp',campaigns:'./assets/posters/athletics-meet91.webp'}[kind];
 if(printFile){
  let preview=false;
  const map=new T.TextureLoader().load(new URL(printFile,import.meta.url).href,full=>{
   // The renderer allocates immutable storage when it first sees the mip.
   // Drop that allocation before the larger print reaches the same Texture.
   if(preview){preview=false;full.dispose();full.needsUpdate=true;}
  });
  if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;}
  // Keep the loader's Texture and its UVs, even through a layout change.
  // A cached full resolution image always wins the race against the small one.
  if(map&&printMip[kind]&&typeof Image!=='undefined'&&!map.image){
   const small=new Image();
   small.onload=()=>{if(!map.image){preview=true;map.image=small;map.needsUpdate=true;}};
   small.src='data:image/webp;base64,'+printMip[kind];
  }
  return map||null;
 }
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const c=canvas.getContext('2d');
 if(kind==='unlock'){
  c.fillStyle='#fff9e8';
  c.font='bold 117px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('UNLOCK',256,136);

 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
// Analytic diamonds. Filtering a binary fence texture used to erase links
// below a pixel and left isolated dots as the camera crossed the field.
// UVs are in mesh pitches. Blend towards mean coverage after Nyquist.
function createWireFence(){
 const fence=new T.MeshBasicMaterial({color:'#203332',transparent:true,depthWrite:false,side:T.DoubleSide});
 fence.name='playground-wire';fence.forceSinglePass=true;
 fence.defines={USE_UV:1};
 fence.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
   vec2 woven=vec2(vUv.x+vUv.y,vUv.x-vUv.y);
   vec2 pixel=max(fwidth(woven),vec2(.0001));
   vec2 d=abs(fract(woven+.5)-.5);
   vec2 radius=clamp(.33*pixel,vec2(.026),vec2(.074));
   vec2 wire=1.-smoothstep(radius-.48*pixel,radius+.48*pixel,d);
   wire=mix(wire,vec2(.095),smoothstep(.35,.97,pixel));
   diffuseColor.a*=1.-(1.-wire.x)*(1.-wire.y);
   diffuseColor.rgb*=mix(.75,1.24,smoothstep(-.2,.7,sin(6.28318*vUv.x)));
   #include <alphatest_fragment>`);
 };
 fence.customProgramCacheKey=()=> 'woven-field-wire283';
 return fence;
}
function rectangleUV(geometry,width,height,scale){const uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/scale,uv.getY(i)*height/scale);return geometry;}

// Sweep a single tread profile up each of the four flights. The corner
// mitres meet at the landing. There is no raised edging laid over the steps.
function fieldPlatform(steps){
 const deck=steps.at(-1),w=deck.width/2,d=deck.depth/2,r=.014;
 const pos=[],colour=[],indices=[];
 function quad(a,b,c,e,shade=1,endShade=shade){
  const i=pos.length/3;
  pos.push(...a,...b,...c,...e);
  indices.push(i,i+1,i+2,i,i+2,i+3);
  for(const tone of [shade,shade,endShade,endShade])colour.push(tone,tone,tone);
 }
 const top=(x,z)=>[x*(w-r),deck.top,z*(d-r)];
 quad(top(-1,-1),top(-1,1),top(1,1),top(1,-1));
 for(const [nx,nz] of [[0,1],[1,0],[0,-1],[-1,0]]){
  const half=nx?d:w,edge=nx?w:d;
  const point=(u,y,t)=>[nz*u+nx*t,y,nz*t-nx*u];
  let previous=null;
  function row(t,y,shade){
   const radius=half+Math.min(0,t-edge);
   const left=point(-radius,y,t),right=point(radius,y,t);
   if(previous){
    const a=previous;
    quad(a.right,a.left,left,right,a.shade,shade);
    if(t>a.t&&a.t>=edge){
     quad(left,a.left,point(-half,0,a.t),point(-half,0,t),.92,.67);
     quad(a.right,right,point(half,0,t),point(half,0,a.t),.92,.67);
    }
   }
   previous={left,right,t,shade};
  }
  for(let i=steps.length-1;i>=0;i--){
   const s=steps[i],t=(nx?s.width:s.depth)/2;
   row(t-r,s.top,1);
   row(t-r*.29,s.top-r*.29,1.03);
   row(t,s.top-r,1);
   row(t,s.bottom+.054,.96);
   row(t,s.bottom,i?.78:.55);
   if(i)row(t+.067,s.bottom,1);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));
 g.setIndex(indices);g.computeVertexNormals();
 return g;
}

// Sweep an octagonal section through the moulded feet, tube and saddle,
// or along the vending cabinets with a shallower corner cut.
function mouldedProfile(rows,corner=.24){
 const pos=[],uv=[],colours=[],indices=[];
 for(const [i,[y,w,d,shade]] of rows.entries()){
  const a=w/2,b=d/2,c=Math.min(a,b)*corner;
  const ring=[[-a+c,b],[a-c,b],[a,b-c],[a,-b+c],[a-c,-b],[-a+c,-b],[-a,-b+c],[-a,b-c]];
  for(const [j,[x,z]] of ring.entries()){
   pos.push(x,y,z);uv.push(j/8,y);
   colours.push(shade,shade,shade);
   if(i>0){
    const u=(i-1)*8+j,v=(i-1)*8+(j+1)%8;
    indices.push(u,v,u+8,v,v+8,u+8);
   }
  }
 }
 const top=(rows.length-1)*8;
 for(let i=1;i<7;i++)indices.push(0,i+1,i,top,top+i,top+i+1);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 return g;
}

// Project onto the actual wall bounds. The low wall blocks more of the
// sky at its foot and in returns. Keep the entrance open to sky.
function fieldPerimeter(material,layout){
 const {minX,maxX,minZ,maxZ}=layout.bounds;
 const [rear,front]=layout.entrances;
 const bases=layout.colliders
  .filter(c=>c.kind==='vending'||/^station-cart-|^ice-cream-cart$/.test(c.id))
  .map(c=>new T.Vector4((c.minX+c.maxX)*.5,(c.minZ+c.maxZ)*.5,(c.maxX-c.minX)*.5,(c.maxZ-c.minZ)*.5));
 const prepare=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){
  prepare.call(this,shader,renderer);
  shader.uniforms.courtBounds={value:new T.Vector4(minX,minZ,maxX,maxZ)};
  shader.uniforms.courtDoor={value:new T.Vector4(rear.z,rear.width*.5,front.z,front.width*.5)};
  shader.uniforms.machineBases={value:bases};
  shader.fragmentShader=`uniform vec4 courtBounds;uniform vec4 courtDoor;uniform vec4 machineBases[${bases.length}];\n`+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   vec3 court=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec2 distanceToEast=courtBounds.zw-court.xz;
   vec2 gates=courtDoor.yw-abs(court.z-courtDoor.xz);
   distanceToEast.x=max(distanceToEast.x,max(gates.x,gates.y));
   vec2 gap=max(vec2(0.),min(court.xz-courtBounds.xy,distanceToEast));
   float foot=1.-smoothstep(.02,.65,court.y);
   float atEdge=1.-smoothstep(.01,2.25,min(gap.x,gap.y));
   float atCorner=1.-smoothstep(.04,2.20,max(gap.x,gap.y));
   float coping=smoothstep(1.80,2.06,court.y);
   float blocked=atEdge*(.28+.34*foot+.18*coping)+.24*atCorner;
   // The pavement receives cool light from the open sky even in the
   // shadow of the long western wall. Only the seam is in contact.
   float pavement=step(.9,dot(geometryNormal,viewMatrix[1].xyz));
   blocked=mix(blocked,.36*(1.-smoothstep(.0,.22,min(gap.x,gap.y))),pavement);
   if(pavement>.5&&gap.x<7.){
    float landing=0.;
    for(int i=0;i<${bases.length};i++){
     vec2 baseGap=max(abs(court.xz-machineBases[i].xy)-machineBases[i].zw*.90,vec2(0.));
     float r2=dot(baseGap,baseGap);
     blocked+=.65*(1.-smoothstep(.0,.044,r2));
     landing=max(landing,1.-smoothstep(5.,26.,r2));
    }
    // Cooler aggregate in the two service bays, blended into the apron.
    vec3 finish=mix(vec3(1.03,.955,.986),vec3(.963,.892,1.07),step(courtBounds.x+8.,court.x));
    reflectedLight.indirectDiffuse*=mix(vec3(1.),finish,landing);
    reflectedLight.directDiffuse*=mix(vec3(1.),vec3(.819,.752,.968),landing);
   }
   reflectedLight.indirectDiffuse*=1.-min(.96,blocked);
   reflectedLight.directDiffuse*=1.-atEdge*(.22*foot+.43*coping);
  `);
 };
 material.customProgramCacheKey=()=>cacheKey+'-field-edge-'+bases.length;
}
// Keep the visible profile of the caster in the fill-lit turf and track. Reuse
// Three's filtered directional shadow sample; the mobile path adds no texture reads.
function receiveFieldSun(material,fill){
 const paving=fill==='paving';
 // Unlike the sports lawn, the vulcanised track stays red in the
 // shade of the notice boards. Keep the same shadow for the paint.
 const shade=paving?'vec3(.85,.79,.91)':fill==='rubber'?'vec3(.47,.20,.35)':'vec3(.31,.34,.26)';
 const prepare=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
 const sunPass=T.ShaderChunk.lights_fragment_begin.replace(
  /(directLight\.color \*= )([^;]*getShadow\( directionalShadowMap\[ i \][^;]*);/,
  'fieldSunVisibility = $2; fieldSunVisibility = smoothstep(.07,.93,fieldSunVisibility); directLight.color *= fieldSunVisibility;'
 );
 material.onBeforeCompile=function(shader,renderer){
  prepare.call(this,shader,renderer);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <lights_fragment_begin>','float fieldSunVisibility=1.0;\n'+sunPass)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    reflectedLight.indirectDiffuse *= mix(${shade},vec3(1.),fieldSunVisibility);
    reflectedLight.directDiffuse *= mix(.78,1.0,fieldSunVisibility);`);
 };
 material.customProgramCacheKey=()=>cacheKey+'-field-sun-'+fill;
}

export function createPlaygroundRoom({hallPrint=null,parent=null,layout=PLAYGROUND_LAYOUT,width,length,includeBackground=true,includeSky=true,finishes={},boardInk=null}={}){
 if(width!==undefined||length!==undefined)layout=createPlaygroundLayout({width,length});
 const group=new T.Group();group.name='playground70-independent-outdoor';if(parent)parent.add(group);
 const geometries=new Set(),materials=new Set(),textures=new Set(),batches=new Map(),referenceObjects=[];
 const ownGeo=g=>(geometries.add(g),g),ownTexture=t=>(t&&textures.add(t),t);
 const mat=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.77,...extra});materials.add(m);return m;};
 const grass=mat('#ffffff',{map:finishes.turf||ownTexture(surfaceTexture('grass')),roughness:.94}),track=mat('#f6dcde',{map:finishes.track||ownTexture(surfaceTexture('track')),roughness:.86});
 // 05:30, 05:50 and 07:00 show fine blades within wider yellow-green
 // patches. Use field coordinates so the pattern stays put during a turn.
 const stage=layout.steps[0],boardFoot=layout.board;
 grass.onBeforeCompile=shader=>{
  const pitch=layout.track;
  shader.uniforms.markings={value:new T.Vector4(pitch.cx,pitch.cz,pitch.innerRadius*.725,pitch.straightHalf+pitch.innerRadius*.525)};
  shader.uniforms.fieldStage={value:new T.Vector4(stage.x,stage.z,stage.width*.5,stage.depth*.5)};
  shader.uniforms.fieldRun={value:stage.run};
  shader.uniforms.fieldBoard={value:new T.Vector3(boardFoot.x,boardFoot.z,boardFoot.width*.5-.28)};
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
  uniform vec4 fieldStage,markings;
  // Integrate the stripe across the projected pixel footprint. A mark
  // narrower than one pixel keeps fractional coverage as the eye moves.
  float lineCoverage(float d,float radius,float footprint){
   float halfPixel=max(footprint*.5,.0001);
   return clamp((min(radius,d+halfPixel)-max(-radius,d-halfPixel))/(2.*halfPixel),0.,1.);
  }
  uniform float fieldRun;
  uniform vec3 fieldBoard;
  float turfHash(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
  }
  float turfPatch(vec2 p){
   vec2 cell=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
   return mix(mix(turfHash(cell),turfHash(cell+vec2(1,0)),f.x),
              mix(turfHash(cell+vec2(0,1)),turfHash(cell+vec2(1,1)),f.x),f.y);
  }`).replace('#include <map_fragment>',`#include <map_fragment>
   vec2 metres=vMapUv*1.6;
   vec2 rotated=mat2(.8,.6,-.6,.8)*metres;
   float broad=turfPatch(rotated*vec2(.255,.39));
   float wear=turfPatch(metres*vec2(1.8,3.65)+vec2(7.3,2.9));
   // Keep short streaks in the grass underfoot. The smaller, irregular
   // patches disappear gradually on the far side as the mip level falls.
   float nearGrass=1.-smoothstep(.035,.22,length(fwidth(metres)));
   float patchMix=smoothstep(.12,.88,mix(broad,wear,.45*nearGrass));
   vec3 blades=mix(vec3(.137,.185,.021),diffuseColor.rgb,.67);
   diffuseColor.rgb=blades*mix(vec3(.46,.56,.045),vec3(.92,.99,.151),patchMix);
   // Field lines and centre circle share the grass depth and lighting.
   vec2 localPitch=metres-markings.xy;
   vec2 margin=abs(localPitch)-markings.zw;
   vec2 footprint=max(fwidth(localPitch),vec2(.0002));
   vec2 inside=1.-smoothstep(-.5*footprint,.5*footprint,margin-.055);
   float radius=length(localPitch);
   float paint=max(lineCoverage(margin.x,.055,footprint.x)*inside.y,
                   lineCoverage(margin.y,.055,footprint.y)*inside.x);
   paint=max(paint,lineCoverage(localPitch.y,.055,footprint.y)*inside.x);
   paint=max(paint,lineCoverage(radius-1.39,.05,fwidth(radius)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.645,.601,.471)*(.93+.07*wear),paint);
   // Contact falls off from the actual step and the two support shoes.
   // No projected building masks or additional shadow casters.
   vec2 gap=abs(metres-fieldStage.xy)-fieldStage.zw;
   float stepGap=min(length(max(gap+vec2(fieldRun,0.),vec2(0.))),length(max(gap+vec2(0.,fieldRun),vec2(0.))));
   vec2 shoe=abs(metres-fieldBoard.xy);
   shoe.x=abs(shoe.x-fieldBoard.z);
   vec2 footGap=max(shoe-vec2(.08,.27),vec2(0.));
   float contact=max(1.-smoothstep(.0,.093,stepGap),1.-smoothstep(.0,.18,length(footGap)));
   diffuseColor.rgb*=1.-.37*contact;`)
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
    // At 05:50 and 07:50 the yellow-green sheen moves across the blades
    // with the viewing direction. Both vectors here are in view space.
    #if NUM_DIR_LIGHTS > 0
     vec3 fieldSun=directionalLights[0].direction;
     float backscatter=smoothstep(.53,1.,dot(geometryViewDir,fieldSun));
     float grazing=smoothstep(.48,.99,dot(geometryViewDir,reflect(-fieldSun,geometryNormal)));
     float sheenField=(.72*backscatter+grazing)*(.8+.36*wear)*(1.-.72*contact);
     reflectedLight.directDiffuse+=vec3(.032,.031,.006)*directionalLights[0].color
       *max(0.,dot(geometryNormal,fieldSun))*sheenField*fieldSunVisibility;
    #endif`);
 };grass.customProgramCacheKey=()=> 'field-turf-contact';
 const concrete=mat('#d5d1c9',{map:ownTexture(surfaceTexture('concrete')),roughness:.86}),wall=mat('#d2cbbb',{map:finishes.wall||null,roughness:.94}),cap=mat('#acae9f'),steel=mat('#516d6a',{metalness:.27,roughness:.6}),white=mat('#f0efdc'),wood=mat('#fff3ec',{map:finishes.uprightGrain||ownTexture(postTexture()),vertexColors:true,roughness:.79}),chalk=mat('#0c251c',{roughness:.98}),frame=mat('#84958a',{metalness:.45,roughness:.42});
 // In the 09:30 bend the exposed rubber has visible flecks, while the
 // line paint only picks up a little of that grain.
 track.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   // Keep the larger chips readable past the first mip without a
   // second texture or a view-dependent noise pattern on the ground.
   float aggregate=clamp(diffuseColor.r-.39,-.17,.26);
   float mineral=smoothstep(.02,.16,aggregate);
   diffuseColor.rgb*=vec3(1.12,1.02,.91)*(1.+1.65*aggregate);
   diffuseColor.rgb+=vec3(.112,.068,.042)*mineral;`);
 };
 track.bumpMap=track.map;track.bumpScale=.0022;
 const lanePaint=mat('#e8dfcb',{map:track.map,roughness:.92});
 lanePaint.bumpMap=track.map;lanePaint.bumpScale=.0011;
 lanePaint.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 grain=texture2D(map,vMapUv).rgb;
   float coverage=.78+.18*smoothstep(.04,.42,grain.r);
   diffuseColor.rgb=mix(grain,diffuseColor.rgb,coverage);`);
 };
 lanePaint.customProgramCacheKey=()=> 'worn-track-markings101';
 receiveFieldSun(grass,'grass');
 receiveFieldSun(track,'rubber');
 receiveFieldSun(lanePaint,'paint');
 receiveFieldSun(concrete,'paving');
 for(const surface of [concrete,wall])fieldPerimeter(surface,layout);
 const fence=createWireFence();materials.add(fence);
 const cabinetBlue=mat('#0569a3',{roughness:.42,vertexColors:true});
 const dark=mat('#263d46'),amber=mat('#e8b649'),blue=mat('#2799b7'),red=mat('#d84532'),yellow=mat('#d9bd3b');
 // Bake the colours of the plain satin surfaces into the static batch.
 // They share a finish. Painted metal, glass and printed sheets retain theirs.
 const felt=mat('#3c3026'),satin=mat('#ffffff',{vertexColors:true});
 const coping=mat('#425e52'),boardTrim=mat('#cbc6b7');
 const satinColours=new Set([cap,coping,boardTrim,white,dark,amber,blue,red,yellow,felt]);
 // The platform at 06:30 is pale, speckled concrete. Reuse the existing
 // aggregate and project it at the same size on treads and risers.
 const deck=layout.steps.at(-1),postFeet=Array.from({length:MAX_ROOM_PLAYERS},()=>new T.Vector2());
 const platformWhite=mat('#f5eee2',{map:finishes.floor||concrete.map,roughness:.92,vertexColors:true});
 platformWhite.onBeforeCompile=shader=>{
  shader.uniforms.deckBounds={value:new T.Vector4(deck.x,deck.z,deck.width*.5,deck.depth*.5)};
  shader.uniforms.postFeet={value:postFeet};
  shader.fragmentShader='uniform vec4 deckBounds;uniform vec2 postFeet['+MAX_ROOM_PLAYERS+'];\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 chips=texture2D(map,vMapUv).rgb;
   vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec2 outside=deckBounds.zw-abs(p.xz-deckBounds.xy);
   float setback=min(outside.x,outside.y);
   float inset=smoothstep(.155,.166,setback);
   // Pale limestone nosings, warm sand in the aggregate and a darker
   // vertical return. The riser follows the mesh normal on each flight.
   float up=max(0.,dot(normalize(vNormal),viewMatrix[1].xyz));
   vec3 stone=mix(vec3(.47,.422,.33)+chips*.135,chips*vec3(1.01,.986,.951),inset);
   diffuseColor.rgb*=stone*mix(vec3(1.15,1.02,.94),vec3(1.),up);
   if(setback>.1){
    float joint=1.-smoothstep(.0,.006,abs(setback-.16));
    float nearest=1.;
    for(int i=0;i<${MAX_ROOM_PLAYERS};i++){
     vec2 delta=p.xz-postFeet[i];nearest=min(nearest,dot(delta,delta));
    }
    diffuseColor.rgb*=1.-.23*joint-.48*(1.-smoothstep(.09,.162,sqrt(nearest)));
   }`);
 };
 const unitBox=new T.BoxGeometry(1,1,1); // Geometry transforms are baked, never stretch a downloaded prop.
 const v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),matrix=new T.Matrix4();
 function add(geometry,material,position=[0,0,0],rotation=[0,0,0],scale=[1,1,1],bucket='static'){
  const g=geometry.clone();q.setFromEuler(new T.Euler(...rotation));matrix.compose(v.set(...position),q,s.set(...scale));g.applyMatrix4(matrix);
  if((material===wall||material===platformWhite)&&material.map){
   // Keep plaster grain at the same scale on a long wall, an end face and a short return.
   const {position,normal,uv}=g.attributes;
   for(let i=0;i<uv.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    uv.setXY(i,(Math.abs(normal.getX(i))>.5?z:x)/1.45,(Math.abs(normal.getY(i))>.5?z:y)/1.45);
   }
  }
  if(satinColours.has(material)){
   const colors=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<colors.length;i+=3)material.color.toArray(colors,i);
   g.setAttribute('color',new T.BufferAttribute(colors,3));material=satin;
  }
  const key=material.uuid+':'+bucket;if(!batches.has(key))batches.set(key,{material,geometries:[],bucket});batches.get(key).geometries.push(g);return g;
 }
 const box=(m,p,size,rotation)=>add(unitBox,m,p,rotation||[0,0,0],size);
 function panel(m,p,w,h,yaw=0,uvScale=null,bucket='static'){
  if(m.userData.printAspect)[w,h]=fitPrint(w,h,m.userData.printAspect);
  const g=new T.PlaneGeometry(w,h);if(uvScale)rectangleUV(g,w,h,uvScale);const surface=add(g,m,p,[0,yaw,0],[1,1,1],bucket);g.dispose();return surface;
 }
 function uprightBoard({x,z,yaw,width,height,centerY,postHeight,canopy},material,paired=false){
  const root=new T.Group();root.position.set(x,0,z);root.rotation.y=yaw;root.updateMatrixWorld(true);
  const pt=(a,b,c)=>new T.Vector3(a,b,c).applyMatrix4(root.matrixWorld).toArray();
  const trim=(m,x,y,z,w,h,d)=>box(m,pt(x,y,z),[w,h,d],[0,yaw,0]);
  const base=centerY-height/2-.06;
  for(const xx of[-width/2+.08,width/2-.08]){
   trim(cap,xx,base/2,0,.07,base,.07);
   trim(steel,xx,base-.024,0,.078,.048,.078);
   trim(frame,xx,.05,0,.078,.10,.078);
  }
  // Inset paper between a pair of extruded channels. A continuous
  // folded return at each edge catches sky light under the canopy.
  trim(paired?noticeBacking:steel,0,centerY,0,width,height,.12);
  for(const side of [-1,1]){
   trim(frame,(width/2+.03)*side,centerY,0,.06,height,.15);
   trim(frame,0,centerY+side*(height/2+.03),0,width+.12,.06,.15);
   trim(steel,0,postHeight+.023,(canopy.depth/2-.024)*side,canopy.span,.046,.048);
  }
  trim(cap,0,postHeight+.021,0,canopy.span,.042,canopy.depth-.096);
  trim(frame,0,postHeight+canopy.height-.008,0,canopy.span,.016,canopy.depth);
  if(paired){
   // The machine-side notice at 06:50 has two distinct sheets and a
   // narrow divider. Reuse the two halves of our existing sports print,
   // without stretching the lettering or placing a new leg in the gap.
   const halfWidth=width*.5;
   const [w,h]=fitPrint(halfWidth-.12,height-.075,material.userData.printAspect*.5);
   const sheet=new T.PlaneGeometry(w,h);
   for(const side of [-1,1]){
    trim(boardTrim,0,centerY,.066*side,.076,height,.012);
    for(let i=0;i<2;i++){
     const x=side*(i-.5)*halfWidth;
     trim(boardTrim,x,centerY-.018,.064*side,halfWidth-.13,height-.077,.008);
     const {attributes:{uv}}=add(sheet,material,pt(x,centerY-.018,.074*side),[0,side>0?yaw:yaw+Math.PI,0]);
     for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))*.5);
    }
   }
   sheet.dispose();
  }else{
   panel(material,pt(0,centerY,-.067),width,height,yaw+Math.PI);
   panel(material,pt(0,centerY,.067),width,height,yaw);
  }
 }
 const b=layout.bounds,t=layout.track;
 // All seams share the same coordinates as the pure collider layout.
 const groundGeo=new T.PlaneGeometry(b.width,b.length);rectangleUV(groundGeo,b.width,b.length,3.2);add(groundGeo,concrete,[(b.minX+b.maxX)/2,-.006,(b.minZ+b.maxZ)/2],[-Math.PI/2,0,0]);groundGeo.dispose();
 const fieldGeo=playgroundField(t,t.innerRadius);add(fieldGeo,grass,[0,.003,0]);fieldGeo.dispose();
 const ring=playgroundTrackRing(t,t.outerRadius,t.innerRadius);add(ring,track,[0,.004,0]);ring.dispose();
 for(let lane=0;lane<=t.laneCount;lane++){const r=t.innerRadius+lane*t.laneWidth,g=playgroundTrackRing(t,r+t.lineWidth/2,r-t.lineWidth/2,true);add(g,lanePaint,[0,.008,0]);g.dispose();}
 // Extend the near straight beyond the tangent, as on the original sprint start.
 const runZ=t.cz-t.straightHalf-t.runout/2;
 const apron=sprintApron(t);add(apron,track,[0,.004,0]);apron.dispose();
 const stripe=new T.PlaneGeometry(t.lineWidth,t.runout);
 for(let lane=0;lane<=t.laneCount;lane++){
  const g=add(stripe,lanePaint,[t.cx-t.outerRadius+lane*t.laneWidth,.008,runZ],[-Math.PI/2,0,0]);
  const {position,uv}=g.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/.85,position.getZ(i)/.85);
 }
 stripe.dispose();
 // Painted straight start line on the track. All four lanes retain real width.
 box(white,[t.cx+t.innerRadius+(t.outerRadius-t.innerRadius)/2,.009,t.cz-t.straightHalf*.55],[t.outerRadius-t.innerRadius,.004,.075]);
 // The hallway floor already meets the track at both sills. Keep the
 // perimeter wall, coping and wire outside the school building only.
 const builtStart=OFFICE.minZ-.20,builtEnd=CORRIDOR.maxZ+.20;
 const visibleWalls=[];
 for(const w of layout.colliders){
  if(!w.id.includes('-wall'))continue;
  if(!w.id.startsWith('playground-east')){visibleWalls.push(w);continue;}
  for(const [lo,hi] of [[w.minZ,Math.min(w.maxZ,builtStart)],[Math.max(w.minZ,builtEnd),w.maxZ]]){
   if(hi>lo)visibleWalls.push({...w,minX:w.minX-.065,minZ:lo,maxZ:hi});
  }
 }
 function wireRun(x,z,len,alongZ){
  const g=panel(fence,[x,3.12,z],len,2,alongZ?Math.PI/2:0,null,'fence');
  const {position,uv}=g.attributes;
  for(let i=0;i<uv.count;i++){
   const distance=alongZ?position.getZ(i)-b.minZ:position.getX(i)-b.minX;
   uv.setXY(i,distance/.405,(position.getY(i)-2.12)/.405);
  }
  for(const y of [2.16,4.14])box(steel,[x,y,z],alongZ?[.04,.04,len]:[len,.04,.04]);
 }
 for(const w of visibleWalls){
  box(wall,[(w.minX+w.maxX)/2,1.04,(w.minZ+w.maxZ)/2],[w.maxX-w.minX,2.08,w.maxZ-w.minZ]);
  box(coping,[(w.minX+w.maxX)/2,2.10,(w.minZ+w.maxZ)/2],[w.maxX-w.minX+.055,.10,w.maxZ-w.minZ+.055]);
  // Painted low plinth and recessed panel joints give the perimeter thickness.
  const alongZ=w.maxZ-w.minZ>w.maxX-w.minX;
  box(cap,[(w.minX+w.maxX)/2,.14,(w.minZ+w.maxZ)/2],[w.maxX-w.minX+.022,.28,w.maxZ-w.minZ+.022]);
  const len=alongZ?w.maxZ-w.minZ:w.maxX-w.minX,px=(w.minX+w.maxX)/2,pz=(w.minZ+w.maxZ)/2;
  const panels=Math.ceil(len/3);
  for(let n=1;n<panels;n++){
   const d=(n/panels-.5)*len;
   box(cap,[px+(alongZ?0:d),1.15,pz+(alongZ?d:0)],alongZ?[w.maxX-w.minX+.012,1.78,.018]:[.018,1.78,w.maxZ-w.minZ+.012]);
  }
  wireRun(px,pz,len,alongZ);
  const segments=Math.max(1,Math.ceil(len/1.80));
  for(let i=0;i<=segments;i++)box(steel,[px+(alongZ?0:(i/segments-.5)*len),3.13,pz+(alongZ?(i/segments-.5)*len:0)],[.052,2.14,.052]);
 }
 const platform=fieldPlatform(layout.steps);
 add(platform,platformWhite,[deck.x,0,deck.z]);platform.dispose();
 const poles=new T.InstancedMesh(ownGeo(postGeometry()),wood,MAX_ROOM_PLAYERS);
 poles.name='playground-capture-posts';poles.castShadow=poles.receiveShadow=true;group.add(poles);
 const postScale=new T.Vector3();
 let displayedPosts=null;
 function setPosts(posts){
  if(displayedPosts===posts||displayedPosts?.length===posts.length&&posts.every((p,i)=>{
   const a=displayedPosts[i];
   return a.id===p.id&&a.x===p.x&&a.y===p.y&&a.z===p.z&&a.height===p.height;
  }))return;
  displayedPosts=posts;poles.count=posts.length;
  for(const foot of postFeet)foot.set(1e3,1e3);
  for(const [index,p] of posts.entries()){
   postFeet[index].set(p.x,p.z);
   matrix.makeRotationY(p.id*2.39996).scale(postScale.set(POST_RADIUS,p.height,POST_RADIUS)).setPosition(p.x,p.y+p.height/2,p.z);
   poles.setMatrixAt(index,matrix);
  }
  poles.instanceMatrix.needsUpdate=true;poles.computeBoundingBox();poles.computeBoundingSphere();
 }
 setPosts(layout.posts);
 // The hover pass draws a single mesh. Use the live instance transform,
 // including the lobby-dependent spacing, without drawing a second pole.
 const selectedPole=new T.Mesh(poles.geometry,wood);
 selectedPole.matrixAutoUpdate=false;
 function postTarget(id){
  const index=displayedPosts.findIndex(p=>p.id===id);
  if(index<0)return null;
  poles.updateWorldMatrix(true,false);
  poles.getMatrixAt(index,selectedPole.matrix);
  selectedPole.matrix.premultiply(poles.matrixWorld);
  return selectedPole;
 }
 const board=layout.board;
 // A backing sheet and the two rails are visible from the running track.
 // All four sockets meet the uprights. Only the opposite face accepts ink.
 const back=board.z-.056,span=board.width/2-.28;
 panel(chalk,[board.x,board.y,back],board.width,board.height,board.yaw+Math.PI);
 for(const dy of [-.39,.39]){
  box(steel,[board.x,board.y+dy,back-.026],[board.width-.06,.040,.038]);
  for(const side of [-1,1]){
   box(frame,[board.x+span*side,board.y+dy,back-.076],[.13,.108,.018]);
   box(steel,[board.x+span*side,board.y+dy,back-.091],[.042,.042,.017]);
  }
 }
 for(const side of [-1,1]){
  const x=board.x+side*span,top=board.y+board.height/2-.025;
  box(boardTrim,[x,top/2,back-.036],[.075,top,.069]);
  box(boardTrim,[x,.035,board.z],[.16,.07,.54]);
  box(steel,[x,.1,back-.036],[.116,.064,.116]);
 }
 box(boardTrim,[board.x,board.y,board.z],[board.width+.10,board.height+.10,.10]);
 panel(chalk,[board.x,board.y,board.z+.056],board.width,board.height,board.yaw);
 if(boardInk){const inkGeo=ownGeo(new T.PlaneGeometry(board.width-.03,board.height-.03)),marks=new T.Mesh(inkGeo,boardInk);
  marks.position.set(board.x,board.y,board.z+board.faceOffset);marks.rotation.y=board.yaw;marks.castShadow=false;group.add(marks);
 }
 const ledge=board.y-board.height/2-.04;
 box(frame,[board.x,ledge,board.z+.10],[board.width+.12,.04,.16]);
 // The chalk and felt eraser sit in the tray, clear of the writing plane.
 const tray=mat('#3e7386',{roughness:.62});
 box(tray,[board.x,ledge+.018,board.z+.176],[board.width+.09,.038,.014]);
 box(felt,[board.x+board.width*.37,ledge+.030,board.z+.113],[.22,.020,.078]);
 box(amber,[board.x+board.width*.37,ledge+.057,board.z+.113],[.214,.035,.074]);
 for(const dx of [-.25,-.13])box(white,[board.x+dx,ledge+.029,board.z+.117],[.089,.018,.017],[0,dx,0]);
 const boardTarget=new T.Mesh(ownGeo(new T.PlaneGeometry(board.width,board.height)),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));materials.add(boardTarget.material);boardTarget.name='playground-teacher-writing-board';boardTarget.position.set(board.x,board.y,board.z+board.faceOffset);boardTarget.rotation.y=board.yaw;boardTarget.userData.interaction='board';group.add(boardTarget);referenceObjects.push(boardTarget);
 // The current posters are full 1080×360 or 2172×724 sheets. The ratios
 // of the old cropped previews squeezed the station lettering in particular.
 const print=key=>{const paper=mat('#e5e3db',{map:ownTexture(paintedTexture(key)),roughness:.85});paper.userData.printAspect=3;return paper;};
 const cartPrint=ownTexture(paintedTexture('icecart426'));
 const coolerFoam=ownTexture(paintedTexture('foam426'));
 if(coolerFoam)coolerFoam.wrapS=coolerFoam.wrapT=T.MirroredRepeatWrapping;
 const colors=[print('campus'),print('sun'),print('exercise'),print('sports')],rules=print('rules');
 const stationPrint=print('station');
 const originalPrints=colors.map(m=>m.map);
 for(const m of [cabinetBlue,boardTrim,tray])surfaceDetail(m,'enamel');
 for(const m of [steel,frame])surfaceDetail(m,'steel');
 surfaceDetail(cap,'stone',.76);
 surfaceDetail(felt,'fabric');
 let previousVariant=-1;
 function setFieldVariant(seed){
  const variant=(Number(seed)>>>0)%6;
  if(variant===previousVariant)return;
  previousVariant=variant;
  colors[0].map=originalPrints[variant%2?2:0];colors[2].map=originalPrints[variant%2?0:2];
 }
 setFieldVariant(0);
 const noticeBacking=mat('#af6939');satinColours.add(noticeBacking);
 for(const [i,notice] of layout.notices.entries()){
  const paired=notice.id.startsWith('playground-vending-notice-');
  const poster=notice.id==='playground-supply-cover'?stationPrint:paired?rules:colors[i];
  uprightBoard(notice,poster,paired);
 }
 // Lift end of the 1F corridor (09:36). Low blue channels, two capped
 // legs, no canopy or lamp. The paper faces the aisle, not the field.
 {
  const {x,z,width:w,height:h,bottom,depth:d,legInset}=FIELD_HALL_NOTICE;
  const y=bottom+h/2,rail=.065,edge=mat('#158cca'),leg=mat('#c1c5c3');
  satinColours.add(edge);satinColours.add(leg);
  const paper=mat('#fff',{map:hallPrint||ownTexture(hallPrintTexture('campus')),roughness:.96});
  paper.name='field-hall-sports';
  const support=new T.CylinderGeometry(.047,.047,bottom+h+.02,12);
  const cap=new T.SphereGeometry(.059,12,6,0,Math.PI*2,0,Math.PI/2);
  box(noticeBacking,[x-.012,y,z],[d-.03,h-.08,w-.08]);
  for(const side of [-1,1]){
   const foot=z+side*(w/2-legInset);
   add(support,leg,[x+.017,(bottom+h+.02)/2,foot]);
   box(frame,[x,.038,foot],[.092,.076,.092]);
   box(edge,[x,y,z+side*(w-rail*3)/2],[d,h-2*rail,rail]);
   box(edge,[x,y+side*(h-rail)/2,z],[d,rail,w]);
   box(blue,[x+d/2+.001,y+side*(h-rail*1.72)/2,z],[.004,.009,w-2*rail]);
   add(cap,amber,[x+.017,bottom+h+.02,foot]);
  }
  support.dispose();cap.dispose();
  hallPrintUV(panel(paper,[x+d/2-.013,y,z],w-4*rail,h-2*rail,Math.PI/2),'sports');
 }
 function wallPoster(material,p,width,height,yaw){
  const bottom=.34,top=1.99;
  const [w,h]=fitPrint(width,Math.min(height,top-bottom),material.userData.printAspect);
  p[1]=Math.max(bottom+h/2,Math.min(top-h/2,p[1]));
  return panel(material,p,w,h,yaw);
 }
 const bannerZ=layout.vending[0].z-2.3,station=layout.supplySign;
 // The tall classroom facade replaces the east fence here. Hang the full
 // sports prints beside the office and in the three solid hall bays, with a shallow folded metal rim.
 for(const [z,width,art] of [[(builtStart+CORRIDOR.minZ)/2,4.55,colors[2]],[-10.46,2.81,colors[1]],[-.70,2.57,colors[0]],[11.0,4.98,colors[3]]]){
  const height=width/art.userData.printAspect,y=1.91,x=b.maxX;
  box(cap,[x-.016,y,z],[.034,height+.074,width+.074]);
  box(white,[x-.033,y,z],[.012,height+.056,width+.056]);
  panel(art,[x-.043,y,z],width,height,-Math.PI/2);
 }
 wallPoster(print('advance'),[b.minX+.023,1.30,bannerZ],4.55,1.35,Math.PI/2);
 wallPoster(stationPrint,[station.x,station.y,station.z],station.width,station.height,station.yaw);
 for(let i=0;i<12;i++){
  const z=b.minZ+3.2+i*(b.length-6.4)/11;
  if(Math.abs(z-station.z)>station.width/2+2.05){
   // Use solid wall bays only. No decal may bridge a door or a sash.
   const bay=visibleWalls.find(w=>w.id.startsWith('playground-east')&&z>=w.minZ&&z<=w.maxZ);
   if(bay&&bay.maxZ-bay.minZ>=3.52){
    const center=Math.max(bay.minZ+1.76,Math.min(bay.maxZ-1.76,z));
    wallPoster(colors[i%4],[bay.minX-.014,1.30,center],3.4,1.34,-Math.PI/2);
   }
  }
  if(Math.abs(z+1.1-bannerZ)>3.9)wallPoster(colors[(i+1)%4],[b.minX+.011,1.30,z+1.1],3.2,1.34,Math.PI/2);
 }
 // Keep the poster clear of the pole and its switch when read from the track.
 wallPoster(colors[3],[t.cx-3.45,1.30,b.minZ+.011],5.4,1.8,0);
 // In the view over the stage (06:00), two blue banners flank the
 // board on the far wall. The same prints are used beside the track.
 for(const side of [-1,1]){
  wallPoster(side>0?colors[1]:colors[0],[t.cx+side*b.width*.25,1.26,b.maxZ-.015],5.4,1.5,Math.PI);
 }
 const vendingTargets=new Map();
 const buttonGeometry=ownGeo(new T.LatheGeometry([
  [0,-.046],[.087,-.046],[.091,-.034],[.091,.012],[.087,.016],[.081,.017],[0,.016]
 ].map(([x,y])=>new T.Vector2(x,y)),14).rotateX(Math.PI/2));
 // The barrel remains dark at the base when the red cap moves inward.
 const tint=[],bp=buttonGeometry.attributes.position;
 for(let i=0;i<bp.count;i++){
  const b=T.MathUtils.smoothstep(bp.getZ(i),-.014,.017);
  tint.push(.38+.62*b,.2+.8*b,.27+.73*b);
 }
 buttonGeometry.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 const buttonRed=mat('#d50c11',{vertexColors:true,roughness:.61});
 const controlBlue=mat('#0475b6',{roughness:.44}),lining=mat('#14314b'),chute=mat('#0b2540');
 const label=mat('#fcf8f0',{map:ownTexture(paintedTexture('unlock')),alphaTest:.45});
 const slat=mat('#8a8982',{metalness:.16,roughness:.55}),trayBlue=mat('#13416e');
 const porcelain=mat('#f9f3e3'),sill=mat('#c4baa8'),lipShade=mat('#615e5c'),trimBlue=mat('#035486');
 for(const m of [controlBlue,lining,chute,slat,trayBlue,porcelain,sill,lipShade,trimBlue])satinColours.add(m);
 // One print sheet and one stock batch for all three machines. The shared
 // pocket geometry also works in the carts without changing desk items.
 const fieldPackets=new Map(),foilSheet=ownTexture(paintedTexture('wrappers426'));
 const foil=mat('#fffaf0',{map:foilSheet,roughness:.48,metalness:.025});
 // Low relief heat seals and a stronger clear-film reflection on the
 // transparent part of the snack sleeve. The ink remains underneath.
 foil.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   #ifdef USE_MAP
    vec2 bagUV=vec2(fract(vMapUv.x*3.),vMapUv.y);
    float seal=1.-smoothstep(.018,.043,min(bagUV.y,1.-bagUV.y));
    float ridges=.5+.5*cos(201.*bagUV.x);
    ridges=mix(ridges,.5,smoothstep(.009,.028,fwidth(bagUV.x)));
    float sleeve=step(.667,vMapUv.x)*smoothstep(.014,.064,bagUV.x)
      *(1.-smoothstep(.94,.984,bagUV.x))*smoothstep(.061,.088,bagUV.y)
      *(1.-smoothstep(.725,.766,bagUV.y));
    float gloss=1.-clamp(dot(normal,geometryViewDir),0.,1.);
    float roll=sin(bagUV.x*18.+bagUV.y*.89);
    outgoingLight*=1.+seal*(ridges*.4-.16);
    outgoingLight+=vec3(1.,.93,.86)*(.018+.21*sleeve)*(.53+gloss*gloss+.12*roll);
   #endif
   #include <opaque_fragment>`);
 };
 for(const kind of ['chips','noodles','snack']){
  const source=printedPacket(kind).children[0];
  const g=ownGeo(supplyPacketGeometry(source.geometry,kind));
  const bag=new T.Mesh(g,foilSheet?foil:source.material);
  bag.castShadow=bag.receiveShadow=true;bag.name='supply-'+kind;
  fieldPackets.set(kind,bag);
 }
 const glass=mat('#6990a8',{transparent:true,depthWrite:false,opacity:.385,roughness:.37});
 glass.defines={...glass.defines,USE_UV:''};
 glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 edge=min(vUv,1.-vUv);
   float jamb=1.-smoothstep(.0,.068,min(edge.x,edge.y*1.5));
   float grazing=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
   vec3 ray=reflect(-geometryViewDir,normal)*mat3(viewMatrix);
   float skylight=smoothstep(-.32,.65,ray.y);
   outgoingLight=outgoingLight*.34+vec3(.14,.212,.239)*(.93+.67*skylight);
   outgoingLight*=1.-.75*jamb;
   diffuseColor.a+=.27*jamb+.19*grazing;
   #include <opaque_fragment>`);
 };
 // The small hatch and recycling marks are flat enamel on the front panel.
 function marking(m,pt,x,y,z,points,yaw){
  const outline=points.map(([u,v])=>new T.Vector2(u,v));
  const g=new T.ShapeGeometry(new T.Shape(outline));
  add(g,m,pt(x,y,z),[0,yaw,0]);g.dispose();
 }
 for(const machine of layout.vending){
  const {x,z,yaw,width:w,height:h,depth:d}=machine,root=new T.Group();root.position.set(x,0,z);root.rotation.y=yaw;root.updateMatrixWorld(true);
  const pt=(a,b,c)=>new T.Vector3(a,b,c).applyMatrix4(root.matrixWorld).toArray(),mb=(m,p,dim)=>box(m,pt(...p),dim,[0,yaw,0]);
  const f=d/2,side=(w-machine.control)/2,left=-w/2+.016,right=w/2-machine.control,centre=(left+right)/2;
  const cavity=VEND_WELL.depth,back=d-cavity;
  const casing=mouldedProfile([
   [.032,w-.021,back-.018,.60],[.05,w,back,1],[h-.017,w,back,1],[h,w-.022,back-.016,1]
  ],.09);
  add(casing,cabinetBlue,pt(0,0,-cavity/2),[0,yaw,0]);casing.dispose();
  mb(dark,[0,.022,0],[w-.053,.044,d-.065]);
  const outer=f+.012,inside=f-cavity,mid=(outer+inside)/2,span=outer-inside;
  // Square-edged outer enamel returns and a continuous blue control column.
  mb(controlBlue,[-w/2+.008,h/2,mid],[.016,h-.032,span]);
  mb(controlBlue,[(right+w/2)/2,h/2,mid],[w/2-right,h-.032,span]);
  for(const y of [.046,h-.018])mb(controlBlue,[centre,y,mid],[right-left,.029,span]);
  function fascia(m,x1,x2,y1,y2){
   mb(m,[(x1+x2)/2,(y1+y2)/2,mid],[x2-x1,y2-y1,span]);
  }
  const {offset:outlet,half:entry,low:lo,high:hi}=VEND_WELL,low=.894,high=h-.071;
  fascia(porcelain,left,right,.06,lo);
  fascia(porcelain,left,outlet-entry,lo,hi);fascia(porcelain,outlet+entry,right,lo,hi);
  fascia(porcelain,left,right,hi,low);fascia(porcelain,left,right,high,h-.032);
  for(const edge of [left,right-.024])fascia(porcelain,edge,edge+.024,low,high);
  // Dark inside of the open well, with a short sloping metal floor.
  mb(chute,[outlet,(lo+hi)/2,inside+.012],[entry*2,hi-lo,.019]);
  for(const sign of [-1,1])mb(lining,[outlet+sign*(entry-.006),(lo+hi)/2,mid],[.014,hi-lo,span]);
  mb(trayBlue,[outlet,lo+.01,mid],[entry*2,.021,span]);
  mb(chute,[outlet,hi-.009,mid],[entry*2,.018,span]);
  mb(lining,[centre,(low+high)/2,inside+.009],[right-left-.047,high-low,.018]);
  for(const edge of [left+.029,right-.029])mb(lining,[edge,(low+high)/2,mid],[.011,high-low,span]);
  const bay=right-left-.069;
  for(const y of [low+.011,1.415,1.863]){
   const bottom=y<1;
   mb(bottom?lining:slat,[centre,y,mid-.014],[bay,.028,span-.04]);
   mb(bottom?chute:lipShade,[centre,y-.029,outer-.033],[bay,.042,.025]);
   if(!bottom){
    mb(slat,[centre,y-.012,outer-.023],[bay,.055,.02]);
    mb(sill,[centre,y+.011,outer-.021],[bay,.005,.022]);
   }
  }
  function bag(kind,dx,y,depth,scale,lean,turn,roll){
   const mesh=fieldPackets.get(kind),g=mesh.geometry.clone();
   const widthScale=kind==='snack'?1.074:1.097;
   g.scale(scale*widthScale,scale,scale);g.rotateY(Math.PI);g.rotateX(lean);g.rotateZ(roll);g.rotateY(turn);
   g.computeBoundingBox();
   add(g,mesh.material,pt(centre+dx,y-g.boundingBox.min.y,f-depth),[0,yaw,0],[1,1,1],'stock');
   g.dispose();
  }
  // Open space on the lower left exposes the rear of the bay. Sealed
  // packs are stacked end-on, with a flat bar in front of the top row.
  bag('snack',-.314,.919,.198,1.35,-Math.PI/2,.03,-.13);
  bag('chips',-.021,.919,.151,2.235,-.095,-.096,.075);
  bag('chips',.281,.919,.165,2.19,-.075,-.052,.079);
  for(let i=0;i<4;i++)bag('snack',(i-1.5)*.242,1.429,.133+i%2*.028,1.77,-.09,.04-i*.025,(i-1.5)*.017);
  bag('noodles',-.337,1.877,.169,2.07,-.145,.11,-.04);
  bag('noodles',-.045,1.877,.161,2.04,-.13,-.055,.035);
  bag('chips',.255,1.877,.242,2.08,-.083,-.053,-.043);
  bag('snack',.233,1.877,.092,1.72,-Math.PI/2,1.54,0);
  panel(glass,pt(centre,(low+high)/2,outer-.006),right-left-.048,high-low,yaw,null,'glazing');
  for(const sx of [-1,1])for(const sy of [-1,1]){
   mb(porcelain,[side+sx*.1135,machine.buttonY+sy*.143,outer+.003],[.073,.014,.005]);
   mb(porcelain,[side+sx*.143,machine.buttonY+sy*.1135,outer+.003],[.014,.073,.005]);
  }
  mb(trimBlue,[side,machine.buttonY-.004,outer+.002],[.262,.262,.007]);
  mb(sill,[side,machine.buttonY,outer+.018],[.246,.246,.036]);
  mb(porcelain,[side,machine.buttonY,outer+.042],[.246,.246,.012]);
  // Soft contact at the base of each plunger. Bake the ring into the
  // shared satin batch, with no extra alpha plane over the button.
  const seal=new T.RingGeometry(.073,.107,28);
  const collar=add(seal,sill,pt(side,machine.buttonY-.003,outer+.049),[0,yaw,0]);
  const colors=collar.attributes.color;
  for(let i=0;i<colors.count;i++){
   const tint=i<29?.22:1;
   colors.setXYZ(i,tint*porcelain.color.r,tint*porcelain.color.g,tint*porcelain.color.b);
  }
  seal.dispose();
  panel(label,pt(side,machine.buttonY+.234,outer+.002),.38,.167,yaw);
  for(let i=-1;i<14;i++){
   const x=i*.095,limit=right-left,clip=u=>Math.min(limit,Math.max(0,u));
   const poly=[[x,.157],[x+.048,.157],[x+.184,0],[x+.136,0]];
   // Clip each diagonal at the ends of the cabinet, keeping the pitch.
   const pts=[];
   for(let j=0;j<4;j++){
    const [a,b]=poly[j],[c,d]=poly[(j+1)%4];
    if(a===clip(a))pts.push([a,b]);
    for(const edge of [0,limit])if((a-edge)*(c-edge)<0)pts.push([edge,b+(d-b)*(edge-a)/(c-a)]);
   }
   if(pts.length>=3)marking(controlBlue,pt,left,.070,outer+.001,pts,yaw);
  }
  for(let i=0;i<3;i++){
   const a=i*2*Math.PI/3,arrow=[[-.041,.055],[-.024,.075],[.018,.075],[.037,.043],[.052,.051],[.045,.012],[.007,.024],[.016,.03],[.001,.055]];
   marking(white,pt,side,.228,outer+.002,arrow.map(([u,v])=>[1.64*(u*Math.cos(a)-v*Math.sin(a)),1.64*(u*Math.sin(a)+v*Math.cos(a))]),yaw);
  }
  const front=vendingPoint(machine,'button'),ground=vendingPoint(machine,'pickup');
  const button=new T.Mesh(buttonGeometry,buttonRed);button.name=machine.id+'-button';button.position.set(front.x,front.y,front.z);button.rotation.y=yaw;group.add(button);
  const pickup=new T.Group();pickup.name=machine.id+'-pickup';pickup.visible=false;pickup.rotation.y=yaw;group.add(pickup);
  vendingTargets.set(machine.id,{machine,button,pickup,front,ground,yaw,models:new Map(),action:null,baseY:0});
 }
 if(includeBackground){
  // Continuous exterior ground prevents the arena looking like a floating box.
  box(concrete,[t.cx,-.14,t.cz],[layout.bounds.width+110,.12,layout.bounds.length+88]);
  const verge=fieldVerge(layout);
  for(const tree of verge.children){ownGeo(tree.geometry);materials.add(tree.material);}
  group.add(verge);

  const skyline=createCampusSkyline(fieldBlocks(layout));
  ownGeo(skyline.geometry);materials.add(skyline.material);group.add(skyline);
 }
 if(includeSky){
  // The renderer already has a daylight background. An uninitialised
  // sampler would cover it in black, especially above the entrance fence.
  const skyMaterial=new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:false});
  const bindSky=finishes.bindSky||createPanoramaBinding(ownTexture);
  bindSky(skyMaterial);
  skyMaterial.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    #ifdef USE_MAP
     float h=max(0.,vMapUv.y-.5);
     float blue=smoothstep(.05,.53,diffuseColor.g-diffuseColor.r);
     // Lift the horizon between the roofs without erasing the cool
     // undersides or the thin distant strands in the outing panorama.
     vec3 haze=mix(vec3(.53,.924,.916),vec3(.055,.799,.743),smoothstep(.0,.20,h));
     diffuseColor.rgb=mix(diffuseColor.rgb,haze,blue*(.70-.4*smoothstep(.12,.36,h)));
    #endif`);
   anchorPanorama(shader);
  };
  skyMaterial.customProgramCacheKey=()=>'playground-outing430';
  materials.add(skyMaterial);
  const sky=new T.Mesh(ownGeo(new T.SphereGeometry(90,32,16)),skyMaterial);sky.position.set(t.cx,0,t.cz);sky.name='playground-outdoor-sky';sky.renderOrder=-10;
  sky.frustumCulled=false;sky.raycast=()=>{};group.add(sky);
 }
 unitBox.dispose();
 for(const {material,geometries:parts,bucket}of batches.values()){
  const geometry=ownGeo(mergeGeometries(parts,false));for(const p of parts)p.dispose();
  const mesh=new T.Mesh(geometry,material);mesh.name='playground-batch-'+bucket+'-'+material.uuid.slice(0,6);mesh.castShadow=material!==fence&&bucket!=='glazing';mesh.receiveShadow=mesh.castShadow;geometry.computeBoundingBox();geometry.computeBoundingSphere();group.add(mesh);
 }
 group.userData.layoutEvidence=layout.evidence;group.userData.independentOutdoor=true;
 // The first-person actor is omitted from the colour pass. Use one
 // low-cost shadow caster by the stations so the same sun can fall on
 // the lid, the stock and the approach, without an extra shadow pass.
 const parts=[new T.SphereGeometry(1,12,8).scale(.259,.25,.235).translate(0,1.445,0),
  new T.CapsuleGeometry(.236,.392,3,10).scale(1,.91,.74).translate(0,.887,0)];
 for(const side of [-1,1]){
  parts.push(new T.SphereGeometry(.065,9,6).scale(.86,1.,.83).translate(side*.253,1.402,0));
  parts.push(new T.CapsuleGeometry(.092,.51,3,7).translate(side*.114,.336,0));
  parts.push(new T.CapsuleGeometry(.077,.38,3,7).rotateZ(side*.12).translate(side*.247,.895,0));
 }
 const invisible=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
 materials.add(invisible);
 const selfShadow=new T.Mesh(ownGeo(mergeGeometries(parts,false)),invisible);
 for(const part of parts)part.dispose();
 selfShadow.name='supply-visitor-shadow';selfShadow.castShadow=true;
 selfShadow.visible=false;selfShadow.matrixAutoUpdate=false;selfShadow.raycast=()=>{};group.add(selfShadow);
 const fixtures=[...layout.coolers,...layout.vending];
 function updateVisitor(p){
  selfShadow.visible=!!p&&!p.caught&&!p.seated&&!p.crouched&&!p.gesture&&
   fixtures.some(f=>(p.x-f.x)**2+(p.z-f.z)**2<81);
  if(!selfShadow.visible)return;
  selfShadow.position.set(p.x,p.y||0,p.z);selfShadow.rotation.y=p.yaw||0;
  selfShadow.updateMatrix();
  // Project the player's silhouette toward the east wall, blending
  // from the pavement to the cart insert while keeping feet fixed.
  const east=layout.coolers[1];
  const dx=east.x-p.x,dz=p.z-layout.supplySign.z;
  const eastLight=(1-T.MathUtils.smoothstep(Math.abs(dz),3.4,6.5))*
   (1-T.MathUtils.smoothstep(dx,4.6,7.5))*T.MathUtils.smoothstep(dx,0,.45);
  selfShadow.matrix.elements[6]=eastLight*(.50+.50*T.MathUtils.smoothstep(dx,.59,2.04));
 }
 function updateVending(time,stock,use){
  for(const [id,entry] of vendingTargets){
   const item=stock[id],action=item?.action??null,age=time-(item?.pressedAt??-100);
   // Ease the plunger back on a cancelled hold, too. The stock event
   // stays authoritative and only the plunger travels during the hold.
   const dt=Math.max(0,time-(entry.lastPressSample??time));entry.lastPressSample=time;
   const hold=use?.id===id?T.MathUtils.smoothstep(use.progress,0,.16):0;
   const release=age>=0&&age<.26?1-T.MathUtils.smoothstep(age,.08,.26):0;
   entry.travel=Math.max(hold,release,(entry.travel||0)-dt/.113);
   const press=.038*entry.travel,sin=Math.sin(entry.yaw),cos=Math.cos(entry.yaw);
   entry.button.position.set(entry.front.x-sin*press,entry.front.y,entry.front.z-cos*press);
   if(action!==entry.action){
    entry.pickup.clear();entry.action=action;entry.pickup.visible=Boolean(action);
    if(action){
     if(!entry.models.has(action)){
      const model=fieldPackets.get(action)?.clone()||createDeskItem(action);model.rotation.set(action==='burger' ? .05 : model.userData.supply ? -Math.PI/2 : -1.24,0,-.14);model.updateMatrixWorld(true);
      if(!model.userData.propAsset)model.traverse(o=>{if(o.isMesh)ownGeo(o.geometry);});
      const minY=new T.Box3().setFromObject(model,true).min.y;
      entry.models.set(action,{model,baseY:-minY});
     }
     const {model,baseY}=entry.models.get(action);entry.baseY=baseY;entry.pickup.add(model);
    }
   }
   if(action){
    const t=Math.min(1,Math.max(0,(time-item.droppedAt)/VENDING_FALL_SECONDS)),back=(1-t)*.31;
    entry.pickup.position.set(entry.ground.x-sin*back,entry.ground.y+entry.baseY+.30*(1-t*t),entry.ground.z-cos*back);
   }
  }
 }
 let disposed=false;
 return{group,layout,cartPrint,coolerFoam,fieldPackets,vendingTargets,postTarget,colliders:layout.colliders,posts:layout.posts,board:layout.board,boardTarget,entrances:layout.entrances,entrance:layout.entrance,
  floorHeight:(x,z)=>playgroundFloorHeight(x,z,layout),
  update(time,stock={},posts=layout.posts,seed=0,use=null,visitor=null){setFieldVariant(seed);if(disposed)return;setPosts(posts);updateVisitor(visitor);group.userData.lastUpdate=Number.isFinite(time)?time:0;updateVending(group.userData.lastUpdate,stock,use);},
  diagnostics(){let triangles=0,meshes=0;group.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}});return{meshes,triangles,foodRulesDefined:false,seats:0,width:layout.bounds.width,length:layout.bounds.length,postCount:poles.count,sportsBars:layout.bars.length};},
  dispose(){if(disposed)return;disposed=true;poles.dispose();group.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();group.clear();}
 };
}
