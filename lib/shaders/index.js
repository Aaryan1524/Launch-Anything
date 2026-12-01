// lf/shaders — small WebGL2 full-frame passes for backgrounds and texture. Deterministic: time is a uniform.
// Programs: "mesh" (soft colour fields from director tokens), "grain" (animated film grain), "halftone", "dither", "aurora-free" lines.
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
const COMMON = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float t; uniform vec2 res; uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform float amt; uniform float seed;
float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)+seed); p += dot(p, p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p*=2.03; a*=.5; } return v; }`;
const PROGRAMS = {
  mesh: `${COMMON}
void main(){ vec2 q = uv*vec2(res.x/res.y,1.); float s = t*0.035;
  vec2 a = vec2(.25+.12*sin(s*1.3), .3+.1*cos(s)), b = vec2(1.3+.15*cos(s*.9), .75+.1*sin(s*1.1)), c = vec2(.9+.2*sin(s*.7+1.), .15+.1*cos(s*.8));
  float wa = exp(-3.2*dot(q-a,q-a)), wb = exp(-2.6*dot(q-b,q-b)), wc = exp(-3.6*dot(q-c,q-c));
  vec3 col = c0; col = mix(col, c1, wa*.85); col = mix(col, c2, wb*.75); col = mix(col, c3, wc*.6);
  col += (h(uv*res+t)-.5)*amt; o = vec4(col,1.); }`,
  grain: `${COMMON}
void main(){ float g = h(uv*res + floor(t*24.)*17.13) - .5; o = vec4(vec3(.5+g), amt); }`,
  halftone: `${COMMON}
void main(){ vec2 g = uv*res/ (12.+amt*10.); vec2 cell = fract(g)-.5; float v = fbm(floor(g)*.08 + t*.03);
  float r = .48*smoothstep(.2,.85,v); float d = smoothstep(r, r-.06, length(cell)); o = vec4(mix(c0, c1, d), 1.); }`,
  dither: `${COMMON}
float bayer(vec2 p){ ivec2 i = ivec2(mod(p,4.)); int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return float(m[i.y*4+i.x])/16.; }
void main(){ float v = fbm(uv*vec2(res.x/res.y,1.)*2.2 + vec2(t*.02, -t*.015)); float lum = smoothstep(.25,.8,v);
  vec2 px = floor(uv*res/(2.+amt*4.)); o = vec4(lum > bayer(px) ? c1 : c0, 1.); }`,
};

const hex = (s) => { const v = parseInt(String(s || "#000").replace("#", ""), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

/** A full-frame shader layer inserted into ctx.container. Call layer.render(t) from your render(). */
export function shaderLayer(ctx, { program = "mesh", colors = [], amount = 0.02, z = 0, blend = "normal", seed = 0.37 } = {}) {
  const cv = document.createElement("canvas");
  cv.width = Math.round(ctx.width * ctx.dpr); cv.height = Math.round(ctx.height * ctx.dpr);
  cv.style.cssText = `position:absolute;inset:0;width:100%;height:100%;z-index:${z};mix-blend-mode:${blend};pointer-events:none`;
  ctx.container.appendChild(cv);
  const gl = cv.getContext("webgl2", { premultipliedAlpha: false, preserveDrawingBuffer: true, alpha: program === "grain" });
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, PROGRAMS[program])); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  const cs = [0, 1, 2, 3].map((i) => hex(colors[i] || colors[colors.length - 1] || "#000"));
  if (program === "grain") { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
  return {
    canvas: cv,
    render(t) {
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U("t"), t); gl.uniform2f(U("res"), cv.width, cv.height); gl.uniform1f(U("amt"), amount); gl.uniform1f(U("seed"), seed);
      ["c0", "c1", "c2", "c3"].forEach((n, i) => gl.uniform3f(U(n), ...cs[i]));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() { gl.getExtension("WEBGL_lose_context")?.loseContext(); cv.remove(); },
  };
}
export const programs = Object.keys(PROGRAMS);
