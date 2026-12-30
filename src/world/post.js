import { depthEffects } from './depth.js';
import * as THREE from 'three'; import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
const GRADE = `o = mix(o, o * o * (3. - 2. * o), con); o = mix(vec3(dot(o, vec3(.299, .587, .114))), o, sat); vec2 q = vU - .5; o *= 1. - .24 * dot(q, q); o += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;`;
/** cùng phần chỉnh màu đó cho mức đồ hoạ Cao (đặt sau OutputPass) */
export const gradePass = (u, depth) => new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, ...depth, sat: u.sat, con: u.con }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `${depthEffects}
uniform sampler2D tDiffuse; uniform float sat, con; varying vec2 vU; void main(){ vec3 o = clamp(texture2D(tDiffuse, vU).rgb, 0., 1.); o = shadeDepth(tDiffuse, o, vU); ${GRADE} gl_FragColor = vec4(o, 1.); }` }));
/** Khử răng cưa hậu kỳ (kiểu FXAA) + làm nét nhẹ: rẻ hơn nhiều so với MSAA 4x trên card tích hợp.
 *  Cảnh vẽ vào ảnh trung gian đã qua ánh xạ tông và mã hoá sRGB nên màu y hệt khi vẽ thẳng ra màn hình. */
export class Post {
  constructor(r) {
    this.r = r; this.rt = new THREE.WebGLRenderTarget(8, 8, { samples: 0, generateMipmaps: true }); this.rt.isXRRenderTarget = true; const t = this.rt.texture; t.colorSpace = THREE.SRGBColorSpace; t.internalFormat = 'RGBA8'; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; /* các mức thu nhỏ dùng làm quầng sáng, gần như không tốn thêm */
    this.depth = {
      sceneDepth: { value: null }, clipRange: { value: new THREE.Vector2() },
      viewSlope: { value: new THREE.Vector2() }, viewUp: { value: new THREE.Vector3() }, detail: { value: 0 },
    };
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.u = { ...this.depth, t: { value: t }, px: { value: new THREE.Vector2() }, sharp: { value: 0.35 }, glow: { value: new THREE.Vector2(0.5, 0.3) }, sat: { value: 1.08 }, con: { value: 0.16 } };
    this.gt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false }); this.u.gl = { value: this.gt.texture };
    // quầng sáng tính trước ở ảnh nhỏ 1/8 rồi mới phủ lên: hình như nhau mà nhẹ hơn hẳn so với tính ở từng điểm ảnh
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D t; uniform vec2 px, glow; varying vec2 vU;
      void main(){
        // phần sáng hơn ngưỡng ở các mức thu nhỏ; lấy lệch 4 góc để không lộ ô vuông
        vec3 g = vec3(0.); for (int i = 0; i < 4; i++) { vec2 e = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * px; g += max(textureLod(t, vU + e * 5., 3.).rgb - glow.x, 0.) * .45 + max(textureLod(t, vU + e * 13., 4.4).rgb - glow.x, 0.) * .35 + max(textureLod(t, vU + e * 30., 5.6).rgb - glow.x, 0.) * .2; }
        gl_FragColor = vec4(g * glow.y * .25, 1.);
      }` })); gm.frustumCulled = false; this.gs = new THREE.Scene(); this.gs.add(gm);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `${depthEffects}
      uniform sampler2D t, gl; uniform vec2 px; uniform float sharp, sat, con; varying vec2 vU;
      #define S(p) textureLod(t, p, 0.).rgb
      float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
      void main(){
        vec3 m = S(vU), a = S(vU + vec2(-.75, -.75) * px), b = S(vU + vec2(.75, -.75) * px), c = S(vU + vec2(-.75, .75) * px), d = S(vU + vec2(.75, .75) * px);
        float lm = L(m), la = L(a), lb = L(b), lc = L(c), ld = L(d), lo = min(lm, min(min(la, lb), min(lc, ld))), hi = max(lm, max(max(la, lb), max(lc, ld))), rg = hi - lo;
        vec3 o;
        if (rg > max(.045, hi * .11)) {
          vec2 dir = vec2((lc + ld) - (la + lb), (la + lc) - (lb + ld)); float rd = max((la + lb + lc + ld) * .03125, .0078), k = 1. / (min(abs(dir.x), abs(dir.y)) + rd); dir = clamp(dir * k, vec2(-6.), vec2(6.)) * px;
          vec3 A = .5 * (S(vU + dir * -.1667) + S(vU + dir * .1667)), B = A * .5 + .25 * (S(vU + dir * -.5) + S(vU + dir * .5)); float lB = L(B); o = lB < lo || lB > hi ? A : B;
        } else o = m + (m - (a + b + c + d) * .25) * sharp;
        o = shadeDepth(t, o, vU);
        o += texture2D(gl, vU).rgb * (1. - o);
        // chỉnh màu kiểu ảnh chụp: tương phản nhẹ, màu đậm hơn chút, tối góc; thêm nhiễu nửa mức màu để trời và sương không bị sọc
        ${GRADE}
        gl_FragColor = vec4(o, 1.);
      }` })); m.frustumCulled = false; this.scene.add(m);
  }
  // Chỉ cấp phát ảnh độ sâu ở mức Vừa và Cao. Mức Cao dùng ảnh của RenderPass.
  set depthEnabled(enabled) {
    if (!!this.rt.depthTexture === enabled) return;
    this.rt.dispose();
    this.rt.depthTexture = enabled ? new THREE.DepthTexture(this.rt.width, this.rt.height) : null;
  }
  camera(cam, target, detail) {
    const u = this.depth, m = cam.projectionMatrix.elements;
    u.sceneDepth.value = target.depthTexture;
    u.detail.value = target.depthTexture && detail > .65 ? detail : 0;
    u.clipRange.value.set(cam.near, 1 - cam.near / cam.far);
    u.viewSlope.value.set(1 / m[0], 1 / m[5]);
    u.viewUp.value.setFromMatrixColumn(cam.matrixWorldInverse, 1);
  }
  /** ban đêm quầng đèn rõ, ban ngày chỉ loé ở chỗ rất sáng; mưa mù thì tán rộng hơn */
  mood(n, night) { const g = this.u.glow.value; if (night) g.set(0.32, 1.05); else g.set(0.74, n?.rain || (n && n.far < 300) ? 0.7 : 0.9); this.u.sat.value = night ? 1 : 1.025; this.u.con.value = night ? 0 : 0.115; }
  /** mức Mượt: bỏ quầng sáng nên khỏi tạo các mức thu nhỏ */
  set plain(v) { if (v === this._plain) return; this._plain = v; const t = this.rt.texture; t.generateMipmaps = !v; t.minFilter = v ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; this.rt.dispose(); }
  get plain() { return this._plain; }
  size(w, h) { this.rt.setSize(Math.max(8, Math.round(w)), Math.max(8, Math.round(h))); this.gt.setSize(Math.max(8, this.rt.width >> 3), Math.max(8, this.rt.height >> 3)); this.u.px.value.set(1 / this.rt.width, 1 / this.rt.height); }
  render(scene, cam) { const r = this.r, s = r.shadowMap; r.setRenderTarget(this.rt); r.render(scene, cam); const a = s.autoUpdate; s.autoUpdate = false; r.setRenderTarget(this.gt); if (this.plain) r.clear(); else r.render(this.gs, this.cam); r.setRenderTarget(null); r.render(this.scene, this.cam); s.autoUpdate = a; }
}
