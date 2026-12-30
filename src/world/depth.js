/** Hiệu ứng từ bộ đệm độ sâu của camera chính. Ảnh gương và camera 360°
 * không dùng phép chiếu này. Đơn vị trong không gian camera là mét. */
export const depthEffects = /* glsl */ `
uniform sampler2D sceneDepth;
uniform vec2 clipRange, viewSlope;
uniform float detail;
uniform vec3 viewUp;
float distanceAt(vec2 uv) {
  float d = textureLod(sceneDepth, uv, 0.).x;
  return clipRange.x / (1. - d * clipRange.y);
}
vec3 rayAt(vec2 uv) { return vec3((uv * 2. - 1.) * viewSlope, -1.); }

// Bóng tiếp xúc. Mẫu xa bề mặt đang xét không tạo viền đen quanh vật tiền cảnh.
float occlusion(vec2 uv, vec3 p, vec3 n, float radius) {
  vec3 delta = rayAt(uv) * distanceAt(uv) - p;
  float d = dot(delta, delta);
  float cosine = dot(n, delta) * inversesqrt(d + .000001);
  return max(0., cosine - .09) * max(0., 1. - d / (radius * radius));
}
float contact(vec2 uv, vec3 p, vec3 n) {
  float r = clamp(-p.z * .14, .035, 1.35);
  vec2 scale = r / (-2. * p.z * viewSlope);
  float sum = 0.;
  // Các cặp đối xứng, bán kính tăng dần, không đổi theo thời gian.
  vec2 dir = vec2(.97, .24);
  for (int i = 0; i < 6; ++i) {
    vec2 off = scale * dir * (.045 + float(i*i) * .023);
    sum += occlusion(uv + off, p, n, r) + occlusion(uv - off, p, n, r);
    dir = mat2(.362, .932, -.932, .362) * dir;
  }
  return 1. - min(.42, sum * .112) * (1. - smoothstep(24., 68., -p.z));
}

// Dò tia phản xạ trên đường ướt. Nội suy nghịch đảo độ sâu dọc theo
// đoạn chiếu, sau đó chia đôi khoảng giao. Chỗ khuất giữ phản xạ bầu trời.
vec3 reflectRoad(sampler2D frame, vec3 base, vec2 uv, vec3 p, vec3 n, float water) {
  float facing = -dot(normalize(p), n);
  if (water < .08 || dot(n, viewUp) < .93 || facing < .035 || facing > .84) return base;
  vec3 endP = p + reflect(normalize(p), n) * 72.;
  if (endP.z >= -.1) return base;
  vec2 line = .5 - .5 * endP.xy / (endP.z * viewSlope) - uv;
  float lo = 0.;
  for (int i = 1; i <= 18; ++i) {
    float hi = float(i) / 18.;
    vec2 sampleUV = uv + line * hi;
    if (any(greaterThan(abs(sampleUV - .5), vec2(.499)))) break;
    float depth = distanceAt(sampleUV);
    float z = -1. / mix(1. / p.z, 1. / endP.z, hi);
    if (depth < z) {
      for (int j = 0; j < 4; ++j) {
        float mid = (lo + hi) * .5;
        float target = -1. / mix(1. / p.z, 1. / endP.z, mid);
        if (distanceAt(uv + line * mid) < target) hi = mid;
        else lo = mid;
      }
      vec2 hit = uv + line * hi;
      float gap = -1. / mix(1. / p.z, 1. / endP.z, hi) - distanceAt(hit);
      float fade = smoothstep(.0, .42, distanceAt(hit) + p.z) * (1. - smoothstep(.19, .85, gap)) * smoothstep(.005, .055, hi)
                 * (1. - smoothstep(.75, 1., hi));
      // Mặt đường càng nhám, ảnh phản chiếu càng nhòe theo hướng tia.
      vec2 blur = line * hi * mix(.072, .009, water);
      vec3 col = (textureLod(frame, hit - blur, 0.).rgb + 2. * textureLod(frame, hit, 0.).rgb
                + textureLod(frame, hit + blur, 0.).rgb) * .25;
      return mix(base, col, fade * water * (.26 + .68 * pow(1. - facing, 3.)));
    }
    lo = hi;
  }
  return base;
}

vec3 shadeDepth(sampler2D frame, vec3 color, vec2 uv) {
  if (detail == 0.) return color;
  vec3 p = rayAt(uv) * distanceAt(uv);
  vec3 normal = cross(dFdx(p), dFdy(p));
  if (p.z < -68. || dot(normal, normal) < 1.e-16) return color;
  vec3 n = normalize(normal);
  float water = 1. - textureLod(frame, uv, 0.).a;
  color = reflectRoad(frame, color, uv, p, n, water);
  return color * mix(1., contact(uv, p, n), detail);
}
`;
