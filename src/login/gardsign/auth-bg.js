// A copy of Tekentool's assets/scripts/auth-bg.js (app.gardsign.com), the moving backdrop behind its
// sign-in card; only the import paths differ. Keep the two the same.
/**
 * Animated depth backdrop for the auth screens.
 *
 * Plays one of the packed clips built by scripts/build-auth-bg.py and displaces
 * it in a fragment shader by its own depth channel, so the near leaves slide
 * further than the far ones as the pointer moves. Colour and depth travel in a
 * SINGLE video frame (colour on top, half-size depth bottom-left) — two videos
 * would drift out of sync, and a still depth map cannot follow moving leaves.
 *
 * Mounts into `.au-bg`, the empty ground layer components/auth.less already
 * reserves. Nothing above it moves when this loads or when it does not.
 *
 * It is deliberately easy to get NOTHING from this file. A login screen is the
 * page a visitor cannot skip, so the backdrop is treated as an enhancement that
 * has to earn its cost: see `shouldAnimate()`. When it declines, the CSS ground
 * colour (or the poster, for reduced motion) is already on screen and correct.
 *
 * No library. three.js for one textured quad would be ~150 KB to save ~60 lines.
 */

import landHdMp4 from '../assets/video/auth-bg-land-hd.mp4';
import landHdWebm from '../assets/video/auth-bg-land-hd.webm';
import landFhdMp4 from '../assets/video/auth-bg-land-fhd.mp4';
import landFhdWebm from '../assets/video/auth-bg-land-fhd.webm';
import portHdMp4 from '../assets/video/auth-bg-port-hd.mp4';
import portHdWebm from '../assets/video/auth-bg-port-hd.webm';
import portFhdMp4 from '../assets/video/auth-bg-port-fhd.mp4';
import portFhdWebm from '../assets/video/auth-bg-port-fhd.webm';
import { everyFrame, whenIdle } from './time';

// Tier by viewport. The fhd clips cost roughly 1.7x the hd ones (606 vs 350 KB
// as VP9) and only repay it on a display wide enough to show the difference.
const CLIPS = {
  land: { hd: [landHdWebm, landHdMp4], fhd: [landFhdWebm, landFhdMp4] },
  port: { hd: [portHdWebm, portHdMp4], fhd: [portFhdWebm, portFhdMp4] },
};
const FHD_FROM = 1400; // CSS px on the long edge

// Packed layout, shared with build-auth-bg.py. Colour occupies the top 2/3 of
// the frame; depth is the bottom third, left half.
const COLOUR_H = 2 / 3;
const DEPTH_H = 1 / 3;
const DEPTH_W = 0.5;

// How far, in UV, the nearest plane slides against the furthest. At a 1280-wide
// clip this is about 8px for the nearest leaves and under 2px for the canopy —
// restrained on three counts: it sits behind a form, where anything stronger
// reads as the page wobbling; single-step parallax smears in proportion to how
// far it displaces (the other half of that is DEPTH_BLUR in
// scripts/build-auth-bg.py); and large backdrop motion is a nausea trigger.
const AMP = 0.006;

// Pointer easing per frame, and the speed of the drift that carries the effect
// when there is no pointer at all — every touch device, and any visitor who
// simply has not moved the mouse yet.
const EASE = 0.045;
const DRIFT = 0.00021;

// How strongly the drawing shows at its peak. Low on purpose: at any instant
// the great majority of the frame is photograph, and the lines are something
// you notice second.
const SKETCH = 0.85;

// The intro, in ms from the first frame the canvas draws. The page shows the
// poster until then, so the clip has to arrive as that same photograph: it
// crossfades in undisplaced and with no line work (the poster is frame 0 of the
// clip, cover-cropped the same way), and only once it is fully over the poster
// do the drawing and the parallax grow in, slowly enough to read as the image
// coming to life rather than as a second picture replacing the first. Time
// based, so a 120 Hz display does not run it at twice the speed.
const FADE_MS = 1200;
const INTRO_MS = 3500;

// How much of the viewport around the login panel stays free of line work,
// as a fraction of the viewport height.
const CALM_RADIUS = 0.62;

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform vec2 uCover;   // object-fit: cover, as a UV scale
uniform vec2 uShift;   // parallax direction, -1..1
uniform float uFade;   // 0..1 crossfade over the poster, so the first frame does not pop
uniform vec2 uTexel;   // one source pixel, in UV
uniform float uTime;   // seconds since the backdrop started
uniform vec3 uCalm;    // x, y, radius of the quiet zone, in screen UV
uniform float uAspect; // canvas w/h, so the quiet zone is a circle not an oval
uniform vec2 uView;    // canvas size in device pixels
uniform float uSketch; // global strength, 0 disables the effect entirely
varying vec2 vUv;

vec3 colourAt(vec2 p) {
  return texture2D(uTex, vec2(p.x, p.y * ${COLOUR_H})).rgb;
}

float depthAt(vec2 p) {
  return texture2D(uTex, vec2(p.x * ${DEPTH_W}, ${COLOUR_H} + p.y * ${DEPTH_H})).r;
}

float lumaAt(vec2 p) {
  return dot(colourAt(p), vec3(0.2126, 0.7152, 0.0722));
}

// ── Mask ────────────────────────────────────────────────────────────────────
// One thick diagonal band down the left of the composition. Deliberately
// simple: it is a shape you can point at and change, and it keeps the drawing
// where the photograph has room for it and well clear of the panel.
//
// Everything is in SCREEN pixels, so the band is the same weight on every
// viewport rather than stretching with the aspect ratio.
float band(vec2 px, vec2 view) {
  // Where the band crosses the frame, as a fraction of its width, and how it
  // leans. dir is the direction ALONG the band.
  vec2 dir = normalize(vec2(0.42, 1.0));
  vec2 origin = vec2(view.x * 0.24, view.y * 0.5);

  // Perpendicular distance from the band's centre line.
  float across = abs(dot(px - origin, vec2(dir.y, -dir.x)));

  float halfWidth = view.x * 0.135;

  // A crisp edge, not a fade: the feather is one pixel, which is antialiasing
  // rather than blur. A soft boundary read as a smudge over the photograph;
  // a hard one reads as a deliberate mark.
  float feather = 1.5;
  return 1.0 - smoothstep(halfWidth - feather, halfWidth, across);
}

// ── Pen and ink ─────────────────────────────────────────────────────────────

// Full 3x3 Sobel on luminance. The diagonal weights are why the taps are
// written out: without them it favours horizontal and vertical structure,
// which on a canopy of round leaves is exactly wrong.
float sobel(vec2 p) {
  vec2 e = uTexel;
  float tl = lumaAt(p + vec2(-e.x,  e.y));
  float t  = lumaAt(p + vec2( 0.0,  e.y));
  float tr = lumaAt(p + vec2( e.x,  e.y));
  float l  = lumaAt(p + vec2(-e.x,  0.0));
  float r  = lumaAt(p + vec2( e.x,  0.0));
  float bl = lumaAt(p + vec2(-e.x, -e.y));
  float b  = lumaAt(p + vec2( 0.0, -e.y));
  float br = lumaAt(p + vec2( e.x, -e.y));

  float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
  float gy =  tl + 2.0 * t + tr - bl - 2.0 * b - br;
  return length(vec2(gx, gy));
}

// The depth channel adds the contours luminance cannot see: where one leaf
// overlaps another at the same brightness there is no luminance edge, but
// there is a depth cliff.
float depthEdge(vec2 p) {
  vec2 e = uTexel;
  float dx = depthAt(p + vec2(e.x, 0.0)) - depthAt(p - vec2(e.x, 0.0));
  float dy = depthAt(p + vec2(0.0, e.y)) - depthAt(p - vec2(0.0, e.y));
  return length(vec2(dx, dy));
}

// One set of hatch strokes, measured in SCREEN pixels rather than UV: a pen
// stroke is a property of the paper, and the nib does not get wider because
// the leaf behind it is closer.
float hatch(vec2 px, float angle, float spacing, float width) {
  vec2 dir = vec2(cos(angle), sin(angle));
  float v = dot(px, dir) / spacing;
  float dist = abs(fract(v) - 0.5) * spacing;
  return 1.0 - smoothstep(width * 0.5, width * 0.5 + 1.1, dist);
}

void main() {
  // Cover-fit, and flip Y: the texture arrives with row 0 at the TOP of the
  // packed frame, which is where the colour band starts.
  vec2 uv = (vec2(vUv.x, 1.0 - vUv.y) - 0.5) * uCover + 0.5;
  uv = clamp(uv, 0.0, 1.0);

  // Depth for this point, from the bottom-left band.
  float d = texture2D(uTex, vec2(uv.x * ${DEPTH_W}, ${COLOUR_H} + uv.y * ${DEPTH_H})).r;

  // Push near (d -> 1) and far (d -> 0) in opposite directions around the
  // mid-plane, then clamp BEFORE mapping into the colour band so a displaced
  // sample can never reach across into the depth band.
  vec2 p = clamp(uv + (d - 0.5) * uShift, 0.0, 1.0);
  vec3 col = colourAt(p);

  // ── Splash-masked ink drawing ─────────────────────────────────────────────
  // Inside each splatter the photograph is replaced by a drawing of itself:
  // posterised to a few tones in black and white, hatched in the shadows, and
  // outlined. Outside them nothing changes at all.
  if (uSketch > 0.0) {
    // Screen space for the mask and the strokes, image space for the subject.
    // The splashes belong to the composition, the pen belongs to the paper,
    // and only what is being drawn belongs to the leaves.
    vec2 screen = vec2(vUv.x, 1.0 - vUv.y);
    vec2 view = uView;

    float mask = band(gl_FragCoord.xy, view);

    // Still kept off the panel, in case a narrow viewport brings the two
    // together — the card stays the priority at every width.
    vec2 toCard = (screen - uCalm.xy) * vec2(uAspect, 1.0);
    mask *= smoothstep(uCalm.z * 0.45, uCalm.z, length(toCard));
    mask *= uSketch;

    if (mask > 0.004) {
      // Stretch BEFORE posterising. The clip is a dark forest — mean relative
      // luminance 0.096 — so quantising it raw drops nearly every pixel into
      // the bottom bucket and the splash comes out a solid black blotch. This
      // maps the range the photograph actually occupies onto the full 0..1 the
      // four tones divide up, which is what a person does when they draw from
      // a dark reference.
      float lum = smoothstep(0.02, 0.38, lumaAt(p));
      float tone = clamp(floor(lum * 4.0) / 3.0, 0.0, 1.0);

      // Paper is warm off-white, ink is near-black. Mapping the tones between
      // them gives the flat B/W drawing.
      vec3 paper = vec3(0.91, 0.90, 0.86);
      vec3 pen   = vec3(0.09, 0.11, 0.10);
      vec3 draw  = mix(pen, paper, tone);

      // Hatching, in the SHADOWS only: one pass in the mid-darks, a crossing
      // pass in the darkest tone. That is what cross-hatching is — the second
      // layer is not laid everywhere, or the drawing turns to mud.
      float shadow = 1.0 - tone;
      float h = hatch(gl_FragCoord.xy,  0.72, 6.5, 1.0) * step(0.30, shadow);
      h = max(h, hatch(gl_FragCoord.xy, -0.62, 6.5, 1.0) * step(0.63, shadow));
      draw = mix(draw, pen, h * 0.8);

      // Outlines last, over the hatching.
      float edge = clamp(smoothstep(0.50, 1.10, sobel(p))
                       + smoothstep(0.014, 0.045, depthEdge(p)) * 0.9, 0.0, 1.0);
      draw = mix(draw, pen, edge);

      col = mix(col, draw, mask);
    }
  }

  // Premultiplied, which is what the compositor assumes of a WebGL canvas.
  // Straight alpha through the old SRC_ALPHA blend wrote col*a with alpha a*a,
  // and that composites as col*a + bg*(1-a*a): weights summing past 1, so the
  // backdrop brightened halfway through the fade.
  gl_FragColor = vec4(col * uFade, uFade);
}`;

/**
 * Whether this visitor should get the clip at all.
 *
 * `prefers-reduced-motion` is the one that is not a heuristic — it is a direct
 * request, and it is answered in CSS with the poster, so this file never runs.
 * The rest are cost signals: metered or slow connections, and devices whose
 * core count or memory says a continuous video decode plus a GPU draw will be
 * felt somewhere else.
 */
function shouldAnimate() {
  const m = window.matchMedia;
  if (m && m('(prefers-reduced-motion: reduce)').matches) return false;

  const c = navigator.connection;
  if (c) {
    if (c.saveData) return false;
    if (/(^|-)(2g|slow-2g)$/.test(c.effectiveType || '')) return false;
  }
  if (navigator.deviceMemory && navigator.deviceMemory < 4) return false;
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) return false;

  // A touch device with no pointer gets only the drift, which is the weakest
  // form of the effect — still worth it, but not worth a decode on a small
  // phone, which the checks above have usually caught already.
  return true;
}

// 0..1, eased at both ends.
function smooth(x) {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
}

function makeShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
  // Say so. Every failure here disables the backdrop, and a backdrop that is
  // supposed to be skippable looks exactly the same when it is broken — one
  // reserved word cost an hour before this line existed.
  if (window.console) console.warn(`auth-bg: shader failed\n${gl.getShaderInfoLog(s)}`);
  return null;
}

export default function initAuthBg() {
  const host = document.querySelector('.au-bg');
  if (!host || host.dataset.live === '1' || !shouldAnimate()) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'au-bg__canvas';
  // Decoration. Without this the canvas is an unlabelled graphic in the tree.
  canvas.setAttribute('aria-hidden', 'true');

  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    // The compositor copies the frame out; letting the driver skip the extra
    // preserved buffer is free here because every frame is fully redrawn.
    preserveDrawingBuffer: false,
  });
  if (!gl) return;

  const prog = gl.createProgram();
  const vs = makeShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = makeShader(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uCover = gl.getUniformLocation(prog, 'uCover');
  const uShift = gl.getUniformLocation(prog, 'uShift');
  const uFade = gl.getUniformLocation(prog, 'uFade');
  const uTexel = gl.getUniformLocation(prog, 'uTexel');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uCalm = gl.getUniformLocation(prog, 'uCalm');
  const uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uView = gl.getUniformLocation(prog, 'uView');
  const uSketch = gl.getUniformLocation(prog, 'uSketch');

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  // CLAMP + LINEAR, no mips: the frame is not a power of two, and mips would be
  // rebuilt every single frame for a surface that is never minified much.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.setAttribute('aria-hidden', 'true');
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';

  // The same test the poster's CSS uses, so a square viewport (which CSS calls
  // portrait) does not get the portrait poster under the landscape clip.
  const portraitQuery = window.matchMedia('(orientation: portrait)');
  const landscape = () => !portraitQuery.matches;
  let isLandscape = landscape();

  function source() {
    const long = Math.max(window.innerWidth, window.innerHeight);
    const tier = long >= FHD_FROM ? 'fhd' : 'hd';
    const pair = CLIPS[isLandscape ? 'land' : 'port'][tier];
    return video.canPlayType('video/webm; codecs="vp9"') ? pair[0] : pair[1];
  }

  // State: where the parallax is now, where it is heading, and how far the
  // fade-in has got.
  let curX = 0;
  let curY = 0;
  let tgtX = 0;
  let tgtY = 0;
  let t0 = 0; // when the first frame was drawn
  let texW = 0; // the clip that is in the texture now, which during
  let texH = 0; // a source swap is not yet the one the video loads
  let hasPointer = false;
  let fresh = false; // a new video frame is waiting to be uploaded
  let running = false;
  let stopLoop = () => {};
  let current = '';

  function onPointer(e) {
    hasPointer = true;
    tgtX = (e.clientX / window.innerWidth) * 2 - 1;
    tgtY = (e.clientY / window.innerHeight) * 2 - 1;
  }

  // Where the line work has to keep quiet. Read from the panel's real box, so
  // it follows the layout across every breakpoint instead of assuming the card
  // is on the right — on mobile it is centred and nearly full width.
  const card = document.querySelector('.au-card--solo');

  function calm() {
    gl.uniform1f(uAspect, window.innerWidth / window.innerHeight);
    gl.uniform2f(uView, canvas.width, canvas.height);
    if (!card) {
      gl.uniform3f(uCalm, 0.5, 0.5, CALM_RADIUS);
      return;
    }
    const r = card.getBoundingClientRect();
    gl.uniform3f(
      uCalm,
      (r.left + r.width / 2) / window.innerWidth,
      (r.top + r.height / 2) / window.innerHeight,
      Math.max(CALM_RADIUS, (r.height / window.innerHeight) * 0.75)
    );
  }

  function resize() {
    // Cap the backing store. A full-bleed backdrop at DPR 3 on a phone is a
    // lot of fragments for an out-of-focus image, and the parallax hides the
    // difference entirely.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  }

  // From the texture's clip, not the video element's: after a source swap the
  // element reports the new clip (or nothing) while the texture still holds a
  // frame of the old one, and cropping that by the new clip's shape stretched it.
  function cover() {
    const vw = texW;
    const vh = texH * COLOUR_H;
    if (!vw || !vh) return;
    // One source pixel in UV, for the Sobel. Derived from the clip rather than
    // hard-coded so every tier draws the same weight of line.
    gl.uniform2f(uTexel, 1 / vw, 1 / texH);
    const target = canvas.width / canvas.height;
    const src = vw / vh;
    // Shrink the axis that has spare material, which crops it — the same
    // geometry `object-fit: cover` produces.
    if (src > target) gl.uniform2f(uCover, target / src, 1);
    else gl.uniform2f(uCover, 1, src / target);
  }

  function frame(t) {
    // Drift is what carries the effect with no pointer, and it keeps a slow
    // life in the image even when there is one.
    if (!hasPointer) {
      tgtX = Math.sin(t * DRIFT) * 0.85;
      tgtY = Math.cos(t * DRIFT * 0.73) * 0.5;
    }
    curX += (tgtX - curX) * EASE;
    curY += (tgtY - curY) * EASE;

    // HAVE_CURRENT_DATA or better: mid-swap the element has no frame at all,
    // and uploading it then gives an empty texture, which draws black. Waiting
    // keeps the last good frame on screen until the new clip has one.
    if (fresh && video.readyState >= 2) {
      // The upload is the expensive call in this loop, so it happens only when
      // the decoder has actually produced something new — 24 times a second,
      // not 60. The draw still runs every frame so the parallax stays smooth.
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      fresh = false;
      if (video.videoWidth !== texW || video.videoHeight !== texH) {
        texW = video.videoWidth;
        texH = video.videoHeight;
        cover();
      }
    }
    // Nothing to show yet: draw nothing, so the poster stays as it is.
    if (!texW) return;

    // Seconds, from the page clock rather than an accumulator, so the drift
    // runs at the same rate on a 60Hz and a 120Hz display.
    gl.uniform1f(uTime, t / 1000);

    if (!t0) t0 = t;
    const fade = smooth((t - t0) / FADE_MS);
    const intro = smooth((t - t0 - FADE_MS) / INTRO_MS);
    gl.uniform1f(uFade, fade);
    gl.uniform1f(uSketch, SKETCH * intro);
    gl.uniform2f(uShift, curX * AMP * intro, curY * AMP * intro);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // requestVideoFrameCallback fires exactly once per decoded frame where it
  // exists; elsewhere every rAF is treated as possibly-new, which is the old
  // behaviour and still correct, just less thrifty.
  const rvfc = video.requestVideoFrameCallback && video.requestVideoFrameCallback.bind(video);
  function markFresh() {
    fresh = true;
    if (rvfc) rvfc(markFresh);
  }

  function start() {
    if (running) return;
    running = true;
    resize();
    cover();
    calm();
    if (rvfc) rvfc(markFresh);
    else fresh = true;
    stopLoop = everyFrame(frame);
  }

  function stop() {
    running = false;
    stopLoop();
  }

  // A backdrop nobody is looking at should cost nothing.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      video.pause();
      stop();
    } else {
      video.play().catch(() => {});
      start();
    }
  });

  window.addEventListener(
    'resize',
    () => {
      resize();
      cover();
      calm();
      // Crossing the orientation OR the tier line swaps to the right clip. Both
      // are read inside source(), so comparing its result covers the pair.
      isLandscape = landscape();
      const want = source();
      if (want !== current) {
        // Every clip is cut from the same source on the same timeline, so pick
        // the new one up where the old one was: from frame 0 the leaves jumped.
        const at = video.currentTime;
        current = want;
        video.src = want;
        video.addEventListener(
          'loadedmetadata',
          () => {
            if (video.duration) video.currentTime = at % video.duration;
          },
          { once: true }
        );
        video.play().catch(() => {});
      }
    },
    { passive: true }
  );

  window.addEventListener('pointermove', onPointer, { passive: true });

  video.addEventListener(
    'loadeddata',
    () => {
      host.appendChild(canvas);
      host.dataset.live = '1';
      // Tells the page the backdrop is live, so the card can lighten its own
      // fallback surface. It is only ever an enhancement: the card is readable
      // with or without this attribute.
      host.dataset.live = '1';
      if (!fresh) fresh = true;
      start();
    },
    { once: true }
  );

  // If the clip cannot play, leave the ground colour alone rather than showing
  // a half-built canvas.
  video.addEventListener('error', stop, { once: true });

  // The panel moves when a validation banner appears or the viewport reflows,
  // and the quiet zone has to follow it.
  if (window.ResizeObserver && card) {
    new ResizeObserver(calm).observe(card);
  }

  current = source();
  video.src = current;
  const play = video.play();
  if (play && play.catch) {
    // Autoplay refusal is not an error worth reporting: muted + playsinline is
    // allowed everywhere that matters, and where it is not, the ground colour
    // is the answer.
    play.catch(() => {});
  }
}

// Boot AFTER the page is loaded and the main thread is idle. Nothing here is on
// the critical path: the card, the form and the fonts all paint against the
// ground colour, and the backdrop arrives into a layer that is already the
// right size and colour. Deferring it is what keeps the clip out of LCP and
// out of the interactivity window that Lighthouse measures.
(function boot() {
  const go = () => whenIdle(initAuthBg);
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
})();
