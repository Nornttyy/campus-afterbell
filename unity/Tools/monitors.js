(async()=>{
 const c=w.screenContent,T=w.THREE,head={layouts:[]};
 const save=async(key,canvas)=>writePose('pc-'+key+'.png',canvas.toDataURL().split(',')[1]);
 const json=async(key,data)=>writePose(key,btoa(unescape(encodeURIComponent(JSON.stringify(data)))));
 let panel;
 const old=c.update.bind(c);
 c.update=(...args)=>{panel=args;return old(...args);};
 function screen(id,s){
   s.updateWorldMatrix(true,false);
   const {width,height}=s.geometry.parameters;
   if(!width||!height)throw Error(s.name+' '+s.geometry.type+' not flat');
   const xyz=(x,y)=>new T.Vector3(x*width,y*height,.002).applyMatrix4(s.matrixWorld).toArray();
   return {id,bl:xyz(-.5,-.5),br:xyz(.5,-.5),tl:xyz(-.5,.5)};
 }
 for(const seed of [72,73,74]){
  await load('computer',seed);
  const [state,screens,prof,office]=panel;
  const panels=[...screens].map(([id,s])=>screen(id,s));
  if(prof)panels.push(screen(-1,prof));
  console.log(seed,panels.length,'seats',state.seats.length,'office',office?.size,JSON.stringify(panels[0]));
  head.layouts.push({key:seed===73?'computer':'computer-'+seed,panels});
 }
 const d=c.diagnostics();
 if(d.screenshots.length!==2)throw Error('missing app images '+JSON.stringify(d));
 await save('desktop',c.materialFor(0,{}).map.image);
 for(let index=0;index<7;index++){
    const mat=c.materialFor(0,{active:true,app:'desktop',selectedApp:index});
    const copy=document.createElement('canvas');copy.width=131;copy.height=80;
    const col=+(index>3&&index!==5),row=[0,1,3,2,1,4,0][index];
    copy.getContext('2d').drawImage(mat.map.image,10+col*138,6+row*82,131,80,0,0,131,80);
    await save('pick'+index,copy);
 }
 for(const app of ['photoshop','unity'])await save(app,c.materialFor(0,{active:true,app}).map.image);
 const one={},desk={},screens=new Map([[0,one]]);
 for(let f=0;f<8;f++){
  c.update({students:[],stage:'seating',sceneElapsed:(f+.01)/5},screens,desk);
  await save('boot'+f,one.material.map.image);
 }
 const alphabet=Array.from(new Set(' 0123456789ASDEQ/!得分点击重玩黄金矿工金币秒第矿区确认键或向下放钩本轮采矿结束再来一局俄罗斯方块已消行下一块左右移动　向上旋转向下加速确认到底方块堆满了剩余生命剩余砖块全部击破！挑战结束发射返回桌面课堂电脑正在玩游戏'));
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const ct=canvas.getContext('2d');ct.font='bold 52px "PingFang SC",system-ui,sans-serif';ct.fillStyle='#fff';ct.fillRect(1010,493,12,12);
 ct.textAlign='center';ct.textBaseline='alphabetic';
 head.chars=alphabet.map((ch,i)=>{ct.fillText(ch,32+64*(i%16),50+64*Math.floor(i/16));return {ch,w:ct.measureText(ch).width};});
 if(alphabet.length>=127)throw Error('extend atlas');
 await save('type',canvas);await json('monitors.json',head);
 console.log('displays',d.screenshots.join(','),head.chars.length);
})()
