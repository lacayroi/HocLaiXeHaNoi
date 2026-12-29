import * as THREE from 'three';
/** Khử răng cưa hậu kỳ (kiểu FXAA) + làm nét nhẹ: rẻ hơn nhiều so với MSAA 4x trên card tích hợp.
 *  Cảnh vẽ vào ảnh trung gian đã qua ánh xạ tông và mã hoá sRGB nên màu y hệt khi vẽ thẳng ra màn hình. */
export class Post {
  constructor(r) {
    this.r = r; this.rt = new THREE.WebGLRenderTarget(8, 8, { samples: 0, generateMipmaps: false }); this.rt.isXRRenderTarget = true; const t = this.rt.texture; t.colorSpace = THREE.SRGBColorSpace; t.internalFormat = 'RGBA8'; t.minFilter = t.magFilter = THREE.LinearFilter;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.u = { t: { value: t }, px: { value: new THREE.Vector2() }, sharp: { value: 0.35 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform float sharp; varying vec2 vU;
      float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
      void main(){
        vec3 m = texture2D(t, vU).rgb, a = texture2D(t, vU + vec2(-.75, -.75) * px).rgb, b = texture2D(t, vU + vec2(.75, -.75) * px).rgb, c = texture2D(t, vU + vec2(-.75, .75) * px).rgb, d = texture2D(t, vU + vec2(.75, .75) * px).rgb;
        float lm = L(m), la = L(a), lb = L(b), lc = L(c), ld = L(d), lo = min(lm, min(min(la, lb), min(lc, ld))), hi = max(lm, max(max(la, lb), max(lc, ld))), rg = hi - lo;
        vec3 o;
        if (rg > max(.045, hi * .11)) {
          vec2 dir = vec2((lc + ld) - (la + lb), (la + lc) - (lb + ld)); float rd = max((la + lb + lc + ld) * .03125, .0078), k = 1. / (min(abs(dir.x), abs(dir.y)) + rd); dir = clamp(dir * k, vec2(-6.), vec2(6.)) * px;
          vec3 A = .5 * (texture2D(t, vU + dir * -.1667).rgb + texture2D(t, vU + dir * .1667).rgb), B = A * .5 + .25 * (texture2D(t, vU + dir * -.5).rgb + texture2D(t, vU + dir * .5).rgb); float lB = L(B); o = lB < lo || lB > hi ? A : B;
        } else o = m + (m - (a + b + c + d) * .25) * sharp;
        gl_FragColor = vec4(o, 1.);
      }` })); m.frustumCulled = false; this.scene.add(m);
  }
  size(w, h) { this.rt.setSize(Math.max(8, Math.round(w)), Math.max(8, Math.round(h))); this.u.px.value.set(1 / this.rt.width, 1 / this.rt.height); }
  render(scene, cam) { const r = this.r, s = r.shadowMap; r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null); const a = s.autoUpdate; s.autoUpdate = false; r.render(this.scene, this.cam); s.autoUpdate = a; }
}
