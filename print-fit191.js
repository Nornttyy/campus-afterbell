// Fit the complete printed sheet into its available wall or noticeboard area.
export function fitPrint(width,height,aspect){
 const fittedWidth=Math.min(width,height*aspect);
 return [fittedWidth,fittedWidth/aspect];
}
