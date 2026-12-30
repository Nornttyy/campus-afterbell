// Heights are measured from the supporting floor (including raised tiers).
// Both simulation and drawing use the same prone envelope.
const bodyMaxY=.69;
export const CRAWL_TUNING=Object.freeze({
 speed:.55,eyeHeight:.335,bodyMinY:.025,bodyMaxY,aimHeight:.35,
 clearance:bodyMaxY+.02,transition:.1,handDrop:.035
});

// Movement proxies can start at ground level for standing players. Only
// measured passages opt in. Keep support posts, ladders and walls solid.
export const fitsCrawlHeight=gap=>Number.isFinite(gap)&&gap+1e-7>=bodyMaxY;

// One full left/right cycle is measured in metres. A planted hand moves
// back by exactly the distance travelled, before recovering above the floor.
export const CRAWL_GAIT=Object.freeze({stride:.32,stance:.60});
export const CRAWL_CYCLE=CRAWL_GAIT.stride/CRAWL_GAIT.stance;
export function crawlContact(phase){
 const {stride,stance}=CRAWL_GAIT;
 const p=phase-Math.floor(phase);
 if(p<stance)return {sweep:stride*.5-p*CRAWL_CYCLE,lift:0};
 const u=(p-stance)/(1-stance),u2=u*u,u3=u2*u,m=-(1-stance)*CRAWL_CYCLE;
 return {sweep:(2*u3-3*u2+1)*(-stride*.5)+(u3-2*u2+u)*m+(-2*u3+3*u2)*(stride*.5)+(u3-u2)*m,
  lift:Math.sin(Math.PI*u)**2};
}


// The contact point on the delivered first-person palm is 47 mm below
// its wrist. Match the support cycle used by the visible student rig.
export function crawlWrist(sign,phase,movement){
 const drive=Math.min(1,Math.max(0,movement)*1.4/CRAWL_TUNING.speed);
 const contact=crawlContact(phase+(sign<0?0:.5)),lift=contact.lift*drive;
 return {
  x:sign*(.284+.016*lift),y:.047+CRAWL_TUNING.handDrop-CRAWL_TUNING.eyeHeight+.054*lift,
  z:-.498-drive*contact.sweep,pitch:-1.63+.24*lift,roll:sign*(.14+.075*lift),
  curl:.12+.11*lift,flat:.76-.35*lift
 };
}
