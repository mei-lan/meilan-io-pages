// Topocentric geometry in local east, north, up coordinates. Angles are radians.
const extinction = 0.20;    // Clear-air visual magnitudes per air mass.
const darkZenith = 60;      // Approx. 21.9 V mag/arcsec², in nanolamberts.
const normal = v => v.map(component => component / Math.hypot(...v));
let cachedMoon;

function bodyAtSite(body, date) {
  const eq = Astronomy.Equator(body, date, scene.observer, true, true);
  const h = Astronomy.Horizon(date, scene.observer, eq.ra, eq.dec);
  const az = h.azimuth * rad, alt = h.altitude * rad;
  return { az, alt, distance: eq.dist, dir: [cos(alt)*sin(az), cos(alt)*cos(az), sin(alt)] };
}

function transmission(up) {
  const airMass = 1 / Math.sqrt(0.04 + 0.96 * up * up);
  return 10 ** (-0.4 * extinction * airMass);
}

function moonAt(now) {
  const second = Math.floor(now / 1000);
  if (cachedMoon?.second === second) return cachedMoon;
  const date = new Date(now);
  const moon = bodyAtSite('Moon', date), sun = solarAt(now).geometric;
  const illumination = normal(sun.dir.map((n,i) => n * sun.distance - moon.dir[i] * moon.distance));
  const cosPhase = clamp(-dot(moon.dir, illumination), -1, 1);
  const phaseAngle = Math.acos(cosPhase) / rad;
  const fraction = (1 + cosPhase) / 2;
  const distanceKm = moon.distance * Astronomy.KM_PER_AU;
  const radius = Math.asin(1737.4 / distanceKm);
  const magnitudeTerm = 3.84 + 0.026 * phaseAngle + 4e-9 * phaseAngle ** 4;
  const incident = 10 ** (-0.4 * magnitudeTerm) * (384400 / distanceKm) ** 2;
  // Atmospheric scattering continues above the crater even when the rim hides the disk.
  const horizonFade = clamp((moon.alt + radius) / (2 * radius), 0, 1);
  const flux = incident * transmission(Math.max(0, moon.dir[2])) * horizonFade;
  // Relative to the model's full Moon at zenith. Compress the range for a
  // dark-adapted view; direct light fades as the lunar disk clears the rim.
  const exposure=Math.pow(flux/(10**(-.4*3.84)*transmission(1)),.65);
  const rimClearance=moon.alt-skyline(moon.az);
  const groundDirect=.30*exposure*smooth(-radius,radius,rimClearance);
  const groundAmbient=.045*exposure*Math.sqrt(Math.max(0,moon.dir[2]));
  const waxing = Astronomy.MoonPhase(date) < 180;
  let phaseName = waxing ? 'Waxing ' : 'Waning ';
  if (fraction > .995) phaseName = 'Full Moon';
  else if (fraction < .005) phaseName = 'New Moon';
  else if (Math.abs(fraction-.5)<.015) phaseName = waxing ? 'First quarter' : 'Last quarter';
  else phaseName += fraction>.5 ? 'gibbous' : 'crescent';
  cachedMoon = { ...moon, second, illumination, fraction, radius, flux, groundDirect, groundAmbient, phaseName };
  if(!lights.Moon)Object.assign(cachedMoon,{radius:0,flux:0,groundDirect:0,groundAmbient:0});
  return cachedMoon;
}

// Krisciunas & Schaefer (1991), equations 2, 3 and 15–21.
// Sample in chord length for finer angular resolution near the lunar disk.
const scatterSamples = 2048;
const scattering = Float32Array.from({length: scatterSamples+1}, (_, i) => {
  const halfChord = i / scatterSamples;
  const angle = 2 * Math.asin(halfChord) / rad;
  const cosine = 1 - 2 * halfChord ** 2;
  const wide = 10 ** (6.15 - angle / 40);
  const narrow = 6.2e7 / Math.max(0.3, angle) ** 2;
  const blend = clamp((angle - 8) / 4, 0, 1);
  return 10 ** 5.36 * (1.06 + cosine ** 2) + narrow * (1-blend) + wide * blend;
});
const atmosphericRatio = Float32Array.from({length:1025}, (_, i) => {
  const up = i / 1024;
  const airMass = 1 / Math.sqrt(0.04 + 0.96 * up * up);
  const dark = darkZenith * airMass * 10 ** (-0.4 * extinction * (airMass - 1));
  return (1 - transmission(up)) / dark;
});
function excessLight(moon, cosine, up) {
  if (!moon.flux) return 0;
  const index = Math.sqrt(clamp((1-cosine)/2,0,1)) * scatterSamples;
  const low = Math.min(scatterSamples-1, Math.floor(index));
  const scatter = scattering[low] + (index-low)*(scattering[low+1]-scattering[low]);
  return scatter * moon.flux * atmosphericRatio[Math.round(clamp(up,0,1)*1024)];
}

const lunarSprite = document.createElement('canvas');
lunarSprite.width = lunarSprite.height = 64;
const lunarContext = lunarSprite.getContext('2d');
function drawMoon(cam, moon) {
  if (moon.alt + moon.radius < 0) return;
  const right = dot(moon.dir, cam.right), up = dot(moon.dir, cam.up);
  const front = dot(moon.dir, cam.forward);
  if (front < -0.2) return;
  const sx = right/(1+front), sy = up/(1+front);
  const x = width/2 + scale*sx, y = height/2 - scale*sy;
  const radiusPx = scale * moon.radius/(1+front);
  if (x+radiusPx<0 || x-radiusPx>width || y+radiusPx<0 || y-radiusPx>height) return;
  // Tangents of the stereographic projection orient the bright limb toward the Sun.
  const tangentX = cam.right.map((n,i) => n - sx*(moon.dir[i]+cam.forward[i]));
  const tangentY = cam.up.map((n,i) => n - sy*(moon.dir[i]+cam.forward[i]));
  const lightX = dot(moon.illumination,tangentX), lightY = dot(moon.illumination,tangentY);
  const lightZ = -dot(moon.illumination,moon.dir);
  const pixels = lunarContext.createImageData(64,64);
  for (let j=0; j<64; j++) for (let i=0; i<64; i++) {
    const dx=(i+0.5)/32-1, dy=1-(j+0.5)/32, r2=dx*dx+dy*dy;
    if (r2>=1) continue;
    const cosine = dx*lightX+dy*lightY+Math.sqrt(1-r2)*lightZ;
    if (cosine<=0) continue;
    const v = moon.dir.map((n,k) => n + moon.radius*(dx*tangentX[k]+dy*tangentY[k]));
    if (Math.atan2(v[2],Math.hypot(v[0],v[1])) < skyline(Math.atan2(v[0],v[1]))) continue;
    const shade = 0.63 + 0.37*cosine ** 0.25;
    const off=4*(j*64+i);
    pixels.data[off]=255*shade; pixels.data[off+1]=251*shade;
    pixels.data[off+2]=231*shade; pixels.data[off+3]=255;
  }
  lunarContext.putImageData(pixels,0,0);
  ctx.drawImage(lunarSprite,x-radiusPx,y-radiusPx,2*radiusPx,2*radiusPx);
}
