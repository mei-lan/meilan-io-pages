'use strict';
const hour = 3600000, limit = 12*hour;
let timelineCenter=scene.start,followingNow=false;
let offset = 0, timeSpeed = 0, playStart = performance.now();
const playbackRate=360;
let timeTravel = null;
let tracking = false, slew = null, clickSynth, selectedTimeMessage = '';
function currentOffset() {
  if(followingNow)return Date.now()-timelineCenter;
  if (timeTravel) {
    const t = clamp((performance.now()-timeTravel.start)/timeTravel.duration,0,1);
    const eased = t*t*t*(t*(6*t-15)+10);
    return timeTravel.from+(timeTravel.to-timeTravel.from)*eased;
  }
  const elapsed=offset + (timeSpeed || 1)*(performance.now()-playStart);
  if(timeSpeed>0)return (elapsed+limit)%(2*limit)-limit;
  return clamp(elapsed,-limit,limit);
}
function sceneTime() { return timelineCenter+currentOffset(); }
function stopTravel() {
  if (!timeTravel) return;
  offset=currentOffset();
  timeTravel=null;
  playStart=performance.now();
}
function travelTo(delta,{focus=false,fromSlider=false}={}) {
  const from=currentOffset(),distance=Math.abs(delta-from)/hour;
  followingNow=false;
  timeSpeed=0;
  if(focus && selected){
    tracking=true;slew={start:performance.now(),az:azimuth,alt:altitude};
  }
  const duration=focus?1800+900*Math.sqrt(distance):380+470*Math.sqrt(distance);
  timeTravel={from,to:delta,fromSlider,start:performance.now(),duration};
  selectedTimeMessage='';
  schedule();
}
function stepTravel(){
  if (!timeTravel) return;
  if (performance.now()-timeTravel.start>=timeTravel.duration) {
    offset=timeTravel.to;
    playStart=performance.now();
    timeTravel=null;
    lastBg=0;
  }
  updateClock();
}
function showsToday(date){
  return timelineCenter!==scene.start && date===scene.dateFormat.format(Date.now());
}
let lastClockPaint=0;
function updateClock() {
  lastClockPaint=performance.now();
  if(followingNow && Math.abs(Date.now()-timelineCenter)>=limit){
    timelineCenter=Date.now();
    lastTimelineScene=null;
  }
  const value=currentOffset();
  const instant=timelineCenter+value;
  const date=scene.dateFormat.format(instant);
  const stamp=scene.timeFormat.format(instant).toUpperCase();
  const dateButton=el('nightDate');
  const onToday=showsToday(date);
  dateButton.textContent=onToday?'Today':date;
  dateButton.title=onToday?'Return to the saved date at '+scene.name:'Go to today at '+scene.name;
  dateButton.setAttribute('aria-label',dateButton.textContent+'. '+dateButton.title);
  const clock=el('clock');
  clock.textContent=followingNow?'now':stamp;
  clock.title=stamp;
  clock.dateTime=new Date(instant).toISOString();
  const slider=el('timeSlide');
  if (!timeTravel?.fromSlider) slider.value=Math.round(value/60000);
  slider.setAttribute('aria-valuetext',date+' · '+stamp+(timeSpeed?' · Playing':' · Paused'));
  slider.dataset.playing=String(timeSpeed>0);
  slider.title=timeSpeed?'Tap to pause · Drag to scrub':'Tap to play · Drag to scrub';
  syncMeteorMode();
  updateTimelineEvents();
  if(!matches.hidden)updateMatchVisibility(sceneTime());
}
function changeTime(delta,speed=0,live=false) {
  followingNow=live;
  timeTravel=null;
  offset=clamp(delta,-limit,limit);timeSpeed=speed;playStart=performance.now();
  lastBg=0;selectedTimeMessage='';updateClock();schedule();
}
const slider=el('timeSlide');
const sliderThumbRadius=parseFloat(getComputedStyle(slider).getPropertyValue('--thumb-radius'));
let sliderGesture=null;
function sliderMinute(clientX,gesture){
  const fraction=clamp((clientX-gesture.left-gesture.grabOffset)/gesture.width,0,1);
  return Math.round(-720+1440*fraction);
}
function scrubAt(clientX,gesture){
  gesture.dragging=true;
  changeTime(sliderMinute(clientX,gesture)*60000);
}
slider.onpointerdown=e=>{
  if(sliderGesture || !e.isPrimary || e.button!==0)return;
  e.preventDefault();
  slider.focus({preventScroll:true});
  const rect=slider.getBoundingClientRect(),halfThumb=sliderThumbRadius;
  const left=rect.left+halfThumb,width=Math.max(1,rect.width-2*halfThumb);
  const thumbX=left+(Number(slider.value)+720)/1440*width;
  const grabOffset=Math.abs(e.clientX-thumbX)<=halfThumb?e.clientX-thumbX:0;
  sliderGesture={id:e.pointerId,start:e.clientX,left,width,grabOffset,dragging:false};
  slider.setPointerCapture(e.pointerId);
};
slider.onpointermove=e=>{
  const gesture=sliderGesture;
  if(!gesture || gesture.id!==e.pointerId)return;
  if(gesture.dragging || Math.abs(e.clientX-gesture.start)>=5)scrubAt(e.clientX,gesture);
};
slider.onpointerup=e=>{
  const gesture=sliderGesture;
  if(!gesture || gesture.id!==e.pointerId)return;
  sliderGesture=null;
  if(gesture.dragging || Math.abs(e.clientX-gesture.start)>=5){
    scrubAt(e.clientX,gesture);
    soundControl();
  } else togglePlayback();
};
slider.onlostpointercapture=slider.onpointercancel=e=>{
  if(sliderGesture?.id===e.pointerId){sliderGesture=null;lastBg=0;schedule();}
};
// Keyboard and assistive-technology range changes are discrete seeks.
slider.oninput=()=>{
  if(sliderGesture)return;
  soundControl();
  travelTo(Number(slider.value)*60000,{fromSlider:true});
};
function setTimelineCenter(instant,live=false){
  timelineCenter=instant;
  lastTimelineScene=null;
  clearMeteors();
  changeTime(0,0,live);
  scheduleMeteor();
}
el('nightDate').onclick=()=>{
  soundControl();
  if(showsToday(scene.dateFormat.format(sceneTime())))setTimelineCenter(scene.start);
  else setTimelineCenter(Date.now(),true);
};
function togglePlayback(){
  soundControl(!timeSpeed);
  changeTime(currentOffset(),timeSpeed?0:playbackRate);
}
slider.onkeydown=e=>{
  if(e.key===' ' || e.key==='Enter'){
    e.preventDefault();
    if(!e.repeat)togglePlayback();
  }
};
// Voice-control and assistive technology can activate without a pointer gesture.
slider.onclick=e=>{if(e.detail===0)togglePlayback();};

const moonTarget={name:'Moon',kind:'Moon',mag:-12};
const planets=[
  ['Mercury','#e1dad0'],['Venus','#fff5d3'],['Mars','#efb897'],
  ['Jupiter','#f5e5cb'],['Saturn','#e8d7b1'],['Uranus','#c0e4e5'],['Neptune','#b3c9eb']
].map(([name,color])=>({name,color,kind:'Planet'}));
const equatorialVector = ([ra,dec]) => [cos(dec*rad)*cos(ra*rad),cos(dec*rad)*sin(ra*rad),sin(dec*rad)];
const constellations=constellationCatalog.map(entry=>({
  ...entry,kind:'Constellation',v:equatorialVector(entry.center),
  paths:entry.lines.map(line=>line.map(equatorialVector)),
}));
const names=[moonTarget,sunTarget,...planets,...constellations,...stars.filter(s=>s.name)];
let positionSecond,planetPositions;
function planetsAt(now){
  const stamp=Math.floor(now/1000);
  if(stamp===positionSecond)return planetPositions;
  const date=new Date(now);
  planetPositions=new Map(planets.map(p=>{
    const body=bodyAtSite(p.name,date);
    body.mag=Astronomy.Illumination(p.name,date).mag;
    return [p,body];
  }));
  positionSecond=stamp;
  return planetPositions;
}
function objectPosition(object,now,cam) {
  if(object===sunTarget)return solarAt(now);
  if(object===moonTarget)return moonAt(now);
  if(object.kind==='Planet')return planetsAt(now).get(object);
  const dir=cam.local.map(axis=>dot(object.v,axis));
  return {dir,az:wrap(atan2(dir[0],dir[1])),alt:Math.asin(clamp(dir[2],-1,1))};
}
function project(dir,cam) {
  const front=dot(dir,cam.forward);
  if(front<-.2)return null;
  const k=scale/(1+front),x=width/2+k*dot(dir,cam.right),y=height/2-k*dot(dir,cam.up);
  return x>=0 && x<=width && y>=0 && y<=height ? {x,y} : null;
}
function drawPlanets(now,cam,moon,sun) {
  for (const [object,p] of planetsAt(now)) {
    if(p.alt<skyline(p.az) || p.alt<0)continue;
    const point=project(p.dir,cam);
    if(!point)continue;
    const separation=dot(p.dir,moon.dir);
    if(separation>cos(moon.radius))continue;
    const wash=excessLight(moon,separation,p.dir[2]);
    const apparent=p.mag+sun.magLoss+1.25*Math.log10(1+wash);
    if(apparent>7.25)continue;
    const opacity=clamp(1.1*.77**Math.max(0,apparent-1),.16,1);
    const radius=clamp(1.6-.23*p.mag,.45,3);
    ctx.save();ctx.globalAlpha=opacity;ctx.fillStyle=object.color;
    if(p.mag<1){ctx.shadowColor=object.color;ctx.shadowBlur=5;}
    ctx.beginPath();ctx.arc(point.x,point.y,radius,0,tau);ctx.fill();ctx.restore();
    visible.push({star:object,...point});
  }
}
function soundControl(on=true){
  try {
    clickSynth??=new AudioContext();
    if(clickSynth.state==='suspended')clickSynth.resume().catch(()=>{});
    const t=clickSynth.currentTime;
    for(const [i,hz] of (on?[720,1080]:[810,486]).entries()){
      const voice=clickSynth.createOscillator(),gain=clickSynth.createGain();
      const start=t+i*.033;
      voice.type=i?'triangle':'square';voice.frequency.setValueAtTime(hz,start);
      voice.frequency.exponentialRampToValueAtTime(hz*.87,start+.037);
      gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(i?.156:.063,start+.003);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.055);
      voice.connect(gain).connect(clickSynth.destination);voice.start(start);voice.stop(start+.06);
      voice.onended=()=>{voice.disconnect();gain.disconnect();};
    }
  }catch{/* Selection remains usable on devices without Web Audio. */}
}
function objectName(o){return o.name || ('RA '+(o.ra/15).toFixed(2)+'h · Dec '+o.dec.toFixed(2)+'°');}
function focusSkyAfterSelection(){
  sky.classList.add('selectionFocus');
  sky.focus({preventScroll:true});
}
sky.addEventListener('blur',()=>sky.classList.remove('selectionFocus'));
const dismissConstellation=el('dismissConstellation');
function dismissSelection(){
  choose(null,false);
  focusSkyAfterSelection();
}
dismissBody.onclick=dismissConstellation.onclick=dismissSelection;
let figureInk;
function choose(object,focus) {
  stopTravel();
  const changed=object!==selected;
  if(changed || focus)soundControl(!!object);
  selected=object;tracking=!!(object&&focus);slew=null;selectedTimeMessage='';
  updateTimelineEvents();
  const hud=el('pick');hud.hidden=true;
  if(object){
    const name=objectName(object),region=object.kind==='Constellation';
    hud.dataset.tone=eventTone(object);
    if(region)figureInk=getComputedStyle(hud).color;
    el('objectName').hidden=region;
    dismissBody.hidden=region;
    if(!region)dismissBody.setAttribute('aria-label','Deselect '+name);
    dismissConstellation.hidden=!region;
    if(region){
      dismissConstellation.textContent=name;
      dismissConstellation.setAttribute('aria-label','Deselect '+name);
      dismissConstellation.title='Deselect '+name;
    }else{
      const symbol=el('nameSymbol');
      symbol.hidden=object!==sunTarget && object!==moonTarget;
      symbol.textContent=symbol.hidden?'':eventSymbol(object);
      el('nameValue').textContent=name;
    }
    el('selectionStatus').textContent=objectName(object)+' selected';
    hud.classList.remove('acquire');void hud.offsetWidth;hud.classList.add('acquire');
    if(focus)slew={start:performance.now(),az:azimuth,alt:altitude};
  }else{
    el('selectionStatus').textContent=changed?'Selection cleared':'';
  }
  lastBg=0;schedule();
}
function updateView(now){
  if(!tracking || !selected)return;
  const goal=objectPosition(selected,now,camera(now));
  const prevAz=azimuth,prevAlt=altitude;
  if(slew){
    const t=clamp((performance.now()-slew.start)/820,0,1);
    const eased=t*t*(3-2*t);
    const angle=atan2(sin(goal.az-slew.az),cos(goal.az-slew.az));
    azimuth=wrap(slew.az+angle*eased);altitude=slew.alt+(goal.alt-slew.alt)*eased;
    if(t>=1){slew=null;lastBg=0;}
  }else{azimuth=goal.az;altitude=goal.alt;}
  if(Math.abs(prevAz-azimuth)+Math.abs(prevAlt-altitude)>.0002)lastBg=0;
}
function updateCallout(now,cam,figureLabel){
  const hud=el('pick');if(!selected){hud.hidden=true;return;}
  const p=objectPosition(selected,now,cam);
  const status=visibilityOf(selected,p,now);
  const hidden=status==='Below horizon' || status==='Behind ridge';
  const region=selected.kind==='Constellation';
  hud.classList.toggle('region',region);
  const pt=figureLabel || project(p.dir,cam);
  if(!pt){hud.hidden=true;return;}
  hud.hidden=false;
  hud.style.left=pt.x+'px';hud.style.top=pt.y+'px';
  // A tracked object settles at screen center. Keep the current side in
  // a small band so projection roundoff cannot flip a centered label.
  const flipAt=Math.max(width/2,width-220);
  const margin=10;
  if(pt.x>flipAt+margin)hud.classList.add('flip');
  else if(pt.x<flipAt-margin)hud.classList.remove('flip');
  if(pt.y<110-margin)hud.classList.add('lower');
  else if(pt.y>110+margin)hud.classList.remove('lower');
  hud.classList.toggle('under',hidden);
  const type=selected.kind || 'Star';
  const bearing=['N','NE','E','SE','S','SW','W','NW'][Math.round(p.az/(Math.PI/4))%8];
  const angle=Math.abs(p.alt/rad).toFixed(1)+'°';
  const detail=hidden?(p.alt<0?angle+' below horizon':'Behind ridge · '+angle+' up')+' · '+bearing:
    status!=='Visible'?status:selected===moonTarget?Math.round(p.fraction*100)+'% lit':'Alt '+Math.round(p.alt/rad)+'°';
  const info=el('objectInfo');
  info.hidden=region && status==='Visible';
  info.textContent=region?'Center · '+detail:(selected===moonTarget && !hidden?p.phaseName:type)+' · '+detail;
  el('visibleTime').hidden=status==='Visible' || !!timeTravel;
  el('visibleTime').textContent=selectedTimeMessage || 'Find a viewing time';
}
function daylightHides(object,p,now){
  if(object===sunTarget || object===moonTarget)return false;
  const sun=solarAt(now);
  const mag=object.kind==='Constellation'?3:(object.mag??p.mag??(object.kind==='Planet'?Astronomy.Illumination(object.name,new Date(now)).mag:0));
  return mag+sun.magLoss>7.25 || (!object.kind&&sun.night<=.001);
}
function visibilityOf(object,p,now){
  if(clearanceAt(p)<0)return p.alt<0?'Below horizon':'Behind ridge';
  if(daylightHides(object,p,now))return 'Lost in daylight';
  if(object===sunTarget || object===moonTarget)return 'Visible';
  const moon=moonAt(now),separation=dot(p.dir,moon.dir);
  if(separation>cos(moon.radius))return 'Behind Moon';
  const magnitude=object.kind==='Constellation'?3:(object.mag??p.mag??0);
  const threshold=object.kind?7.25:7.65;
  if(magnitude+solarAt(now).magLoss+1.25*Math.log10(1+excessLight(moon,separation,p.dir[2]))>=threshold)return 'Moon glare';
  return 'Visible';
}
// Search in both directions inside the slider's window, nearest time first.
el('visibleTime').onclick=()=>{
  if(!selected || timeTravel)return;
  soundControl();
  const base=timelineCenter,current=currentOffset();
  for(let mins=10;mins<=1440;mins+=10){
    for(const sign of [1,-1]){
      const delta=current+sign*mins*60000;if(Math.abs(delta)>limit)continue;
      const now=base+delta;
      const p=selected.kind==='Planet'?bodyAtSite(selected.name,new Date(now)):objectPosition(selected,now,camera(now));
      if(selected.kind==='Planet')p.mag=Astronomy.Illumination(selected.name,new Date(now)).mag;
      if(p.alt>Math.max(5*rad,skyline(p.az)+3*rad) && visibilityOf(selected,p,now)==='Visible'){
        travelTo(delta,{focus:true});return;
      }
    }
  }
  selectedTimeMessage='Out of view for these 24h';schedule();
};

const lookup=el('lookup'),matches=el('matches');
let results=[],active=-1;
function closeFinder(){matches.hidden=true;lookup.setAttribute('aria-expanded','false');lookup.removeAttribute('aria-activedescendant');}
function fitSearchResults(){
  if(matches.hidden)return;
  const viewport=window.visualViewport;
  const bottom=viewport?viewport.offsetTop+viewport.height:innerHeight;
  matches.style.maxHeight=Math.max(0,bottom-matches.getBoundingClientRect().top-8)+'px';
}
window.addEventListener('resize',fitSearchResults);
window.visualViewport?.addEventListener('resize',fitSearchResults);
window.visualViewport?.addEventListener('scroll',fitSearchResults);
function highlight(index){
  active=index;
  const options=matches.querySelectorAll('[role="option"]');
  options.forEach((option,i)=>option.setAttribute('aria-selected',String(i===active)));
  if(options[active])lookup.setAttribute('aria-activedescendant',options[active].id);
  else lookup.removeAttribute('aria-activedescendant');
}
const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const extraNames={Sun:['sol'],Polaris:['north star'],Moon:['luna'],Venus:['evening star','morning star']};
const searchIndex=names.map(object=>({
  object,
  keys:[object.name,object.abbr,...(object.aliases || []),...(extraNames[object.name] || [])].filter(Boolean).map(fold)
}));
function showMatches(){
  const key=fold(lookup.value.trim());
  if (key) {
    results=searchIndex.map(({object,keys})=>{
      const rank=Math.min(...keys.map(name=>name===key?0:name.startsWith(key)?1:name.includes(key)?2:3));
      return {object,rank};
    }).filter(item=>item.rank<3).sort((a,b)=>a.rank-b.rank || (a.object.mag??0)-(b.object.mag??0))
      .slice(0,7).map(item=>item.object);
  } else {
    results=[moonTarget,sunTarget,planets[3],planets[4],constellations.find(c=>c.abbr==='Ori'),...stars.filter(s=>s.name==='Polaris')];
  }
  matches.replaceChildren();
  if(!results.length){const empty=document.createElement('span');empty.className='empty';empty.textContent='No matching objects';matches.append(empty);}
  for(const [i,o] of results.entries()){
    const option=document.createElement('button');option.type='button';option.tabIndex=-1;
    option.setAttribute('role','option');option.id='match-'+i;
    const name=document.createElement('span'),kind=document.createElement('small');
    name.textContent=o.name;kind.textContent=o.kind||'Star';option.append(name,kind);
    option.onpointermove=e=>{
      if(e.pointerType!=='touch' && !option.disabled && active!==i)highlight(i);
    };
    option.onpointerdown=e=>e.preventDefault();option.onclick=()=>focusResult(i);
    matches.append(option);
  }
  matches.hidden=false;updateMatchVisibility(sceneTime());lookup.setAttribute('aria-expanded','true');
  matches.scrollTop=0;
  fitSearchResults();
  highlight(results.findIndex((_,i)=>!matches.children[i].disabled));
}
function updateMatchVisibility(now){
  lookup.parentElement.dataset.light=solarAt(now).skyMix>.72?'day':'night';
  const cam=camera(now);
  for(const [i,object] of results.entries()){
    const option=matches.children[i],center=objectPosition(object,now,cam);
    let status=visibilityOf(object,center,now);
    if(object.paths?.length){
      const states=new Set();
      for(const path of object.paths){
        for(const v of path){
          states.add(visibilityOf(object,objectPosition({v},now,cam),now));
        }
      }
      if(states.size===1)status=states.values().next().value;
      else if(states.has('Visible'))status='Partly visible';
    }
    const kind=object.kind||'Star';
    option.lastChild.textContent=kind+' · '+status;
    option.dataset.visibility=status==='Visible'?'visible':status==='Partly visible'?'partial':'unavailable';
  }
}
function focusResult(i){
  const object=results[i];if(!object)return;
  lookup.value='';closeFinder();focusSkyAfterSelection();choose(object,true);
}
lookup.oninput=showMatches;lookup.onfocus=()=>{soundControl();showMatches();};
lookup.parentElement.addEventListener('focusout',e=>{
  if(!lookup.parentElement.contains(e.relatedTarget))closeFinder();
});
el('closeSearch').onclick=()=>{
  lookup.value='';closeFinder();focusSkyAfterSelection();
};
lookup.onkeydown=e=>{
  if(e.key==='Escape'){soundControl(false);closeFinder();lookup.blur();return;}
  if(e.key==='Enter' && !matches.hidden){e.preventDefault();focusResult(active);}
};

// Short spherical steps keep long figures curved and clip them at the terrain.
function drawFigure(figure,cam) {
  let left=width,right=0,top=height,bottom=0;
  ctx.save();ctx.beginPath();
  for (const path of figure.paths) {
    let drawing=false;
    for (let j=1;j<path.length;j++) {
      const a=path[j-1], b=path[j];
      const steps=Math.max(1,Math.ceil(Math.acos(clamp(dot(a,b),-1,1))/(.45*rad)));
      for(let i=j===1?0:1;i<=steps;i++) {
        const t=i/steps, v=normal(a.map((n,k)=>n+(b[k]-n)*t));
        const dir=cam.local.map(axis=>dot(v,axis));
        const point=clearOfRim(dir) && project(dir,cam);
        if(!point){drawing=false;continue;}
        left=Math.min(left,point.x);right=Math.max(right,point.x);
        top=Math.min(top,point.y);bottom=Math.max(bottom,point.y);
        if(drawing)ctx.lineTo(point.x,point.y);
        else ctx.moveTo(point.x,point.y);
        drawing=true;
      }
    }
  }
  ctx.strokeStyle=figureInk;ctx.globalAlpha=.62;ctx.lineWidth=.9;
  ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();ctx.restore();
  if(left>right)return null;
  // Place the name across the visible figure, including when its catalog center is offscreen.
  return {x:clamp((left+right)/2,85,width-85),y:clamp(top+.73*(bottom-top),15,height-40)};
}

document.addEventListener('pointerdown',e=>{
  if(!matches.hidden && !lookup.parentElement.contains(e.target))lookup.blur();
},true);
function updatePlaceLabels(){
  el('placeName').textContent=scene.name;
  const button=el('switchPlace');
  button.title='Switch to '+nights.find(night=>night!==scene).name;
  button.setAttribute('aria-label',scene.name+'. '+button.title);
  el('selectionStatus').textContent=scene.name+' · '+scene.dateFormat.format(scene.start);
}
updatePlaceLabels();
el('switchPlace').onclick=()=>{
  soundControl();
  scene=nights.find(night=>night!==scene);
  tracking=false;slew=null;selected=null;visible=[];
  if(sliderGesture && slider.hasPointerCapture(sliderGesture.id))slider.releasePointerCapture(sliderGesture.id);
  sliderGesture=null;
  cachedMoon=null;lastSun=null;positionSecond=null;
  laneOrder=[];eventCache=new WeakMap();
  azimuth=scene.bearing*rad;altitude=scene.elevation*rad;
  el('pick').hidden=true;
  updatePlaceLabels();
  setTimelineCenter(scene.start);
};

const journal=el('journal');
el('notes').onclick=()=>{
  el('journalPlace').textContent=scene.name;
  el('journalContent').replaceChildren(el(scene.note).content.cloneNode(true));
  const origin=el('notes').getBoundingClientRect();
  journal.showModal();
  const frame=journal.getBoundingClientRect();
  journal.style.setProperty('--from-x',(origin.x+origin.width/2-frame.x-frame.width/2)+'px');
  journal.style.setProperty('--from-y',(origin.y+origin.height/2-frame.y-frame.height/2)+'px');
  soundControl();
  journal.querySelector('.journalBody').scrollTop=0;
};
journal.addEventListener('close',()=>soundControl(false));
journal.onclick=e=>{if(e.target===journal)journal.close();};
