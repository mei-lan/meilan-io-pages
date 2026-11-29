// Synthetic meteors follow short great-circle arcs fixed to the local sky.
const meteorCanvas = el('meteors');
const trails = meteorCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let meteors = [], animation = 0, ambientTimer;
// This monotonic clock changes speed with the sky and survives timeline wraps.
let meteorEpoch=performance.now(), elapsedAtEpoch=0, meteorRate=1;
let previousPaint=0, nextArrival=Infinity, canvasHasTrails=false;
function meteorTime(real=performance.now()){
  return elapsedAtEpoch+Math.max(0,real-meteorEpoch)*meteorRate;
}
function perseidNight(){
  if(!scene.perseids)return false;
  const date=new Date(sceneTime()),month=date.getUTCMonth(),day=date.getUTCDate();
  return (month===6 && day>=17) || (month===7 && day<=24);
}
function syncMeteorLabel(){
  const button=el('meteorButton'),label=perseidNight()?'Make a Perseid':'Make a shooting star';
  if(button.title!==label){
    button.title=label;
    button.setAttribute('aria-label',label);
  }
}
function viewRay(cam, x, y) {
  const s = (x-width/2)/scale, v = (height/2-y)/scale;
  const r2 = s*s+v*v;
  return cam.forward.map((n,i) => (2*s*cam.right[i]+2*v*cam.up[i]+(1-r2)*n)/(1+r2));
}
function clearOfRim(dir) {
  return dir[2] > Math.sin(skyline(Math.atan2(dir[0],dir[1])));
}
// 2026 IMO shower calendar: Perseid radiant near maximum, RA 48°, Dec +58°.
const perseidRadiant=equatorialVector([48,58]);
function perseidPath(cam,mid,travelScale,strength){
  // A small spread in the stream gives trails distinct but converging back-traces.
  const radiant=cam.local.map(axis=>dot(axis,perseidRadiant));
  const origin=normal(radiant.map(x=>x+(Math.random()-.5)*.025));
  const alignment=clamp(dot(mid,origin),-1,1);
  const tangent=mid.map((x,i)=>alignment*x-origin[i]);
  const projection=Math.hypot(...tangent);
  if(projection<.08)return null;
  const direction=tangent.map(x=>x/projection);
  const arc=(20+Math.random()*14+12*strength)*rad*projection*travelScale;
  const sample=angle=>mid.map((x,i)=>x*cos(angle)+direction[i]*sin(angle));
  return [sample(-arc/2),sample(arc/2)];
}
// Approximate single-observer hourly rates under dark skies. The 2026 AMS
// outlook puts the Perseids near 40/hour before dawn on the peak night.
function visibleMeteorRate(now,cam,shower){
  const darkness=solarAt(now).night;
  if(shower){
    const radiantHeight=Math.max(0,dot(cam.local[2],perseidRadiant));
    const date=new Date(now);
    const peak=Date.UTC(date.getUTCFullYear(),7,13);
    const daysFromPeak=Math.abs(now-peak)/86400000;
    return 50*radiantHeight*Math.pow(.5,daysFromPeak/3)*darkness**3;
  }
  const solarHour=(now/3600000+scene.observer.longitude/15)%24;
  // Sporadic activity is weakest in the evening and strongest before dawn.
  return (5+3*Math.cos((solarHour-6)*Math.PI/12))*darkness**3;
}
function launchMeteor(manual,birth=meteorTime()) {
  if (document.hidden || !textures) return;
  const now = sceneTime(), cam = camera(now), moon = moonAt(now);
  const shower=perseidNight();
  // Thin randomly timed candidate arrivals against the current sky conditions.
  if(!manual && Math.random()*candidateHourlyRate()>=visibleMeteorRate(now,cam,shower))return;
  // Most naked-eye Perseids are pale. The brighter few show much clearer color.
  const strength=shower?(manual ? .4+.6*Math.random():Math.random()**2):0;
  // Compose the trail inside the current view, even when most of it is crater wall.
  for (let attempt=0; attempt<24; attempt++) {
    const centerX = width*(.24+.52*Math.random());
    const centerY = height*(.10+.49*Math.random());
    const reducedTravel = reducedMotion.matches && !manual ? .65 : 1;
    let path;
    if(shower){
      path=perseidPath(cam,viewRay(cam,centerX,centerY),reducedTravel,strength);
    }else{
      const span=Math.min(width,height)*(.13+.14*Math.random())*reducedTravel;
      const angle=(.18+.63*Math.random())*Math.PI/2;
      const dx=span*Math.cos(angle)*(Math.random()<.5?-1:1),dy=span*Math.sin(angle);
      path=[viewRay(cam,centerX-dx/2,centerY-dy/2),viewRay(cam,centerX+dx/2,centerY+dy/2)];
    }
    if(!path)continue;
    const [start,end]=path;
    if (!clearOfRim(start) || !clearOfRim(end)) continue;
    const mid = normal(start.map((n,i)=>n+end[i]));
    const wash = excessLight(moon,dot(moon.dir,mid),mid[2]);
    const attenuation = 1/Math.sqrt(1+.025*wash);
    const intensity = manual ? Math.max(.75, 1.35*attenuation) : (.4+Math.random()*.85)*attenuation;
    const meteor={start,end,birth,intensity,duration:650+Math.random()*540,
      tailLength:.17+Math.random()*.16,width:1,trainMs:0};
    if(shower){
      meteor.strength=strength;
      meteor.duration=460+Math.random()*360+170*strength;
      meteor.width=1.3+strength*.95;
      meteor.tailLength=.32+Math.random()*.17;
      meteor.intensity*=1.1+.65*strength;
      if(strength>.9){
        meteor.trainMs=1600+Math.random()*2200;
        meteor.trainPhase=Math.random()*2*Math.PI;
        // A crosswind in local sky coordinates keeps the afterglow in place
        // when the observer pans, while letting it drift across the flight path.
        const side=normal([start[1]*end[2]-start[2]*end[1],
          start[2]*end[0]-start[0]*end[2],start[0]*end[1]-start[1]*end[0]]);
        const windSpeed=(Math.random()<.5?-1:1)*(.12+.08*Math.random())*rad;
        meteor.wind=side.map(value=>value*windSpeed);
      }
    }
    meteors.push(meteor);
    if(manual)requestMeteorFrame();
    return;
  }
  // When the camera faces a wall, lift a manual preview into open sky.
  if (manual && altitude < 55*rad) {
    turn(0,55*rad-altitude);
    launchMeteor(true);
  }
}
function trailPoint(m,t,cam,drift=0){
  const ray=normal(m.start.map((n,k)=>n*(1-t)+m.end[k]*t+(drift?m.wind[k]*drift:0)));
  const front=dot(ray,cam.forward);
  if(front<-.2 || !clearOfRim(ray))return null;
  const k=scale/(1+front);
  return {x:width/2+k*dot(ray,cam.right),y:height/2-k*dot(ray,cam.up)};
}
function drawTrain(m,elapsed,cam){
  const end=Math.min(1,elapsed/m.duration);
  let previous=null;
  trails.lineCap='round';
  for(let i=0;i<=48;i++){
    const t=Math.min(i/48,end);
    const age=Math.max(0,elapsed-t*m.duration);
    const shear=.85+.50*Math.sin(7*t+m.trainPhase);
    const point=trailPoint(m,t,cam,age/1000*shear);
    // Denser pockets stay luminous longer. Each starts dispersing as soon
    // as the meteor passes it, including while the head is still in flight.
    const density=.6+.25*Math.sin(13*t+m.trainPhase)+.15*Math.cos(23*t-m.trainPhase);
    const progress=Math.min(1,age/(m.trainMs*(.4+.6*density)));
    if(previous && point && progress<1){
      const spread=Math.sqrt(age/1000);
      const width=.9+1.7*spread;
      const glow=m.intensity*Math.sin(Math.PI*t)*(.2+.25*density)*(1-progress)**1.5/width;
      trails.beginPath();
      trails.moveTo(previous.x,previous.y);
      trails.lineTo(point.x,point.y);
      trails.lineWidth=width*2.4;
      trails.strokeStyle='rgba(162,196,179,'+glow*.18+')';
      trails.stroke();
      trails.lineWidth=width;
      trails.strokeStyle='rgba(181,215,195,'+glow+')';
      trails.stroke();
    }
    previous=point;
    if(t===end)break;
  }
}
// A near-white streak with a green onset. Only the brightest flights take
// on a late blush and a white tip, as seen in long-exposure photographs.
function perseidColor(strength,t,tip){
  const green=(.18+.82*strength)*(1-.78*smooth(.48,.82,t));
  const blush=smooth(.70,.96,strength)*smooth(.52,.78,t);
  const whiteTip=1-.66*tip**4;
  return [240-(125*green-12*blush)*whiteTip,
    244+(9*green-57*blush)*whiteTip,
    242-(50*green+18*blush)*whiteTip].map(Math.round).join(',');
}
function paintMeteors(real) {
  animation=0;
  if(document.hidden || !textures)return;
  const now=meteorTime(real);
  // A stalled or backgrounded tab should never replay a backlog of flashes.
  const frameStart=Math.max(previousPaint,now-1000*meteorRate);
  previousPaint=now;
  if(nextArrival<frameStart)nextArrival=frameStart+meteorInterval();
  while(nextArrival<=now){
    launchMeteor(false,nextArrival);
    nextArrival+=meteorInterval();
  }
  if(!meteors.length && !canvasHasTrails){
    armMeteorTimer();
    return;
  }
  if (meteorCanvas.width!==sky.width || meteorCanvas.height!==sky.height) {
    meteorCanvas.width=sky.width; meteorCanvas.height=sky.height;
  }
  trails.setTransform(sky.width/width,0,0,sky.height/height,0,0);
  trails.clearRect(0,0,width,height);
  const cam=camera(sceneTime());
  canvasHasTrails=meteors.length>0;
  for (const m of meteors) {
    const age=Math.max(0,(now-m.birth)/m.duration);
    if(m.trainMs && now<m.birth+m.duration+m.trainMs)drawTrain(m,now-m.birth,cam);
    const startAge=clamp((frameStart-m.birth)/m.duration,0,1);
    if(startAge>=1)continue;
    // Integrate the path swept during this frame, including sub-frame flights.
    const head=Math.min(1,age);
    const tail=Math.max(0,startAge-m.tailLength);
    const sampleAge=(startAge+head)/2;
    // Emission dies away during flight. The head keeps moving until invisible.
    const rise=clamp(sampleAge/.16,0,1), burn=clamp((1-sampleAge)/.55,0,1);
    const fade=rise*rise*(3-2*rise)*burn*burn*(3-2*burn);
    let previous=null;
    for (let i=0;i<=24;i++) {
      const t=tail+(head-tail)*i/24;
      const point=trailPoint(m,t,cam);
      if(!point){previous=null;continue;}
      const {x,y}=point;
      if (previous) {
        const intensity=Math.min(1,m.intensity*fade*(i/24)**1.6);
        const rgb=m.strength===undefined?'223,235,247':perseidColor(m.strength,t,i/24);
        trails.strokeStyle='rgba('+rgb+','+intensity+')';
        trails.lineWidth=(.35+1.25*(i/24)*Math.sqrt(fade))*m.width; trails.lineCap='round';
        trails.beginPath();trails.moveTo(previous.x,previous.y);trails.lineTo(x,y);trails.stroke();
      }
      previous={x,y};
    }
  }
  meteors=meteors.filter(m=>now<m.birth+m.duration+m.trainMs);
  if(canvasHasTrails)requestMeteorFrame(); // Clear the final exposure on the next frame.
  armMeteorTimer();
}
function candidateHourlyRate(){
  return scene.perseids?50:8;
}
function meteorInterval(){
  return Math.max(1,-Math.log1p(-Math.random())*3600000/candidateHourlyRate());
}
function requestMeteorFrame(){
  if(!animation)animation=requestAnimationFrame(paintMeteors);
}
function armMeteorTimer(){
  clearTimeout(ambientTimer);
  if(document.hidden || !textures)return;
  if(meteorRate>1 || meteors.length)requestMeteorFrame();
  else ambientTimer=setTimeout(requestMeteorFrame,Math.max(0,nextArrival-meteorTime()));
}
function scheduleMeteor(){
  nextArrival=meteorTime()+meteorInterval();
  armMeteorTimer();
}
el('meteorButton').onclick=()=>{soundControl();launchMeteor(true);};
function clearMeteors(){
  meteors=[];cancelAnimationFrame(animation);animation=0;
  previousPaint=meteorTime();canvasHasTrails=false;
  trails.setTransform(1,0,0,1,0,0);trails.clearRect(0,0,meteorCanvas.width,meteorCanvas.height);
}
function syncMeteorMode(){
  syncMeteorLabel();
  el('meteorButton').disabled=!textures;
  const rate=timeSpeed || 1;
  if(rate!==meteorRate){
    const real=performance.now();
    elapsedAtEpoch=meteorTime(real);
    meteorEpoch=real;
    meteorRate=rate;
  }
  armMeteorTimer();
}
document.addEventListener('visibilitychange',()=>{
  clearMeteors();
  scheduleMeteor();
});
scheduleMeteor();
