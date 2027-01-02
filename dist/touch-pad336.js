// The icons use one stroke weight and a closed, high contrast silhouette.
// Keep the tap target intact when the item being held changes.
const glyphs={
 torch:'M5 25 15 15l-1-4 4-4 8 8-4 4-4-1-10 10Z M13 18l3 3 M19 2v2 M25 8l4-4 M28 13h3',
 gesture:'M16 3a13 13 0 1 1 0 26 13 13 0 1 1 0-26Z M9 12l4 2-4 1 M23 12l-4 2 4 1 M10 19q6 8 12 0Z',
 hand:'M9 16V7a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-6a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v8c0 5-3 7-4 9H12l-8-10c-1.6-2.6 1-4.6 3-3l2 2Z M13 23h7',
 back:'M14 6 4 15l10 9v-6c7 0 10 2 13 7 0-9-3-14-13-14Z',
 use:'M19 2 5 18h9l-2 12 15-18h-9Z',
 jump:'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M5 11l8 3 6-3 7-8 M15 13l2 6 6 1 2 6 M17 19l-5 4-5-2 M4 27h9 M5 16H2',
 run:'M21 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M6 14l5-4 7 2 4 5 6-3 M17 12l-5 7 7 3 2 6 M13 19l-5 6H2 M2 18h4',
 crawl:'M24 16a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M28 22h-7l-4-6H8l-2-5 M17 16l-6 5H3 M4 26h24',
 lift:'M12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M9 12l4-2 4 4 4-2 M13 11l-1 7 4 9 M12 18l-4 9 M22 8l4-4 4 4 M26 4v14',
 sit:'M11 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M11 14l2 5 8 1 2 7 M5 11l2 12h10 M8 23v5',
 bed:'M4 7v20 M28 27V16c0-2-1-3-3-3H15v7 M4 21h24 M10 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
 eraser:'M3 17 19 5l9 5v6L12 28 3 23Z M3 17l9 5 16-12 M12 22v6 M8 13l9 5 M12 10l9 5',
 chalk:'M10 21 23 4l5 4-13 17Z M11 22l-3 5 M20 8l5 4 M4 15l4-5 M11 8l3-4',
 food:'M4 14C5 2 27 2 28 14Z M4 18h6l4 3 4-3h10 M5 22q0 5 5 5h12q5 0 5-5 M12 10h.1m6-1h.1',
 drink:'M7 11h18l-2 17H9Z M5 10h22 M16 10l2-6 6-2 M12 17h8',
 broom:'M16 16 26 3 M12 13l8 6-3 10-14-10Z M10 17l-3 4 M13 20l-2 4',
 book:'M16 9Q10 5 4 7v17q6-2 12 2 6-4 12-2V7q-6-2-12 2v17 M8 12l4 1 M20 13l4-1',
 bag:'M5 10h22v17H5Z M11 10V5h10v5 M11 16h10',
 door:'M7 27V5h14v22 M12 7l14-4v26l-14-3Z M17 15v2 M4 27h8',
 bubble:'M14 26a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z M12 14l-2 2 M23 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M26 23h.1',
 toss:'M6 17a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z M7 12Q17-2 27 15 M19 14l9 2-1-9 M15 25h12',
 pencil:'M5 20 21 4l6 6-16 16-8 2Z M17 8l6 6 M5 20l6 6 M18 27h10',
 phone:'M10 3h12q2 0 2 2v22q0 2-2 2H10q-2 0-2-2V5q0-2 2-2Z M14 7h4 M15 25h2',
 play:'M9 4v24l18-12Z',
};
export function actionGlyph(key,label){
 if(key==='gesture')return 'gesture';
 if(key==='skill')return 'eraser';
 if(key==='crawl')return ({奔跑:'run',起身:'lift',坐起:'sit',躺下:'bed'})[label]||'crawl';
 if(key==='jump')return label==='起身'||label==='下床'?'lift':'jump';
 if(/起身|站起/.test(label))return 'lift';
 if(key==='q')return 'back';
 if(/抽屉|柜门|书包|储物/.test(label))return 'bag';
 if(/开门|关门|推门|拉门/.test(label))return 'door';
 if(/坐下|入座/.test(label))return 'sit';
 if(/吃|食材/.test(label))return 'food';
 if(/喝/.test(label))return 'drink';
 if(/粉笔/.test(label))return 'chalk';
 if(/投掷|扔|发射/.test(label))return 'toss';
 if(/泡泡|打嗝/.test(label))return 'bubble';
 if(/手机/.test(label))return 'phone';
 if(/阅读|看书|拿书|翻书|答案/.test(label))return 'book';
 if(/写|答题/.test(label))return 'pencil';
 if(/扫/.test(label))return 'broom';
 if(/播音器|播放|音乐|换歌/.test(label))return 'play';
 return key==='use'?'use':'hand';
}
function path(name){return '<path d="'+glyphs[name]+'"/>';}
export function touchIcon(name){
 return '<svg class="pad-glyph" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+path(name)+'</svg>';
}
export function setTouchFace(button,key,text){
 if(button._padLabel===text)return;
 button._padLabel=text;
 const name=actionGlyph(key,text);
 if(button._padGlyph!==name){
  button._padGlyph=name;
  if(button.lastElementChild)button.firstElementChild.innerHTML=path(name);
 }
 button.setAttribute('aria-label',text);
 // Long interaction prompts remain visible at the reticle, in full.
 const caption=button.lastElementChild||button;
 const short=/抽屉/.test(text)?(text.includes('关')?'关抽屉':'开抽屉'):
  /^变身/.test(text)?'变身':key==='skill'&&text.includes(' ')?text.split(' ').at(-1):text;
 const visible=short.length<=4?short:short.slice(0,2)+short.slice(-2);
 button.toggleAttribute?.('data-long',visible.length===4);
 caption.textContent=button.lastElementChild?visible:text;
}
export function stickAxes(x,y,radius){
 const d=Math.hypot(x,y),dead=radius*.09;
 if(d<=dead)return {side:0,forward:0};
 const speed=Math.min(1,(d-dead)/(radius-dead));
 // Leave a narrow straight-ahead zone without snapping diagonal movement.
 const side=Math.sign(x)*Math.max(0,Math.abs(x)-.085*d);
 const front=Math.sign(y)*Math.max(0,Math.abs(y)-.085*d);
 const k=speed/Math.hypot(side,front);
 return {side:side*k||0,forward:-front*k||0};
}
