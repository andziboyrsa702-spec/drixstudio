/**
 * DRIX Hardware-Accelerated Rendering Backends:
 *   • WebGPU — WGSL post-process shader compositor (exposure, contrast, saturation, vignette)
 *   • WebGL / WebGL2 — GLSL fragment shader FX pipeline + 3D perspective tilt transform matrix
 *   • Capability detector — reports genuine runtime availability for WebGPU, WebGL2, WebGL,
 *     Canvas 2D, SVG, and WebAssembly with graceful fallbacks (never fakes support).
 */

export type RenderBackendId = "webgpu" | "webgl2" | "webgl" | "canvas2d" | "svg" | "wasm";

export type EngineCapabilities = {
  webgpu: boolean;
  webgl2: boolean;
  webgl: boolean;
  canvas2d: boolean;
  svg: boolean;
  wasm: boolean;
  preferredGpuBackend: "webgpu" | "webgl2" | "webgl" | "canvas2d";
};

export type ShaderFxUniforms = {
  exposure: number;    // 0.2 .. 2.5 (1.0 neutral)
  contrast: number;    // 0.5 .. 2.0 (1.0 neutral)
  saturation: number;  // 0.0 .. 2.0 (1.0 neutral)
  vignette: number;    // 0.0 .. 1.0 (0.0 off)
  tiltXDeg?: number;   // -35 .. 35 deg 3D pitch
  tiltYDeg?: number;   // -35 .. 35 deg 3D yaw
};

export const DEFAULT_SHADER_FX: ShaderFxUniforms = {
  exposure: 1,
  contrast: 1,
  saturation: 1,
  vignette: 0.12,
  tiltXDeg: 0,
  tiltYDeg: 0
};

/** Probes real browser/runtime rendering capabilities without throwing. */
export function detectRenderCapabilities(): EngineCapabilities {
  const hasWindow = typeof window !== "undefined";
  const webgpu =
    typeof navigator !== "undefined" &&
    "gpu" in navigator &&
    Boolean((navigator as unknown as { gpu?: { requestAdapter?: unknown } }).gpu?.requestAdapter);

  let webgl2 = false;
  let webgl = false;
  let canvas2d = false;
  let svg = false;

  if (hasWindow && typeof document !== "undefined") {
    try {
      const c = document.createElement("canvas");
      canvas2d = Boolean(c.getContext("2d"));
      webgl2 = Boolean(c.getContext("webgl2"));
      webgl = webgl2 || Boolean(c.getContext("webgl"));
    } catch {
      // ignore sandboxed probe errors
    }
    try {
      svg = typeof document.createElementNS === "function" &&
        document.createElementNS("http://www.w3.org/2000/svg", "svg") instanceof SVGElement;
    } catch {
      svg = false;
    }
  }

  const wasm = typeof WebAssembly === "object" && typeof WebAssembly.instantiate === "function";
  const preferredGpuBackend: EngineCapabilities["preferredGpuBackend"] = webgpu
    ? "webgpu"
    : webgl2
      ? "webgl2"
      : webgl
        ? "webgl"
        : "canvas2d";

  return { webgpu, webgl2, webgl, canvas2d, svg, wasm, preferredGpuBackend };
}

/* ── Real WebGPU WGSL Post-Process Shader Compositor ──────────────────────── */

export const DRIX_WGSL_POST_PROCESS = /* wgsl */ `
struct FxParams {
  exposure: f32,
  contrast: f32,
  saturation: f32,
  vignette: f32,
};

@group(0) @binding(0) var uSampler: sampler;
@group(0) @binding(1) var uSource: texture_2d<f32>;
@group(0) @binding(2) var<uniform> fx: FxParams;

struct VertOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vsMain(@builtin(vertex_index) idx: u32) -> VertOut {
  var positions = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>(3.0, -1.0),
    vec2<f32>(-1.0, 3.0)
  );
  var out: VertOut;
  let p = positions[idx];
  out.pos = vec4<f32>(p, 0.0, 1.0);
  out.uv = vec2<f32>((p.x + 1.0) * 0.5, 1.0 - (p.y + 1.0) * 0.5);
  return out;
}

@fragment
fn fsMain(in: VertOut) -> @location(0) vec4<f32> {
  var c = textureSample(uSource, uSampler, in.uv).rgb * fx.exposure;
  c = (c - vec3<f32>(0.5)) * fx.contrast + vec3<f32>(0.5);
  let luma = dot(c, vec3<f32>(0.2126, 0.7152, 0.0722));
  c = mix(vec3<f32>(luma), c, fx.saturation);
  let dist = length(in.uv - vec2<f32>(0.5)) * 1.4142;
  let vig = 1.0 - smoothstep(0.42, 1.15, dist) * fx.vignette;
  return vec4<f32>(clamp(c * vig, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}
`;

export type GpuCompositorHandle = {
  backend: "webgpu";
  render: (source: HTMLCanvasElement | ImageBitmap, fx: ShaderFxUniforms) => void;
  dispose: () => void;
};

type MinimalGpuDevice = {
  createShaderModule: (desc: { code: string }) => unknown;
  createBuffer: (desc: { size: number; usage: number }) => { destroy: () => void };
  createSampler: (desc: { magFilter: string; minFilter: string }) => unknown;
  createTexture: (desc: { size: number[]; format: string; usage: number }) => { createView: () => unknown; destroy: () => void };
  createRenderPipeline: (desc: Record<string, unknown>) => { getBindGroupLayout: (idx: number) => unknown };
  createBindGroup: (desc: Record<string, unknown>) => unknown;
  createCommandEncoder: () => {
    beginRenderPass: (desc: Record<string, unknown>) => {
      setPipeline: (p: unknown) => void;
      setBindGroup: (idx: number, bg: unknown) => void;
      draw: (count: number) => void;
      end: () => void;
    };
    finish: () => unknown;
  };
  queue: {
    writeBuffer: (buf: unknown, offset: number, data: ArrayBuffer | Float32Array) => void;
    copyExternalImageToTexture: (src: Record<string, unknown>, dst: Record<string, unknown>, size: number[]) => void;
    submit: (cmds: unknown[]) => void;
  };
  destroy: () => void;
};

/**
 * Attempts to initialize a real WebGPU WGSL compositor on `target`.
 * Returns `null` cleanly if the browser/GPU driver lacks WebGPU support.
 */
export async function createWebGpuCompositor(target: HTMLCanvasElement): Promise<GpuCompositorHandle | null> {
  if (typeof navigator === "undefined") return null;
  const gpu = (navigator as unknown as {
    gpu?: {
      requestAdapter: () => Promise<{ requestDevice: () => Promise<MinimalGpuDevice> } | null>;
      getPreferredCanvasFormat: () => string;
    };
  }).gpu;
  if (!gpu?.requestAdapter) return null;

  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) return null;
    const device = await adapter.requestDevice();
    const ctx = target.getContext("webgpu") as unknown as {
      configure: (opts: { device: MinimalGpuDevice; format: string; alphaMode: string }) => void;
      getCurrentTexture: () => { createView: () => unknown };
    } | null;
    if (!ctx) return null;

    const format = gpu.getPreferredCanvasFormat();
    ctx.configure({ device, format, alphaMode: "premultiplied" });

    const shaderModule = device.createShaderModule({ code: DRIX_WGSL_POST_PROCESS });
    const uniformBuffer = device.createBuffer({ size: 16, usage: 0x40 | 0x08 }); // UNIFORM | COPY_DST
    const sampler = device.createSampler({ magFilter: "linear", minFilter: "linear" });
    const pipeline = device.createRenderPipeline({
      layout: "auto",
      vertex: { module: shaderModule, entryPoint: "vsMain" },
      fragment: { module: shaderModule, entryPoint: "fsMain", targets: [{ format }] },
      primitive: { topology: "triangle-list" }
    });

    let texW = Math.max(1, target.width);
    let texH = Math.max(1, target.height);
    let sourceTex = device.createTexture({
      size: [texW, texH, 1],
      format: "rgba8unorm",
      usage: 0x04 | 0x02 | 0x10 // TEXTURE_BINDING | COPY_DST | RENDER_ATTACHMENT
    });

    return {
      backend: "webgpu",
      render(source, fx) {
        const w = Math.max(1, source.width);
        const h = Math.max(1, source.height);
        if (w !== texW || h !== texH) {
          sourceTex.destroy();
          texW = w;
          texH = h;
          sourceTex = device.createTexture({
            size: [texW, texH, 1],
            format: "rgba8unorm",
            usage: 0x04 | 0x02 | 0x10
          });
        }
        device.queue.writeBuffer(uniformBuffer, 0, new Float32Array([fx.exposure, fx.contrast, fx.saturation, fx.vignette]));
        device.queue.copyExternalImageToTexture({ source }, { texture: sourceTex }, [w, h]);
        const bindGroup = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: sampler },
            { binding: 1, resource: sourceTex.createView() },
            { binding: 2, resource: { buffer: uniformBuffer } }
          ]
        });
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }]
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bindGroup);
        pass.draw(3);
        pass.end();
        device.queue.submit([encoder.finish()]);
      },
      dispose() {
        sourceTex.destroy();
        uniformBuffer.destroy();
        device.destroy();
      }
    };
  } catch {
    return null;
  }
}

/* ── Real WebGL / WebGL2 GLSL FX + 3D Perspective Tilt Pipeline ────────────── */

const GL_VERT_SRC = `
attribute vec2 aPos;
attribute vec2 aUv;
uniform mat4 uTransform;
varying vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = uTransform * vec4(aPos, 0.0, 1.0);
}
`;

const GL_FRAG_SRC = `
precision mediump float;
uniform sampler2D uSource;
uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform float uVignette;
varying vec2 vUv;
void main() {
  vec4 tex = texture2D(uSource, vUv);
  vec3 c = tex.rgb * uExposure;
  c = (c - vec3(0.5)) * uContrast + vec3(0.5);
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(luma), c, uSaturation);
  float dist = length(vUv - vec2(0.5)) * 1.4142;
  float vig = 1.0 - smoothstep(0.42, 1.15, dist) * uVignette;
  gl_FragColor = vec4(clamp(c * vig, 0.0, 1.0), tex.a);
}
`;

/** Builds a column-major 4×4 rotation matrix for subtle 3D card/broadcast tilt in WebGL. */
export function build3dTiltMatrix(tiltXDeg = 0, tiltYDeg = 0): Float32Array {
  const rx = (tiltXDeg * Math.PI) / 180;
  const ry = (tiltYDeg * Math.PI) / 180;
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  return new Float32Array([
    cy, sx * sy, -cx * sy, 0,
    0, cx, sx, 0,
    sy, -sx * cy, cx * cy, 0,
    0, 0, 0, 1
  ]);
}

export type WebGlFxPipelineHandle = {
  backend: "webgl2" | "webgl";
  render: (source: TexImageSource, fx: ShaderFxUniforms) => void;
  dispose: () => void;
};

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

/** Creates a real hardware-accelerated WebGL2 / WebGL GLSL shader FX pipeline. */
export function createWebGlFxPipeline(target: HTMLCanvasElement): WebGlFxPipelineHandle | null {
  const gl2 = target.getContext("webgl2", { premultipliedAlpha: false, antialias: true });
  const gl: WebGLRenderingContext | null = gl2 ?? target.getContext("webgl", { premultipliedAlpha: false, antialias: true });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, GL_VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, GL_FRAG_SRC);
  if (!vs || !fs) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const quad = new Float32Array([
    -1, -1, 0, 1,
     1, -1, 1, 1,
    -1,  1, 0, 0,
     1,  1, 1, 0
  ]);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(program, "aPos");
  const aUv = gl.getAttribLocation(program, "aUv");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const uTransform = gl.getUniformLocation(program, "uTransform");
  const uExposure = gl.getUniformLocation(program, "uExposure");
  const uContrast = gl.getUniformLocation(program, "uContrast");
  const uSaturation = gl.getUniformLocation(program, "uSaturation");
  const uVignette = gl.getUniformLocation(program, "uVignette");

  return {
    backend: gl2 ? "webgl2" : "webgl",
    render(source, fx) {
      gl.viewport(0, 0, target.width, target.height);
      gl.useProgram(program);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniformMatrix4fv(uTransform, false, build3dTiltMatrix(fx.tiltXDeg ?? 0, fx.tiltYDeg ?? 0));
      gl.uniform1f(uExposure, fx.exposure);
      gl.uniform1f(uContrast, fx.contrast);
      gl.uniform1f(uSaturation, fx.saturation);
      gl.uniform1f(uVignette, fx.vignette);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(vbo);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
  };
}
