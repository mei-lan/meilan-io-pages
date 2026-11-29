'use strict';

let eventCache=new WeakMap();
const eventBlock=12*hour;
function clearanceAt(p){
  return p.alt+(p.radius||0)-Math.max(0,skyline(p.az));
}
function eventClearance(object,time){
  if(object.v)return clearanceAt(objectPosition(object,time,camera(time)));
  const p=bodyAtSite(object.name,new Date(time));
  if(object===moonTarget || object===sunTarget){
    if(object===sunTarget)p.alt+=Astronomy.Refraction('normal',p.alt/rad)*rad;
    const radiusKm=object===moonTarget?1737.4:695700;
    p.radius=Math.asin(radiusKm/(p.distance*Astronomy.KM_PER_AU));
  }
  return clearanceAt(p);
}
function crossingsInBlock(object,start){
  let blocks=eventCache.get(object);
  if(!blocks){blocks=new Map();eventCache.set(object,blocks);}
  if(blocks.has(start))return blocks.get(start);
  const events=[];
  const step=3*60000,end=start+eventBlock;
  let above=eventClearance(object,start)>=0;
  for(let time=start+step;time<=end;time+=step){
    const next=eventClearance(object,time)>=0;
    if(next!==above){
      let lo=time-step,hi=time;
      while(hi-lo>500){
        const mid=(lo+hi)/2;
        if((eventClearance(object,mid)>=0)===above)lo=mid;else hi=mid;
      }
      events.push({object,time:hi,rising:next});
    }
    above=next;
  }
  if(blocks.size>=10)blocks.delete(blocks.keys().next().value);
  blocks.set(start,events);
  return events;
}
function eventsBetween(object,from,to){
  const events=[];
  for(let block=Math.floor(from/eventBlock)*eventBlock;block<=to;block+=eventBlock){
    for(const e of crossingsInBlock(object,block))if(e.time>=from && e.time<=to)events.push(e);
  }
  return events;
}

const planetSymbols={Mercury:'☿',Venus:'♀',Mars:'♂',Jupiter:'♃',Saturn:'♄',Uranus:'♅',Neptune:'♆'};
function eventSymbol(object){
  if(object===sunTarget)return '☼';
  if(object===moonTarget)return '☾';
  if(object.kind==='Planet')return planetSymbols[object.name];
  return object.kind==='Constellation'?'⁘':'✧';
}
function eventTone(object){
  if(object===sunTarget)return 'solar';
  if(object===moonTarget)return 'lunar';
  return 'tracked';
}
function timelineMarker(time,from,symbol,label,action){
  const marker=document.createElement('div');
  marker.className='eventMarker';
  marker.style.setProperty('--at',100*(time-from)/(2*limit)+'%');
  const button=document.createElement('button');
  button.type='button';button.className='event';
  button.setAttribute('aria-label',label+' · '+scene.timeFormat.format(time).toUpperCase());
  button.append(symbol);button.onclick=action;
  marker.append(button);
  return marker;
}
const eventPanel=el('skyEvents');
function layoutEventLabels(){
  const width=eventPanel.getBoundingClientRect().width;
  if(!width)return;
  for(const lane of eventPanel.children){
    const position=marker=>parseFloat(marker.style.getPropertyValue('--at'));
    const markers=Array.from(lane.children).sort((a,b)=>position(a)-position(b));
    if(!markers.length)continue;
    const fixed=lane.querySelector('.noCrossing');
    const fixedWidth=fixed?.getBoundingClientRect().width || 0;
    const size=Math.min(Math.max(34,Math.ceil(fixedWidth)),width/markers.length);
    lane.style.setProperty('--event-width',size+'px');
    // End labels can straddle the track, centered over the endpoint tick.
    const minLeft=-size/2,maxRight=width+size/2;
    function place(group,leftEdge,rightEdge){
      const starts=group.map(marker=>width*position(marker)/100-size/2);
      const rightward=[];
      let left=leftEdge,right=rightEdge-size;
      for(let i=0;i<group.length;i++){
        rightward[i]=clamp(starts[i],left,rightEdge-(group.length-i)*size);
        left=rightward[i]+size;
      }
      for(let i=group.length-1;i>=0;i--){
        const leftward=clamp(starts[i],leftEdge+i*size,right);
        right=leftward-size;
        const inset=group[i]===fixed?(size-fixedWidth)/2:0;
        group[i].style.setProperty('--label-left',((rightward[i]+leftward)/2+inset)+'px');
      }
    }
    const eclipse=lane.querySelector('[data-tone=eclipse]');
    if(!eclipse){
      place(markers,minLeft,maxRight);
      continue;
    }
    // Reserve the eclipse's hit area at totality. Only its neighbors move.
    const center=width*position(eclipse)/100;
    const left=center-size/2,right=center+size/2;
    const index=markers.indexOf(eclipse);
    markers.splice(index,1);
    // Near an endpoint, put excess labels on the side with space.
    const split=clamp(index,markers.length-Math.floor((maxRight-right)/size),
      Math.floor((left-minLeft)/size));
    eclipse.style.setProperty('--label-left',left+'px');
    place(markers.slice(0,split),minLeft,left);
    place(markers.slice(split),right,maxRight);
  }
}
new ResizeObserver(layoutEventLabels).observe(eventPanel);
let lastTimelineScene=null,lastTimelineSelection;
let laneOrder=[];
function updateTimelineEvents(){
  const now=timelineCenter;
  if(scene===lastTimelineScene && lastTimelineSelection===selected)return;
  lastTimelineScene=scene;lastTimelineSelection=selected;
  const from=now-limit,to=now+limit;
  const lanes=[];
  const tracked=new Set([sunTarget,moonTarget,selected].filter(o=>o && lights[o.kind]!==false));
  const candidates=new Set([...laneOrder.filter(o=>tracked.has(o)),...tracked]);
  laneOrder=[];
  for(const object of candidates){
    const crossings=eventsBetween(object,from,to);
    if(!crossings.length && object!==selected)continue;
    const lane=document.createElement('div');
    lane.className='eventLane';
    lane.dataset.tone=eventTone(object);
    lane.style.setProperty('--row',lanes.length);
    const name=objectName(object)+(object.kind==='Constellation'?' center':'');
    const symbol=eventSymbol(object);
    for(const e of crossings){
      lane.append(timelineMarker(e.time,from,symbol+(e.rising?'↑':'↓'),name+(e.rising?' rises':' sets'),
        ()=>{soundControl();travelTo(clamp(e.time-timelineCenter,-limit,limit));}));
    }
    if(!crossings.length){
      const above=eventClearance(object,now)>=0;
      const fixed=document.createElement('span');
      fixed.className='noCrossing';fixed.setAttribute('role','img');
      fixed.style.setProperty('--at','50%');
      fixed.setAttribute('aria-label',name+' stays '+(above?'above':'below')+' the horizon throughout this window');
      fixed.textContent=symbol+' '+(above?'▔':'▁')+' ∞';
      lane.append(fixed);
    }
    lanes.push(lane);
    laneOrder.push(object);
  }
  // Local maximum at the Brihuega observer, from Astronomy Engine.
  const peak=scene.eclipsePeak;
  const showEclipse=lights.Sun && lights.Moon && peak>=from && peak<=to;
  if(showEclipse){
    let lane=lanes[2];
    if(!lane){
      lane=document.createElement('div');
      lane.className='eventLane';lane.style.setProperty('--row',2);
      lanes.push(lane);
    }
    const disc=document.createElement('span');
    disc.className='eclipseDisc';disc.setAttribute('aria-hidden','true');
    const marker=timelineMarker(peak,from,disc,'Total solar eclipse',()=>{
      soundControl();
      travelTo(peak-timelineCenter);
    });
    marker.title='Total solar eclipse';
    marker.dataset.tone='eclipse';
    lane.append(marker);
  }
  eventPanel.replaceChildren(...lanes);
  layoutEventLabels();
}
