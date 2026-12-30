import * as THREE from 'three';
import { hsign } from './oldtown.js';
import * as T from './textures.js'; import { photo, mean } from './assets.js';
let M;
/* Vật liệu nhám (MATTE): ánh phản chiếu của trời gần như bằng ánh sáng khuếch tán, dùng lại luôn khỏi lấy mẫu lần hai cho mỗi điểm ảnh */
{ const C = THREE.ShaderChunk; /* đèn pha luôn có trong shader; điểm ảnh ngoài chùm sáng hoặc lúc tắt đèn thì bỏ qua phép tính */ { const L = C.lights_fragment_begin, i = L.indexOf('getSpotLightInfo( spotLight'), j = L.indexOf('RE_Direct( directLight', i); if (i < 0 || j < 0) throw new Error('ShaderChunk đổi: đèn pha'); if (L.slice(j - 28, j).indexOf('visible') < 0) C.lights_fragment_begin = L.slice(0, j) + 'if ( directLight.visible ) ' + L.slice(j); } C.lights_fragment_maps = C.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', 'vec3 iblIrr = getIBLIrradiance( geometryNormal ); irradiance += iblIrr;').replace('vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', '#ifdef MATTE\n vec3 iblRadiance = iblIrr * RECIPROCAL_PI;\n#else\n vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );\n#endif'); if (!C.lights_fragment_maps.includes('MATTE') || !C.lights_fragment_maps.includes('iblIrr =')) throw new Error('three đổi shader: xem lại MATTE');
  /* mặt quay lưng với mặt trời không nhận nắng: khỏi tra bóng và tính phản chiếu (tường khuất nắng chiếm nửa phố) */ { const put = (k, from, a, b) => { const L = C[k], i = L.indexOf(from), j = L.indexOf(a, i); if (i < 0 || j < 0) throw new Error('ShaderChunk đổi: ' + from); if (!L.includes(b)) C[k] = L.slice(0, j) + b + L.slice(j + a.length); };
    put('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight', 'getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifndef USE_CLEARCOAT\n directLight.visible = dot( geometryNormal, directLight.direction ) > 0.0;\n#endif'); put('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight', 'RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');
    put('shadowmap_pars_fragment', 'if ( frustumTest )', 'shadow = (', 'if ( shadowRadius <= 0.0 ) shadow = texture( shadowMap, shadowCoord.xyz ); else shadow = ('); /* bóng nhạt dần ở rìa vùng đổ bóng, không cắt thành vạch */ put('shadowmap_pars_fragment', 'vogelDiskSample( 4, 5, phi )', 'return mix( 1.0, shadow, shadowIntensity );', 'vec2 eg = abs( shadowCoord.xy - 0.5 ); return mix( 1.0, shadow, shadowIntensity * ( 1.0 - smoothstep( 0.42, 0.495, max( eg.x, eg.y ) ) ) );'); } }
export const matte = (m) => { m.defines = { ...m.defines, MATTE: '' }; return m; };
// Tán xạ khí quyển ở cự ly trung bình. Vẫn giữ khoảng nhìn ngắn của sương mù.
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace(
  'float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );',
  `float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
   float haze = 1. - exp(-max(0., vFogDepth - 9.) * 1.75 / max(fogFar, 700.));
   fogFactor += (1. - fogFactor) * haze * smoothstep(180., 720., fogFar);`
);
const wet = { value: 0 }, lanes = { value: new THREE.Vector4() };
export function setRoadProfile(map) {
  const c = map.c;
  // Chỉ đường trường mới có UV theo chiều dọc tuyến.
  if (map.kind === 'road' && !c.race) lanes.value.set(c.laneW, c.median * .5, map.half, map.edge);
  else lanes.value.set(0, 0, 0, 0);
}
/** Mặt đất rộng: trộn thêm chính ảnh đó ở tỉ lệ lớn để không lộ ô lặp; đường ướt có vũng nước phản chiếu trời */
function ground(m, mean, k, puddle, road = false) {
  const wear = road ? `
    if (uLanes.x > 0.) {
      // Dấu lốp loang dần quanh tim mỗi làn và bụi đất dạt vào lề.
      float lateral = abs(vMapUv.x * 4.);
      float track = abs(mod(lateral - uLanes.y + (gB2 - 1.) * .18, uLanes.x) - .5 * uLanes.x);
      float tyre = (1. - smoothstep(.06, .51, abs(track - .76))) * (1. - step(uLanes.z, lateral));
      float dust = smoothstep(uLanes.w - .49, uLanes.w + .17, lateral + .28 * (gBig - 1.));
      diffuseColor.rgb *= 1. - tyre * clamp(.12 + .24 * (gBig - 1.), .04, .22);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19,.145,.091) * clamp(gBig,.5,1.4), dust * .58);
      gPud *= 1. - dust * .6;
    }` : '';
  m.onBeforeCompile = (s) => { s.uniforms.uWet = wet; s.uniforms.uLanes = lanes; s.fragmentShader = 'uniform vec4 uLanes; uniform float uWet; float gBig, gPud;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    gBig = dot(texture2D(map, vMapUv*.113+.37).rgb, vec3(.333))/${mean.toFixed(4)}; float gB2 = dot(texture2D(map, vMapUv*.0291).rgb, vec3(.333))/${mean.toFixed(4)};${puddle ? ` float gS = uWet > .01 ? dot(texture2D(map, vMapUv*.0173+.61, 3.2).rgb, vec3(.333))/${mean.toFixed(4)} : 1.;` : ''}
    diffuseColor.rgb *= clamp(1.+(gBig-1.)*${k.toFixed(2)}+(gB2-1.)*${k.toFixed(2)}, .62, 1.4); gPud = ${puddle ? 'uWet*(1.-smoothstep(.86,1.09,gS+(gBig-1.)*.14))' : '0.'}; ${wear}`)
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      ${puddle ? 'gl_FragColor.a = 1. - uWet * .28 - .68 * gPud;' : ''}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .045, gPud); diffuseColor.rgb *= 1.-.35*gPud;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mix(normal, nonPerturbedNormal, clamp(gPud+smoothstep(12., 70., length(vViewPosition)), 0., 1.)));'); };
  m.customProgramCacheKey = () => 'gnd' + mean + k + !!puddle + road; return m;
}
// Sơn bám theo hạt đá và bạc màu không đều. Dùng tọa độ thế giới để nối
// các đoạn vạch ngắn, kể cả tại giao lộ và trên sân tập.
function roadPaint() {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.asphalt = { value: photo('road') };
    s.uniforms.uWet = wet;
    s.vertexShader = 'varying vec2 paintUV;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n paintUV = position.xz * .25;');
    s.fragmentShader = 'uniform sampler2D asphalt; uniform float uWet; varying vec2 paintUV;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float grit = texture2D(asphalt, paintUV).g;
        float wear = texture2D(asphalt, paintUV * .16).g;
        float cover = smoothstep(.045, .16, grit * .75 + wear * .25);
        diffuseColor.rgb *= mix(.22, .99, cover) * (1. - .19 * uWet);`);
  };
  return m;
}
/** Bộ vật liệu dùng chung (tạo 1 lần) */
export function materials() {
  if (M) return M; const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); const [f, fe, fn, fr] = T.facades(); const [sm, se] = T.street(), sg = T.signAtlas(), V2 = (v) => new THREE.Vector2(v, v), fac = { map: f, emissiveMap: fe, normalMap: fn, roughnessMap: fr, metalnessMap: fr, emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1 };
  M = {
    road: ground(std({ map: photo('road', { aniso: 16 }), normalMap: photo('road_n'), normalScale: V2(0.8), roughness: 0.88 }), 0.122, 0.4, true, true), paint: roadPaint(), walk: ground(std({ map: photo('walk', { aniso: 16 }), normalMap: photo('walk_n'), normalScale: V2(0.9), roughness: 0.82 }), 0.29, 0.3, true), grass: ground(std({ map: photo('grass'), normalMap: photo('grass_n'), normalScale: V2(0.7), roughness: 0.95 }), 0.115, 0.5), rice: ground(std({ map: photo('rice'), roughness: 0.95 }), 0.2, 0.4),
    wall: std({ map: photo('wall'), normalMap: photo('wall_n'), normalScale: V2(0.7), roughness: 0.9 }), facade: std({ ...fac }), glassy: std({ ...fac, envMapIntensity: 1.5 }), hn: std({ map: photo('hn_up', { rep: false }), emissive: 0xffffff, emissiveMap: photo('hn_up', { rep: false }), emissiveIntensity: 0, roughness: 0.86 }), lm: std({ map: photo('lm', { rep: false }), alphaTest: 0.5, emissive: 0xffffff, emissiveMap: photo('lm', { rep: false }), emissiveIntensity: 0, roughness: 0.9 }), hsign: (() => { const t = hsign(); return std({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.04, roughness: 0.5 }); })(), street: std({ map: sm, emissiveMap: se, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.82 }),
    roof: std({ map: photo('roof'), normalMap: photo('roof_n'), normalScale: V2(1.3), roughness: 0.82 }), solid: std({ roughness: 0.7 }), metal: std({ roughness: 0.36, metalness: 0.7 }), shiny: std({ roughness: 0.12, metalness: 0.3 }), bark: std({ map: photo('bark'), normalMap: photo('bark_n'), normalScale: V2(1.2), roughness: 0.95 }), rail: std({ map: T.rail(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.55 }),
    signs: new THREE.MeshStandardMaterial({ map: sg.map, alphaTest: 0.4, roughness: 0.42, emissiveMap: sg.map, emissive: 0xffffff, emissiveIntensity: 0.12, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    water: new THREE.MeshStandardMaterial({ color: 0x24392f, roughness: 0.05, metalness: 0.25, normalMap: T.waterNormal(), normalScale: V2(0.06), transparent: true, opacity: 0.95, envMapIntensity: 1.25 }),
    leaf: { jac: leafMat(photo('leaf_jac', { rep: false })), red: leafMat(photo('leaf_red', { rep: false })), small: leafMat(photo('leaf_small', { rep: false })) }, bush: leafMat(photo('leaf_bush', { rep: false })), palm: leafMat(T.palmLeaf()), tuft: leafMat(photo('leaf_grass', { rep: false })),
  }; for (const [k, r] of [['road', 4], ['walk', 2.4], ['grass', 3.2], ['rice', 8], ['wall', 3.5]]) for (const t of [M[k].map, M[k].normalMap]) t?.repeat.set(1 / r, 1 / r); for (const t of [M.roof.map, M.roof.normalMap]) t.repeat.set(0.42, 0.42); for (const k of ['wall', 'hn', 'lm', 'street', 'roof', 'bark', 'grass', 'rice', 'solid']) matte(M[k]); M.signUV = sg.uv; M.signs.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (!gl_FrontFacing) { diffuseColor.rgb = vec3(.34,.35,.36); totalEmissiveRadiance = vec3(0.); }'); }; const chunk = THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0', '( texture2D( normalMap, vNormalMapUv ).xyz + texture2D( normalMap, mat2(.31,.17,-.17,.31)*vNormalMapUv + .3 ).xyz * 1.4 ) / 1.2 - 1.0; mapN.xy *= clamp( 45. / length( vViewPosition ), .12, 1. )'); M.water.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', chunk); }; return M;
}
/** Mặt nhà chụp thật, tạo khi bản đồ cần */
export function frontMat(n) { const M = materials(), k = 'fr_' + n; if (!M[k] || M[k].map !== photo('front_' + n, { rep: false })) { M[k]?.dispose(); M[k] = matte(new THREE.MeshStandardMaterial({ vertexColors: true, map: photo('front_' + n, { rep: false }), roughness: 0.85, emissive: 0xffffff, emissiveMap: photo('front_' + n, { rep: false }), emissiveIntensity: glow * 0.22 })); } return k; }
/** mặt đường nhựa cũ ở vùng núi */
export function oldRoad() { const M = materials(), t = photo('tex_oldroad', { aniso: 16 }); if (!M.road2) { M.road2 = ground(new THREE.MeshStandardMaterial({ vertexColors: true, map: t, normalMap: photo('road_n'), normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.9, color: 0x8f8d88 }), mean('tex_oldroad'), 0.2, true, true); } M.road2.map = t; t.repeat.set(0.25, 0.25); return 'road2'; }
/** Cây chụp nguyên cây (tấm bắt chéo) */
export function cutMat(n) { const M = materials(), k = 'cut_' + n, t = photo(n, { rep: false, aniso: 4 }); if (!M[k] || M[k].map !== t) { M[k]?.dispose(); M[k] = leafMat(t); M[k].alphaTest = 0.45; M[k].roughness = 1; M[k].envMapIntensity = 0.6; } return M[k]; }
/**
 * Địa hình: ảnh nền gần đường + thảm rừng/đồi chè ở xa (thuộc tính aF) + vách đá theo độ dốc.
 * terrace > 0: vẽ bờ ruộng bậc thang theo cao độ.
 */
export function terrainMat({ base = 'grass', far, rock, bs = 3.2, fs = 40, rs = rock === 'tex_karst' ? 24 : 13, slope = [0.86, 0.68], terrace = 0, bare = 0.12, tint = '#ffffff' }) {
  const key = [base, far, rock, bs, fs, rs, slope, terrace, bare].join('|'), m = new THREE.MeshStandardMaterial({ vertexColors: true, map: photo(base), roughness: 0.96, color: tint }); const u = { tF: { value: photo(far || base) }, tR: { value: photo(rock || base) }, uWet: wet, mn: { value: new THREE.Vector3(mean(base), mean(far || base), mean(rock || base)) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = 'attribute float aF; varying float vF; varying vec3 vW, vNw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position; vNw = normal; vF = aF;');
    s.fragmentShader = 'uniform sampler2D tF, tR; uniform vec3 mn; uniform float uWet; varying float vF; varying vec3 vW, vNw;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 nw = normalize(vNw); vec2 pw = vW.xz; vec3 cB = texture2D(map, pw/${bs.toFixed(2)}).rgb; float big = dot(texture2D(map, pw/${(bs * 9.3).toFixed(2)}+.37).rgb, vec3(.333))/mn.x, big2 = dot(texture2D(tF, pw/${(fs * 7.7).toFixed(2)}+.13).rgb, vec3(.333))/mn.y;
      cB *= clamp(1.+(big-1.)*.45, .6, 1.45); vec3 cF = texture2D(tF, pw/${fs.toFixed(2)}).rgb; { vec3 aF2 = abs(nw); vec2 su = (aF2.x > aF2.z ? vW.zy : vW.xy)/${fs.toFixed(2)}; cF = mix(cF, texture2D(tF, su).rgb, 1. - smoothstep(.66, .82, nw.y)); } cF *= clamp(1.+(big2-1.)*.5, .6, 1.45);${far === 'tex_jungle' ? ' cF = mix(vec3(dot(cF, vec3(.3,.6,.1))), cF, .74)*vec3(.86,.8,.84);' : ''}${rock === 'tex_karst' ? ' cF *= mix(vec3(1.), vec3(.5,.64,.42), smoothstep(.55, 1., vF)); /* đỉnh núi đá vôi phủ cây bụi */' : ''}
      float f = smoothstep(.25, .75, vF + (big-1.)*.35); vec3 cc = mix(cB, cF, f);
      ${terrace ? `{ float ty = vW.y/${terrace.toFixed(2)} + (big2-1.)*.12, fr = fract(ty), aw = fwidth(ty); float ris = (1.-smoothstep(.0, .22+aw, fr)) * (1.-smoothstep(.35, .9, aw)); float id = floor(ty); float hh = fract(sin(id*12.9898+floor(pw.x/90.)*3.1)*43758.5); vec3 rice = mix(vec3(.17,.25,.05), vec3(.42,.36,.08), hh); float lit = smoothstep(.8, 1., fr)*.35; cc = mix(cc, rice*mix(vec3(1.), cF/mn.y, .55)*.6, f*.92); cc *= 1.-ris*.62*f; cc *= 1.+lit*f; }` : ''}
      ${rock ? `{
        // Pha mượt ba hướng chiếu để vân đá không bị kéo sọc ở chân vách.
        vec3 weight = pow(abs(nw), vec3(4.));
        weight /= max(dot(weight, vec3(1.)), .0001);
        vec3 uvRock = vW / ${rs.toFixed(2)};
        vec3 cR = texture2D(tR, uvRock.zy).rgb * weight.x
                + texture2D(tR, uvRock.xz).rgb * weight.y
                + texture2D(tR, uvRock.xy).rgb * weight.z;
        float rb = dot(texture2D(tR, (uvRock.xy + uvRock.z * .4) / 6.1 + .21).rgb, vec3(.333)) / mn.z;
        cR *= clamp(1. + (rb - 1.) * .6, .55, 1.5);
        float w = 1. - smoothstep(${slope[1].toFixed(2)}, ${slope[0].toFixed(2)}, nw.y + (big2-1.)*.14 + (rb-1.)*.1);
        w *= mix(1., ${bare.toFixed(2)}, smoothstep(.55, 1., vF));
        cc = mix(cc, cR, w);
      }` : ''}
      diffuseColor.rgb *= cc * (1.-uWet*.32);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .62, uWet*.6);');
  }; m.customProgramCacheKey = () => 'ter' + key; return m;
}
let glow = 0; const wind = { value: 0 }, leafGlow = { value: 0.08 }, sway = { value: 1 }; export const windTime = wind, windSway = sway;
function leafMat(map) {
  const m = matte(new THREE.MeshStandardMaterial({ map, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true }));
  m.onBeforeCompile = (s) => { s.uniforms.uT = wind; s.uniforms.uS = sway; s.uniforms.uGlow = leafGlow; s.vertexShader = 'uniform float uT, uS;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
   #ifdef USE_INSTANCING
   float ph = instanceMatrix[3].x*.31 + instanceMatrix[3].z*.27;
   #else
   float ph = position.x*.31+position.z*.27;
   #endif
   float sw = max(position.y-1.,0.); transformed.x += (sin(uT*1.4+ph+position.y*.5)*.035*uS + (uS-1.)*.035*(1.+.5*sin(uT*2.3+ph)))*sw*.35; transformed.z += cos(uT*1.1+ph+position.x*.7)*.03*uS*sw*.3;`);
    // giữ pháp tuyến hướng ra ngoài tán cho cả 2 mặt -> bóng đổ mềm như khối lá thật
    s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);\n nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*uGlow;').replace('vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;', 'vec3 totalSpecular = (reflectedLight.directSpecular + reflectedLight.indirectSpecular)*.12;'); };
  m.customProgramCacheKey = () => 'leaf'; return m;
}
export function setNight(k) { const m = materials(); glow = k; for (const q in m) if (q.startsWith('fr_')) m[q].emissiveIntensity = k * 0.22; m.facade.emissiveIntensity = k * 1.15; m.street.emissiveIntensity = k * 0.9; m.hn.emissiveIntensity = k * 0.05; m.lm.emissiveIntensity = k * 0.3; m.hsign.emissiveIntensity = 0.04 + k * 0.6; m.glassy.emissiveIntensity = k * 0.8; m.signs.emissiveIntensity = 0.08 + k * 0.35; leafGlow.value = 0.1 * (1 - k * 0.9); }
const mixk = (a, b, k) => a + (b - a) * k;
export function setWet(w) { const m = materials(); w = +w; wet.value = w; for (const r of [m.road, m.road2]) if (r) { r.roughness = mixk(0.88, 0.34, w); r.color.set(r === m.road2 ? 0x8f8d88 : 0xffffff).multiplyScalar(mixk(1, 0.55, w)); } m.walk.roughness = mixk(0.82, 0.4, w); m.walk.color.setScalar(mixk(1, 0.68, w)); m.paint.roughness = mixk(0.6, 0.3, w); }
