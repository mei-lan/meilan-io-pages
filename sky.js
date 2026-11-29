'use strict';
const el = id => document.getElementById(id);
const land = el('land'), sky = el('sky');
const bg = land.getContext('2d', {alpha:false}), ctx = sky.getContext('2d');
const rad = Math.PI/180, tau = 2*Math.PI;
const nights=[
  {name:'Ubehebe Crater',note:'craterNote',observer:new Astronomy.Observer(37.00956422,-117.45491204,803),
   start:Date.parse('2019-03-28T22:00:00-07:00'),zone:'America/Los_Angeles',locale:'en-US',bearing:76,elevation:29},
  {name:'Brihuega',note:'fieldPhotos',observer:new Astronomy.Observer(40.78920,-2.85119,1036.35),
   eclipsePeak:Date.parse('2026-08-12T20:31:27.646+02:00'),start:Date.parse('2026-08-12T20:00:00+02:00'),zone:'Europe/Madrid',locale:'en-GB',bearing:283.67437,perseids:true},
];
for(const night of nights){
  night.dateFormat=new Intl.DateTimeFormat('en-US',{timeZone:night.zone,month:'short',day:'numeric',year:'numeric'});
  night.timeFormat=new Intl.DateTimeFormat(night.locale,{timeZone:night.zone,hour:'numeric',minute:'2-digit',hour12:true});
}
let scene=nights[0];
const sin = Math.sin, cos = Math.cos, atan2 = Math.atan2;
const clamp = (x,lo,hi) => Math.min(Math.max(lo,x),hi);
const wrap = a => (a%tau+tau)%tau;
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const rotateY = (v,a) => [cos(a)*v[0]+sin(a)*v[2],v[1],-sin(a)*v[0]+cos(a)*v[2]];
const rotateZ = (v,a) => [cos(a)*v[0]-sin(a)*v[1],sin(a)*v[0]+cos(a)*v[1],v[2]];
const lights={Sun:true,Moon:true};
let azimuth=scene.bearing*rad, altitude=(scene.elevation ?? 0)*rad, width, height, scale, frame=0, lastBg=0;
let dragging=null, moved=false, selected=null, textures=null, visible=[];
const stars = catalog.map(([ra,dec,mag,color,name])=>{
  const a=ra*rad,d=dec*rad;
  const tone=clamp((color+.15)/1.8,0,1);
  const rgb=[Math.round(203+52*tone),Math.round(222-6*tone),Math.round(255-64*tone)];
  return {v:[cos(d)*cos(a),cos(d)*sin(a),sin(d)],ra,dec,mag,name,rgb:rgb.join(','),size:.37+2.2*Math.pow(.72,mag+1.5),brightness:clamp(1.35*Math.pow(.80,mag-1),.13,1)};
});
function camera(now){
  const lat=scene.observer.latitude*rad,longitude=scene.observer.longitude;
  const jd=now/86400000+2440587.5,days=jd-2451545,t=days/36525;
  const lst=wrap((280.46061837+360.98564736629*days+.000387933*t*t+longitude)*rad);
  const e=[-sin(lst),cos(lst),0],n=[-sin(lat)*cos(lst),-sin(lat)*sin(lst),cos(lat)],u=[cos(lat)*cos(lst),cos(lat)*sin(lst),sin(lat)];
  // Inverse IAU 1976 precession maps the equator of date back to catalog J2000.
  const z=(2306.2181*t+1.09468*t*t+.018203*t*t*t)*rad/3600;
  const zeta=(2306.2181*t+.30188*t*t+.017998*t*t*t)*rad/3600;
  const theta=(2004.3109*t-.42665*t*t-.041833*t*t*t)*rad/3600;
  const toCatalog=h=>rotateZ(rotateY(rotateZ(e.map((_,i)=>e[i]*h[0]+n[i]*h[1]+u[i]*h[2]),-z),theta),-zeta);
  const right=[cos(azimuth),-sin(azimuth),0];
  const up=[-sin(altitude)*sin(azimuth),-sin(altitude)*cos(azimuth),cos(altitude)];
  const forward=[cos(altitude)*sin(azimuth),cos(altitude)*cos(azimuth),sin(altitude)];
  return {right,up,forward,eq:[right,up,forward].map(toCatalog),local:[[1,0,0],[0,1,0],[0,0,1]].map(toCatalog)};
}
async function readTexture(path){
  const img=new Image();img.src=path;await img.decode();
  const w=img.naturalWidth,h=img.naturalHeight;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  try{
    const context=c.getContext('2d');context.drawImage(img,0,0,w,h);
    return {w,h,data:context.getImageData(0,0,w,h).data};
  }finally{
    // Release the scratch backing store before decoding more panoramas on mobile.
    c.width=c.height=0;
  }
}
function resize(){
  const dpr=Math.min(devicePixelRatio||1,2);
  if(width===sky.clientWidth && height===sky.clientHeight &&
     sky.width===Math.round(width*dpr) && sky.height===Math.round(height*dpr))return;
  const atOpening=width===undefined || (!tracking && !slew && azimuth===scene.bearing*rad && altitude===scene.elevation*rad);
  width=sky.clientWidth;height=sky.clientHeight;
  sky.width=Math.round(width*dpr);sky.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  scale=Math.max(height/(2*Math.tan(84*rad/4)),width/(2*Math.tan(142*rad/4)));
  nights[1].elevation=fieldOpeningElevation();
  if(atOpening)altitude=scene.elevation*rad;
  lastBg=0;schedule();
}
// Integrate the terrain silhouette across the viewport using the same
// stereographic rays and horizon samples as the sky renderer.
function openingSkyFraction(bearing,elevation,horizon){
  const columns=64, pitch=elevation*rad;
  const up=sin(pitch),forward=cos(pitch);
  let total=0;
  for(let column=0;column<columns;column++){
    const x=((column+.5)/columns-.5)*width/scale;
    let top=0,bottom=1;
    for(let step=0;step<11;step++){
      const row=(top+bottom)/2;
      const y=(.5-row)*height/scale, squared=x*x+y*y;
      const north=(1-squared)*forward-2*y*up;
      const az=bearing*rad+atan2(2*x,north);
      const vertical=((1-squared)*up+2*y*forward)/(1+squared);
      if(vertical>sin(skyline(az,horizon)))top=row;else bottom=row;
    }
    total+=(top+bottom)/2;
  }
  return total/columns;
}
function fieldOpeningElevation(){
  const [crater,field]=nights;
  const target=openingSkyFraction(crater.bearing,crater.elevation,rim);
  let low=0,high=45;
  for(let step=0;step<12;step++){
    const pitch=(low+high)/2;
    if(openingSkyFraction(field.bearing,pitch,fieldRim)<target)low=pitch;else high=pitch;
  }
  return (low+high)/2;
}
function skyline(az,horizon=scene.perseids?fieldRim:rim){
  const x=wrap(az)/tau*horizon.length-.5,i=Math.floor(x),f=x-i;
  return ((1-f)*horizon[i&(horizon.length-1)]+f*horizon[(i+1)&(horizon.length-1)])*rad;
}
function render(){
  frame=0;if(document.hidden||!textures)return;
  stepTravel();
  if(timeSpeed && performance.now()-lastClockPaint>100)updateClock();
  const now=sceneTime();
  updateView(now);
  const cam=camera(now),[r,u,f]=cam.eq;
  const moon=moonAt(now),sun=solarAt(now);
  const moonCamera=[dot(moon.dir,cam.right),dot(moon.dir,cam.up),dot(moon.dir,cam.forward)];
  if(!lastBg||Math.abs(now-lastBg)>(sun.eclipse?1000:8000)){backdrop(cam,moon,sun);lastBg=now;}
  ctx.clearRect(0,0,width,height);visible=[];
  if(sun.night>.001)for(const star of stars){
    const front=dot(star.v,f);if(front<-.2)continue;
    const xx=dot(star.v,r),yy=dot(star.v,u),k=scale/(1+front),x=width/2+k*xx,y=height/2-k*yy;
    if(x<0||x>width||y<0||y>height)continue;
    const z=yy*cam.up[2]+front*cam.forward[2];if(z<=0)continue;
    const az=atan2(xx*cam.right[0]+yy*cam.up[0]+front*cam.forward[0],xx*cam.right[1]+yy*cam.up[1]+front*cam.forward[1]);
    if(z<sin(skyline(az)))continue;
    const separation=xx*moonCamera[0]+yy*moonCamera[1]+front*moonCamera[2];
    if(separation>cos(moon.radius))continue;
    const extra=excessLight(moon,separation,z);
    // A sky-background-limited detection threshold scales with sqrt(brightness).
    const magnitudeLoss=1.25*Math.log10(1+extra)+sun.magLoss;
    const visibility=clamp((7.65-star.mag-magnitudeLoss)/.4,0,1);
    if(visibility===0)continue;
    const opacity=star.brightness*sun.night*(.65+.35*z)*visibility/Math.sqrt(1+extra*.16);
    if(star.mag<2.3){const halo=ctx.createRadialGradient(x,y,0,x,y,star.size*4);halo.addColorStop(0,`rgba(${star.rgb},${opacity*.47})`);halo.addColorStop(.3,`rgba(${star.rgb},${opacity*.15})`);halo.addColorStop(1,`rgba(${star.rgb},0)`);ctx.fillStyle=halo;ctx.fillRect(x-star.size*4,y-star.size*4,star.size*8,star.size*8);}
    ctx.fillStyle=`rgba(${star.rgb},${opacity})`;ctx.beginPath();ctx.arc(x,y,star.size,0,tau);ctx.fill();visible.push({star,x,y});
  }
  const figureLabel=selected?.kind==='Constellation'?drawFigure(selected,cam):null;
  drawPlanets(now,cam,moon,sun);
  if(lights.Sun)drawSolarDisk(cam,sun);
  if(lights.Moon){ctx.save();ctx.globalAlpha=.60+.40*sun.night;drawMoon(cam,moon);ctx.restore();}
  const lunarPoint = project(moon.dir,cam);
  if(lights.Moon && lunarPoint && moon.alt >= skyline(moon.az))visible.push({star:moonTarget,...lunarPoint});
  updateCallout(now,cam,figureLabel);
  updateHover();
  if(slew || timeSpeed || timeTravel)schedule();
}
function schedule(){if(!frame)frame=requestAnimationFrame(render);}
function turn(da,de){stopTravel();tracking=false;slew=null;azimuth=wrap(azimuth+da);altitude=clamp(altitude+de,-Math.PI/2,Math.PI/2);lastBg=0;schedule();}
// Two-finger trackpad scrolling pans the same view as a drag.
const dismissBody=el('dismissBody');
function panWheel(e){
  if(e.ctrlKey)return;
  e.preventDefault();
  const unit=e.deltaMode===1?16:e.deltaMode===2?height:1;
  turn(e.deltaX*unit/scale,-e.deltaY*unit/scale);
}
for(const surface of [sky,dismissBody])surface.addEventListener('wheel',panWheel,{passive:false});
sky.onpointerdown=dismissBody.onpointerdown=e=>{if(dragging||e.button!==0)return;dragging={onRing:e.currentTarget===dismissBody,id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};moved=false;sky.setPointerCapture(e.pointerId);};
sky.onpointermove=e=>{if(!dragging||e.pointerId!==dragging.id)return;if(!moved&&Math.hypot(e.clientX-dragging.startX,e.clientY-dragging.startY)<4)return;moved=true;sky.classList.add('dragging');turn((dragging.x-e.clientX)*2/scale,(e.clientY-dragging.y)*2/scale);dragging.x=e.clientX;dragging.y=e.clientY;};
// A click or tap picks the nearest named body within 28px, the same for a mouse
// as for a finger. Undefined means the point is on the ground, which leaves the selection alone.
function pickSkyObject({clientX,clientY}){
  if(!clearOfRim(viewRay(camera(sceneTime()),clientX,clientY)))return;
  let best=28,hit=null;
  for(const {star,x,y} of visible){
    if(!star.name)continue;
    const distance=Math.hypot(x-clientX,y-clientY);
    if(distance<=best){best=distance;hit=star;}
  }
  return hit;
}
// The pointing hand shows what a click would select, including while the sky turns under a still mouse.
let hoverPoint=null;
function updateHover(){
  sky.classList.toggle('overBody',!!hoverPoint && !moved && !!pickSkyObject(hoverPoint));
}
sky.addEventListener('pointermove',e=>{
  hoverPoint=e.pointerType==='touch'?null:{clientX:e.clientX,clientY:e.clientY};
  updateHover();
});
sky.addEventListener('pointerleave',()=>{hoverPoint=null;updateHover();});
function release(e){if(!dragging||e.pointerId!==dragging.id)return;
  if(!moved && e.type==='pointerup' && dragging.onRing){
    dismissSelection();
  }else if(!moved && e.type==='pointerup'){
    const hit=pickSkyObject(e);
    if(hit!==undefined)choose(hit===selected ? null : hit,false);
  }
  dragging=null;moved=false;sky.classList.remove('dragging');lastBg=0;schedule();
}
sky.onpointerup=release;sky.onpointercancel=release;sky.onlostpointercapture=release;
function resetView(){choose(null,false);azimuth=scene.bearing*rad;altitude=scene.elevation*rad;lastBg=0;schedule();}
sky.onkeydown=e=>{if(e.key==='Home'){e.preventDefault();resetView();}if(e.key==='Escape'){choose(null,false);}};
function tick(){if(document.hidden)return;updateClock();schedule();}
window.addEventListener('resize',resize);
function refreshViewport(){if(!document.hidden){lastBg=0;resize();tick();}}
document.addEventListener('visibilitychange',refreshViewport);
window.addEventListener('pageshow',refreshViewport);
window.addEventListener('DOMContentLoaded',()=>{
new ResizeObserver(resize).observe(sky);
resize();tick();setInterval(tick,1000);
Promise.all([readTexture('assets/milkyway.jpg'),readTexture('assets/terrain-day.webp'),readTexture('assets/terrain-normal.webp'),readTexture('assets/brihuega.webp'),readTexture('assets/brihuega-day.webp'),readTexture('assets/brihuega-normal.webp')]).then(images=>{textures=prepareTextures(images);syncMeteorMode();schedule();}).catch(()=>{el('loadError').hidden=false;el('loadError').textContent='Couldn’t load the sky. Reload to try again.';});
});
