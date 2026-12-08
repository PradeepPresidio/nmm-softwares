import { MeshPhysicalMaterial, CanvasTexture, SRGBColorSpace, RepeatWrapping } from "three";

/* Ashima 3D simplex noise (MIT), shared by the vertex-displacement shaders */
const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

/**
 * Liquid-metal material: a physical (clearcoat + iridescence) surface whose
 * vertices are displaced on the GPU by layered simplex noise. Normals are
 * re-derived per vertex by displacing two tangent-space neighbours and taking
 * the cross product, so lighting and reflections stay correct while it flows.
 */
export function liquidMetal(opts = {}) {
  const uniforms = { uTime: { value: 0 }, uAmp: { value: opts.amp ?? 0.18 }, uFreq: { value: opts.freq ?? 1.1 }, uPulse: { value: 0 } };
  const m = new MeshPhysicalMaterial({
    color: opts.color ?? 0xc9d3e6, metalness: 1, roughness: opts.roughness ?? 0.06,
    clearcoat: 1, clearcoatRoughness: 0.08,
    iridescence: opts.iridescence ?? 0.25, iridescenceIOR: 1.35, iridescenceThicknessRange: [250, 420],
  });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        uniform float uTime; uniform float uAmp; uniform float uFreq; uniform float uPulse;
        ${SIMPLEX}
        float field(vec3 p){
          float n = snoise(p * uFreq + vec3(0.0, uTime * 0.22, uTime * 0.11)) * 0.62;
          n += snoise(p * uFreq * 2.3 - vec3(uTime * 0.18)) * 0.26;
          return n * (uAmp + uPulse);
        }
        vec3 displace(vec3 p){ return p + normalize(p) * field(normalize(p)); }`)
      .replace("#include <beginnormal_vertex>", `
        vec3 dn = normalize(normal);
        vec3 tg = normalize(cross(dn, abs(dn.y) < 0.99 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0)));
        vec3 bt = normalize(cross(dn, tg));
        float eps = 0.012;
        vec3 dp  = displace(position);
        vec3 dpt = displace(position + tg * eps);
        vec3 dpb = displace(position + bt * eps);
        vec3 objectNormal = normalize(cross(dpt - dp, dpb - dp));
        if (dot(objectNormal, dn) < 0.0) objectNormal = -objectNormal;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace("#include <begin_vertex>", "vec3 transformed = dp;");
  };
  m.customProgramCacheKey = () => "liquidMetal";
  m.userData.uniforms = uniforms;
  return m;
}

/** Canvas helper: draw once (or repeatedly) into a texture */
export function canvasTexture(w, h, draw, { repeat = false } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  draw(ctx, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; }
  t.userData.redraw = (fn) => { fn(ctx, w, h); t.needsUpdate = true; };
  return t;
}

export const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
};
