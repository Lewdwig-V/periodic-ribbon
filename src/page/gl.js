import {$} from './dom.js';
import {T, E, X} from '../model/elements.js';
import {emph} from '../model/colour.js';
import {S} from '../model/state.js';
import {G, frame, at} from '../model/layout.js';
import {kin} from '../model/visibility.js';
import {partner, paint} from './view.js';

export const cv = $('c'),
  gl = cv.getContext('webgl', {antialias: true});
if (!gl) {
  cv.replaceWith('This view needs WebGL, which this browser has turned off. The flat table still works.');
  for (const i of ['who', 'mini', 'zoom']) $(i).hidden = true;
}
export const col = {
  s: [0.851, 0.227, 0.149],
  p: [0.114, 0.373, 0.82],
  d: [0.961, 0.722, 0.11],
  f: [0.659, 0.165, 0.47],
};
export let prog,
  buf,
  nv = 0,
  nc = 0,
  U = {},
  tex;
const FL = 13; // x y z nx ny tx ty u v id col
// The grid behind the ribbon: lines on the inside of a box, as strips. Each point has its place, then the normal of the plane through the line and
// the eye, then which edge of the strip it is on
const GRID = [0, 1, 2].flatMap(a =>
  [-1, 1].flatMap(s =>
    [1, 2].flatMap(b =>
      Array.from({length: 13}, (_, i) => {
        const p = [0, 0, 0],
          n = [0, 0, 0],
          c = (a + 3 - b) % 3;
        p[a] = n[(a + b) % 3] = s;
        p[(a + b) % 3] = i / 6 - 1;
        n[a] = 1 - i / 6;
        const at = (end, side) => [...p.map((v, k) => (k == c ? end : v)), ...n, side, 0, side, -2, 0, 0, 0];
        return [at(-1, -1), at(1, -1), at(1, 1), at(-1, -1), at(1, 1), at(-1, 1)].flat();
      }).flat(),
    ),
  ),
);
export const GRIDV = GRID.length / FL;
// Everything kept on the graphics card
const setup = () => {
  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
    gl.attachShader(prog, o);
  };
  prog = gl.createProgram();
  sh(
    gl.VERTEX_SHADER,
    `attribute vec3 P;attribute vec4 N;attribute vec4 A;attribute float Q,Wt;varying float slot,wide;uniform vec3 r,u,d,o;uniform vec2 k;uniform float cw,ip,px;varying vec4 a;varying vec2 g;varying float mist;
 void main(){a=A;
 // The grid's box is too big to reach, so only its direction counts. Where the ribbon has no perspective, the box still has some
 if(A.z<-1.5){float s=.35*k.y+.5*ip,w=-dot(P,d);vec2 n=normalize(vec2(dot(N.xyz,r),dot(N.xyz,u))+1e-6);gl_Position=vec4((vec2(dot(P,r),dot(P,u))+n*N.w*w*px*s/k.y)*k/s,.9999*w,w);return;}
 vec3 q=P-o;float cap=step(1.5,A.y);q.xy+=N.xy*(A.y*2.-5.)*cap*cw;float w=1.-dot(q,d)*ip;gl_Position=vec4(dot(q,r)*k.x,dot(q,u)*k.y,cap>.5&&Q>7.&&Q<25.&&cw>.069&&ip==0.?-.9:-dot(q,d)/200.,w);vec3 e=normalize(d-q*ip);mist=ip*4.*(1.-exp(-.05*max(0.,w/max(ip,.001)-3.)));slot=Q;wide=Wt;g=vec2(cap>.5?1.:dot(N.xy,e.xy),dot(N.zw,vec2(-e.y,e.x)));}`,
  );
  sh(
    gl.FRAGMENT_SHADER,
    `precision highp float;varying vec4 a;varying vec2 g;varying float mist;uniform float h,ip;uniform vec3 bg,C[4];uniform sampler2D t;varying float slot,wide;uniform float pm;uniform vec3 M[3],net;
 void main(){if(a.z<-1.5){gl_FragColor=vec4(mix(net,bg,abs(a.y)),1.);return;}
 float id=floor(a.z+.5),l=floor(a.w+.5);vec3 c;float out_=step(0.,g.x);
 if(id<0.){if(a.y>1.5){if(fract(a.x*wide/.15)>.5-ip*2.)discard;gl_FragColor=vec4(mix(vec3(.55),bg,mist),1.);return;}vec2 e=vec2(mod(a.x*wide,.15)-.075,abs(a.y-.5)*h-h*.5+.045);if(length(e)>.026)discard;gl_FragColor=vec4(vec3(.55),1.);return;}
 c=l<.5?C[0]:l<1.5?C[1]:l<2.5?C[2]:C[3];
 float flag=floor((slot+2.)/10.),v=slot-10.*flag;
 vec3 ink=(l>1.5&&l<2.5)?vec3(.09,.08,.12):vec3(1.);
 c*=mix(.66,.84+.16*abs(g.x),out_);if(out_<.5&&l>1.5&&l<2.5)ink=vec3(0.);
 if(pm>.5){float w=clamp(v,0.,1.);c=w<.5?mix(M[0],M[1],w*2.):mix(M[1],M[2],w*2.-1.);ink=dot(c,vec3(.3,.59,.11))>.5?vec3(.09,.08,.12):vec3(1.);c*=mix(.9,1.,out_);}
 float x=(a.x-.5)*wide*sign(g.y),y=(a.y-.5)*h,q=min(h,a.w-l>.1?.62:.95);vec2 e=vec2(x,y)/q+.5;
 vec2 cell=vec2(mod(id,11.),floor(id/11.));
 float m=texture2D(t,(cell+vec2(clamp(e.x,0.,1.),1.-clamp(e.y,0.,1.)))/11.).a*step(a.y,1.5);
 bool lift=pm<.5&&v>-.5;if(!lift)c=mix(c,ink,m);
 float side=(.5-abs(a.x-.5))*wide,edge=min(side,1.);c=mix(c*.6,c,smoothstep(.0,.03,edge));
 if(v<-.5){float k=step(.5,fract((a.x*wide+a.y*h)*7.));c=mix(mix(vec3(.5),bg,.55+.25*k),vec3(1.-step(.5,dot(bg,vec3(.333)))),m*.75);}else if(pm<.5)c=mix(mix(c,bg,.86),c,v);
 // Lettering never fades with its tile. It is dark or light, whichever shows up
 if(lift){vec3 f=(l<.5?C[0]:l<1.5?C[1]:l<2.5?C[2]:C[3])*mix(.66,1.,out_);c=mix(c,dot(mix(mix(f,bg,.86),f,v),vec3(.3,.59,.11))>.45?vec3(0.):vec3(1.),m);}
 if(flag>.5&&(flag<2.5||a.y<1.5)&&min(side,(.5-abs(a.y-.5))*h)<(flag<2.5?.055:.032)&&(flag<1.5||flag>2.5||fract((a.x*wide+a.y*h)*5.)<.55))c=vec3(1.-step(.5,dot(bg,vec3(.333))));
 gl_FragColor=vec4(mix(c,bg,mist),1.);}`,
  );
  gl.linkProgram(prog);
  gl.useProgram(prog);
  buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  [
    ['P', 3, 0],
    ['N', 4, 3],
    ['A', 4, 7],
    ['Q', 1, 11],
    ['Wt', 1, 12],
  ].forEach(([n, s, o]) => {
    const i = gl.getAttribLocation(prog, n);
    if (i < 0) return;
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, s, gl.FLOAT, false, FL * 4, o * 4);
  });
  U = new Proxy({}, {get: (o, n) => (o[n] ??= gl.getUniformLocation(prog, n))});
  gl.enable(gl.DEPTH_TEST);
  tex = gl.createTexture();
};
if (gl) {
  setup();
  // The browser can take the graphics away at any time, for example from a phone tab in the background. It gives them back only if asked
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
  cv.addEventListener('webglcontextrestored', () => {
    setup();
    atlas();
    mesh();
    paint();
  });
}
export function atlas() {
  if (!gl) return;
  const c = document.createElement('canvas'),
    W = 2048,
    q = W / 11;
  c.width = c.height = W;
  const x = c.getContext('2d');
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  T.forEach((t, i) => {
    const X0 = ((i % 11) + 0.5) * q,
      Y = Math.floor(i / 11) * q;
    x.font = `750 ${q * 0.52}px Archivo,system-ui,sans-serif`;
    x.fillText(E[i][0], X0, Y + q * 0.86);
    x.font = `600 ${q * 0.27}px Archivo,system-ui,sans-serif`;
    x.fillText(t.Z + (X[t.Z] ? ' •' : ''), X0, Y + q * 0.34);
  });
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
}
// The ribbon has no thickness, so from straight above it would vanish. Caps are its top edge, a thin flat strip drawn only near that angle
export function mesh() {
  if (!gl) return;
  const v = [...GRID],
    caps = [],
    cz = partner(),
    near8 = kin();
  const cap = (a, b, n1, n2, u1, u2, id, l, sl, wd) => {
    const p = (q, s, n, u) => caps.push(q[0], q[1], q[2] + S.h / 2, ...n, 0, 0, u, s, id, l, sl, wd);
    p(a, 2, n1, u1);
    p(b, 2, n2, u2);
    p(b, 3, n2, u2);
    p(a, 2, n1, u1);
    p(b, 3, n2, u2);
    p(a, 3, n1, u1);
  };
  const quad = (a, b, n1, n2, t1, t2, u1, u2, id, l, sl, wd = 1) => {
    const h = S.h / 2,
      p = (q, s, n, t, u) => v.push(q[0], q[1], q[2] + s * h, ...n, ...t, u, s > 0 ? 1 : 0, id, l, sl, wd);
    p(a, -1, n1, t1, u1);
    p(b, -1, n2, t2, u2);
    p(b, 1, n2, t2, u2);
    p(a, -1, n1, t1, u1);
    p(b, 1, n2, t2, u2);
    p(a, 1, n1, t1, u1);
  };
  G.forEach((g, k) =>
    g.tiles.forEach((Z, i) => {
      const t = Z && T[Z - 1],
        w = Z ? (Z == S.sel ? emph(t) + 10 : emph(t) + (Z == cz ? 20 : near8.has(Z) ? 30 : 0)) : 1,
        ang = g.line ? 0 : Math.abs(g.shape[4]) / g.n,
        // A tile that rounds a corner needs finer steps
        round = g.cv && ((!i && g.path.rows[0][1] > 0.001) || (i == g.n - 1 && g.path.rows.at(-1)[1] > 0.001)),
        m = Math.max(round ? 40 : 1, Math.ceil(ang / (g.cv ? 0.11 : 0.18))),
        c = Z ? t.b.l + (ang > 1.6 && g.shape[2] < 0.5 ? 0.25 : 0) : 0,
        wd =
          (g.line ? Math.hypot(g.shape[2] - g.shape[0], g.shape[3] - g.shape[1]) : Math.abs(g.shape[4]) * g.shape[2]) /
          g.n;
      for (let j = 0; j < m; j++) {
        const a = (i + j / m) / g.n,
          b = (i + (j + 1) / m) / g.n,
          [n1, t1] = frame(g, a),
          [n2, t2] = frame(g, b);
        quad(at(g, a), at(g, b), n1, n2, t1, t2, j / m, (j + 1) / m, Z - 1, c, w, wd);
        cap(at(g, a), at(g, b), n1, n2, j / m, (j + 1) / m, Z - 1, c, w, wd);
      }
    }),
  );
  G.forEach((g, k) => {
    if (!k) return;
    const a = at(G[k - 1], 1),
      b = at(g, 0),
      l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (l > 1e-3) {
      const n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
      quad(a, b, [0, 1], [0, 1], [1, 0], [1, 0], 0, l, -1, 0, 1);
      cap(a, b, n, n, 0, l, -1, 0, 1, 1);
    }
  });
  nv = v.length / FL;
  nc = caps.length / FL;
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v.concat(caps)), gl.DYNAMIC_DRAW);
}
