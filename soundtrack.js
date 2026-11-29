'use strict';
const musicButton=el('soundtrack');
const albumUri='spotify:album:1U0A6RPNJB05PtuBcaTM7o';
const lastTrackUri='spotify:track:1ZwS5YCAPG3svfSWfk0Ozm';
let embedApi,player,needsReload=false,ready=false,wantsMusic=false,playing=false;
const musicMount=document.querySelector('.spotifyMount');
let needleEngaged=false;
function setNeedle(on){
  needleEngaged=on;
  musicButton.dataset.engaged=String(on);
  musicButton.setAttribute('aria-pressed',String(on));
  musicButton.setAttribute('aria-label',(on?'Pause':'Play')+' Outer Wilds soundtrack');
}
let lastTrack='',restartTimer,startTimer,readyTimer,apiScript;
let mountNumber=0;

function setPlaying(value){
  if(value!==playing){
    const lead=value?"You're listening to":"Click to listen to";
    el('recordNoteText').textContent=lead+' the soundtrack from the excellent game Outer Wilds.';
  }
  playing=value;
  musicButton.dataset.playing=String(value);
  if(value){
    setNeedle(true);
    clearTimeout(startTimer);
  }
}
function mountAlbum(){
  const mount=++mountNumber;
  clearTimeout(readyTimer);clearTimeout(restartTimer);
  restartTimer=null;
  ready=false;lastTrack='';setPlaying(false);
  if(player){player.destroy();player=null;}
  const node=document.createElement('div');
  musicMount.replaceChildren(node);
  embedApi.createController(node,{uri:albumUri,width:300,height:80},controller=>{
    if(mount!==mountNumber){controller.destroy();return;}
    player=controller;
    controller.addListener('ready',()=>{
      if(player!==controller)return;
      if(ready)return;
      needsReload=false;ready=true;clearTimeout(readyTimer);if(wantsMusic)player.resume();
    });
    controller.addListener('playback_started',({data})=>{
      if(player!==controller)return;
      clearTimeout(restartTimer);restartTimer=null;lastTrack=data.playingURI;
      if(wantsMusic)setPlaying(true);else controller.pause();
    });
    controller.addListener('playback_update',({data})=>{
      if(player!==controller)return;
      const uri=data.playingURI || lastTrack;
      if(uri!==lastTrack){clearTimeout(restartTimer);restartTimer=null;}
      lastTrack=uri;
      if(wantsMusic && data.isBuffering)clearTimeout(startTimer);
      else setPlaying(wantsMusic && !data.isPaused);
      if(!data.isPaused && !wantsMusic)controller.pause();
      // Some Spotify players finish at duration without sending a paused event.
      const finished=data.duration>0 && data.position>=data.duration;
      if(wantsMusic && uri===lastTrackUri && finished && !data.isBuffering){
        if(!restartTimer)restartTimer=setTimeout(()=>{if(wantsMusic && lastTrack===lastTrackUri)mountAlbum();},450);
      }else{
        clearTimeout(restartTimer);restartTimer=null;
      }
    });
  });
  readyTimer=setTimeout(()=>{if(!ready)needsReload=true;},9000);
}
window.onSpotifyIframeApiReady=api=>{embedApi=api;mountAlbum();};
function loadMusic(){
  needsReload=false;
  if(embedApi){mountAlbum();return;}
  if(apiScript)apiScript.remove();
  apiScript=document.createElement('script');
  apiScript.src='https://open.spotify.com/embed/iframe-api/v1';apiScript.async=true;
  apiScript.onerror=()=>{needsReload=true;};
  document.head.append(apiScript);
}
function setMusicIntent(on){
  if(on===wantsMusic)return;
  wantsMusic=on;
  clearTimeout(startTimer);
  if(on){
    if(playing)return;
    // Give a slow mobile start one request. Buffering is an acknowledgement,
    // so it never triggers another resume or reload.
    startTimer=setTimeout(()=>{if(!playing)setMusicIntent(false);},15000);
    if(ready)player.resume();
    else if(!apiScript || needsReload)loadMusic();
  }else{
    clearTimeout(restartTimer);restartTimer=null;
    setNeedle(false);
    if(ready)player.pause();
    setPlaying(false);
  }
}
const recordNote=el('recordNote');
let recordNoteTimer;
function positionRecordNote(){
  const disc=musicButton.querySelector('.vinyl').getBoundingClientRect();
  const x=disc.left+disc.width/2,y=disc.top+disc.height/2;
  const left=x>innerWidth/2;
  recordNote.classList.toggle('flip',left);
  recordNote.style.left=x+'px';
  recordNote.style.top=y+'px';
  recordNote.style.setProperty('--note-room',Math.max(0,(left?x:innerWidth-x)-42)+'px');
}
function hideRecordNote(){
  clearTimeout(recordNoteTimer);
  recordNote.hidden=true;
}
function delayRecordNote(){
  hideRecordNote();
  recordNoteTimer=setTimeout(()=>{
    positionRecordNote();
    recordNote.hidden=false;
  },1000);
}
musicButton.addEventListener('pointerenter',e=>{
  if(e.pointerType!=='touch' && !e.buttons)delayRecordNote();
});
musicButton.addEventListener('focus',()=>{
  if(musicButton.matches(':focus-visible'))delayRecordNote();
});
window.addEventListener('resize',()=>{if(!recordNote.hidden)positionRecordNote();});
for(const event of ['pointerleave','pointerdown','click','blur'])musicButton.addEventListener(event,hideRecordNote);
window.addEventListener('keydown',e=>{if(e.key==='Escape')hideRecordNote();});
window.addEventListener('blur',hideRecordNote);

let needleDrag=null,ignorePointerClick=false;
function moveNeedle(x){
  if(Math.abs(x-needleDrag.startX)>3)needleDrag.moved=true;
  if(!needleDrag.moved)return;
  // Moving the cartridge left swings the arm from its rest onto the grooves.
  needleDrag.angle=clamp(needleDrag.startAngle+(needleDrag.startX-x)*2,4,48);
  musicButton.dataset.dragging='true';
  musicButton.style.setProperty('--arm-angle',needleDrag.angle+'deg');
}
function releaseNeedle(){
  needleDrag=null;delete musicButton.dataset.dragging;
  musicButton.style.removeProperty('--arm-angle');
}
musicButton.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0 || needleDrag)return;
  ignorePointerClick=false;
  needleDrag={id:e.pointerId,startX:e.clientX,startAngle:needleEngaged?44:4,moved:false};
  musicButton.setPointerCapture(e.pointerId);
};
musicButton.onpointermove=e=>{if(needleDrag?.id===e.pointerId)moveNeedle(e.clientX);};
musicButton.onpointerup=e=>{
  if(needleDrag?.id!==e.pointerId)return;
  moveNeedle(e.clientX);
  if(needleDrag.moved){
    ignorePointerClick=true;
    const on=needleDrag.angle>=24;
    toggleRecord(on);
  }
  releaseNeedle();
};
musicButton.onpointercancel=musicButton.onlostpointercapture=e=>{
  if(needleDrag?.id===e.pointerId)releaseNeedle();
};
function toggleRecord(on){
  setNeedle(on);
  setMusicIntent(on);
  soundControl(on);
}
musicButton.onclick=e=>{
  if(ignorePointerClick && e.detail>0){ignorePointerClick=false;return;}
  toggleRecord(!needleEngaged);
};
loadMusic();
