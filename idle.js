'use strict';
const pressedPointers=new Set();
let idleTimer;
function closeIdleMenus(){
  if(!matches.hidden){
    lookup.value='';
    lookup.blur();
    closeFinder();
  }
}
function setIdle(idle){
  if(document.body.classList.contains('ui-idle')===idle)return;
  // If activity interrupts the fade, close menus before revealing the header.
  if(!idle)closeIdleMenus();
  document.body.classList.toggle('ui-idle',idle);
  if(idle)deviceNote.hidden=true;
  if(idle && !matches.hidden){
    const fade=document.querySelector('header').getAnimations().find(a=>a.transitionProperty==='opacity');
    if(!fade){closeIdleMenus();return;}
    fade.finished.then(()=>{
      if(document.body.classList.contains('ui-idle'))closeIdleMenus();
    },()=>{});
  }
}
function noteActivity(){
  clearTimeout(idleTimer);
  setIdle(false);
  if(!document.hidden && !pressedPointers.size)idleTimer=setTimeout(enterIdle,5000);
}
function enterIdle(){
  if(document.hidden || pressedPointers.size)return;
  if(journal.open)return;
  if(timeTravel || !textures){
    idleTimer=setTimeout(enterIdle,250);
    return;
  }
  setIdle(true);
}
// Hybrid devices can report hover support even when a finger makes the tap.
function trackInput(e){
  document.documentElement.classList.toggle('touch-input',e.pointerType==='touch');
}
document.addEventListener('pointerdown',e=>{
  trackInput(e);
  const waking=document.body.classList.contains('ui-idle');
  pressedPointers.add(e.pointerId);noteActivity();
  // Consume the waking touch before the sky starts a selection gesture.
  if(waking && e.pointerType==='touch' && e.target===sky)e.stopPropagation();
},true);
for(const type of ['pointerup','pointercancel']){
  window.addEventListener(type,e=>{pressedPointers.delete(e.pointerId);noteActivity();},true);
}
// Suppress viewer-wide shortcuts before they reach the focused control.
window.addEventListener('keydown',e=>{
  const selectAll=(e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase()==='a';
  if(selectAll || ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();
    e.stopPropagation();
  }
},true);
for(const type of ['pointermove','wheel','keydown','input','focusin']){
  document.addEventListener(type,noteActivity,{capture:true,passive:true});
}
document.addEventListener('pointermove',trackInput,{capture:true,passive:true});
journal.addEventListener('close',noteActivity);
window.addEventListener('blur',()=>{pressedPointers.clear();noteActivity();});
document.addEventListener('visibilitychange',()=>{
  pressedPointers.clear();
  if(document.hidden)clearTimeout(idleTimer);else noteActivity();
});
const deviceNote=el('deviceNote');
function mobileDeviceName(){
  const {userAgent,platform,maxTouchPoints,userAgentData}=navigator;
  if(/iPad/.test(userAgent) || (platform==='MacIntel' && maxTouchPoints>1))return 'an iPad';
  if(/iPhone/.test(userAgent))return 'an iPhone';
  if(/Android/.test(userAgent))return /Mobile/.test(userAgent)?'an Android phone':'an Android tablet';
  if(userAgentData?.mobile || /Mobile|Mobi/.test(userAgent))return 'a mobile device';
  return '';
}
function showDeviceNote(){
  const name=mobileDeviceName();
  if(!name)return;
  const key='sky-viewing-tip-seen';
  try{
    if(localStorage.getItem(key))return;
    localStorage.setItem(key,'1');
  }catch{/* The note still works when browser storage is unavailable. */}
  el('deviceName').textContent=name;
  deviceNote.hidden=false;
  deviceNote.querySelector('button').onclick=()=>{deviceNote.hidden=true;soundControl(false);};
  document.addEventListener('pointerdown',e=>{
    if(!deviceNote.contains(e.target))deviceNote.hidden=true;
  },true);
  document.addEventListener('focusin',e=>{
    if(!deviceNote.contains(e.target))deviceNote.hidden=true;
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')deviceNote.hidden=true;
  });
}
showDeviceNote();
noteActivity();
