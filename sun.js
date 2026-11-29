'use strict';
const sunTarget={name:'Sun',kind:'Sun',mag:-26.74};
const smooth=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t);};
// Clear desert sky colors at the zenith, away from the Sun at the horizon,
// and toward the Sun at the horizon. Interpolate continuously in solar altitude.
const skyColors=[
  [-18,[8,13,25],[31,25,38],[42,35,48]],
  [-12,[13,24,49],[44,44,64],[100,74,85]],
  [-6,[30,53,95],[96,93,121],[211,133,104]],
  [-2,[53,85,139],[145,135,153],[249,163,102]],
  [2,[64,108,169],[172,166,172],[255,196,132]],
  [9,[60,119,187],[177,194,206],[252,221,179]],
  [25,[41,108,185],[176,202,222],[226,227,221]],
  [75,[31,99,179],[186,210,226],[211,222,229]]
];
// Angular overlap of two circular disks, using topocentric directions and radii.
function eclipseAt(date,sun,radius,refraction){
  const moon=bodyAtSite('Moon',date);
  const lunarRadius=Math.asin(1737.4/(moon.distance*Astronomy.KM_PER_AU));
  const distance=Math.acos(clamp(dot(sun.dir,moon.dir),-1,1));
  if(distance>=radius+lunarRadius)return null;
  let area;
  if(distance<=Math.abs(radius-lunarRadius)){
    area=Math.PI*Math.min(radius,lunarRadius)**2;
  }else{
    const chord=(distance*distance+radius*radius-lunarRadius*lunarRadius)/(2*distance);
    area=radius*radius*Math.acos(clamp(chord/radius,-1,1))
      +lunarRadius*lunarRadius*Math.acos(clamp((distance-chord)/lunarRadius,-1,1))
      -distance*Math.sqrt(Math.max(0,radius*radius-chord*chord));
  }
  // Apply the same local refraction shift to both limbs.
  const alt=moon.alt+refraction;
  return {covered:clamp(area/(Math.PI*radius*radius),0,1),cosRadius:cos(lunarRadius),
    dir:[cos(alt)*sin(moon.az),cos(alt)*cos(moon.az),sin(alt)]};
}
let lastSun;
function solarAt(now){
  const second=Math.floor(now/1000);
  if(lastSun?.second===second)return lastSun;
  const date=new Date(now),geometric=bodyAtSite('Sun',date);
  const degrees=geometric.alt/rad;
  const alt=geometric.alt+Astronomy.Refraction('normal',degrees)*rad;
  const dir=[cos(alt)*sin(geometric.az),cos(alt)*cos(geometric.az),sin(alt)];
  let i=0;while(i<skyColors.length-2 && degrees>skyColors[i+1][0])i++;
  const lo=skyColors[i],hi=skyColors[i+1],t=smooth(lo[0],hi[0],degrees);
  const color=j=>lo[j].map((c,k)=>c+(hi[j][k]-c)*t);
  lastSun={...geometric,second,geometric,alt,dir,degrees,
    radius:Math.asin(695700/(geometric.distance*Astronomy.KM_PER_AU)),
    zenith:color(1),horizon:color(2),warm:color(3),
    skyMix:smooth(-18,-2,degrees),groundMix:smooth(-14,2,degrees),
    ambient:.17+.58*smooth(-10,18,degrees),direct:.62*smooth(-1,9,degrees),
    green:.77+.23*smooth(1,18,degrees),blue:.52+.48*smooth(1,21,degrees),
    night:1-smooth(-18,-.5,degrees),magLoss:2.4*smooth(-18,-6,degrees)+6*smooth(-10,0,degrees)+4.6*smooth(-2,8,degrees)};
  if(lights.Sun && lights.Moon && degrees> -1){
    const eclipse=eclipseAt(date,geometric,lastSun.radius,alt-geometric.alt);
    if(eclipse){
      lastSun.eclipse=eclipse;
      const exposed=1-eclipse.covered;
      // Approximate human visual adaptation; totality retains a twilight sky.
      const daylight=exposed**.35;
      lastSun.skyMix*=.09+.91*daylight;
      lastSun.groundMix*=.08+.92*daylight;
      lastSun.direct*=exposed;
      lastSun.night=Math.max(lastSun.night,.45*(1-daylight)**3);
      lastSun.magLoss=Math.max(3,lastSun.magLoss*(.28+.72*daylight));
    }
  }
  if(!lights.Sun)Object.assign(lastSun,{skyMix:0,groundMix:0,direct:0,night:1,magLoss:0});
  return lastSun;
}
function drawSolarDisk(cam,sun){
  if(sun.alt+sun.radius<0 || sun.alt+sun.radius<skyline(sun.az)-2*rad)return;
  const point=project(sun.dir,cam);if(!point)return;
  const front=dot(sun.dir,cam.forward),sx=dot(sun.dir,cam.right)/(1+front),sy=dot(sun.dir,cam.up)/(1+front);
  const radiusPx=scale*sun.radius/(1+front);
  const tangentX=cam.right.map((n,i)=>n-sx*(sun.dir[i]+cam.forward[i]));
  const tangentY=cam.up.map((n,i)=>n-sy*(sun.dir[i]+cam.forward[i]));
  const eclipse=sun.eclipse;
  if(eclipse && eclipse.covered>.995 && sun.alt-sun.radius*4>skyline(sun.az)){
    const glow=ctx.createRadialGradient(point.x,point.y,radiusPx,point.x,point.y,4*radiusPx);
    glow.addColorStop(0,'rgba(235,242,255,.9)');glow.addColorStop(.20,'rgba(206,222,244,.28)');glow.addColorStop(1,'rgba(206,222,244,0)');
    ctx.save();ctx.globalAlpha=smooth(.995,1,eclipse.covered);ctx.fillStyle=glow;
    ctx.fillRect(point.x-4*radiusPx,point.y-4*radiusPx,8*radiusPx,8*radiusPx);ctx.restore();
  }
  const pixels=diskContext.createImageData(64,64);
  const blue=137+111*smooth(0,18,sun.degrees),green=207+47*smooth(0,12,sun.degrees);
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const x=(i+.5)/32-1,y=1-(j+.5)/32,r2=x*x+y*y;
    if(r2>=1)continue;
    const v=sun.dir.map((n,k)=>n+sun.radius*(x*tangentX[k]+y*tangentY[k]));
    if(atan2(v[2],Math.hypot(v[0],v[1]))<skyline(atan2(v[0],v[1])))continue;
    const off=4*(64*j+i),limb=.93+.07*Math.sqrt(1-r2);
    if(eclipse && dot(v,eclipse.dir)>=eclipse.cosRadius*Math.hypot(...v)){
      // At totality the dark lunar face silhouettes the inner corona.
      const opacity=smooth(.995,1,eclipse.covered);
      pixels.data.set([14,20,31,255*opacity],off);
    }else pixels.data.set([255,green*limb,blue*limb,255],off);
  }
  diskContext.putImageData(pixels,0,0);
  ctx.drawImage(diskCanvas,point.x-radiusPx,point.y-radiusPx,2*radiusPx,2*radiusPx);
  if(sun.alt>=skyline(sun.az))visible.push({star:sunTarget,...point});
}
const diskCanvas=document.createElement('canvas');diskCanvas.width=diskCanvas.height=64;
const diskContext=diskCanvas.getContext('2d');
