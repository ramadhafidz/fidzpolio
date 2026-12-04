export const vertex = /* glsl */ `
  attribute vec2 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uScroll;
  uniform float uVel;
  uniform float uBulge;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = vec3(position, 0.0);
    /* Keep quad perimeter locked strictly inside its CSS frame */
    float pin = sin(uv.x * 3.14159265) * sin(uv.y * 3.14159265);
    float wave = sin(p.x * 3.1 + uTime * 1.1 + uScroll * 2.4) * 0.015 * uBulge * pin;
    float velWarp = cos(p.y * 4.0 - uTime * 0.85) * min(abs(uVel) * 0.0014, 0.025) * pin;
    p.y += wave;
    p.x += velWarp * 0.4;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const imageFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D tMap;
  uniform float uReveal;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(tMap, vUv);
    float edge = smoothstep(uReveal - 0.14, uReveal, vUv.y);
    float alpha = (1.0 - edge) * tex.a;
    gl_FragColor = vec4(tex.rgb, alpha);
  }
`;

export const proceduralFragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uReveal;
  uniform vec2 uMouse;
  uniform vec2 uRes;
  uniform vec3 uTone;
  uniform float uSeed;
  uniform float uPaper;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float aspect = max(0.5, uRes.x / max(1.0, uRes.y));
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
    float dist = length(p - m);

    float t = uTime * 0.34 + uSeed * 2.13;
    float w1 = sin(p.x * 5.0 + t + cos(p.y * 3.8 - t * 0.6));
    float w2 = cos(p.y * 5.8 - t * 0.75);
    float field = (w1 + w2) * 0.25 + 0.5 + smoothstep(0.5, 0.0, dist) * 0.2;

    float contour = 1.0 - smoothstep(0.0, 0.14, abs(fract(field * 9.0) - 0.5) * 2.0);
    vec3 ground = mix(vec3(0.039, 0.045, 0.065), vec3(0.87, 0.845, 0.79), uPaper);
    vec3 signalCol = mix(uTone, vec3(0.30, 0.91, 0.82), smoothstep(0.28, 0.86, field) * 0.48);

    vec3 col = mix(ground, signalCol, contour * 0.44);
    col += signalCol * smoothstep(0.45, 0.0, dist) * 0.12;

    float revealMask = smoothstep(uReveal - 0.18, uReveal + 0.01, uv.y);
    gl_FragColor = vec4(col, 1.0 - revealMask);
  }
`;
