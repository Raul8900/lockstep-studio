'use strict';
/* A small, full-frame WebGL2 layer for analytic illustrations, optical experiments,
   procedural materials and ray-rendered scenes. All programs share a single context.
   Every frame supplies all active uniforms. A previous seek must never set a default. */
const shaderLayer = (() => {
  let canvas, gl;
  const vertex = `#version 300 es
  void main() {
    vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
  }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('shaderLayer: ' + message);
    }
    return shader;
  }
  function layer(fragment) {
    if (!gl) {
      canvas = makeCanvas(W, H);
      gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
      if (!gl) throw new Error('shaderLayer requires WebGL2');
    }
    const program = gl.createProgram();
    for (const shader of [compile(gl.VERTEX_SHADER, vertex), compile(gl.FRAGMENT_SHADER, fragment)]) {
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const setters = [];
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(program, i);
      const n = [0, gl.FLOAT, gl.FLOAT_VEC2, gl.FLOAT_VEC3, gl.FLOAT_VEC4].indexOf(u.type);
      if (n < 1 || u.size !== 1 || u.name.endsWith('[0]')) throw new Error('shaderLayer expects float or vec2–4: ' + u.name);
      const loc = gl.getUniformLocation(program, u.name);
      setters.push((values) => {
        const v = u.name === 'resolution' ? [W, H] : values[u.name];
        const a = n === 1 ? [v] : v;
        if (!a || a.length !== n || !Array.from(a).every(Number.isFinite))
          throw new Error('shaderLayer needs ' + n + ' finite value(s) for ' + u.name);
        gl['uniform' + n + 'fv'](loc, a);
      });
    }
    return function draw(ctx, values = {}) {
      if (gl.isContextLost()) throw new Error('WebGL context lost. Retry with fewer render workers.');
      gl.useProgram(program);
      for (const set of setters) set(values);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(canvas, 0, 0);
    };
  }
  return layer;
})();
