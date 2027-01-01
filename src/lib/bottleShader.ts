// Live WebGL2 SDF Ray-Traced Perfume Bottle Engine
// Faithful to Isolvie optical specification: glass IOR 1.5, internal bounces,
// Beer-Lambert liquid absorption, brushed gold pump, hollow lacquer cap,
// camera-fixed studio softboxes, Halton (2,3) progressive accumulation,
// KHR_parallel_shader_compile non-blocking compilation, and scissor culling.

export interface BottleRenderState {
  /** Screen center offset X in CSS px (+ right) */
  cx: number;
  /** Screen center offset Y in CSS px (+ down) */
  cy: number;
  /** CSS px per bottle unit */
  scale: number;
  /** Rotation around bottle vertical Y axis (radians) */
  yaw: number;
  /** Tilt around Z axis (radians) */
  roll: number;
  /** Tilt around X axis (radians) */
  pitch: number;
  /** Cap vertical lift (bottle units) */
  capLift: number;
  /** Cap roll tilt (radians) */
  capTilt: number;
  /** Cap forward/back pitch (radians) */
  capPitch: number;
  /** Cap horizontal shift (bottle units) */
  capShift: number;
  /** Night blend 0..1 */
  night: number;
  /** Entrance fade 0..1 */
  opacity: number;
  /** Beer-Lambert RGB absorption per unit */
  liquidAbsorb: [number, number, number];
  /** Linear cap lacquer RGB */
  capColor: [number, number, number];
  /** Linear gold metallic RGB */
  goldColor: [number, number, number];
  /** Linear label print RGB */
  labelColor: [number, number, number];
  /** Stage color behind bottle (sRGB-ish linear approx for refraction exit) */
  stageBgColor: [number, number, number];
  /** Label blend weight 0..1 */
  labelOpacity: number;
  /** Label text key */
  labelTitle: string;
  labelSubtitle: string;
}

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Accumulate-and-blend shader (outputs single jittered ray-traced sample)
const TRACE_FRAG_SRC = `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2 uRes;
uniform vec4 uPose;         // cx, cy, scalePx, yaw
uniform vec2 uTilt;         // roll, pitch
uniform vec4 uCap;          // lift, tilt, pitch, shift
uniform vec2 uJitter;       // sub-pixel Halton jitter in [-0.5, 0.5]
uniform float uNight;
uniform vec3 uLiquidAbsorb;
uniform vec3 uCapColor;
uniform vec3 uGoldColor;
uniform vec3 uLabelColor;
uniform vec3 uStageColor;
uniform float uLabelOpacity;
uniform sampler2D uLabelTex;
uniform float uOpacity;
uniform float uSampleWeight;
uniform sampler2D uPrevTex;
uniform int uResetAccum;

const float PI = 3.14159265359;
const float IOR_GLASS = 1.5;

mat2 rot2(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

// Smooth rounded box
float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

// Exact capped cylinder centered at origin along Y
float sdCylinder(vec3 p, float r, float h) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

float sdRoundCylinder(vec3 p, float r, float h, float cr) {
  return sdCylinder(p, r - cr, h - cr) - cr;
}

// Hollow cap cylinder with rounded lip
float sdCapLocal(vec3 p) {
  float outer = sdRoundCylinder(p, 0.525, 0.36, 0.035);
  float inner = sdCylinder(p - vec3(0.0, -0.055, 0.0), 0.435, 0.35);
  return max(outer, -inner);
}

// Transform point into bottle local space (base at y = 0)
vec3 toBottle(vec3 p) {
  vec3 q = p - vec3(0.0, 1.40, 0.0);
  q.xy = rot2(-uTilt.x) * q.xy;
  q.yz = rot2(-uTilt.y) * q.yz;
  q.xz = rot2(-uPose.w) * q.xz;
  q += vec3(0.0, 1.40, 0.0);
  return q;
}

// Outer glass body SDF per Isolvie spec
// half width 1.0, half depth 0.55, height 1.93
// vertical corners 0.21, top edges 0.19, base edges 0.085, shoulder r 0.43, smax 0.05
float sdGlass(vec3 p) {
  // Base rounded vertical prism
  vec2 xzAbs = abs(p.xz) - vec2(1.0 - 0.21, 0.55 - 0.21);
  float dXZ = length(max(xzAbs, 0.0)) + min(max(xzAbs.x, xzAbs.y), 0.0) - 0.21;

  // Height bounds with crisp base bevel (0.085) and generous top edge (0.19)
  float dBot = -p.y;
  float dTop = p.y - 1.93;

  // Combine vertical prism with base bevel (0.085)
  float bodyBot = smax(dXZ, dBot, 0.085);
  // Combine with top edge (0.19)
  float body = smax(bodyBot, dTop, 0.19);

  // Sculpted shoulder arch across width (radius 0.43), smooth maximum 0.05
  float shoulderZ = abs(p.z) - 0.55;
  float shoulderY = (p.y - 1.50);
  float shoulder = (length(vec2(max(abs(p.x) - 0.57, 0.0), max(shoulderY, 0.0))) - 0.43);
  shoulder = max(shoulder, shoulderZ);

  // Gentle inward taper at very top neck shoulder
  float topRound = smax(dXZ + smoothstep(1.38, 1.93, p.y) * 0.055, dTop, 0.17);
  body = smax(body, topRound, 0.05);
  body = smax(body, shoulder - 0.04, 0.055);
  return body;
}

// Liquid inside glass: half width 0.925, half depth 0.475, y from 0.33 to 1.82, radius 0.15
float sdLiquid(vec3 p) {
  float midY = 0.5 * (0.33 + 1.82);
  float halfH = 0.5 * (1.82 - 0.33);
  // Subtle sculpted corner dip at bottom of liquid where glass columns meet face
  vec3 lp = p - vec3(0.0, midY, 0.0);
  float cornerFactor = smoothstep(0.60, 0.92, abs(p.x)) * smoothstep(0.55, 0.33, p.y);
  lp.y += cornerFactor * 0.032;
  float d = sdRoundBox(lp, vec3(0.925, halfH, 0.475), 0.15);
  return d;
}

// Gold collar, ring, neck, pump head, and small front nozzle
float sdGold(vec3 p) {
  float collar = sdRoundCylinder(p - vec3(0.0, 1.925, 0.0), 0.33, 0.065, 0.015);
  float ring = sdRoundCylinder(p - vec3(0.0, 1.985, 0.0), 0.405, 0.052, 0.018);
  float neck = sdRoundCylinder(p - vec3(0.0, 2.165, 0.0), 0.285, 0.165, 0.014);
  float pump = sdRoundCylinder(p - vec3(0.0, 2.435, 0.0), 0.21, 0.155, 0.022);
  // Small front nozzle pointing +Z
  float nozzle = sdRoundCylinder(
    vec3(p.x, p.z - 0.205, p.y - 2.455),
    0.048,
    0.045,
    0.012
  );
  // Slight recessed seam ring on pump
  float nozzleHole = sdCylinder(vec3(p.x, p.z - 0.252, p.y - 2.455), 0.020, 0.02);
  float res = min(min(collar, ring), min(neck, pump));
  res = min(res, max(nozzle, -nozzleHole));
  return res;
}

// Hollow lacquer cap transformed by lift, tilt, pitch, shift
vec3 toCapLocal(vec3 p) {
  float lift = uCap.x;
  float tilt = uCap.y;
  float pitch = uCap.z;
  float shift = uCap.w;
  vec3 q = p - vec3(shift, 2.415 + lift, 0.0);
  q.xy = rot2(-tilt) * q.xy;
  q.yz = rot2(-pitch) * q.yz;
  return q;
}

float sdCap(vec3 p) {
  return sdCapLocal(toCapLocal(p));
}

// Dip tube visible subtly inside clear liquid center
float sdDipTube(vec3 p) {
  float curveX = sin(clamp((p.y - 0.34) / 1.50, 0.0, 1.0) * 1.6) * 0.018;
  float d = length(vec2(p.x - curveX, p.z)) - 0.024;
  return max(d, max(0.32 - p.y, p.y - 1.92));
}

// Scene hit material IDs: 1 = glass, 2 = gold, 3 = cap
vec2 mapScene(vec3 pWorld) {
  vec3 p = toBottle(pWorld);
  float dg = sdGlass(p);
  float dm = sdGold(p);
  float dc = sdCap(p);

  float d = dg;
  float mat = 1.0;
  if (dm < d) { d = dm; mat = 2.0; }
  if (dc < d) { d = dc; mat = 3.0; }
  return vec2(d, mat);
}

float mapGlassOnly(vec3 p) { return sdGlass(p); }
float mapLiquidOnly(vec3 p) { return sdLiquid(p); }

vec3 calcNormalScene(vec3 p) {
  const vec2 e = vec2(0.0014, -0.0014);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

vec3 calcNormalGlassLocal(vec3 p) {
  const vec2 e = vec2(0.0012, -0.0012);
  return normalize(
    e.xyy * mapGlassOnly(p + e.xyy) +
    e.yyx * mapGlassOnly(p + e.yyx) +
    e.yxy * mapGlassOnly(p + e.yxy) +
    e.xxx * mapGlassOnly(p + e.xxx)
  );
}

vec3 calcNormalLiquidLocal(vec3 p) {
  const vec2 e = vec2(0.0012, -0.0012);
  return normalize(
    e.xyy * mapLiquidOnly(p + e.xyy) +
    e.yyx * mapLiquidOnly(p + e.yyx) +
    e.yxy * mapLiquidOnly(p + e.yxy) +
    e.xxx * mapLiquidOnly(p + e.xxx)
  );
}

// Camera-fixed studio softboxes per Section 9:
// Left tall panel: -60 to -21 deg
// Right weaker panel: 86 to 132 deg
// Back-left faint rim panel
// Soft overhead panel
vec3 sampleStudioEnv(vec3 rd, float roughness) {
  // Horizontal azimuth relative to front (+Z is 0 deg, -X is negative)
  float az = degrees(atan(rd.x, rd.z));
  float el = rd.y;

  // Base stage ambient (blends day to night)
  vec3 dayAmbient = mix(vec3(0.84, 0.72, 0.69), vec3(0.95, 0.90, 0.85), smoothstep(-0.3, 0.7, el));
  vec3 nightAmbient = mix(vec3(0.09, 0.022, 0.055), vec3(0.24, 0.075, 0.14), smoothstep(-0.2, 0.8, el));
  vec3 env = mix(dayAmbient, nightAmbient, uNight);

  float edgeSoft = mix(2.2, 18.0, roughness);

  // Tall left softbox panel: -60 to -21 deg
  float leftPanel = smoothstep(-60.0 - edgeSoft, -60.0 + edgeSoft, az) *
                    (1.0 - smoothstep(-21.0 - edgeSoft, -21.0 + edgeSoft, az));
  float leftVert = smoothstep(-0.55, 0.05, el) * (1.0 - smoothstep(0.55, 0.95, el));
  float leftStrength = mix(2.65, 2.35, uNight);
  vec3 leftCol = mix(vec3(1.0, 0.96, 0.92), vec3(1.0, 0.86, 0.84), uNight);
  env += leftCol * leftPanel * leftVert * leftStrength;

  // Weaker right panel: 86 to 132 deg
  float rightPanel = smoothstep(86.0 - edgeSoft, 86.0 + edgeSoft, az) *
                     (1.0 - smoothstep(132.0 - edgeSoft, 132.0 + edgeSoft, az));
  float rightVert = smoothstep(-0.50, 0.08, el) * (1.0 - smoothstep(0.42, 0.85, el));
  float rightStrength = mix(0.95, 0.80, uNight);
  vec3 rightCol = mix(vec3(0.98, 0.90, 0.88), vec3(0.92, 0.56, 0.68), uNight);
  env += rightCol * rightPanel * rightVert * rightStrength;

  // Crisp narrow edge glint inside left box for glass bevel luxury
  float glint = exp(-pow((az + 36.0) / mix(4.2, 14.0, roughness), 2.0)) * leftVert;
  env += vec3(1.0, 0.97, 0.94) * glint * mix(1.4, 1.8, uNight);

  // Faint back-left rim panel
  float rimAz = smoothstep(-160.0, -135.0, az) * (1.0 - smoothstep(-115.0, -90.0, az));
  float rimVert = smoothstep(-0.2, 0.4, el) * (1.0 - smoothstep(0.65, 0.95, el));
  env += vec3(0.95, 0.78, 0.76) * rimAz * rimVert * mix(0.42, 0.95, uNight);

  // Overhead soft dome light
  float top = smoothstep(0.42, 0.92, el);
  env += mix(vec3(0.96, 0.92, 0.88), vec3(0.45, 0.22, 0.34), uNight) * top * 0.85;

  return env;
}

float fresnelSchlick(float cosTheta, float f0) {
  float m = clamp(1.0 - cosTheta, 0.0, 1.0);
  float m2 = m * m;
  return f0 + (1.0 - f0) * (m2 * m2 * m);
}

// Ray-march interior glass & liquid with Beer-Lambert absorption and internal bounces
vec4 traceGlassInterior(vec3 pLocal, vec3 rdLocal, vec3 nFrontLocal, vec3 worldCamDir, mat3 localToWorld) {
  vec3 rdIn = refract(rdLocal, nFrontLocal, 1.0 / IOR_GLASS);
  if (dot(rdIn, rdIn) < 0.001) {
    rdIn = reflect(rdLocal, nFrontLocal);
  }

  vec3 pos = pLocal - nFrontLocal * 0.006;
  vec3 throughput = vec3(1.0);
  vec3 accum = vec3(0.0);

  // Track inner bounces (up to 3 bounces per spec)
  for (int bounce = 0; bounce < 3; bounce++) {
    float t = 0.008;
    float liquidDist = 0.0;
    float glassDist = 0.0;
    bool hitExit = false;
    vec3 hitPos = pos;

    // March inside bottle volume
    for (int i = 0; i < 64; i++) {
      vec3 cur = pos + rdIn * t;
      float dg = sdGlass(cur);
      float dl = sdLiquid(cur);
      float dt = sdDipTube(cur);

      // Step size bounded by distance to glass exit wall
      float stepLen = clamp(abs(dg), 0.008, 0.065);
      if (dl < 0.0) {
        liquidDist += stepLen;
      } else {
        glassDist += stepLen;
      }

      // Faint dip tube glint inside liquid
      if (dt < 0.004 && cur.y > 0.35 && cur.y < 1.85) {
        float tubeAlpha = smoothstep(0.004, 0.0, dt) * 0.14;
        accum += throughput * vec3(0.92, 0.80, 0.72) * tubeAlpha * exp(-uLiquidAbsorb * liquidDist * 0.45);
      }

      if (dg > 0.002 && t > 0.025) {
        hitExit = true;
        hitPos = cur;
        break;
      }
      t += stepLen;
      if (t > 3.6) break;
    }

    // Apply subtle glass tint and strong rich Beer-Lambert liquid absorption
    vec3 glassAbsorb = exp(-vec3(0.055, 0.075, 0.085) * glassDist);
    // Brighten liquid slightly from lower-left inner glow
    float glowBias = smoothstep(1.9, 0.35, hitPos.y) * smoothstep(0.9, -0.8, hitPos.x);
    vec3 effectiveAbsorb = uLiquidAbsorb * mix(1.0, 0.62, glowBias * 0.75);
    vec3 liqTrans = exp(-effectiveAbsorb * liquidDist);

    // Subtle internal warm caustic glow in liquid lower-left quadrant
    if (liquidDist > 0.18) {
      float caustic = pow(glowBias, 1.8) * exp(-effectiveAbsorb.r * liquidDist * 0.85);
      vec3 causticColor = mix(vec3(1.0, 0.45, 0.38), vec3(1.0, 0.65, 0.50), uNight * 0.45);
      // Tint caustic toward liquid hue (inverse of green/blue absorb ratio)
      vec3 hueGuide = normalize(exp(-uLiquidAbsorb * 0.25) + 0.04);
      accum += throughput * causticColor * hueGuide * caustic * (mix(0.42, 0.78, uNight));
    }

    throughput *= glassAbsorb * liqTrans;

    if (!hitExit) {
      vec3 exitWorld = normalize(localToWorld * rdIn);
      accum += throughput * mix(uStageColor, sampleStudioEnv(exitWorld, 0.25), 0.32);
      break;
    }

    vec3 nOut = -calcNormalGlassLocal(hitPos);
    float cosI = clamp(dot(-rdIn, nOut), 0.0, 1.0);
    float f = fresnelSchlick(cosI, 0.042);

    vec3 rdExit = refract(rdIn, nOut, IOR_GLASS);
    if (dot(rdExit, rdExit) < 0.001) {
      // Total internal reflection (creates those sumptuous dark inner glass columns!)
      rdIn = reflect(rdIn, nOut);
      pos = hitPos + nOut * 0.006;
      throughput *= 0.88;
      continue;
    }

    vec3 exitWorld = normalize(localToWorld * rdExit);
    // Rear exit sees current stage color softly blended with studio light
    vec3 stageRef = mix(uStageColor, sampleStudioEnv(exitWorld, 0.18), 0.22);
    // Subtle corner column bright catch
    float edgeCol = smoothstep(0.68, 0.96, abs(hitPos.x)) * (1.0 - smoothstep(0.25, 0.52, abs(hitPos.z)));
    stageRef += sampleStudioEnv(exitWorld, 0.05) * edgeCol * 0.38;

    accum += throughput * (1.0 - f) * stageRef;

    // Internal reflection bounce
    throughput *= f * 0.92;
    if (max(throughput.r, max(throughput.g, throughput.b)) < 0.025) break;
    rdIn = reflect(rdIn, nOut);
    pos = hitPos + nOut * 0.006;
  }

  // Alpha based on how clean the exit is
  return vec4(accum, 1.0);
}

// Compute glass base fine horizontal striations & clear base optics
vec3 baseDetail(vec3 pLocal, vec3 col) {
  float inBase = smoothstep(0.37, 0.29, pLocal.y) * smoothstep(0.0, 0.07, pLocal.y);
  if (inBase <= 0.001) return col;
  float lines = sin(pLocal.y * 135.0) * 0.5 + 0.5;
  float microBand = smoothstep(0.3, 0.95, lines) * inBase;
  vec3 paleGlass = mix(vec3(0.95, 0.90, 0.88), vec3(0.55, 0.34, 0.42), uNight);
  return mix(col, paleGlass, microBand * 0.13 + inBase * 0.08);
}

// Soft contact shadow ellipses under the base (42% strength)
vec4 traceShadow(vec2 worldP) {
  float tiltDrop = (abs(uTilt.x) + abs(uTilt.y)) * 0.22;
  vec2 sp = worldP - vec2(0.0, -0.045 - tiltDrop);
  // Subtle perspective skew with bottle yaw
  vec2 e1 = sp / vec2(1.06, 0.205);
  vec2 e2 = sp / vec2(1.52, 0.33);
  float core = exp(-dot(e1, e1) * 1.65) * 0.44;
  float outer = exp(-dot(e2, e2) * 1.15) * 0.24;
  float alpha = clamp((core + outer) * 0.42 * (mix(1.0, 0.72, uNight)), 0.0, 0.55);
  vec3 wineShadow = mix(vec3(0.28, 0.03, 0.11), vec3(0.08, 0.008, 0.03), uNight);
  return vec4(wineShadow, alpha);
}

// Linear to sRGB tone mapping with soft highlight shoulder
vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec3 linearToSrgb(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
}

void main() {
  vec2 fragPx = gl_FragCoord.xy + uJitter;
  vec2 centerPx = vec2(uRes.x * 0.5 + uPose.x, uRes.y * 0.5 - uPose.y);
  vec2 localPx = (fragPx - centerPx) / uPose.z;

  // Camera distance 13.0, target height 1.40, pitched down 0.10 rad
  float camDist = 13.0;
  float camPitch = 0.10;
  vec3 target = vec3(0.0, 1.40, 0.0);
  vec3 ro = target + vec3(0.0, camDist * sin(camPitch), camDist * cos(camPitch));
  vec3 forward = normalize(target - ro);
  vec3 right = vec3(1.0, 0.0, 0.0);
  vec3 up = normalize(cross(right, forward));

  vec3 planePt = target + right * localPx.x + up * localPx.y;
  vec3 rd = normalize(planePt - ro);

  // Build bottle inverse & forward rotation matrix for env sampling
  float cy = cos(uPose.w), sy = sin(uPose.w);
  float cx = cos(uTilt.y), sx = sin(uTilt.y);
  float cz = cos(uTilt.x), sz = sin(uTilt.x);
  mat3 rY = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  mat3 rX = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
  mat3 rZ = mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0);
  mat3 localToWorld = rZ * rX * rY;

  // Early shadow evaluation behind bottle plane
  vec4 shadow = traceShadow(localPx + vec2(0.0, 1.40));

  // Bounding sphere fast reject
  vec3 oc = ro - vec3(0.0, 1.45 + uCap.x * 0.45, 0.0);
  float bSph = dot(oc, rd);
  float rSph = 2.65 + uCap.x * 0.65;
  float disc = bSph * bSph - (dot(oc, oc) - rSph * rSph);

  vec4 curSample = vec4(shadow.rgb, shadow.a);

  if (disc >= 0.0) {
    float tStart = max(0.0, -bSph - sqrt(disc));
    float tEnd = -bSph + sqrt(disc);
    float t = tStart;
    bool hit = false;
    float matId = 0.0;

    for (int i = 0; i < 88; i++) {
      vec3 p = ro + rd * t;
      vec2 res = mapScene(p);
      if (res.x < 0.0014) {
        hit = true;
        matId = res.y;
        break;
      }
      t += res.x * 0.92;
      if (t > tEnd) break;
    }

    if (hit) {
      vec3 pWorld = ro + rd * t;
      vec3 pLocal = toBottle(pWorld);
      vec3 nWorld = calcNormalScene(pWorld);
      vec3 nLocal = normalize(transpose(localToWorld) * nWorld);
      float ndotv = clamp(dot(nWorld, -rd), 0.0, 1.0);
      vec3 reflDir = reflect(rd, nWorld);

      vec3 col = vec3(0.0);

      if (matId < 1.5) {
        // --- GLASS BODY ---
        float f = fresnelSchlick(ndotv, 0.042);
        vec3 reflCol = sampleStudioEnv(reflDir, 0.04);

        vec4 refr = traceGlassInterior(pLocal, normalize(transpose(localToWorld) * rd), nLocal, rd, localToWorld);
        vec3 glassCol = mix(refr.rgb, reflCol, f);

        // Thick corner glass column rim & crisp bevel highlight (bright left, subtle right)
        float bevelZone = smoothstep(0.66, 0.97, abs(pLocal.x)) * smoothstep(0.06, 0.25, pLocal.y) * (1.0 - smoothstep(1.76, 1.94, pLocal.y));
        float leftEdge = smoothstep(-0.2, -0.95, nWorld.x);
        float rightEdge = smoothstep(0.2, 0.95, nWorld.x);
        float darkLine = smoothstep(0.04, 0.16, abs(abs(pLocal.x) - 0.80)) < 0.5 && pLocal.z > 0.25 ? 1.0 : 0.0;
        glassCol *= (1.0 - darkLine * 0.22 * bevelZone);
        glassCol += vec3(1.0, 0.95, 0.92) * leftEdge * bevelZone * (0.48 + 0.35 * pow(ndotv, 0.35));
        glassCol += vec3(0.95, 0.82, 0.80) * rightEdge * bevelZone * 0.07;

        // Crisp liquid top meniscus line near y = 1.82
        float meniscus = exp(-pow((pLocal.y - 1.815) / 0.018, 2.0)) * smoothstep(0.85, 0.55, abs(pLocal.x));
        glassCol += vec3(1.0, 0.90, 0.84) * meniscus * 0.26 * (1.0 - uNight * 0.3);

        // Fine glass base horizontal lines
        glassCol = baseDetail(pLocal, glassCol);

        // Slight top shoulder studio catchlight
        float shoulderSpec = smoothstep(0.35, 0.92, nWorld.y) * smoothstep(-0.6, 0.2, -nWorld.x);
        glassCol += sampleStudioEnv(reflDir, 0.06) * shoulderSpec * 0.28;

        // Front printed label (blank on back so 360° spin clearly reads as one full turn)
        if (pLocal.z > 0.44 && abs(pLocal.x) < 0.72 && pLocal.y > 0.62 && pLocal.y < 1.56 && nLocal.z > 0.65) {
          vec2 uv = vec2(
            (pLocal.x + 0.68) / 1.36,
            (pLocal.y - 0.66) / 0.86
          );
          if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
            vec4 tex = texture(uLabelTex, vec2(uv.x, 1.0 - uv.y));
            float printMask = tex.a * uLabelOpacity * smoothstep(0.65, 0.88, nLocal.z);
            vec3 inkCol = uLabelColor * mix(0.92, 1.18, smoothstep(-0.7, 0.4, -pLocal.x));
            glassCol = mix(glassCol, inkCol, printMask * 0.95);
          }
        }

        col = glassCol;
      } else if (matId < 2.5) {
        // --- BRUSHED GOLD PUMP / COLLAR / NECK ---
        float brush = sin(pLocal.y * 280.0 + sin(pLocal.x * 16.0) * 1.5) * 0.035;
        vec3 nBrush = normalize(nWorld + vec3(0.0, brush, 0.0));
        vec3 rGold = reflect(rd, nBrush);
        float fGold = fresnelSchlick(clamp(dot(nBrush, -rd), 0.0, 1.0), 0.75);
        vec3 specSharp = sampleStudioEnv(rGold, 0.14);
        vec3 specBroad = sampleStudioEnv(rGold, 0.42);
        vec3 goldEnv = mix(specBroad, specSharp, 0.68);
        // Dark metallic band on right side for authentic cylindrical form
        float formBand = mix(0.28, 1.0, smoothstep(0.72, -0.55, nWorld.x));
        col = uGoldColor * goldEnv * (0.85 + fGold * 0.65) * mix(0.55, 1.25, formBand);
      } else {
        // --- HOLLOW DARK LACQUER CAP ---
        vec3 capLocal = toCapLocal(pLocal);
        float fCap = fresnelSchlick(ndotv, 0.055);
        vec3 specEnv = sampleStudioEnv(reflDir, 0.14);
        // Broad soft highlight left of centre + dark band on right
        float azLocal = nWorld.x;
        float leftHi = exp(-pow((azLocal + 0.42) / 0.36, 2.0)) * smoothstep(-0.5, 0.4, nWorld.y + 0.25);
        float darkBand = smoothstep(0.05, 0.78, azLocal);
        vec3 diffuse = uCapColor * mix(1.0, 0.22, darkBand) * (0.65 + 0.45 * max(nWorld.y, 0.0));
        // Inside hollow underside is deep velvet dark
        if (capLocal.y < -0.10 && length(capLocal.xz) < 0.44) {
          diffuse *= 0.15;
          specEnv *= 0.12;
        }
        col = diffuse + specEnv * fCap * 0.58 + vec3(1.0, 0.90, 0.88) * leftHi * mix(0.18, 0.24, uNight);
      }

      // Soft tone mapping + sRGB conversion
      vec3 mapped = linearToSrgb(acesFilm(col * 0.92));
      curSample = vec4(mapped, 1.0);
      // Composite slightly over shadow edge for smooth silhouette
      curSample.rgb = mix(shadow.rgb, curSample.rgb, curSample.a);
    }
  }

  curSample.a *= uOpacity;

  // Blend with previous accumulated frame for crisp Halton AA
  if (uResetAccum == 1) {
    fragColor = curSample;
  } else {
    vec2 prevUv = gl_FragCoord.xy / uRes;
    vec4 prev = texture(uPrevTex, prevUv);
    fragColor = mix(prev, curSample, uSampleWeight);
  }
}
`;

// Present accumulated texture onto canvas with premultiplied-safe alpha
const PRESENT_FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTex;
void main() {
  vec4 c = texture(uTex, vUv);
  fragColor = vec4(c.rgb, c.a);
}
`;

function halton(index: number, base: number): number {
  let result = 0;
  let f = 1 / base;
  let i = index;
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

function createShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  return s;
}

function createProgramAsync(
  gl: WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string
): WebGLProgram | null {
  const vs = createShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, 'aPos');
  gl.linkProgram(prog);
  return prog;
}

export class BottleEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private parallelExt: { COMPLETION_STATUS_KHR: number } | null = null;

  private traceProg: WebGLProgram | null = null;
  private presentProg: WebGLProgram | null = null;
  private programsReady = false;

  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;

  private fboA: WebGLFramebuffer | null = null;
  private fboB: WebGLFramebuffer | null = null;
  private texA: WebGLTexture | null = null;
  private texB: WebGLTexture | null = null;
  private readA = true;

  private labelCanvas: HTMLCanvasElement;
  private labelCtx: CanvasRenderingContext2D | null;
  private labelTex: WebGLTexture | null = null;
  private currentLabelKey = '';

  private width = 0;
  private height = 0;
  private dpr = 1;

  private accumCount = 0;
  private readonly maxAccum = 24;
  private lastFrameMs = 12;

  private uTrace: Record<string, WebGLUniformLocation | null> = {};
  private uPresentTex: WebGLUniformLocation | null = null;

  public ready = false;
  public supported = true;
  private onReadyCb?: () => void;

  constructor(canvas: HTMLCanvasElement, onReady?: () => void) {
    this.canvas = canvas;
    this.onReadyCb = onReady;

    this.labelCanvas = document.createElement('canvas');
    this.labelCanvas.width = 512;
    this.labelCanvas.height = 384;
    this.labelCtx = this.labelCanvas.getContext('2d');

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      this.supported = false;
      this.ready = true;
      onReady?.();
      return;
    }

    this.gl = gl;
    this.parallelExt = gl.getExtension('KHR_parallel_shader_compile') as {
      COMPLETION_STATUS_KHR: number;
    } | null;

    this.traceProg = createProgramAsync(gl, VERT_SRC, TRACE_FRAG_SRC);
    this.presentProg = createProgramAsync(gl, VERT_SRC, PRESENT_FRAG_SRC);

    // Fullscreen quad
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    // Label texture
    this.labelTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.labelTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.updateLabelTexture('Isolvie', 'Iris');
    this.resize(window.innerWidth, window.innerHeight);
    this.pollCompile();
  }

  private pollCompile = () => {
    const gl = this.gl;
    if (!gl || !this.traceProg || !this.presentProg) {
      this.supported = false;
      this.ready = true;
      this.onReadyCb?.();
      return;
    }

    if (this.parallelExt) {
      const tDone = gl.getProgramParameter(
        this.traceProg,
        this.parallelExt.COMPLETION_STATUS_KHR
      );
      const pDone = gl.getProgramParameter(
        this.presentProg,
        this.parallelExt.COMPLETION_STATUS_KHR
      );
      if (!tDone || !pDone) {
        requestAnimationFrame(this.pollCompile);
        return;
      }
    }

    if (
      !gl.getProgramParameter(this.traceProg, gl.LINK_STATUS) ||
      !gl.getProgramParameter(this.presentProg, gl.LINK_STATUS)
    ) {
      console.warn('Bottle shader link warning:', gl.getProgramInfoLog(this.traceProg));
      this.supported = false;
      this.ready = true;
      this.onReadyCb?.();
      return;
    }

    this.setupUniforms();
    this.programsReady = true;
    this.ready = true;
    this.onReadyCb?.();
  };

  private setupUniforms() {
    const gl = this.gl!;
    const tp = this.traceProg!;
    const pp = this.presentProg!;

    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);

    const aPosTrace = gl.getAttribLocation(tp, 'aPos');
    if (aPosTrace >= 0) {
      gl.enableVertexAttribArray(aPosTrace);
      gl.vertexAttribPointer(aPosTrace, 2, gl.FLOAT, false, 0, 0);
    }

    const names = [
      'uRes',
      'uPose',
      'uTilt',
      'uCap',
      'uJitter',
      'uNight',
      'uLiquidAbsorb',
      'uCapColor',
      'uGoldColor',
      'uLabelColor',
      'uStageColor',
      'uLabelOpacity',
      'uLabelTex',
      'uOpacity',
      'uSampleWeight',
      'uPrevTex',
      'uResetAccum',
    ];
    for (const n of names) {
      this.uTrace[n] = gl.getUniformLocation(tp, n);
    }
    this.uPresentTex = gl.getUniformLocation(pp, 'uTex');
  }

  private createAccumTarget(w: number, h: number): {
    fbo: WebGLFramebuffer;
    tex: WebGLTexture;
  } | null {
    const gl = this.gl!;
    const extFloat = gl.getExtension('EXT_color_buffer_float');
    const extHalf = gl.getExtension('EXT_color_buffer_half_float');
    const useHalfFloat = Boolean(extFloat || extHalf);

    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    if (useHalfFloat) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }

    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    // Fallback gracefully to RGBA8 if incomplete
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex };
  }

  public resize(cssWidth: number, cssHeight: number) {
    const gl = this.gl;
    if (!gl) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(cssWidth * this.dpr));
    const h = Math.max(1, Math.round(cssHeight * this.dpr));
    if (w === this.width && h === this.height) return;

    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    if (this.fboA) gl.deleteFramebuffer(this.fboA);
    if (this.fboB) gl.deleteFramebuffer(this.fboB);
    if (this.texA) gl.deleteTexture(this.texA);
    if (this.texB) gl.deleteTexture(this.texB);

    const a = this.createAccumTarget(w, h);
    const b = this.createAccumTarget(w, h);
    if (a && b) {
      this.fboA = a.fbo;
      this.texA = a.tex;
      this.fboB = b.fbo;
      this.texB = b.tex;
    }
    this.resetAccumulation();
  }

  public resetAccumulation() {
    this.accumCount = 0;
  }

  public refreshLabelTexture(title: string, subtitle: string) {
    this.currentLabelKey = '';
    this.updateLabelTexture(title, subtitle);
    this.resetAccumulation();
  }

  public updateLabelTexture(title: string, subtitle: string) {
    const key = `${title}|${subtitle}`;
    if (key === this.currentLabelKey || !this.labelCtx || !this.gl || !this.labelTex) {
      return;
    }
    this.currentLabelKey = key;
    const ctx = this.labelCtx;
    const W = this.labelCanvas.width;
    const H = this.labelCanvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';

    // Bodoni Moda 500 for house wordmark (~0.9 units wide)
    const titleSize = title.length > 10 ? 78 : title.length > 7 ? 96 : 118;
    ctx.font = `500 ${titleSize}px "Bodoni Moda", Georgia, serif`;
    ctx.fillText(title, W / 2, H * 0.42);

    // Subtle hairline ornament
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.fillRect(W * 0.36, H * 0.56, W * 0.28, 2);

    // DM Sans subtitle beneath
    const subSize = subtitle.length > 14 ? 32 : 40;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `500 ${subSize}px "DM Sans", sans-serif`;
    ctx.fillText(subtitle, W / 2, H * 0.68);

    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.labelTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.labelCanvas);
  }

  /**
   * Renders one step. Returns true if more accumulation samples remain.
   */
  public render(state: BottleRenderState, isMoving: boolean): boolean {
    const gl = this.gl;
    if (!gl || !this.programsReady || !this.supported || !this.fboA || !this.fboB) {
      return false;
    }

    this.updateLabelTexture(state.labelTitle, state.labelSubtitle);

    if (isMoving) {
      this.accumCount = 0;
    } else if (this.accumCount >= this.maxAccum) {
      return false;
    }

    const t0 = performance.now();
    const samplesThisFrame = isMoving
      ? this.lastFrameMs > 21
        ? 1
        : 2
      : 1;

    // Only shade bounding scissor rectangle around bottle (+ lifted cap + shadow)
    const scalePx = state.scale * this.dpr;
    const cxPx = this.width * 0.5 + state.cx * this.dpr;
    const cyPx = this.height * 0.5 - state.cy * this.dpr;
    const halfW = Math.ceil(scalePx * 1.95);
    const topExt = Math.ceil(scalePx * (1.85 + state.capLift * 1.25));
    const botExt = Math.ceil(scalePx * 2.15);

    const scX = Math.max(0, Math.floor(cxPx - halfW));
    const scY = Math.max(0, Math.floor(cyPx - botExt));
    const scW = Math.min(this.width - scX, Math.ceil(halfW * 2));
    const scH = Math.min(this.height - scY, Math.ceil(topExt + botExt));

    gl.bindVertexArray(this.vao);
    gl.viewport(0, 0, this.width, this.height);

    for (let s = 0; s < samplesThisFrame; s++) {
      const readTex = this.readA ? this.texA! : this.texB!;
      const writeFbo = this.readA ? this.fboB! : this.fboA!;
      const reset = this.accumCount === 0 ? 1 : 0;
      const sampleIdx = this.accumCount + 1;
      const weight = 1 / sampleIdx;

      const jx = reset ? 0 : halton(sampleIdx, 2) - 0.5;
      const jy = reset ? 0 : halton(sampleIdx, 3) - 0.5;

      gl.bindFramebuffer(gl.FRAMEBUFFER, writeFbo);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, this.width, this.height);
      if (reset) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }

      if (scW > 0 && scH > 0) {
        gl.scissor(scX, scY, scW, scH);
        gl.useProgram(this.traceProg!);

        gl.uniform2f(this.uTrace.uRes, this.width, this.height);
        gl.uniform4f(
          this.uTrace.uPose,
          state.cx * this.dpr,
          state.cy * this.dpr,
          scalePx,
          state.yaw
        );
        gl.uniform2f(this.uTrace.uTilt, state.roll, state.pitch);
        gl.uniform4f(
          this.uTrace.uCap,
          state.capLift,
          state.capTilt,
          state.capPitch,
          state.capShift
        );
        gl.uniform2f(this.uTrace.uJitter, jx, jy);
        gl.uniform1f(this.uTrace.uNight, state.night);
        gl.uniform3f(
          this.uTrace.uLiquidAbsorb,
          state.liquidAbsorb[0],
          state.liquidAbsorb[1],
          state.liquidAbsorb[2]
        );
        gl.uniform3f(
          this.uTrace.uCapColor,
          state.capColor[0],
          state.capColor[1],
          state.capColor[2]
        );
        gl.uniform3f(
          this.uTrace.uGoldColor,
          state.goldColor[0],
          state.goldColor[1],
          state.goldColor[2]
        );
        gl.uniform3f(
          this.uTrace.uLabelColor,
          state.labelColor[0],
          state.labelColor[1],
          state.labelColor[2]
        );
        gl.uniform3f(
          this.uTrace.uStageColor,
          state.stageBgColor[0],
          state.stageBgColor[1],
          state.stageBgColor[2]
        );
        gl.uniform1f(this.uTrace.uLabelOpacity, state.labelOpacity);
        gl.uniform1f(this.uTrace.uOpacity, state.opacity);
        gl.uniform1f(this.uTrace.uSampleWeight, weight);
        gl.uniform1i(this.uTrace.uResetAccum, reset);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.labelTex);
        gl.uniform1i(this.uTrace.uLabelTex, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, readTex);
        gl.uniform1i(this.uTrace.uPrevTex, 1);

        gl.disable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      gl.disable(gl.SCISSOR_TEST);
      this.readA = !this.readA;
      this.accumCount = sampleIdx;
    }

    // Present accumulated texture to screen canvas
    const presentTex = this.readA ? this.texA! : this.texB!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.presentProg!);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, presentTex);
    gl.uniform1i(this.uPresentTex, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    this.lastFrameMs = performance.now() - t0;
    return isMoving || this.accumCount < this.maxAccum;
  }

  public dispose() {
    const gl = this.gl;
    if (!gl) return;
    if (this.fboA) gl.deleteFramebuffer(this.fboA);
    if (this.fboB) gl.deleteFramebuffer(this.fboB);
    if (this.texA) gl.deleteTexture(this.texA);
    if (this.texB) gl.deleteTexture(this.texB);
    if (this.labelTex) gl.deleteTexture(this.labelTex);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.traceProg) gl.deleteProgram(this.traceProg);
    if (this.presentProg) gl.deleteProgram(this.presentProg);
  }
}
