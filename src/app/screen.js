/*
 * Screen: puts painted tiles on the page with WebGL, or a plain 2D canvas where WebGL is missing.
 *
 * Tiles are kept in a small set of textures that are reused, so graphics memory cannot grow. If the browser takes the
 * graphics chip away, the canvas is hidden (you see paper, never black) and everything is repainted when it returns.
 */
// ---- The screen: a small, fixed set of textures that are reused, so memory cannot grow ----
const Screen = (() => {
  let gl = null,
    prog,
    uR,
    uA,
    ctx = null,
    down = false;
  const spare = [];
  const init = () => {
    const sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    prog = gl.createProgram();
    gl.attachShader(
      prog,
      sh(
        gl.VERTEX_SHADER,
        'attribute vec2 p;uniform vec4 r;varying vec2 v;void main(){v=p;gl_Position=vec4(mix(r.xy,r.zw,p),0.,1.);}',
      ),
    );
    gl.attachShader(
      prog,
      sh(
        gl.FRAGMENT_SHADER,
        'precision mediump float;varying vec2 v;uniform sampler2D t;uniform float a;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,a);}',
      ),
    );
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    uR = gl.getUniformLocation(prog, 'r');
    uA = gl.getUniformLocation(prog, 'a');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    spare.length = 0;
  };
  try {
    gl = view.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
    if (gl) init();
  } catch {
    gl = null;
  }
  if (!gl) ctx = view.getContext('2d', { alpha: false });
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  return {
    get down() {
      return down;
    },
    get kind() {
      return gl ? 'webgl' : '2d';
    },
    /** fn(false) when graphics are lost, fn(true) when they are back. */
    onLost(fn) {
      const no = e => {
          e.preventDefault();
          down = true;
          view.style.visibility = 'hidden';
          fn(false);
        },
        yes = () => {
          if (gl) init();
          down = false;
          view.style.visibility = '';
          fn(true);
        };
      for (const p of ['webgl', '']) {
        view.addEventListener(p + 'contextlost', no);
        view.addEventListener(p + 'contextrestored', yes);
      }
    },
    load(img) {
      // copy one painted tile into a texture, reusing an old one when possible
      if (!gl) {
        if (img instanceof ImageBitmap) return { img, px: img.width };
        const c = document.createElement('canvas');
        c.width = c.height = img.width;
        c.getContext('2d').drawImage(img, 0, 0);
        return { img: c, px: img.width };
      }
      const px = img.width,
        i = spare.findIndex(s => s.px === px),
        t = i >= 0 ? spare.splice(i, 1)[0] : { px, tex: gl.createTexture() };
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      if (i >= 0) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
      else {
        for (const [k, v] of [
          [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      }
      if (img.close) img.close();
      return t;
    },
    /** Give a texture back: keep up to 12 spares, delete the rest. */
    drop(t) {
      if (!gl) {
        t.img.close && t.img.close();
        return;
      }
      if (spare.length < 12 && pxOf.includes(t.px)) spare.push(t);
      else gl.deleteTexture(t.tex);
    },
    /** Delete all spare textures (tile size has changed). */
    trim() {
      if (gl) {
        for (const t of spare) gl.deleteTexture(t.tex);
        spare.length = 0;
      }
    },
    /** Start a frame filled with one colour. */
    begin(hex) {
      if (gl) {
        gl.viewport(0, 0, view.width, view.height);
        gl.clearColor(...rgb(hex), 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      } else {
        ctx.globalAlpha = 1;
        ctx.fillStyle = hex;
        ctx.fillRect(0, 0, view.width, view.height);
      }
    },
    /** Draw a tile into a rectangle of canvas pixels, with opacity a. */
    draw(t, x0, y0, x1, y1, a) {
      if (gl) {
        const W2 = 2 / view.width,
          H2 = 2 / view.height;
        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        gl.uniform4f(uR, x0 * W2 - 1, 1 - y0 * H2, x1 * W2 - 1, 1 - y1 * H2);
        gl.uniform1f(uA, a);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else {
        ctx.globalAlpha = a;
        ctx.drawImage(t.img, x0, y0, x1 - x0, y1 - y0);
        ctx.globalAlpha = 1;
      }
    },
    /** For tests: pretend the graphics chip failed. */
    lose() {
      const e = gl && gl.getExtension('WEBGL_lose_context');
      if (e) {
        e.loseContext();
        setTimeout(() => e.restoreContext(), 600);
      }
    },
  };
})();
