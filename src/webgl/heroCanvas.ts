// Procedural WebGL2 Soft Textile Contour & Filtered Daylight Shader
// Includes automatic fallback detection for unsupported WebGL2, reduced-motion,
// data-saver mode, and low-power mobile viewports, plus IntersectionObserver pausing.
export interface HeroCanvasResult {
  cleanup: () => void;
  active: boolean;
}

export function initHeroCanvas(
  canvas: HTMLCanvasElement | null
): HeroCanvasResult {
  if (!canvas) return { cleanup: () => {}, active: false };

  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const isCoarseSmallScreen = window.matchMedia(
    '(max-width: 768px) and (pointer: coarse)'
  ).matches;
  const navWithConnection = navigator as Navigator & {
    connection?: { saveData?: boolean };
  };
  const saveData = Boolean(navWithConnection.connection?.saveData);

  // Graceful fallback: skip WebGL2 on reduced-motion, data-saver, or small touch devices
  if (prefersReduced || isCoarseSmallScreen || saveData) {
    return { cleanup: () => {}, active: false };
  }

  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
  } catch {
    gl = null;
  }
  if (!gl) return { cleanup: () => {}, active: false };

  const vsSource = `#version 300 es
  in vec2 a_pos;
  out vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }`;

  // Gentle vertical-leaning linen drape folds & soft morning light diffusion
  const fsSource = `#version 300 es
  precision highp float;
  in vec2 v_uv;
  out vec4 outColor;

  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec2 u_res;
  uniform float u_isDark;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // Subtle organic curtain pleat waves blended with soft mineral contours
    float drapeWave = sin(p.x * 3.8 + u_time * 0.14 + noise(p * 1.4) * 1.6) * 0.18;
    float n1 = noise(p * vec2(2.1, 1.45) + vec2(u_time * 0.028, -u_time * 0.018));
    float n2 = noise(p * vec2(4.4, 3.1) - vec2(u_time * 0.02, u_time * 0.015));
    float elev = n1 * 0.62 + n2 * 0.24 + drapeWave;

    float contour = abs(fract(elev * 7.5) - 0.5);
    float line = smoothstep(0.472, 0.495, contour);

    vec2 mPos = (u_mouse - 0.5) * vec2(aspect, 1.0);
    float dist = length(p - mPos);
    float glow = exp(-dist * dist * 2.1);

    vec3 darkBg = vec3(0.047, 0.063, 0.055);
    vec3 darkAccent = vec3(0.306, 0.431, 0.325);
    vec3 lightBg = vec3(0.953, 0.961, 0.949);
    vec3 lightAccent = vec3(0.239, 0.341, 0.251);

    vec3 baseCol = mix(lightBg, darkBg, u_isDark);
    vec3 sageCol = mix(lightAccent, darkAccent, u_isDark);

    vec3 col = baseCol;
    col = mix(col, sageCol, glow * (u_isDark > 0.5 ? 0.2 : 0.095));
    col += sageCol * line * (u_isDark > 0.5 ? 0.08 : 0.05);

    outColor = vec4(col, 1.0);
  }`;

  const compile = (type: number, src: string): WebGLShader | null => {
    if (!gl) return null;
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const prog = gl.createProgram();
  if (!prog) return { cleanup: () => {}, active: false };
  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    gl.deleteProgram(prog);
    return { cleanup: () => {}, active: false };
  }

  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(prog);
    return { cleanup: () => {}, active: false };
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(prog, 'a_pos');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uMouse = gl.getUniformLocation(prog, 'u_mouse');
  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uIsDark = gl.getUniformLocation(prog, 'u_isDark');

  let mouseX = 0.66;
  let mouseY = 0.52;
  let targetX = 0.66;
  let targetY = 0.52;
  let rafId = 0;
  let isVisible = true;
  let disposed = false;

  const resize = () => {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetX = (e.clientX - rect.left) / rect.width;
    targetY = 1.0 - (e.clientY - rect.top) / rect.height;
  };

  const start = performance.now();

  const render = (now: number) => {
    if (disposed || !gl) return;
    if (!isVisible || document.hidden) {
      rafId = 0;
      return;
    }

    resize();
    mouseX += (targetX - mouseX) * 0.06;
    mouseY += (targetY - mouseY) * 0.06;

    const isDark =
      document.documentElement.getAttribute('data-theme') === 'dark' ? 1.0 : 0.0;
    const t = (now - start) * 0.001;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(prog);
    gl.enableVertexAttribArray(aPos);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.uniform1f(uTime, t);
    gl.uniform2f(uMouse, mouseX, mouseY);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uIsDark, isDark);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    rafId = requestAnimationFrame(render);
  };

  const schedule = () => {
    if (!disposed && !rafId && isVisible && !document.hidden) {
      rafId = requestAnimationFrame(render);
    }
  };

  const onVisibility = () => {
    if (!document.hidden) schedule();
  };

  let observer: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) schedule();
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  resize();
  schedule();

  return {
    active: true,
    cleanup: () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      gl?.deleteBuffer(buf);
      gl?.deleteProgram(prog);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    },
  };
}
