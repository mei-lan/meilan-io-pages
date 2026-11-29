'use strict';
// Decode the whole sphere before the first frame and retain consecutive mip levels.
// Smaller footprints use the detailed survey; wider pixels average the faint stars.
function prepareTextures([galaxy,dayGround,normals,fieldNight,fieldDay,fieldNormals]){
  const shades=Float32Array.from({length:256},(_,v)=>138*(v/255)**1.65);
  const data=new Uint8Array(galaxy.w*galaxy.h);
  for(let i=0;i<data.length;i++) data[i]=Math.round(shades[galaxy.data[4*i+1]]);
  const levels=[{data,w:galaxy.w,h:galaxy.h}];
  while(levels.at(-1).w>256){
    const previous=levels.at(-1), w=previous.w/2, h=previous.h/2;
    const next=new Uint8Array(w*h);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const i=2*x+2*y*previous.w;
      next[x+y*w]=Math.round((previous.data[i]+previous.data[i+1]+previous.data[i+previous.w]+previous.data[i+previous.w+1])*.25);
    }
    levels.push({w,h,data:next});
  }
  const landscapes=[
    {dayGround,normals,horizon:rim,top:12,span:102},
    {ground:fieldNight,dayGround:fieldDay,normals:fieldNormals,horizon:fieldRim,top:10,span:100}
  ];
  drawHardware=createSkyGPU(levels,landscapes);
  return {levels,landscapes};
}
let backdropPixels, drawHardware;
const grainPattern=Float32Array.from({length:256},(_,i)=>((i*191+(i*i%71)*43)%257)/257);
function skySample(map,u,v){
  // All survey levels have power-of-two widths and wrap at right ascension zero.
  const x=u*map.w-.5, y=clamp(v*map.h-.5,0,map.h-1.001);
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
  const a=(ix&(map.w-1))+iy*map.w,b=((ix+1)&(map.w-1))+iy*map.w;
  const tex=map.data;
  return (tex[a]*(1-fx)+tex[b]*fx)*(1-fy)+(tex[a+map.w]*(1-fx)+tex[b+map.w]*fx)*fy;
}
function groundSample(out,pixel,ground,u,v){
  const x=u*ground.w-.5,y=clamp(v*ground.h-.5,0,ground.h-1.001);
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
  const a=4*((ix&(ground.w-1))+iy*ground.w),b=4*(((ix+1)&(ground.w-1))+iy*ground.w);
  const stride=ground.w*4, tex=ground.data;
  for(let c=0;c<3;c++) out[pixel+c]=(tex[a+c]*(1-fx)+tex[b+c]*fx)*(1-fy)+(tex[a+stride+c]*(1-fx)+tex[b+stride+c]*fx)*fy;
}
function backdrop(cam,moon,sun){
  if(drawHardware){drawHardware(cam,moon,sun);return;}
  // Reduce CPU raster work while the clock glides; restore detail on arrival.
  const pixelBudget=timeTravel || sliderGesture?.dragging?190000:520000;
  const density=Math.min(devicePixelRatio||1,Math.sqrt(pixelBudget/(width*height)));
  const w=Math.max(1,Math.round(width*density)),h=Math.max(1,Math.round(height*density));
  if(!backdropPixels || w!==land.width || h!==land.height){
    land.width=w;land.height=h;
    backdropPixels=bg.createImageData(w,h);
    backdropPixels.data.fill(255);
  }
  const out=backdropPixels.data, {levels,landscapes}=textures;
  const {ground,dayGround,normals,horizon,top,span}=landscapes[scene.perseids?1:0];
  const night=1-sun.skyMix,dayPixel=new Float32Array(3);
  const moonlit=sun.groundMix<1 && (moon.groundDirect>0 || moon.groundAmbient>0);
  const [er,eu,ef]=cam.eq, stepX=width/w/scale, stepY=height/h/scale;
  const moonX=dot(moon.dir,cam.right),moonY=dot(moon.dir,cam.up),moonZ=dot(moon.dir,cam.forward);
  // Exact projection at scanline knots; interpolate only across short smooth spans.
  // The terrain boundary is still tested for every pixel.
  function knot(x,screenY,point){
    const sx=((x+.5)-w/2)*stepX,sy=screenY;
    const k=2/(1+sx*sx+sy*sy),a=k*sx,b=k*sy,c=k-1;
    const east=a*cam.right[0]+b*cam.up[0]+c*cam.forward[0],north=a*cam.right[1]+b*cam.up[1]+c*cam.forward[1];
    const up=b*cam.up[2]+c*cam.forward[2];
    const alt=Math.asin(clamp(up,-1,1));
    point.az=atan2(east,north)/tau;
    point.alt=alt/rad;
    point.u=.5-atan2(a*er[1]+b*eu[1]+c*ef[1],a*er[0]+b*eu[0]+c*ef[0])/tau;
    point.v=.5-Math.asin(clamp(a*er[2]+b*eu[2]+c*ef[2],-1,1))/Math.PI;
    const separation=a*moonX+b*moonY+c*moonZ;
    const extra=excessLight(moon,separation,up);
    point.gain=night/(1+extra);
    const veil=10*Math.log1p(extra);
    const haze=(1-clamp(alt/(Math.PI/2),0,1))**2.8;
    point.r=(7+27*haze+.87*veil)*night;point.g=(12+15*haze+.97*veil)*night;point.b=(23+20*haze+1.13*veil)*night;
    if(sun.skyMix>0){
      const sep=clamp(east*sun.dir[0]+north*sun.dir[1]+up*sun.dir[2],-1,1);
      const toward=((1+sep)*.5)**4, band=(1-clamp(up,0,1))**2.35;
      const halo=smooth(-6,1,sun.degrees)*(1-(sun.eclipse?.covered??0))*.90/(1+190*(1-sep))**1.5;
      const zenith=(1-band)*(1-halo),horizon=band*(1-toward)*(1-halo),warm=band*toward*(1-halo);
      point.r+=(zenith*sun.zenith[0]+horizon*sun.horizon[0]+warm*sun.warm[0]+halo*255)*sun.skyMix;
      point.g+=(zenith*sun.zenith[1]+horizon*sun.horizon[1]+warm*sun.warm[1]+halo*245)*sun.skyMix;
      point.b+=(zenith*sun.zenith[2]+horizon*sun.horizon[2]+warm*sun.warm[2]+halo*213)*sun.skyMix;
    }
    // Texture footprint increases near the celestial poles.
    const footprint=stepX*k*levels[0].w/tau/Math.max(.03,Math.sin(point.v*Math.PI));
    point.lod=clamp(Math.log2(Math.max(1,footprint)),0,levels.length-1.001);
    point.fine=Math.min(point.v,1-point.v)<.035 || separation>.9994;
  }
  // Reuse projection knots in both dimensions. Near a pole or the lunar
  // aureole the projection bends quickly, so sample those spans directly.
  const columns=Math.ceil(w/16)+1;
  let upper=Array.from({length:columns},()=>({})), lower=Array.from({length:columns},()=>({}));
  function fillRow(nodes,y){
    const sy=(h/2-y-.5)*stepY;
    for(let i=0;i<nodes.length;i++)knot(Math.min(i*16,w),sy,nodes[i]);
  }
  function rowKnot(x,sy,mix,point) {
    const col=Math.ceil(x/16), a=upper[col],b=lower[col];
    if(a.fine || b.fine || (x<w && x%16)){knot(x,sy,point);return;}
    const du=b.u-a.u, da=b.az-a.az;
    point.u=a.u+mix*(du-Math.round(du));point.az=a.az+mix*(da-Math.round(da));
    point.alt=a.alt+mix*(b.alt-a.alt);point.v=a.v+mix*(b.v-a.v);
    point.gain=a.gain+mix*(b.gain-a.gain);point.r=a.r+mix*(b.r-a.r);point.g=a.g+mix*(b.g-a.g);
    point.b=a.b+mix*(b.b-a.b);point.lod=a.lod+mix*(b.lod-a.lod);
    point.fine=false;
  }
  let left={},right={};
  fillRow(lower,0);
  for(let y=0;y<h;y++){
    if(y%8===0){[upper,lower]=[lower,upper];fillRow(lower,y+8);}
    const sy=(h/2-y-.5)*stepY, mix=(y%8)/8;
    rowKnot(0,sy,mix,left);
    for(let x=0;x<w;){
      const n=Math.min(left.fine?2:16-(x%16),w-x),inv=1/n;
      rowKnot(x+n,sy,mix,right);
      let du=right.u-left.u,da=right.az-left.az;
      du=(du-Math.round(du))*inv;da=(da-Math.round(da))*inv;
      const dv=(right.v-left.v)*inv,dh=(right.alt-left.alt)*inv;
      const dGain=(right.gain-left.gain)*inv,dr=(right.r-left.r)*inv,dg=(right.g-left.g)*inv,db=(right.b-left.b)*inv;
      let u=left.u,v=left.v,az=left.az,alt=left.alt,gain=left.gain,r=left.r,g=left.g,b=left.b;
      const lod=(left.lod+right.lod)*.5,level=Math.floor(lod),blend=lod-level;
      for(let j=0;j<n;j++,u+=du,v+=dv,az+=da,alt+=dh,gain+=dGain,r+=dr,g+=dg,b+=db){
        const p=4*(y*w+x+j),idx=az*horizon.length-.5,seg=Math.floor(idx),f=idx-seg;
        const edge=horizon[seg&(horizon.length-1)]*(1-f)+horizon[(seg+1)&(horizon.length-1)]*f;
        if(alt<edge){
          const vGround=(top-alt)/span;
          if(!ground || sun.groundMix>0 || moonlit){
            groundSample(dayPixel,0,dayGround,az,vGround);
          }
          if(sun.groundMix<1){
            if(ground)groundSample(out,p,ground,az,vGround);
            else{
              // Shade the same crater texel at every hour, including below the rim.
              const luma=.299*dayPixel[0]+.587*dayPixel[1]+.114*dayPixel[2];
              const reflectance=Math.max(.015,luma/255-.12);
              out[p]=4.5+53*reflectance;out[p+1]=5.5+51*reflectance;out[p+2]=10+52*reflectance;
            }
          }
          if(sun.groundMix>0 || moonlit){
            const nx=Math.floor(az*normals.w)&(normals.w-1),ny=clamp(Math.floor(vGround*normals.h),0,normals.h-1);
            const q=4*(nx+ny*normals.w),d=normals.data;
            const east=2*d[q]/255-1,north=2*d[q+1]/255-1,up=2*d[q+2]/255-1;
            if(moonlit){
              const incidence=Math.max(0,east*moon.dir[0]+north*moon.dir[1]+up*moon.dir[2]);
              const reflectance=.213*dayPixel[0]+.715*dayPixel[1]+.072*dayPixel[2];
              const light=reflectance*(moon.groundAmbient+moon.groundDirect*incidence);
              out[p]+=.95*light;out[p+1]+=light;out[p+2]+=1.06*light;
            }
            const facing=east*sun.dir[0]+north*sun.dir[1]+up*sun.dir[2];
            const direct=sun.direct*Math.max(0,facing);
            const m=sun.groundMix,a=sun.ambient;
            out[p]=out[p]*(1-m)+dayPixel[0]*(a+direct)*m;
            out[p+1]=out[p+1]*(1-m)+dayPixel[1]*(a+direct*sun.green)*m;
            out[p+2]=out[p+2]*(1-m)+dayPixel[2]*(a+direct*sun.blue)*m;
          }
        }else{
          let glow=skySample(levels[level],u,v);
          if(blend>.001)glow+=(skySample(levels[level+1],u,v)-glow)*blend;
          glow*=gain;
          const noise=grainPattern[((x+j)*17+y*53)&255];
          out[p]=r+glow*1.04+noise;
          out[p+1]=g+glow*.99+noise;
          out[p+2]=b+glow*1.11+noise;
        }
      }
      [left,right]=[right,left];x+=n;
    }
  }
  bg.putImageData(backdropPixels,0,0);
}

// The same decoded panoramas stay resident on the GPU across camera changes.
function createSkyGPU(levels,landscapes) {
  const canvas=document.createElement('canvas');
  // An opaque RGB565 drawing buffer can collapse the dark rim to a few tones.
  // Request RGBA and keep every output pixel opaque in the shader.
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false});
  if(!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE)<Math.max(levels[0].w,...landscapes.map(l=>Math.max(l.dayGround.w,l.horizon.length))))return null;
  const vertex='attribute vec2 pos; varying vec2 screen; void main(){screen=pos;gl_Position=vec4(pos,0.,1.);}';
  const fragment=`precision highp float;
    varying vec2 screen;
    uniform vec2 span,terrainRange;
    uniform mat3 localBasis,eqBasis;
    uniform vec3 moonDir;
    uniform vec2 moonGround;
    uniform float flux,cosRadius;
    uniform sampler2D survey,terrain,skyline,dayMap,normalMap;
    uniform vec3 sunDir,zenithColor,horizonColor,warmColor,incident;
    uniform vec4 lightParams;
    uniform float solarHalo;
    uniform bool nightFromAlbedo;
    const float PI=3.14159265359;
    void main(){
      vec2 s=screen*span;
      float k=2./(1.+dot(s,s));
      vec3 ray=vec3(s*k,k-1.);
      vec3 local=localBasis*ray, eq=eqBasis*ray;
      float az=atan(local.x,local.y)/(2.*PI);
      float alt=asin(clamp(local.z,-1.,1.));
      vec2 encoded=texture2D(skyline,vec2(az,.5)).rg;
      float edge=(encoded.x*255.*256.+encoded.y*255.)/1000.-20.;
      vec2 terrainUV=vec2(az,(terrainRange.x-degrees(alt))/terrainRange.y);
      // Use continuous coordinates on either side of each atlas seam so
      // mipmap derivatives never span the entire texture on a single pixel.
      vec3 albedoA=texture2D(dayMap,terrainUV).rgb;
      vec3 albedoB=texture2D(dayMap,vec2(fract(az),terrainUV.y)).rgb;
      vec3 albedo=abs(az)>.35?albedoB:albedoA;
      vec3 earth;
      if(nightFromAlbedo){
        float reflectance=max(.015,dot(albedo,vec3(.299,.587,.114))-.12);
        earth=(vec3(4.5,5.5,10.)+vec3(53.,51.,52.)*reflectance)/255.;
      }else{
        vec3 terrainA=texture2D(terrain,terrainUV).rgb;
        vec3 terrainB=texture2D(terrain,vec2(fract(az),terrainUV.y)).rgb;
        earth=abs(az)>.35?terrainB:terrainA;
      }
      vec3 n=normalize(texture2D(normalMap,terrainUV).rgb*2.-1.);
      float moonlight=moonGround.x+moonGround.y*max(dot(n,moonDir),0.);
      earth+=vec3(.95,1.,1.06)*dot(albedo,vec3(.213,.715,.072))*moonlight;
      earth=mix(earth,albedo*(lightParams.z+incident*lightParams.w*max(dot(n,sunDir),0.)),lightParams.y);
      vec2 skyUV=vec2(.5-atan(eq.y,eq.x)/(2.*PI),.5-asin(clamp(eq.z,-1.,1.))/PI);
      float surveyA=texture2D(survey,skyUV).r;
      float surveyB=texture2D(survey,vec2(fract(skyUV.x+.5)-.5,skyUV.y)).r;
      float glow=255.*(abs(skyUV.x-.5)>.35?surveyB:surveyA);
      float sep=clamp(dot(local,moonDir),-1.,1.);
      float angle=degrees(acos(sep));
      float scatter=pow(10.,5.36)*(1.06+sep*sep)+mix(6.2e7/pow(max(.3,angle),2.),pow(10.,6.15-angle/40.),clamp((angle-8.)/4.,0.,1.));
      float air=inversesqrt(.04+.96*local.z*local.z);
      float trans=pow(10.,-.08*air);
      float extra=scatter*flux*(1.-trans)/(60.*air*pow(10.,-.08*(air-1.)));
      glow=sep>cosRadius?0.:glow/(1.+extra);
      float haze=pow(1.-clamp(alt/(PI*.5),0.,1.),2.8);
      float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec3 sky=(vec3(7.,12.,23.)+vec3(27.,15.,20.)*haze+vec3(1.04,.99,1.11)*glow+vec3(.87,.97,1.13)*10.*log(1.+extra)+noise)/255.;
      float sunSep=clamp(dot(local,sunDir),-1.,1.);
      vec3 horizon=mix(horizonColor,warmColor,pow((1.+sunSep)*.5,4.));
      vec3 day=mix(zenithColor,horizon,pow(1.-clamp(local.z,0.,1.),2.35));
      day=mix(day,vec3(255.,245.,213.),solarHalo/pow(1.+190.*(1.-sunSep),1.5));
      sky=mix(sky,(day+noise)/255.,lightParams.x);
      gl_FragColor=vec4(degrees(alt)<edge?earth:sky,1.);
    }`;
  function compile(type,src){
    const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  try{
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc=name=>gl.getUniformLocation(program,name);
    const uniform=Object.fromEntries(['span','terrainRange','nightFromAlbedo','localBasis','eqBasis','moonDir','moonGround','flux','cosRadius','sunDir','zenithColor','horizonColor','warmColor','incident','lightParams','solarHalo'].map(name=>[name,loc(name)]));
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    function upload(unit,name,image,format,mip){
      const texture=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,format,image.w,image.h,0,format,gl.UNSIGNED_BYTE,image.data);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
      if(mip)gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(loc(name),unit);
      return texture;
    }
    upload(0,'survey',levels[0],gl.LUMINANCE,true);
    const terrainSets=landscapes.map(({ground,dayGround,normals,horizon})=>{
      const data=new Uint8Array(horizon.length*4);
      horizon.forEach((angle,i)=>{
        const encoded=Math.round((angle+20)*1000);
        data[4*i]=encoded>>8;data[4*i+1]=encoded&255;data[4*i+3]=255;
      });
      const dayTexture=upload(3,'dayMap',dayGround,gl.RGBA,true);
      return [ground?upload(1,'terrain',ground,gl.RGBA,true):dayTexture,
        upload(2,'skyline',{w:horizon.length,h:1,data},gl.RGBA,false),
        dayTexture,upload(4,'normalMap',normals,gl.RGBA,false)];
    });
    let boundLandscape=-1;
    if(gl.getError()!==gl.NO_ERROR)throw Error('Sky texture upload failed');
    canvas.setAttribute('aria-hidden','true');canvas.id='sky-panorama';land.after(canvas);
    canvas.addEventListener('webglcontextlost',()=>{canvas.remove();drawHardware=null;lastBg=0;schedule();});
    return (cam,moon,sun)=>{
      const index=scene.perseids?1:0;
      if(boundLandscape!==index){
        terrainSets[index].forEach((texture,i)=>{
          gl.activeTexture(gl.TEXTURE0+i+1);gl.bindTexture(gl.TEXTURE_2D,texture);
        });
        const {top,span}=landscapes[index];
        gl.uniform2f(uniform.terrainRange,top,span);
        gl.uniform1i(uniform.nightFromAlbedo,landscapes[index].ground?0:1);
        boundLandscape=index;
      }
      const density=Math.min(devicePixelRatio||1,2,Math.sqrt(3200000/(width*height)));
      const w=Math.max(1,Math.round(width*density)),h=Math.max(1,Math.round(height*density));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.uniform2f(uniform.span,width/(2*scale),height/(2*scale));
      gl.uniformMatrix3fv(uniform.localBasis,false,[...cam.right,...cam.up,...cam.forward]);
      gl.uniformMatrix3fv(uniform.eqBasis,false,cam.eq.flat());
      gl.uniform2f(uniform.moonGround,moon.groundAmbient,moon.groundDirect);
      gl.uniform3fv(uniform.moonDir,moon.dir);gl.uniform1f(uniform.flux,moon.flux);gl.uniform1f(uniform.cosRadius,cos(moon.radius));
      gl.uniform3fv(uniform.sunDir,sun.dir);gl.uniform3fv(uniform.zenithColor,sun.zenith);
      gl.uniform3fv(uniform.horizonColor,sun.horizon);gl.uniform3fv(uniform.warmColor,sun.warm);
      gl.uniform3f(uniform.incident,1,sun.green,sun.blue);
      gl.uniform4f(uniform.lightParams,sun.skyMix,sun.groundMix,sun.ambient,sun.direct);
      gl.uniform1f(uniform.solarHalo,.90*smooth(-6,1,sun.degrees)*(1-(sun.eclipse?.covered??0)));
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }catch(error){console.warn('Using canvas for the sky panorama.',error.message);return null;}
}
