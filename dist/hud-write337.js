// A repeated textContent setter still replaces the text node. Repeating a
// hidden/disabled setter also invalidates selector matching in mobile browsers.
// Compare the live DOM value so settings and accessibility updates are preserved.
export function field(node,key,value){
 if(node[key]!==value)node[key]=value;
}
export function text(node,value){
 field(node,'textContent',String(value));
}
export function attribute(node,key,value){
 const next=String(value);
 if(node.getAttribute?.(key)!==next)node.setAttribute(key,next);
}
