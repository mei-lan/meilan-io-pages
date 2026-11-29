// A small 3D Mei-Lan on a lazy susan. Each role is a "look": outfit, props, pose, face.
// Selecting a look spins the turntable once and swaps everything while her back is turned.
import * as T from "./three.module.min.js";

const LAND = [[-68,-54,-66,-54,-65,-55,-67,-55,-68,-56,-69,-55,-71,-55,-72,-54,-75,-53,-72,-54,-70,-53,-68,-53],[173,-41,174,-42,173,-43,172,-44,171,-45,170,-46,169,-47,168,-46,167,-45,168,-44,170,-44,171,-43,172,-42,173,-40],[175,-36,176,-37,177,-38,179,-38,178,-39,177,-40,176,-41,175,-42,175,-40,174,-39,175,-38,174,-37,173,-35,175,-36],[50,-14,50,-16,49,-17,49,-19,48,-22,48,-24,47,-25,45,-26,44,-25,43,-23,43,-21,44,-20,44,-18,44,-16,46,-16,47,-15,48,-14,49,-13,50,-12,50,-14],[144,-14,145,-15,146,-17,146,-19,148,-20,149,-21,150,-22,151,-23,152,-24,153,-25,153,-27,154,-28,153,-29,153,-31,152,-33,151,-34,150,-36,149,-38,147,-38,146,-39,145,-38,144,-39,142,-38,140,-37,139,-36,138,-35,138,-33,137,-34,136,-35,135,-34,134,-33,133,-32,131,-31,130,-32,128,-32,126,-32,125,-33,124,-34,122,-34,120,-34,119,-35,117,-35,116,-34,116,-32,115,-31,115,-29,114,-28,113,-27,114,-26,113,-24,114,-23,115,-22,116,-21,118,-20,120,-20,121,-19,122,-18,123,-16,124,-17,125,-15,126,-14,128,-14,129,-15,130,-14,131,-13,132,-12,133,-11,134,-12,136,-12,137,-13,136,-14,135,-15,136,-16,138,-16,139,-17,140,-18,141,-17,142,-15,142,-13,142,-11,143,-12,144,-13],[134,-1,134,-3,136,-2,138,-2,140,-2,141,-3,143,-3,145,-4,146,-5,148,-6,147,-7,148,-8,149,-9,150,-10,151,-11,150,-10,148,-10,147,-9,146,-8,144,-8,143,-9,141,-9,140,-8,138,-8,139,-7,138,-6,136,-5,135,-4,133,-4,132,-3,133,-2,131,-1,132,0,134,-1],[125,1,124,0,121,0,120,-1,123,-1,122,-2,122,-4,123,-5,121,-5,122,-4,121,-3,120,-4,120,-6,119,-5,120,-4,119,-3,119,-1,120,0,121,1,123,1,125,2],[106,-6,104,-5,103,-4,101,-3,100,-1,99,0,99,2,97,3,96,4,95,5,97,5,98,4,100,3,101,2,102,1,104,0,103,-1,105,-2,106,-3,106,-6],[118,2,119,1,117,0,118,-1,117,-2,116,-4,114,-3,112,-3,110,-3,110,-1,109,0,110,2,111,3,113,3,114,4,115,5,116,6,117,7,118,6,119,5,118,4,117,3,118,2],[141,37,140,35,137,35,136,33,135,34,133,34,131,34,132,33,131,31,130,32,129,33,130,34,132,35,135,36,137,37,139,38,140,39,140,41,142,40,141,38],[-56,51,-57,50,-55,50,-53,49,-53,47,-54,48,-55,47,-56,48,-59,48,-58,49,-57,51,-56,52],[-3,59,-4,58,-2,58,-3,56,-1,55,0,54,2,53,1,52,-1,51,-2,50,-3,51,-4,50,-6,50,-4,51,-5,52,-3,53,-4,55,-5,56,-6,55,-6,57,-5,59,-3,59],[-15,66,-14,65,-15,64,-18,64,-19,63,-20,64,-23,64,-24,65,-22,65,-24,66,-22,66,-19,66,-16,67,-15,66],[-180,69,-178,68,-175,67,-174,66,-175,67,-172,67,-170,66,-173,65,-174,64,-175,65,-177,66,-178,65,-179,66,-180,65,180,65,177,65,178,64,179,63,177,63,175,62,172,61,171,60,169,61,166,60,164,60,163,59,162,58,163,56,162,55,160,54,159,53,158,52,157,51,156,52,155,55,156,57,157,58,160,59,162,60,164,61,164,63,163,62,160,61,159,62,157,61,154,60,155,59,153,59,151,59,150,60,149,59,145,59,142,59,139,57,135,55,137,55,138,54,140,54,141,53,141,51,140,48,139,47,138,46,137,45,136,44,135,43,133,43,131,43,130,42,129,41,128,40,127,39,129,37,129,35,127,34,126,35,127,36,126,37,125,38,125,40,123,40,122,39,121,40,122,41,120,40,119,39,118,38,119,37,121,38,122,37,121,36,119,35,120,34,121,33,122,32,121,31,122,30,122,28,120,27,119,25,117,24,116,23,114,22,112,22,111,21,110,20,109,22,107,21,106,20,106,18,107,17,108,16,109,15,109,13,108,11,107,10,105,9,104,10,103,11,102,13,100,13,99,11,99,9,100,8,101,7,102,6,103,5,103,3,104,2,101,3,101,5,100,6,99,8,98,9,99,10,98,11,99,13,98,14,98,16,97,17,95,16,94,18,94,20,92,21,91,23,90,22,88,22,87,21,86,20,85,19,84,18,82,17,81,16,80,15,80,13,80,10,79,9,78,8,77,9,76,10,75,12,75,14,74,15,73,18,73,20,71,21,69,22,68,24,67,25,65,25,63,25,61,25,59,26,57,26,56,27,55,26,53,27,52,28,51,29,50,30,48,30,49,28,50,27,51,25,52,26,51,25,52,24,54,24,55,25,56,26,57,24,59,24,60,23,59,22,58,20,57,19,56,18,55,17,53,17,52,16,51,15,49,14,47,14,46,13,44,13,43,14,43,16,42,17,41,19,40,20,39,21,39,23,38,24,37,25,36,27,35,28,35,30,34,28,32,30,33,29,34,26,35,25,36,24,37,22,37,20,38,18,39,17,40,15,41,14,42,13,43,12,44,11,45,10,46,11,48,11,50,12,51,11,51,9,50,8,49,7,49,5,48,4,47,3,46,2,44,1,43,0,42,-1,41,-2,40,-3,39,-5,39,-7,40,-9,40,-11,41,-13,41,-15,40,-16,39,-17,37,-18,36,-19,35,-20,35,-22,36,-23,35,-24,34,-25,33,-26,32,-28,31,-29,30,-31,29,-32,28,-33,26,-34,24,-34,22,-34,20,-35,19,-34,18,-33,18,-31,17,-30,16,-29,15,-27,15,-25,14,-24,14,-22,13,-21,13,-19,12,-18,12,-16,12,-14,13,-13,14,-12,13,-10,13,-8,12,-6,11,-4,10,-3,9,-2,9,0,10,2,9,4,7,4,5,5,4,6,2,6,-1,5,-3,5,-5,5,-7,5,-8,4,-9,5,-10,6,-11,7,-13,8,-14,9,-15,10,-16,11,-17,12,-17,14,-18,15,-17,16,-16,17,-16,19,-17,21,-16,23,-15,24,-15,26,-14,27,-13,28,-11,29,-10,30,-9,32,-8,34,-6,35,-5,36,-4,35,-2,35,-1,36,1,36,3,37,5,37,7,37,10,37,11,36,10,34,11,33,13,33,15,32,16,31,18,31,19,30,20,31,21,33,23,33,24,32,26,32,27,31,29,31,31,32,32,31,34,31,35,32,35,34,36,35,36,37,34,36,32,37,30,36,29,37,27,38,26,39,27,40,29,40,31,41,32,42,34,42,37,41,40,41,42,42,41,43,39,44,38,45,38,47,36,47,35,46,36,45,34,44,33,45,34,46,32,46,31,47,30,46,29,45,28,43,29,41,27,41,26,40,25,41,24,40,23,39,24,38,23,37,22,36,21,38,20,39,19,40,20,42,18,42,17,43,16,44,15,45,14,46,12,45,13,44,14,43,15,42,17,41,18,40,16,40,17,39,16,38,16,40,15,41,13,41,12,42,11,43,10,44,8,44,7,43,5,43,3,43,2,41,0,40,0,38,-1,37,-3,37,-5,36,-7,37,-9,37,-10,39,-9,40,-9,42,-8,44,-5,44,-4,43,-2,43,-1,44,-1,46,-2,47,-3,48,-5,49,-3,49,-2,50,-1,49,1,50,2,51,4,52,5,53,6,54,7,53,8,54,9,55,8,56,9,57,11,58,10,57,11,56,10,55,11,54,13,54,15,54,16,55,18,55,19,54,20,55,21,56,22,57,23,58,24,57,23,59,25,59,26,60,27,59,29,60,28,61,26,60,24,60,22,60,21,61,22,62,21,63,22,64,25,65,24,66,22,66,21,65,20,64,18,63,17,61,19,60,18,59,16,57,15,56,14,55,13,56,12,57,11,59,8,58,6,59,5,60,5,62,6,63,9,63,11,64,12,66,15,68,16,69,19,70,21,70,23,70,25,71,28,71,31,70,34,69,37,69,40,68,41,67,40,66,38,66,34,67,35,66,35,64,37,64,40,65,42,66,44,66,45,67,44,68,43,69,46,68,48,67,50,68,54,69,53,68,55,68,57,68,59,69,60,68,61,69,60,70,64,70,65,69,69,68,68,69,67,70,69,72,70,73,73,73,72,71,73,70,74,68,71,66,73,67,75,68,74,69,74,71,75,72,76,71,78,72,80,72,81,73,82,74,85,74,87,74,88,75,90,76,93,76,96,76,99,76,101,76,102,77,104,78,106,77,107,76,108,77,111,77,113,76,114,75,110,74,112,74,114,73,116,74,119,74,123,73,125,74,127,74,129,73,128,72,130,71,132,72,134,71,136,72,137,71,138,72,140,71,139,72,140,73,150,72,153,71,157,71,159,71,160,70,161,69,162,70,164,70,166,69,168,70,170,69,174,70,176,70,179,69,-180,69],[-91,69,-89,69,-88,68,-87,67,-86,68,-86,70,-84,70,-81,69,-82,68,-81,67,-83,66,-85,66,-86,67,-87,65,-88,64,-90,64,-91,63,-93,62,-94,61,-95,60,-93,59,-92,57,-89,57,-88,56,-86,56,-85,55,-83,55,-82,54,-81,52,-80,51,-79,52,-79,54,-80,55,-78,55,-77,56,-77,58,-79,59,-77,60,-78,61,-77,63,-76,62,-74,62,-72,62,-71,61,-70,60,-69,59,-68,58,-66,59,-65,60,-64,59,-63,58,-61,57,-62,56,-60,56,-58,55,-57,54,-56,53,-57,51,-59,51,-60,50,-62,50,-64,50,-66,50,-69,49,-70,48,-71,47,-69,48,-67,49,-65,49,-65,47,-64,46,-62,46,-61,47,-60,46,-61,45,-63,45,-64,44,-66,44,-64,45,-66,45,-68,44,-70,44,-71,43,-70,42,-71,41,-73,41,-74,40,-75,39,-76,37,-76,39,-77,38,-76,37,-76,35,-78,34,-79,33,-81,32,-81,30,-81,28,-80,27,-80,25,-81,26,-82,27,-83,28,-84,30,-86,30,-88,30,-90,30,-89,29,-91,29,-92,30,-94,30,-95,29,-97,28,-97,26,-98,25,-98,23,-97,21,-96,19,-94,18,-93,19,-91,19,-90,21,-88,21,-87,22,-87,20,-88,19,-88,17,-89,16,-87,16,-85,16,-84,15,-83,14,-84,13,-83,12,-84,11,-83,10,-82,9,-80,9,-79,10,-78,9,-76,9,-75,11,-73,11,-72,12,-72,10,-71,9,-71,11,-70,12,-69,11,-67,11,-66,10,-64,10,-63,11,-62,10,-61,9,-60,8,-58,7,-57,6,-55,6,-53,5,-52,4,-51,2,-50,1,-51,0,-49,0,-48,-1,-45,-2,-43,-2,-41,-3,-39,-4,-37,-5,-35,-5,-35,-7,-35,-9,-36,-10,-37,-11,-38,-12,-39,-13,-39,-16,-39,-18,-40,-20,-41,-21,-42,-22,-43,-23,-45,-23,-46,-24,-48,-25,-49,-27,-49,-29,-51,-31,-52,-32,-53,-33,-54,-34,-55,-35,-57,-34,-57,-36,-58,-38,-59,-39,-61,-39,-62,-40,-63,-41,-65,-41,-64,-42,-63,-43,-65,-43,-65,-45,-67,-45,-68,-46,-67,-47,-66,-48,-67,-49,-68,-50,-69,-51,-68,-52,-70,-53,-71,-54,-73,-54,-74,-53,-75,-52,-75,-50,-76,-49,-75,-48,-74,-47,-76,-47,-75,-46,-74,-44,-73,-42,-74,-43,-74,-40,-73,-39,-74,-38,-73,-37,-72,-34,-71,-32,-72,-31,-71,-30,-71,-28,-71,-26,-70,-24,-70,-21,-70,-18,-71,-17,-73,-16,-75,-15,-76,-14,-77,-12,-78,-10,-79,-8,-80,-7,-81,-6,-81,-4,-80,-3,-81,-2,-80,0,-79,1,-78,3,-77,4,-78,6,-77,7,-78,8,-79,9,-80,8,-81,7,-82,8,-84,8,-85,10,-86,11,-87,12,-88,13,-90,14,-92,14,-93,16,-95,16,-97,16,-99,17,-101,17,-102,18,-104,19,-105,20,-106,21,-106,23,-107,24,-108,25,-109,26,-110,27,-111,28,-112,29,-113,30,-114,32,-115,31,-114,30,-113,29,-112,28,-111,26,-111,24,-109,23,-111,24,-112,25,-113,26,-114,27,-115,28,-114,29,-116,30,-117,32,-118,34,-120,34,-121,35,-122,36,-123,38,-124,39,-124,41,-125,43,-124,44,-124,46,-124,48,-123,47,-123,49,-125,50,-127,51,-128,52,-129,53,-131,54,-132,55,-134,57,-135,58,-137,58,-138,59,-140,60,-143,60,-146,60,-147,61,-148,60,-150,60,-151,59,-152,60,-151,61,-153,60,-154,59,-155,58,-156,57,-158,56,-160,56,-161,55,-163,55,-165,54,-164,55,-162,56,-160,56,-159,57,-158,58,-157,59,-159,59,-161,59,-162,60,-164,60,-165,61,-166,62,-165,63,-163,63,-162,64,-161,65,-163,64,-164,65,-165,64,-166,65,-168,66,-164,67,-162,66,-164,67,-165,68,-167,68,-166,69,-164,69,-163,70,-161,70,-159,71,-157,71,-155,71,-152,71,-151,70,-150,71,-148,70,-146,70,-144,70,-142,70,-139,69,-137,69,-134,70,-131,70,-129,70,-127,70,-126,69,-124,70,-121,70,-120,69,-118,69,-116,69,-114,68,-111,68,-109,67,-108,68,-107,69,-105,69,-104,68,-101,68,-98,68,-96,68,-94,69,-95,70,-96,71,-95,72,-93,71,-92,70,-91,69],[-114,73,-112,73,-111,72,-110,73,-108,72,-107,73,-105,73,-104,71,-103,70,-101,70,-103,70,-102,69,-104,69,-106,69,-109,69,-112,69,-114,69,-116,69,-117,70,-115,70,-112,70,-114,71,-116,71,-118,71,-116,71,-118,71,-119,72,-118,73,-115,73],[-87,73,-85,73,-82,74,-81,73,-79,72,-78,73,-76,72,-74,72,-72,72,-71,71,-69,71,-68,70,-67,69,-69,69,-66,68,-63,67,-62,66,-64,65,-67,66,-66,65,-65,64,-66,63,-69,64,-67,63,-66,62,-69,62,-71,63,-72,64,-75,65,-78,64,-79,65,-76,65,-74,65,-73,67,-75,69,-77,69,-78,70,-81,70,-85,70,-87,70,-89,70,-90,71,-88,71,-90,71,-89,73,-88,74,-86,74,-87,73],[-120,71,-123,71,-126,72,-125,73,-124,74,-122,74,-120,74,-118,74,-116,73,-119,73,-120,72],[-108,76,-106,76,-110,75,-112,74,-114,74,-112,75,-116,75,-118,75,-116,76,-113,76,-111,76,-109,75,-110,76,-109,77,-108,76],[58,71,54,71,52,71,51,72,52,73,54,74,56,75,58,76,61,76,65,76,66,77,68,77,65,76,62,75,58,74,57,73,55,72,58,71],[-95,77,-92,77,-91,76,-89,76,-86,75,-85,76,-83,76,-81,76,-80,75,-82,74,-83,75,-86,74,-88,74,-90,75,-92,75,-93,76,-96,76,-97,77,-95,77],[18,80,22,79,19,79,18,78,17,77,14,77,15,78,13,78,11,79,10,80,13,80,15,80,17,80],[100,79,98,79,95,79,93,79,91,80,94,81,96,81,98,81,100,80],[-87,80,-86,79,-89,78,-91,78,-93,78,-94,79,-96,80,-95,81,-92,81,-89,81,-88,80],[-68,83,-66,83,-64,83,-62,83,-64,82,-67,82,-65,82,-68,81,-71,80,-73,80,-74,79,-77,79,-75,79,-76,78,-78,78,-80,77,-78,77,-81,76,-83,76,-86,76,-88,76,-90,77,-88,77,-85,78,-88,78,-87,79,-85,79,-87,80,-84,80,-82,80,-84,81,-88,81,-90,81,-91,82,-89,82,-87,82,-85,83,-83,82,-82,83,-79,83,-76,83,-73,83,-71,83,-68,83],[-27,84,-21,83,-23,82,-27,82,-32,82,-28,82,-25,82,-23,82,-21,82,-16,82,-13,82,-12,81,-16,81,-17,80,-20,80,-18,80,-19,79,-20,78,-18,77,-20,77,-22,77,-20,76,-21,75,-19,74,-22,74,-20,74,-21,73,-24,73,-22,73,-24,73,-25,72,-23,72,-22,71,-24,70,-26,71,-24,70,-22,70,-25,69,-28,68,-31,68,-33,68,-34,67,-36,66,-38,66,-40,65,-41,64,-43,63,-42,62,-43,61,-45,60,-46,61,-48,61,-50,62,-52,64,-54,66,-53,67,-51,69,-52,70,-53,69,-55,70,-54,71,-51,71,-53,71,-54,72,-55,71,-56,72,-55,73,-56,74,-57,75,-59,75,-61,76,-63,76,-66,76,-69,76,-71,77,-69,77,-67,77,-71,78,-73,78,-69,79,-66,79,-65,80,-68,80,-67,81,-64,81,-62,81,-63,82,-60,82,-57,82,-54,82,-50,82,-48,82,-45,82,-47,82,-43,83,-40,83,-39,84,-35,84,-27,84]]; // coarse land outlines, [lon, lat, lon, lat, ...] per polygon (Natural Earth 110m, simplified)

const PI = Math.PI, TAU = PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeIO = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const backOut = (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const C = {
  skin: 0xf3c9a8, nose: 0xeab896, hair: 0x4a2d23, line: "#3a211b", gold: 0xf2c14e, accent: 0xf2cd87,
  red: 0xc9402f, ink: 0x25232d, cream: 0xf4ecdf, white: 0xfaf7f2,
};

/* ---------- tiny mesh kit ---------- */
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .86, metalness: 0, ...o });
const shared = new Map();
const mat = (c) => (typeof c !== "number" ? c : shared.get(c) || (shared.set(c, std(c)), shared.get(c)));
const twoSided = new Map();
const two = (c) => twoSided.get(c) || (twoSided.set(c, std(c, { side: T.DoubleSide })), twoSided.get(c));
const shiny = (c, e) => std(c, { roughness: .32, emissive: e });
const glow = (c, o = {}) => new T.MeshBasicMaterial({ color: c, ...o });
const G = {
  sph: (r, w = 28, h = 20) => new T.SphereGeometry(r, w, h),
  cap: (r, l) => new T.CapsuleGeometry(r, l, 8, 20),
  cyl: (a, b, h, n = 28) => new T.CylinderGeometry(a, b, h, n),
  box: (w, h, d) => new T.BoxGeometry(w, h, d),
  tor: (r, t, arc = TAU) => new T.TorusGeometry(r, t, 10, 40, arc),
};
function put(parent, geo, material, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const m = new T.Mesh(geo, mat(material));
  m.position.set(...p); m.rotation.set(...r);
  typeof s === "number" ? m.scale.setScalar(s) : m.scale.set(...s);
  m.castShadow = true; parent.add(m); return m;
}
const grp = (parent, p = [0, 0, 0], r = [0, 0, 0]) => { const g = new T.Group(); g.position.set(...p); g.rotation.set(...r); parent && parent.add(g); return g; };
function roundRect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
const slab = (w, h, d, r) => { const g = new T.ExtrudeGeometry(roundRect(w, h, r), { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g; };
function heartGeo(size, depth) {
  const s = new T.Shape();
  s.moveTo(0, -.9); s.bezierCurveTo(-1.5, .1, -.9, 1.15, 0, .45); s.bezierCurveTo(.9, 1.15, 1.5, .1, 0, -.9);
  const g = new T.ExtrudeGeometry(s, { depth: depth / size, bevelEnabled: true, bevelThickness: .12, bevelSize: .12, bevelSegments: 3, curveSegments: 14 });
  g.translate(0, 0, -depth / size / 2); g.scale(size, size, size); return g;
}
function starGeo(r) {
  const s = new T.Shape();
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = i % 2 ? r * .32 : r; i ? s.lineTo(Math.sin(a) * q, Math.cos(a) * q) : s.moveTo(0, q); }
  return new T.ShapeGeometry(s);
}
// an ellipsoid bent onto a sphere of radius R at (az, el) degrees: a long, b wide, `thick` proud of the surface, turned by `spin`
function wrapBlob(az, el, R, spin, a, b, thick) {
  const g = new T.SphereGeometry(1, 36, 24), pos = g.attributes.position, A = az * PI / 180, E = el * PI / 180;
  const n = new T.Vector3(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)), r = new T.Vector3(Math.cos(A), 0, -Math.sin(A)), d = new T.Vector3().crossVectors(n, r);
  const r2 = r.clone().multiplyScalar(Math.cos(spin)).addScaledVector(d, Math.sin(spin)), d2 = new T.Vector3().crossVectors(n, r2), v = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const q = Math.hypot(pos.getX(i), pos.getZ(i)), u = pos.getX(i) * a, w = pos.getZ(i) * b, h = Math.sign(pos.getY(i)) * Math.sqrt(Math.max(0, 1 - q ** 6)) * thick, rho = Math.hypot(u, w) || 1e-6, ang = rho / R;
    v.copy(n).multiplyScalar(Math.cos(ang)).addScaledVector(r2, u / rho * Math.sin(ang)).addScaledVector(d2, w / rho * Math.sin(ang)).multiplyScalar(R + h);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
function lathe(points, seg = 32) { return new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), seg); }

/* ---------- the face: a small canvas wrapped onto the front of the head ---------- */
const FW = 512, FH = 384;
const FACE0 = { oL: 1, oR: 1, lid: 0, hL: 0, hR: 0, px: 0, py: 0, bY: 0, bA: 0, bT: 0, mw: 30, mc: .7, mo: 0, ms: 0, wav: 0, teeth: 0, blush: .5, bags: 0, star: 0, sweat: 0 };
const face = (o) => ({ ...FACE0, ...o });
function drawFace(ctx, f, blink) {
  ctx.clearRect(0, 0, FW, FH);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const cy = 188, ex = 90, rx = 31, ry = 39;
  // cheeks
  if (f.blush > .02) for (const s of [-1, 1]) {
    const g = ctx.createRadialGradient(256 + s * 128, 246, 2, 256 + s * 128, 246, 40);
    g.addColorStop(0, `rgba(245,120,125,${.5 * f.blush})`); g.addColorStop(1, "rgba(245,120,125,0)");
    ctx.fillStyle = g; ctx.fillRect(256 + s * 128 - 44, 200, 88, 92);
  }
  for (const s of [-1, 1]) {
    const cx = 256 + s * ex, open = (s < 0 ? f.oL : f.oR) * blink, happy = s < 0 ? f.hL : f.hR;
    ctx.strokeStyle = C.line;
    if (happy > .5) { ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx - 28, cy + 10); ctx.quadraticCurveTo(cx, cy - 30, cx + 28, cy + 10); ctx.stroke(); }
    else if (open < .14) { ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx - 28, cy + 4); ctx.quadraticCurveTo(cx, cy + 20, cx + 28, cy + 4); ctx.stroke(); }
    else {
      const h = ry * open, lidY = cy - h + 2 * h * f.lid;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, h, 0, 0, TAU); ctx.clip();
      ctx.beginPath(); ctx.rect(cx - rx - 4, lidY, 2 * rx + 8, 2 * h + 8); ctx.clip();
      ctx.fillStyle = "#fffaf4"; ctx.fillRect(cx - rx, cy - h, 2 * rx, 2 * h);
      const ix = cx + f.px * 9, iy = cy + f.py * 9 + 2;
      ctx.fillStyle = "#5a3324"; ctx.beginPath(); ctx.arc(ix, iy, 25, 0, TAU); ctx.fill();
      ctx.fillStyle = "#24140f"; ctx.beginPath(); ctx.arc(ix, iy, 15, 0, TAU); ctx.fill();
      ctx.fillStyle = "#fff";
      if (f.star > .5) { for (const [dx, dy, r] of [[-8, -10, 12], [9, 9, 6]]) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = i % 2 ? r * .36 : r; ctx.lineTo(ix + dx + Math.sin(a) * q, iy + dy + Math.cos(a) * q); } ctx.fill(); } }
      else { ctx.beginPath(); ctx.arc(ix - 8, iy - 10, 7.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(ix + 8, iy + 9, 3.5, 0, TAU); ctx.fill(); }
      ctx.restore();
      // upper lash
      ctx.lineWidth = 7;
      if (f.lid > .04) { const q = (lidY - cy) / h, dx = rx * Math.sqrt(Math.max(0, 1 - q * q)); ctx.beginPath(); ctx.moveTo(cx - dx - 2, lidY); ctx.lineTo(cx + dx + 2, lidY); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(cx, cy, rx, h, 0, PI * 1.08, PI * 1.92); ctx.stroke(); }
      ctx.lineWidth = 5; ctx.beginPath(); const lx = cx + s * (rx - 2), ly = Math.max(lidY, cy - h * .45); ctx.moveTo(lx, ly); ctx.lineTo(lx + s * 8, ly - 7); ctx.stroke();
    }
    if (f.bags > .05) { ctx.strokeStyle = `rgba(150,95,110,${.55 * f.bags})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 20, cy + ry + 4); ctx.quadraticCurveTo(cx, cy + ry + 13, cx + 20, cy + ry + 4); ctx.stroke(); }
    // brow
    ctx.save(); ctx.translate(cx, cy - 63 + f.bY + (s > 0 ? -f.bT : f.bT * .4)); ctx.rotate(-s * f.bA);
    ctx.strokeStyle = C.line; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-26, 2); ctx.quadraticCurveTo(0, -8, 26, 2); ctx.stroke(); ctx.restore();
  }
  // mouth
  const mx = 256, my = 298, w = f.mw, c = f.mc;
  const L = [mx - w, my - c * 8 + f.ms * 5], R = [mx + w, my - c * 8 - f.ms * 11];
  ctx.strokeStyle = "#5c2622"; ctx.lineWidth = 6.5;
  if (f.mo < .08) {
    ctx.beginPath(); ctx.moveTo(...L);
    if (f.wav > .05) { const n = 16; for (let i = 1; i <= n; i++) { const u = i / n; ctx.lineTo(lerp(L[0], R[0], u), lerp(L[1], R[1], u) + Math.sin(u * TAU * 1.5) * 5 * f.wav + Math.sin(u * PI) * c * 10); } }
    else ctx.quadraticCurveTo(mx, my + c * 18, ...R);
    ctx.stroke();
  } else {
    const path = () => { ctx.beginPath(); ctx.moveTo(...L); ctx.quadraticCurveTo(mx, my + c * 5 - f.mo * 3, ...R); ctx.quadraticCurveTo(mx, my + c * 20 + f.mo * 52, ...L); ctx.closePath(); };
    ctx.save(); path(); ctx.fillStyle = "#74222d"; ctx.fill(); ctx.clip();
    ctx.fillStyle = "#f28a8f"; ctx.beginPath(); ctx.ellipse(mx + 2, my + c * 12 + f.mo * 34, w * .62, 15, 0, 0, TAU); ctx.fill();
    if (f.teeth > .3) { ctx.fillStyle = "#fffaf4"; ctx.fillRect(mx - w, my - 22, 2 * w, 22 + c * 2 + f.mo * 7); }
    ctx.restore(); path(); ctx.stroke();
  }
  if (f.sweat > .05) {
    ctx.globalAlpha = f.sweat; ctx.fillStyle = "#a9dcf5"; ctx.strokeStyle = "#6fb6dd"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(430, 96); ctx.bezierCurveTo(414, 122, 416, 140, 430, 140); ctx.bezierCurveTo(444, 140, 446, 122, 430, 96); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
  }
}

/* ---------- poses: hand targets in torso space, solved with two-bone IK ---------- */
// R is her right arm (screen left when she faces you). h: hand, p: elbow hint, f: finger direction (fw = how much it overrides the forearm),
// n: palm normal, pt: how open the hand is (fingers out), sit: how far the body drops onto a seat.
const REST = {
  Rh: [-.35, .09, .06], Rp: [-1, -.2, -.7], Rf: [0, -1, 0], Rfw: [0], Rn: [1, 0, .2], Rpt: [0],
  Lh: [.35, .09, .06], Lp: [1, -.2, -.7], Lf: [0, -1, 0], Lfw: [0], Ln: [-1, 0, .2], Lpt: [0],
  head: [0, 0, 0], torso: [0, 0, 0], lift: [0], sit: [0], scale: [1], hscale: [1], yaw: [0],
};
const pose = (o) => ({ ...REST, ...o });
const mixInto = (out, a, b, k) => { for (const key in a) { const x = a[key], y = b[key], o = out[key] || (out[key] = []); for (let i = 0; i < x.length; i++) o[i] = lerp(x[i], y[i], k); } return out; };
const copyOf = (a) => mixInto({}, a, a, 0);
const L1 = .33, L2 = .31, SX = .255, SY = .63;

// torso silhouette: radius at each height, squashed front to back
const TP = [[0, 0], [.015, .19], [.08, .214], [.3, .208], [.5, .218], [.6, .212], [.67, .18], [.71, .12], [.725, 0]], TZ = .84;
const tr = (y) => { for (let i = 1; i < TP.length; i++) if (y <= TP[i][0]) { const [y0, r0] = TP[i - 1], [y1, r1] = TP[i]; return lerp(r0, r1, (y - y0) / (y1 - y0)); } return 0; };
const torsoGeo = () => lathe(TP.map(([y, r]) => [r, y]), 40);
// a piece of clothing lying on the torso: from height y0 to y1, centred at angle phi (0 = front), half as wide as `half`
function shell(parent, color, y0, y1, phi = 0, half = PI, grow = .006, flare = 0) {
  const pts = []; for (let i = 0; i <= 14; i++) { const y = lerp(y0, y1, i / 14); pts.push(new T.Vector2(tr(clamp(y, .016, .7)) + grow + flare * (1 - i / 14), y)); }
  return put(parent, new T.LatheGeometry(pts, half >= PI ? 40 : 18, phi - half, half * 2), two(color), [0, 0, 0], [0, 0, 0], [1, 1, TZ]);
}

/* ---------- the rig ---------- */
function buildRig() {
  const spin = new T.Group(), root = grp(spin), body = grp(root);
  const m = { torso: std(C.red, { side: T.DoubleSide }), upper: std(C.red), fore: std(C.red), hand: std(C.skin), leg: std(C.skin), shoe: std(C.ink), sock: std(C.ink) };
  const legs = [-1, 1].map((s) => {
    const g = grp(body, [s * .112, 0, 0]);
    put(g, G.cap(.082, .3), m.leg, [0, .27, 0]);
    put(g, G.cyl(.089, .092, .1), m.sock, [0, .13, 0]);
    put(g, G.sph(.1), m.shoe, [0, .068, .04], [0, 0, 0], [1.08, .7, 1.55]);
    return g;
  });
  const torso = grp(body, [0, .5, 0]);
  put(torso, torsoGeo(), m.torso, [0, 0, 0], [0, 0, 0], [1, 1, TZ]);
  put(torso, G.cyl(.085, .1, .16), C.skin, [0, .74, 0]);
  const head = grp(torso, [0, .76, 0]), skull = grp(head, [0, .43, 0]);
  put(skull, G.sph(.46, 96, 64), C.skin);
  put(skull, G.sph(.034), C.nose, [0, -.125, .446], [0, 0, 0], [1.1, .8, .7]);
  const cv = document.createElement("canvas"); cv.width = FW; cv.height = FH;
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const az = 62 * PI / 180, t0 = 48 * PI / 180, t1 = 142 * PI / 180;
  const patch = new T.Mesh(new T.SphereGeometry(.4625, 48, 32, PI / 2 - az, az * 2, t0, t1 - t0), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .86, depthWrite: false }));
  patch.renderOrder = 1; skull.add(patch);

  // hair: one cap pushed back and up so the face pokes out of it, then a style on top
  const H = C.hair, H2 = 0x6b4233, hair = {};
  put(skull, G.sph(.53, 96, 64), H, [0, .07, -.1]);
  const long = hair.long = grp(skull), pony = hair.pony = grp(skull), pig = hair.pig = grp(skull);
  for (const g of [long, pony]) { // side-swept fringe, parted on her left, with a barrette
    put(g, wrapBlob(-22, 30, .47, -.45, .35, .13, .1), H2); put(g, wrapBlob(41, 27, .47, .9, .2, .11, .095), H2);
    put(g, wrapBlob(-47, 22, .538, -1.05, .085, .03, .03), C.accent);
  }
  put(long, lathe([[0, .25], [.3, .22], [.48, .05], [.5, -.2], [.41, -.45], [.35, -.62], [.3, -.76], [.2, -.86], [0, -.88]], 40), two(H), [0, 0, -.3], [.06, 0, 0], [1, 1, .4]);
  for (const x of [-.2, 0, .2]) put(long, G.sph(.13), H, [x, x ? -.8 : -.85, -.33], [0, 0, 0], [1, 1, .55]);
  for (const s of [-1, 1]) put(long, G.sph(.1), H2, [s * .445, -.25, .1], [.1, 0, s * .04], [.8, 2.5, .95]);
  put(pony, G.tor(.08, .034), C.accent, [0, .36, -.55], [1.0, 0, 0]);
  const tail = grp(pony, [0, .36, -.55]);
  put(tail, G.sph(.15), H, [0, 0, -.13]); put(tail, G.sph(.13), H, [0, -.3, -.2], [-.2, 0, 0], [1, 2.3, 1]);
  put(pig, wrapBlob(0, 33, .47, 0, .38, .15, .1), H2);
  const tails = [-1, 1].map((s) => {
    const g = grp(pig, [s * .47, .1, -.1]);
    put(g, G.tor(.075, .036), C.red, [s * .03, 0, 0], [0, PI / 2, s * .6]);
    put(g, G.sph(.15), H, [s * .13, -.12, 0], [0, 0, s * .45], [.9, 1.55, .9]);
    return g;
  });

  const arms = [-1, 1].map((s) => {
    const upper = put(torso, G.cap(.076, L1), m.upper), fore = put(torso, G.cap(.07, L2), m.fore), hand = grp(torso);
    put(hand, G.sph(.088), m.hand, [0, .035, 0], [0, 0, 0], [1, 1.12, .72]);
    put(hand, G.sph(.037), m.hand, [-s * .078, .025, .012]);
    const fingers = grp(hand, [0, .06, 0]);
    [-.054, -.019, .019, .054].forEach((x, i) => put(fingers, G.cap(.021, .05), m.hand, [x, .075 - Math.abs(x) * .25, 0], [0, 0, -x * 3.2]));
    return { s, upper, fore, hand, fingers };
  });

  const UP = new T.Vector3(0, 1, 0), S = new T.Vector3(), Hd = new T.Vector3(), E = new T.Vector3(), d = new T.Vector3(), q = new T.Vector3(), pv = new T.Vector3(), f = new T.Vector3(), n = new T.Vector3(), x = new T.Vector3(), mtx = new T.Matrix4();
  const seg = (mesh, a, b) => { mesh.position.copy(a).add(b).multiplyScalar(.5); q.copy(b).sub(a).normalize(); mesh.quaternion.setFromUnitVectors(UP, q); };
  function apply(P) {
    root.scale.setScalar(P.scale[0]); head.scale.setScalar(P.hscale[0]);
    body.position.y = P.sit[0]; head.rotation.set(P.head[0], P.head[1], P.head[2]); torso.rotation.set(P.torso[0], P.torso[1], P.torso[2]);
    for (const a of arms) {
      const k = a.s < 0 ? "R" : "L", h = P[k + "h"], p = P[k + "p"];
      S.set(a.s * SX, SY + P.lift[0], 0); Hd.set(h[0], h[1], h[2]);
      d.copy(Hd).sub(S); let len = d.length(); const max = L1 + L2 - .004;
      if (len > max) { d.multiplyScalar(max / len); Hd.copy(S).add(d); len = max; }
      d.multiplyScalar(1 / len);
      const along = (L1 * L1 - L2 * L2 + len * len) / (2 * len), out = Math.sqrt(Math.max(0, L1 * L1 - along * along));
      pv.set(p[0], p[1], p[2]); pv.addScaledVector(d, -pv.dot(d)); if (pv.lengthSq() < 1e-6) pv.set(a.s, 0, 0); pv.normalize();
      E.copy(S).addScaledVector(d, along).addScaledVector(pv, out);
      seg(a.upper, S, E); seg(a.fore, E, Hd);
      a.hand.position.copy(Hd);
      f.copy(Hd).sub(E).normalize(); const F = P[k + "f"], N = P[k + "n"], w = P[k + "fw"][0];
      f.set(lerp(f.x, F[0], w), lerp(f.y, F[1], w), lerp(f.z, F[2], w)).normalize();
      n.set(N[0], N[1], N[2]); n.addScaledVector(f, -n.dot(f)); if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize();
      x.crossVectors(f, n); mtx.makeBasis(x, f, n); a.hand.quaternion.setFromRotationMatrix(mtx);
      const pt = P[k + "pt"][0]; a.fingers.visible = pt > .02; a.fingers.scale.set(1, Math.max(pt, .01), 1);
    }
  }
  return { spin, root, body, torso, head, skull, legs, arms, m, hair, tails, tail, face: { cv, ctx: cv.getContext("2d"), tex }, apply };
}

/* ---------- shared props ---------- */
function mapScreen(world) {
  const W = 1024, Hh = 592, cv = document.createElement("canvas"); cv.width = W; cv.height = Hh;
  const c = cv.getContext("2d"), X = (lon) => (lon + 180) / 360 * W, Y = (lat) => (84 - lat) / 142 * Hh;
  c.fillStyle = "#0b101b"; c.fillRect(0, 0, W, Hh);
  c.strokeStyle = "rgba(130,160,215,.09)"; c.lineWidth = 1;
  for (let lon = -150; lon <= 150; lon += 30) { c.beginPath(); c.moveTo(X(lon), 0); c.lineTo(X(lon), Hh); c.stroke(); }
  for (let lat = -30; lat <= 60; lat += 30) { c.beginPath(); c.moveTo(0, Y(lat)); c.lineTo(W, Y(lat)); c.stroke(); }
  c.fillStyle = "#1b2437"; c.strokeStyle = "#3a4a72"; c.lineWidth = 1.6; c.lineJoin = "round";
  for (const p of LAND) { c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(X(p[i]), Y(p[i + 1])) : c.moveTo(X(p[i]), Y(p[i + 1])); c.closePath(); c.fill(); c.stroke(); }
  // a made-up constellation of balloons, drifting in the mid-latitude bands
  const r = rng(11), dots = [];
  for (let i = 0; i < 64; i++) { const band = r() < .68 ? 1 : -1; dots.push([X(-172 + r() * 344), Y(band > 0 ? 12 + r() * 52 : -8 - r() * 40)]); }
  c.strokeStyle = "rgba(242,205,135,.34)"; c.lineWidth = 1.5;
  dots.forEach((a, i) => { const near = dots.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1]), j]).filter((v) => v[1] !== i).sort((u, v) => u[0] - v[0]);
    for (const [dist, j] of near.slice(0, 2)) if (dist < 105) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(dots[j][0], dots[j][1]); c.stroke(); } });
  for (const [x, y] of dots) { const g = c.createRadialGradient(x, y, 0, x, y, 15); g.addColorStop(0, "rgba(255,226,160,.85)"); g.addColorStop(.25, "rgba(242,205,135,.4)"); g.addColorStop(1, "rgba(242,205,135,0)");
    c.fillStyle = g; c.fillRect(x - 15, y - 15, 30, 30); c.fillStyle = "#fff6dc"; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const sw = 2.8, sh = sw * Hh / W, g = grp(world, [0, 2.06, -1.3], [-.04, 0, 0]);
  const frame = new T.Mesh(slab(sw + .12, sh + .12, .06, .1), std(0x2a3150, { roughness: .6 })); frame.position.z = -.04; g.add(frame);
  const screen = new T.Mesh(new T.ShapeGeometry(roundRect(sw, sh, .06)), glow(0xffffff, { map: tex }));
  const uv = screen.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / sw + .5, uv.getY(i) / sh + .5); // shape units -> 0..1
  g.add(screen);
  const rings = [3, 9, 17, 24, 31, 40, 52].map((i, k) => { const m = new T.Mesh(new T.RingGeometry(.03, .04, 24), glow(0xffe2a0, { transparent: true })); m.position.set((dots[i][0] / W - .5) * sw, (.5 - dots[i][1] / Hh) * sh, .004); m.userData.ph = k / 7; g.add(m); return m; });
  return (t) => { for (const m of rings) { const u = (t * .45 + m.userData.ph) % 1; m.scale.setScalar(.6 + u * 2.6); m.material.opacity = (1 - u) * .9; } };
}
function balloon(parent, p, r) {
  const g = grp(parent, p);
  put(g, G.sph(r), std(0xf3f6fb, { roughness: .35, transparent: true, opacity: .93 }), [0, 0, 0], [0, 0, 0], [1, 1.07, 1]).castShadow = false;
  put(g, G.sph(r * .26), glow(0xffffff, { transparent: true, opacity: .75 }), [-r * .42, r * .5, r * .68], [0, 0, 0], [1, 1.4, .3]).castShadow = false;
  put(g, G.cyl(.012, r * .2, r * .26, 10), 0xdfe5ee, [0, -r * 1.14, 0]);
  put(g, G.cyl(.004, .004, r * 1.7, 5), 0xaab3c4, [0, -r * 2.1, 0]);
  put(g, G.box(r * .34, r * .26, r * .2), 0xf4f1ea, [0, -r * 3.05, 0]);
  put(g, G.box(r * .12, r * .1, r * .21), 0xf08a3c, [0, -r * 3.05, 0]);
  return g;
}
function cup(parent, p, s = 1) {
  const g = grp(parent, p); g.scale.setScalar(s);
  put(g, G.cyl(.075, .058, .17), C.white, [0, 0, 0]); put(g, G.cyl(.074, .066, .075), 0xb98356, [0, -.005, 0]); put(g, G.cyl(.08, .08, .022), 0x3b2a25, [0, .093, 0]);
  const puffs = [0, 1, 2].map(() => put(g, G.sph(.03, 12, 8), std(0xffffff, { transparent: true, opacity: .5, roughness: 1 }), [0, .2, 0]));
  puffs.forEach((m) => (m.castShadow = false));
  return (t) => puffs.forEach((m, i) => { const u = (t * .45 + i / 3) % 1; m.position.set(Math.sin(u * 5 + i * 2) * .018, .12 + u * .13, 0); m.scale.setScalar(.35 + u * .55); m.material.opacity = .4 * Math.sin(u * PI); });
}

/* ---------- the looks ---------- */
// Each look: colours for the base body, a hair style, a pose, a face, and build(sockets) that adds clothes and props to
// torso, skull, handR, handL, root (on the turntable) or world (stays put), and may return tick(t, pose, face) for motion.
const LOOKS = {
  hello: {
    label: "Mei-Lan in a red cardigan, waving hello",
    col: { torso: C.red, upper: C.red, fore: C.red, hand: C.skin, leg: C.skin, shoe: C.ink, sock: C.ink }, hair: "long",
    pose: pose({ Rh: [-.56, .84, .12], Rp: [-1, -1, -.2], Rf: [-.25, 1, 0], Rfw: [1], Rn: [0, 0, 1], Rpt: [1], head: [0, 0, -.07], yaw: [-.14] }),
    face: face({ mo: .55, mc: .9, mw: 32, teeth: 1, blush: .7 }),
    build({ torso }) {
      shell(torso, 0x34303f, .1, .7, 0, .3, .004);
      shell(torso, 0x34303f, -.14, .26, 0, PI, .012, .13);
      shell(torso, C.cream, -.155, -.135, 0, PI, .14);
      for (const s of [-1, 1]) shell(torso, C.cream, .64, .705, s * .34, .17, .012);
      for (const y of [.5, .38]) put(torso, G.sph(.02, 10, 8), C.gold, [.082, y, .168]);
      return (t, P) => { const w = Math.sin(t * 7.5); P.Rh[0] += w * .07; P.Rf[0] += w * .35; };
    },
  },

  coo: {
    label: "COO: seated at a command desk with hands steepled and glasses glinting, a dark map of balloons behind her",
    col: { torso: 0x3a4674, upper: 0x3a4674, fore: 0x3a4674, hand: C.white, leg: 0x1c1f30, shoe: 0x14151c, sock: 0x1c1f30 }, hair: "long", noLegs: true,
    pose: pose({ Rh: [-.04, .93, .5], Rp: [-.75, -1, .25], Rf: [.5, .85, -.1], Rfw: [1], Rn: [.3, 0, 1], Lh: [.045, .915, .52], Lp: [.75, -1, .25], Lf: [-.5, .85, -.1], Lfw: [1], Ln: [-.3, 0, 1], head: [.18, 0, 0], torso: [.08, 0, 0], sit: [-.24] }),
    face: face({ oL: .6, oR: .6, bA: .42, bY: 13, mc: .75, ms: 1, mw: 30, blush: .15 }),
    build({ torso, skull, root, world }) {
      shell(torso, 0xb23a30, .3, .7, 0, .3, .004);
      put(torso, G.tor(.105, .05), 0xb23a30, [0, .715, 0], [PI / 2, 0, 0]);
      for (const s of [-1, 1]) { shell(torso, 0x2a335a, .5, .715, s * .5, .2, .014); shell(torso, C.gold, .655, .685, s * 1.25, .5, .02); }
      // glasses: opaque lit lenses
      const lens = glow(0xffd9a0), frame = std(0x1a1a22, { roughness: .5 }), gl = grp(skull), lensGeo = new T.ShapeGeometry(roundRect(.215, .135, .045)), frameGeo = slab(.25, .17, .02, .058);
      for (const s of [-1, 1]) { const e = grp(gl, [s * .178, -.035, .446], [0, s * .34, 0]); const f = new T.Mesh(frameGeo, frame); f.position.z = -.012; f.castShadow = true; e.add(f); const l = new T.Mesh(lensGeo, lens); l.renderOrder = 2; e.add(l); put(gl, G.box(.2, .022, .022), frame, [s * .355, -.02, .32], [0, s * 1.0, 0]); }
      put(gl, G.box(.07, .024, .02), frame, [0, -.02, .487]);
      const star = new T.Mesh(starGeo(.13), glow(0xffffff, { transparent: true, depthTest: false })); star.position.set(-.27, .03, .5); star.renderOrder = 4; gl.add(star);
      // desk and a high-backed chair
      const desk = grp(root, [0, 0, .5]), dk = std(0x54435e, { roughness: .6 }), dk2 = std(0x463850, { roughness: .6 });
      const top = put(desk, slab(1.42, .56, .06, .05), dk, [0, .72, 0], [PI / 2, 0, 0]); top.receiveShadow = true;
      put(desk, G.box(1.3, .7, .05), dk2, [0, .35, .2]);
      for (const s of [-1, 1]) put(desk, G.box(.05, .7, .5), dk2, [s * .64, .35, 0]);
      put(desk, G.box(1.3, .016, .016), glow(C.accent), [0, .6, .23]);
      const chair = grp(root, [0, 0, -.2]), cm = std(0x8a3340, { roughness: .7 });
      put(chair, slab(.98, 1.2, .1, .3), cm, [0, .98, -.36], [.06, 0, 0]);
      put(chair, G.box(.62, .1, .52), cm, [0, .2, 0]); put(chair, G.cyl(.07, .07, .16, 14), 0x2a2d3e, [0, .08, 0]); put(chair, G.cyl(.3, .32, .03, 24), 0x2a2d3e, [0, .015, 0]);
      const tickMap = mapScreen(world);
      const bl = [[-1.2, 2.5, -.55, .14], [1.22, 2.66, -.75, .16], [-.72, 2.8, -.95, .11], [1.08, 1.7, -.4, .11], [-1.26, 1.62, -.85, .1], [.42, 2.86, -.6, .09]].map(([x, y, z, r], i) => { const b = balloon(world, [x, y, z], r); b.userData = { y, ph: i * 1.7 }; return b; });
      return (t, P) => {
        tickMap(t);
        for (const b of bl) { b.position.y = b.userData.y + Math.sin(t * .8 + b.userData.ph) * .04; b.rotation.z = Math.sin(t * .6 + b.userData.ph) * .08; }
        const u = (t % 3.6) / 3.6, k = u < .2 ? Math.sin(u / .2 * PI) : 0;
        lens.color.setRGB(1, lerp(.85, 1, k), lerp(.63, 1, k), T.SRGBColorSpace); star.scale.setScalar(.001 + k); star.rotation.z = u * 5;
        // a quiet, shoulder-shaking chuckle
        const c = (t % 5.2) / 5.2, heh = c > .55 && c < .85 ? Math.max(0, Math.sin((c - .55) / .3 * PI * 5)) * Math.sin((c - .55) / .3 * PI) : 0;
        P.lift[0] += heh * .022; P.head[0] += heh * .025;
      };
    },
  },

  pact: {
    label: "Marriage Pact designer: cupid wings, a bow in one hand and a heart-tipped arrow held up like a pencil, winking",
    col: { torso: 0xf0a3b3, upper: 0xf0a3b3, fore: 0xf0a3b3, hand: C.skin, leg: 0x4f6ea8, shoe: C.white, sock: 0x4f6ea8 }, hair: "long",
    pose: pose({ Rh: [-.47, .7, .3], Rp: [-1, -1, -.2], Rf: [0, 1, 0], Rfw: [1], Rn: [1, 0, .35], Lh: [.53, .26, .16], Lp: [1, -.1, -.8], Lf: [0, 1, 0], Lfw: [1], Ln: [-1, 0, 0], head: [-.03, -.08, -.1], yaw: [.1] }),
    face: face({ oL: 0, mo: .5, mc: .95, mw: 30, teeth: 1, ms: -.3, blush: .9, bA: -.08, bT: 6 }),
    build({ torso, handR, handL, world }) {
      put(torso, heartGeo(.075, .03), 0xd8344a, [0, .43, .187], [-.03, 0, 0]);
      shell(torso, 0xe38fa1, .0, .07, 0, PI, .012);
      const wm = std(0xfffdf8, { roughness: .7 });
      const wings = [-1, 1].map((s) => { const w = grp(torso, [s * .1, .52, -.2]);
        put(w, G.sph(.2), wm, [s * .42, .2, -.02], [0, 0, s * .6], [1.9, .62, .2]); put(w, G.sph(.2), wm, [s * .44, .02, 0], [0, 0, s * .2], [1.8, .58, .2]); put(w, G.sph(.2), wm, [s * .34, -.14, .02], [0, 0, -s * .2], [1.35, .52, .2]); return w; });
      // bow, resting in her left hand
      const bow = grp(handL, [0, .03, 0], [0, PI / 2, 0]), arc = 2.1, R = .46, wood = std(0xb5793f, { roughness: .6 });
      put(bow, new T.TorusGeometry(R, .02, 8, 30, arc), wood, [-R, 0, 0], [0, 0, -arc / 2]);
      put(bow, G.cyl(.03, .03, .11, 12), 0xd8344a);
      const tipX = -R + R * Math.cos(arc / 2), tipY = R * Math.sin(arc / 2);
      put(bow, G.cyl(.006, .006, tipY * 2, 5), 0xf6f1e6, [tipX, 0, 0]);
      // the arrow, held like a pencil
      const arrow = grp(handR, [0, -.12, .07], [-.12, 0, .3]), al = .66;
      put(arrow, G.cyl(.014, .014, al, 8), 0xf1e3c6, [0, al / 2, 0]);
      put(arrow, heartGeo(.075, .04), 0xe23b55, [0, al + .05, 0]);
      for (const a of [0, PI / 2]) put(arrow, G.box(.085, .11, .008), 0xfdf6f0, [0, .05, 0], [0, a, 0]);
      const hg = heartGeo(.1, .05), hm = [0xe23b55, 0xf58aa0, 0xf7b7c3];
      const hearts = [[-1.2, 2.4, -.5, .9], [1.2, 2.55, -.6, 1.15], [-1.15, .95, -.3, .55], [1.2, 1.3, -.8, .7], [-.3, 2.75, -.9, .7], [.62, 2.8, -.4, .5], [-1.3, 1.7, -1, .5]].map(([x, y, z, s], i) => { const h = put(world, hg, hm[i % 3], [x, y, z], [0, 0, 0], s); h.userData = { y, ph: i * 2.1 }; return h; });
      return (t, P) => {
        wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * (.08 + Math.sin(t * 8) * .2)));
        const w = Math.sin(t * 2.4); P.Rh[0] += w * .02; P.Rh[1] += Math.abs(w) * .02;
        for (const h of hearts) { h.position.y = h.userData.y + Math.sin(t * 1.1 + h.userData.ph) * .07; h.rotation.y = Math.sin(t * .9 + h.userData.ph) * .6; h.rotation.z = Math.sin(t * .7 + h.userData.ph) * .15; }
      };
    },
  },

  maker: {
    label: "Maker of things: barista apron and goggles, a latte in one hand and a wrench in the other, with the robot tadpole she built swimming beside her",
    col: { torso: C.cream, upper: C.cream, fore: C.skin, hand: C.skin, leg: 0x3a4666, shoe: 0x7a4a2c, sock: 0x3a4666 }, hair: "pony",
    pose: pose({ Rh: [-.55, .5, .28], Rp: [-1, -1, -.3], Rf: [0, 1, 0], Rfw: [1], Rn: [1, 0, .15], Lh: [.5, .84, .2], Lp: [1, -1, -.2], Lf: [0, 1, 0], Lfw: [1], Ln: [-1, 0, .15], head: [-.06, -.1, .07], yaw: [-.1] }),
    face: face({ mo: .8, mc: 1, mw: 34, teeth: 1, bY: -9, star: 1, blush: .8 }),
    build({ torso, skull, handR, handL, world }) {
      const green = 0x2f7f5c, dark = 0x276b4d;
      shell(torso, green, .26, .6, 0, .56, .01);
      shell(torso, green, -.12, .28, 0, 1.25, .014, .05);
      shell(torso, dark, .25, .29, 0, PI, .018);
      for (const s of [-1, 1]) shell(torso, dark, .58, .715, s * .36, .09, .012);
      put(torso, slab(.2, .11, .02, .03), dark, [0, .13, .215], [.06, 0, 0]);
      const gg = grp(skull, [0, .07, -.1], [-.47, 0, 0]);
      put(gg, G.tor(.532, .02), 0x3a3f4d, [0, 0, 0], [PI / 2, 0, 0], [1, 1, 1.6]);
      for (const s of [-1, 1]) { put(gg, G.cyl(.115, .115, .13, 24), 0xe8a13a, [s * .14, 0, .57], [PI / 2, 0, 0]); put(gg, G.cyl(.088, .088, .136, 24), std(0xbfe9f2, { roughness: .2 }), [s * .14, 0, .571], [PI / 2, 0, 0]); }
      put(gg, G.box(.06, .03, .03), 0xe8a13a, [0, 0, .6]);
      const steam = cup(handR, [0, .05, .12]);
      const wr = grp(handL, [0, .03, .02], [0, PI / 2, 0]), steel = shiny(0xc3cad6, 0x1c2026);
      put(wr, G.box(.045, .34, .028), steel, [0, .15, 0]); put(wr, G.tor(.062, .024, PI * 1.45), steel, [0, .37, 0], [0, 0, PI * .775]); put(wr, G.cyl(.05, .05, .028, 16), steel, [0, -.03, 0], [PI / 2, 0, 0]);
      // the robotic tadpole: round body, big eyes, a tapering tail with a fin, one antenna
      const tad = grp(world), teal = std(0x4fc3b4, { roughness: .45 }), deep = 0x2d8f84;
      put(tad, G.sph(.17), teal, [0, 0, 0], [0, 0, 0], [1, .94, 1.08]);
      put(tad, G.tor(.166, .01), deep, [0, 0, -.035]);
      for (const s of [-1, 1]) { put(tad, G.sph(.058), C.white, [s * .085, .045, .135]); put(tad, G.sph(.03), 0x16161c, [s * .092, .048, .182]); put(tad, G.sph(.012, 8, 6), glow(0xffffff), [s * .085, .064, .206]); put(tad, G.cyl(.02, .02, .02, 10), 0xdfe5ee, [s * .168, -.03, 0], [0, 0, PI / 2]); }
      put(tad, G.tor(.04, .008, PI * .8), 0x16161c, [0, -.035, .168], [.25, 0, PI + PI * .1]);
      put(tad, G.cyl(.006, .006, .12, 6), 0x8b93a3, [0, .2, 0]); const led = put(tad, G.sph(.026, 10, 8), glow(0xff5a4d), [0, .27, 0]);
      const segs = []; let par = tad;
      for (let i = 0; i < 5; i++) { const j = grp(par, [0, 0, i ? -.1 : -.15]), r = .085 - i * .014; put(j, G.sph(r), teal, [0, 0, -.04], [0, 0, 0], [.85, 1, 1.5]); if (i > 1) put(j, G.sph(r), deep, [0, 0, -.05], [0, 0, 0], [.22, 2.3 + i * .25, 1.5]); segs.push(j); par = j; }
      return (t) => {
        steam(t);
        tad.position.set(-.96 + Math.sin(t * .9) * .08, 1.92 + Math.sin(t * 1.8) * .07, .25); tad.rotation.set(Math.sin(t * 1.8 + 1.2) * .1, PI / 2 - .85 + Math.sin(t * .9) * .15, 0);
        segs.forEach((j, i) => (j.rotation.y = Math.sin(t * 8 - i * .9) * .3)); led.material.color.setHex(Math.sin(t * 5) > 0 ? 0xff5a4d : 0x6b2622);
      };
    },
  },

  student: {
    label: "Stanford student: cardinal hoodie, graduation cap and backpack, half asleep over a big coffee",
    col: { torso: 0x9d1c30, upper: 0x9d1c30, fore: 0x9d1c30, hand: C.skin, leg: 0x8f93a3, shoe: C.white, sock: 0x8f93a3 }, hair: "long",
    pose: pose({ Rh: [-.1, .4, .36], Rp: [-1, -.6, .1], Rf: [.75, .5, .3], Rfw: [1], Rn: [.4, 0, 1], Lh: [.1, .4, .36], Lp: [1, -.6, .1], Lf: [-.75, .5, .3], Lfw: [1], Ln: [-.4, 0, 1], head: [.08, 0, .13], torso: [.05, 0, 0], yaw: [-.18] }),
    face: face({ lid: .52, py: .35, bA: -.16, bY: 4, mw: 13, mc: -.1, wav: .5, bags: 1, blush: .2 }),
    build({ torso, skull, world }) {
      const red = 0x9d1c30, deep = 0x86172a, navy = 0x2e4a72;
      shell(torso, deep, .0, .075, 0, PI, .014);
      put(torso, G.tor(.13, .06), red, [0, .7, -.02], [PI / 2 - .25, 0, 0], [1.1, 1.15, 1]);
      for (const s of [-1, 1]) { put(torso, G.cap(.011, .11), C.white, [s * .05, .59, .185], [-.1, 0, 0]); shell(torso, navy, .3, .7, s * .55, .12, .014); }
      const pack = grp(torso, [0, .36, -.27]);
      put(pack, slab(.4, .46, .2, .09), navy); put(pack, slab(.28, .16, .06, .05), 0x263c5e, [0, -.1, -.12]);
      const scroll = grp(pack, [.1, .3, 0], [0, 0, -.3]); put(scroll, G.cyl(.035, .035, .26, 14), C.white); put(scroll, G.cyl(.038, .038, .04, 14), C.red);
      const steam = cup(torso, [0, .43, .42], 1.15);
      const capG = grp(skull, [0, .07, -.1], [.1, 0, -.12]), black = std(0x22222c, { roughness: .7 });
      put(capG, G.cyl(.34, .42, .2, 32), black, [0, .44, 0]); put(capG, G.box(.68, .035, .68), black, [0, .555, 0], [0, PI / 4, 0]); put(capG, G.cyl(.03, .03, .03, 12), C.gold, [0, .58, 0]);
      const tas = grp(capG, [0, .582, 0]); put(tas, G.cyl(.008, .008, .42, 6), C.gold, [.148, 0, .148], [0, -PI / 4, PI / 2]);
      const drop = grp(tas, [.3, 0, .3]); put(drop, G.cyl(.008, .008, .2, 6), C.gold, [0, -.1, 0]); put(drop, G.cyl(.014, .034, .11, 10), C.gold, [0, -.25, 0]);
      const zc = document.createElement("canvas"); zc.width = zc.height = 64; const zx = zc.getContext("2d"); zx.font = "700 54px Helvetica, Arial, sans-serif"; zx.textAlign = "center"; zx.textBaseline = "middle"; zx.fillStyle = "#eee9df"; zx.fillText("z", 32, 30);
      const zt = new T.CanvasTexture(zc); zt.colorSpace = T.SRGBColorSpace;
      const zs = [0, 1, 2].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: zt, transparent: true, depthWrite: false })); world.add(s); return s; });
      return (t, P) => {
        steam(t);
        const n = (t % 5) / 5, dip = n < .78 ? n / .78 : 1 - (n - .78) / .22; P.head[0] += dip * dip * .17; P.head[2] += dip * .05;
        drop.rotation.z = Math.sin(t * 1.3) * .12 - .1; drop.rotation.x = Math.sin(t * 1.1) * .1;
        zs.forEach((s, i) => { const u = (t * .3 + i / 3) % 1; s.position.set(.62 + u * .4 + Math.sin(u * 7) * .05, 2.2 + u * .5, .2); s.scale.setScalar(.13 + u * .18); s.material.opacity = Math.sin(u * PI) * .85; });
      };
    },
  },

  writer: {
    label: "Young writer: a kid wearing four gold medals, shrugging",
    col: { torso: C.white, upper: C.white, fore: C.skin, hand: C.skin, leg: C.skin, shoe: C.red, sock: C.white }, hair: "pig",
    pose: pose({ Rh: [-.55, .6, .16], Rp: [-.25, -1, -.35], Rf: [-.85, .25, .25], Rfw: [1], Rn: [0, 1, .1], Rpt: [1], Lh: [.55, .6, .16], Lp: [.25, -1, -.35], Lf: [.85, .25, .25], Lfw: [1], Ln: [0, 1, .1], Lpt: [1], head: [-.04, 0, .15], lift: [.06], scale: [.74], hscale: [1.13] }),
    face: face({ bY: -13, bA: -.2, px: .55, py: -.5, mw: 20, mc: .12, wav: .8, ms: .5, blush: .8, sweat: 1, oL: .92, oR: .92 }),
    build({ torso, root }) {
      const denim = 0x5d86c9;
      shell(torso, denim, -.1, .3, 0, PI, .012, .12);
      shell(torso, denim, .28, .5, 0, .6, .01);
      for (const s of [-1, 1]) shell(torso, denim, .48, .72, s * .42, .09, .01);
      const gold = shiny(0xf7c644, 0x5a3c00), goldD = shiny(0xe0a326, 0x4a3000), rib = [0xd8344a, 0x8a4fc7, 0x2f9d6b, 0xd8344a];
      const medals = [[-.17, .43, 0], [-.06, .32, 1], [.06, .32, 2], [.17, .43, 3]].map(([x, y, i]) => {
        const g = grp(torso, [0, .7, 0]), len = .7 - y, z = .205 + (i === 1 || i === 2 ? .022 : 0);
        for (const s of [-1, 1]) { const top = s * .08, dx = x - top, l = Math.hypot(dx, len); put(g, G.box(.034, l, .008), rib[i], [top + dx / 2, -len / 2, lerp(.16, z, .5) - .014], [-(z - .16) / len, 0, Math.atan2(dx, len)]); }
        const md = grp(g, [x, -len - .04, z]); put(md, G.cyl(.08, .08, .02, 32), gold, [0, 0, 0], [PI / 2, 0, 0]); put(md, G.cyl(.058, .058, .026, 32), goldD, [0, 0, 0], [PI / 2, 0, 0]); put(md, starGeo(.042), gold, [0, 0, .0145]).castShadow = false;
        return g;
      });
      const tr = grp(root, [.7, 0, .36], [0, -.4, 0]); tr.scale.setScalar(1.15);
      put(tr, G.box(.2, .07, .2), 0x3a2a24, [0, .035, 0]); put(tr, G.cyl(.03, .06, .14, 16), gold, [0, .14, 0]);
      put(tr, lathe([[0, .2], [.05, .21], [.1, .29], [.115, .4], [.105, .4], [.09, .3], [0, .23]]), std(0xf7c644, { roughness: .32, emissive: 0x5a3c00, side: T.DoubleSide }));
      for (const s of [-1, 1]) put(tr, G.tor(.045, .012, PI), gold, [s * .11, .32, 0], [0, 0, -s * PI / 2]);
      return (t, P) => {
        const u = (t % 2.6) / 2.6, b = u < .3 ? Math.sin(u / .3 * PI) : 0;
        P.lift[0] += b * .035; P.Rh[1] += b * .05; P.Lh[1] += b * .05; P.head[2] += b * .04;
        medals.forEach((g, i) => (g.rotation.z = Math.sin(t * 2.2 + i * 1.3) * .02 * (1 + b)));
      };
    },
  },
};

/* ---------- mount ---------- */
export function mountAvatar(canvas, { onChange, start = "hello" } = {}) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: false });
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 2, 40);
  scene.add(new T.HemisphereLight(0xfff3e4, 0x55507a, 2.1));
  const key = new T.DirectionalLight(0xfff1dc, 2.3); key.position.set(2.6, 5.2, 4.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 3.4, bottom: -1, near: 1, far: 14 }); key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 5; scene.add(key);
  const rim = new T.DirectionalLight(0xc4a8ff, 1.5); rim.position.set(-3.5, 3, -4); scene.add(rim);

  const rig = buildRig(); scene.add(rig.spin);
  // the lazy susan
  const plate = grp(rig.spin), wood = std(0x3b4263, { roughness: .7 });
  const disc = put(plate, G.cyl(1.08, 1.08, .07, 64), wood, [0, -.036, 0]); disc.receiveShadow = true; disc.castShadow = false;
  put(plate, new T.RingGeometry(.93, .955, 64), glow(C.accent, { transparent: true, opacity: .55 }), [0, .002, 0], [-PI / 2, 0, 0]).castShadow = false;
  for (let i = 0; i < 12; i++) put(plate, new T.CircleGeometry(i % 3 ? .014 : .026, 16), glow(C.accent, { transparent: true, opacity: i % 3 ? .45 : .8 }), [Math.sin(i * PI / 6) * 1.015, .002, Math.cos(i * PI / 6) * 1.015], [-PI / 2, 0, 0]).castShadow = false;
  put(scene, G.cyl(.8, .88, .1, 48), 0x1d2136, [0, -.12, 0]).castShadow = false;
  const world = grp(scene);

  // build every look once, hidden
  const looks = {};
  for (const id in LOOKS) {
    const sock = { torso: grp(rig.torso), skull: grp(rig.skull), handR: grp(rig.arms[0].hand), handL: grp(rig.arms[1].hand), root: grp(rig.root), world: grp(world) };
    const tick = LOOKS[id].build(sock) || null;
    for (const k in sock) sock[k].visible = false;
    looks[id] = { ...LOOKS[id], sock, tick };
  }
  // sparkles for the swap
  const sparks = Array.from({ length: 14 }, (_, i) => { const m = new T.Mesh(starGeo(.09), glow(i % 3 ? 0xf2cd87 : 0xffffff, { transparent: true, depthTest: false })); m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
  let sparkT = 9;

  let cur = null, pending = null, tr = null, yaw = 0, drag = 0, dragV = 0, dragging = false, popT = 9;
  const P = copyOf(REST), from = copyOf(REST), frameP = copyOf(REST);
  let F = { ...FACE0 }, Ffrom = { ...FACE0 }, poseK = 1, target = REST, Ftarget = FACE0, worldK = 1, lastFaceKey = "";

  function wear(id) {
    if (cur) for (const k in looks[cur].sock) looks[cur].sock[k].visible = false;
    cur = id; const L = looks[id];
    for (const k in L.sock) L.sock[k].visible = true;
    for (const k in L.col) rig.m[k].color.setHex(L.col[k]);
    for (const k in rig.hair) rig.hair[k].visible = k === L.hair;
    for (const leg of rig.legs) leg.visible = !L.noLegs;
    canvas.setAttribute("aria-label", L.label);
  }
  function aim(id) { mixInto(from, P, P, 0); Ffrom = { ...F }; target = looks[id].pose; Ftarget = looks[id].face; poseK = 0; }

  const goal = () => pending || (tr ? tr.to : cur); // the look she is heading for, counting a queued change
  function select(id, instant) {
    if (!looks[id] || id === goal()) return;
    onChange && onChange(id);
    if (instant || still) { wear(id); aim(id); poseK = 1; mixInto(P, target, target, 1); F = { ...Ftarget }; yaw = target.yaw[0]; worldK = 1; pending = null; tr = null; return; }
    pending = id; if (!tr) begin();
  }
  function begin() { tr = { to: pending, t: 0, swapped: false, yaw0: yaw, yaw1: looks[pending].pose.yaw[0] + TAU }; pending = null; mixInto(from, P, P, 0); Ffrom = { ...F }; target = { ...copyOf(REST), scale: [P.scale[0]], hscale: [P.hscale[0]], sit: [P.sit[0]] }; Ftarget = F; poseK = 0; }

  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(clamp((devicePixelRatio || 1) * 1.5, 2, 3)); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  const tanFov = Math.tan(cam.fov * PI / 360);
  // one framing for every look (feet to the top of the map); data-pad reserves a share of the canvas height above it
  function look() { const pad = clamp(+canvas.dataset.pad || 0, 0, .5), hh = 1.75 / (1 - pad), cy = -.55 + hh, dist = Math.max(hh / tanFov, 1.5 / (tanFov * cam.aspect)); cam.position.set(0, cy + .5, dist); cam.lookAt(0, cy, 0); }
  new ResizeObserver(fit).observe(canvas); fit();

  let blinkAt = 2, blink = 1, last = performance.now(), time = 0, seen = true;
  new IntersectionObserver((es) => (seen = es[0].isIntersecting)).observe(canvas);

  function frame(now) {
    requestAnimationFrame(frame);
    now = performance.now(); const dt = clamp((now - last) / 1000, 0, .1); last = now;
    if (!seen || document.hidden) return;
    if (!still) time += dt;
    const t = time;

    if (tr) {
      tr.t += dt / 1.15; const k = easeIO(Math.min(1, tr.t));
      yaw = lerp(tr.yaw0, tr.yaw1, k);
      worldK = tr.swapped ? backOut(clamp((tr.t - .5) / .42, 0, 1)) : 1 - easeOut(clamp(tr.t / .4, 0, 1));
      if (!tr.swapped) poseK = clamp(tr.t / .5, 0, 1);
      if (!tr.swapped && tr.t >= .5) { tr.swapped = true; wear(tr.to); aim(tr.to); popT = 0; sparkT = 0; for (const s of sparks) { const a = Math.random() * TAU, e = (Math.random() - .3) * 1.6; s.userData.v = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)].map((v) => v * (1.4 + Math.random() * 1.6)); s.userData.r = Math.random() * 3; } }
      if (tr.t >= 1) { yaw = tr.yaw1 - TAU; tr = null; if (pending && pending !== cur) begin(); else pending = null; }
    }
    if (!tr || tr.swapped) poseK = Math.min(1, poseK + dt / .5);
    const pk = easeIO(poseK);
    mixInto(P, from, target, pk);
    for (const key in F) F[key] = lerp(Ffrom[key], Ftarget[key], tr && !tr.swapped ? 0 : pk);

    // per-frame copy that idles and look-specific motion may nudge
    mixInto(frameP, P, P, 0);
    const L = looks[cur];
    if (L.tick && !still) L.tick(t, frameP, F); else if (L.tick && !L.ticked) { L.tick(0, frameP, F); }
    frameP.head[2] += Math.sin(t * .9) * .018; frameP.head[1] += Math.sin(t * .6) * .03;
    rig.apply(frameP); look();
    const breath = Math.sin(t * 2.1);
    rig.torso.scale.set(1 + breath * .008, 1 + breath * .012, 1 + breath * .012);
    popT += dt; const pop = popT < .5 ? Math.sin(popT / .5 * PI) * (1 - popT / .5) : 0;
    rig.body.scale.set(1 - pop * .12, 1 + pop * .16, 1 - pop * .12);
    for (const id in looks) { const w = looks[id].sock.world; if (w.visible) { w.scale.setScalar(Math.max(.001, worldK)); } }

    // lazy-susan drag
    if (!dragging) { drag += dragV * dt; dragV *= Math.pow(.04, dt); const home = Math.round(drag / TAU) * TAU; if (Math.abs(dragV) < 2.5) { drag = lerp(drag, home, 1 - Math.pow(.02, dt)); } }
    rig.spin.rotation.y = yaw + drag;

    // blink
    blinkAt -= dt; if (blinkAt < 0) blinkAt = 2.4 + Math.random() * 3; blink = blinkAt < .13 && !still ? Math.abs(blinkAt - .065) / .065 * .9 + .1 : 1;
    const key = JSON.stringify(F) + blink.toFixed(2);
    if (key !== lastFaceKey) { lastFaceKey = key; drawFace(rig.face.ctx, F, blink); rig.face.tex.needsUpdate = true; }

    // sparkles
    sparkT += dt;
    for (const s of sparks) { const u = sparkT / .7; s.visible = u < 1; if (!s.visible) continue; const v = s.userData.v, e = easeOut(u); s.position.set(v[0] * e * .8, 1.25 + v[1] * e * .8 - u * u * .3, v[2] * e * .8); s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.r + u * 3); s.scale.setScalar((1 - u) * 1.15 + .01); }

    renderer.render(scene, cam);
  }

  // drag to turn, click to cycle
  let px = 0, moved = 0, pt = 0;
  canvas.addEventListener("pointerdown", (e) => { dragging = true; moved = 0; px = e.clientX; pt = performance.now(); dragV = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!dragging) return; const dx = e.clientX - px, now = performance.now(); px = e.clientX; moved += Math.abs(dx); if (moved > 5) { drag += dx * .011; dragV = lerp(dragV, dx * .011 / Math.max(.001, (now - pt) / 1000), .5); } pt = now; });
  const end = (e) => { if (!dragging) return; dragging = false; if (performance.now() - pt > 120) dragV = 0; if (moved <= 5 && e.type === "pointerup") next(); };
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  const ids = Object.keys(LOOKS).filter((id) => id !== "hello");
  function next() { const now = goal(); select(ids[(ids.indexOf(now) + 1) % ids.length]); }

  wear(start); aim(start); poseK = 1; mixInto(P, target, target, 1); F = { ...Ftarget }; yaw = target.yaw[0];
  requestAnimationFrame(frame);
  return { select, next, ids, get current() { return goal(); }, debug: { rig, looks, P, frameP, get F() { return F; }, get target() { return target; }, get poseK() { return poseK; }, setYaw: (v) => { drag = v; dragV = 0; dragging = v !== null; if (v === null) { dragging = false; drag = 0; } } } };
}
