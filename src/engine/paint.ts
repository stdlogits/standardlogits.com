// Draws a frame's cells and strings on the canvas.

import type { RGB } from "./colour";
import { CELL, STRING, type Frame } from "./frame";
import { CELLS_F, CELLS_V, program, STRINGS_F, STRINGS_V, STRING_STEPS, type Program } from "./gl";

export class Paint {
  private cells: Program; private strings: Program;
  private cellBuf: WebGLBuffer; private stringBuf: WebGLBuffer; private cellVao: WebGLVertexArrayObject; private stringVao: WebGLVertexArrayObject;
  private room = 0; private stringRoom = 0; private under = new Float32Array(0); private over = new Float32Array(0); private b = 0;
  private w = 0; private h = 0; private dpr = 1; private top = 0;
  /** For the streams: the stage's own clock, and what they lie on. */
  time = 0; dark = 0; paper: RGB = [1, 1, 1];
  constructor(private gl: WebGL2RenderingContext) {
    this.cells = program(gl, CELLS_V, CELLS_F); this.strings = program(gl, STRINGS_V, STRINGS_F);
    const wire = (n: number) => {
      const vao = gl.createVertexArray()!, buf = gl.createBuffer()!;
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (let i = 0; i < n / 4; i += 1) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, n * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
      gl.bindVertexArray(null);
      return { vao, buf };
    };
    ({ vao: this.cellVao, buf: this.cellBuf } = wire(CELL)); ({ vao: this.stringVao, buf: this.stringBuf } = wire(STRING));
  }
  get ready() { return this.cells.ready() && this.strings.ready(); }
  private use(p: Program, here: number) { const gl = this.gl, u = p.u; gl.useProgram(p.p); gl.uniform2f(u("size"), this.w, this.h); gl.uniform1f(u("top"), this.top); gl.uniform1f(u("dpr"), this.dpr); gl.uniform1f(u("here"), here); }
  private batch(data: Float32Array, n: number, here: number) {
    if (!n) return;
    const gl = this.gl;
    gl.bindVertexArray(this.cellVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.cellBuf);
    if (this.room < n) { this.room = Math.ceil(n * 1.5); gl.bufferData(gl.ARRAY_BUFFER, this.room * CELL * 4, gl.STREAM_DRAW); }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * CELL);
    this.use(this.cells, here); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  /** What lies under the strings. The model's lights are drawn between this and the rest. How much of the picture is there (it steps back while the search is open) is `here`. */
  low(f: Frame, w: number, h: number, dpr: number, top: number, here = 1) {
    const gl = this.gl, d = f.cells;
    this.w = w; this.h = h; this.dpr = dpr; this.top = top;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (this.under.length < f.n * CELL) { this.under = new Float32Array(f.cells.length); this.over = new Float32Array(f.cells.length); }
    let a = 0, b = 0;
    for (let i = 0; i < f.n; i += 1) {
      const k = i * CELL;
      if (d[k + 11] < 0.003 || d[k] + d[k + 2] < 0 || d[k] - d[k + 2] > w || d[k + 1] + d[k + 3] < -top || d[k + 1] - d[k + 3] > h - top) continue;
      const low = d[k + 13] < 0.5, to = low ? this.under : this.over;
      let q = (low ? a++ : b++) * CELL;
      for (let j = 0; j < CELL; j += 1) to[q++] = d[k + j];
    }
    this.b = b;
    this.batch(this.under, a, here);
    gl.bindVertexArray(null);
  }
  high(f: Frame, here = 1) {
    const gl = this.gl;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (f.m) {
      gl.bindVertexArray(this.stringVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.stringBuf);
      if (this.stringRoom < f.m) { this.stringRoom = Math.ceil(f.m * 1.5); gl.bufferData(gl.ARRAY_BUFFER, this.stringRoom * STRING * 4, gl.STREAM_DRAW); }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.strings, 0, f.m * STRING);
      this.use(this.strings, here); { const u = this.strings.u; gl.uniform1f(u("time"), this.time); gl.uniform1f(u("dark"), this.dark); gl.uniform3f(u("paper"), ...this.paper); }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (STRING_STEPS + 1) * 2, f.m);
    }
    this.batch(this.over, this.b, here);
    gl.bindVertexArray(null);
  }
  free() { const gl = this.gl; gl.deleteProgram(this.cells.p); gl.deleteProgram(this.strings.p); gl.deleteBuffer(this.cellBuf); gl.deleteBuffer(this.stringBuf); gl.deleteVertexArray(this.cellVao); gl.deleteVertexArray(this.stringVao); }
}
