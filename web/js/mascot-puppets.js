// The drawings behind mascots.js: Macbeth and Lady Macbeth as cut-out puppets, with three outfits each.
//
//  - The pieces (head, body, arms, legs, plaits, cloak) are pictures in img/mascots/. Only the outfit on screen is loaded.
//  - This file joins the pieces, draws the faces and moves everything. There is no video and no outside tool.
//  - OUTFITS says where each piece goes. The first two letters of a picture's name say which outfit it belongs to:
//    ms soldier, mk king, mt tyrant, lt noblewoman, lq queen, ln sleepwalking.
const Puppets = (() => {
  const K = "#33190A";   // the ink colour of every outline
  let uid = 0;
  // Width and height of each piece, in the units of the drawing.
  const SIZE = {
    ms_head: [324, 332], ms_body: [273.5, 368.5], ms_aLu: [114, 121], ms_aLf: [114, 141], ms_aRu: [114, 121], ms_aRf: [114, 141], ms_legL: [124, 185.5], ms_legR: [124.5, 185.5],
    mk_head: [323.5, 352.5], mk_body: [354, 361], mk_legL: [126.5, 134], mk_legR: [126.5, 134], mk_aLu: [111.5, 121], mk_aLf: [111.5, 143.5], mk_aRu: [111.5, 121], mk_aRf: [111.5, 143.5],
    mt_head: [321.5, 372], mt_body: [345.5, 365], mt_cloak: [357, 345], mt_aLu: [114, 102], mt_aLf: [114, 148.5], mt_aRu: [113.5, 102], mt_aRf: [113.5, 148.5], mt_legL: [130.5, 186], mt_legR: [131, 186],
    lt_head: [270, 276], lt_body: [355, 615.5], lt_aLu: [107.5, 182], lt_aLf: [107.5, 215.5], lt_aRu: [107.5, 182], lt_aRf: [107.5, 216],
    lq_head: [271, 328], lq_cloak: [316.5, 314], lq_body: [354.5, 615.5], lq_pL: [64.5, 304.5], lq_pR: [64, 304.5], lq_aLu: [101, 119], lq_aLf: [101, 155.5], lq_aRu: [101, 119], lq_aRf: [101, 155.5],
    ln_back: [262, 376.5], ln_head: [262, 376.5], ln_body: [354.5, 615.5], ln_aLu: [121, 182], ln_aLf: [121, 215.5], ln_aRu: [121.5, 182], ln_aRf: [121.5, 216], ln_candle: [221, 312],
  };
const MAC={skin:'#FDC29C',brow:'#33241f',h:690,chin:330,hip:560,eye:{x:44,y:203,rx:21,ry:21},browY:166,mouth:268,mw:19,name:'Macbeth'},
 LADY={skin:'#FDCBA6',brow:'#4a1713',h:722,chin:281,hip:560,body:[-130,262,.74,.74],shoe:1,eye:{x:47,y:172,rx:22,ry:20},browY:141,mouth:243,mw:19,lash:1,name:'Lady Macbeth'};
const PL={x:86,y:252,py:18,s:1.02};
const OUTFITS={
 soldier:{...MAC,p:'ms_',head:[-160,8,1,1],body:[-116,300,.85,.85],arm:{s:.92,px:79,py:30,cut:104,ex:56,x:84,y:378,r:36,c:'#547a42'},leg:{x:47,y:552,cx:70,dy:-47}},
 king:{...MAC,p:'mk_',head:[-160,-12,1,1],body:[-159,262,.9,.9],arm:{s:.92,px:79,py:30,cut:104,ex:56,x:112,y:404,r:36,c:'#8d1c2b'},leg:{x:50,y:552,cx:65,dy:0,rect:1}},
 tyrant:{...MAC,p:'mt_',head:[-160,-31,1,1],body:[-145,300,.84,.84],cloak:[-187,318,1.05,1],arm:{s:.92,px:79,py:30,cut:96,ex:58,x:98,y:388,r:31,c:'#7d8086',under:1},leg:{x:48,y:552,cx:74,dy:-47}},
 noble:{...LADY,p:'lt_',head:[-135,13,1,1],arm:{s:.76,px:74,py:28,cut:165,ex:53,x:74,y:326,r:32,c:'#35628c'},plait:PL},
 queen:{...LADY,p:'lq_',head:[-135,0,1,1],cloak:[-206,276,1.3,1.26],arm:{s:.92,px:72,py:28,cut:102,ex:46,x:76,y:326,r:34,c:'#2f8065'},plait:PL},
 sleep:{...LADY,p:'ln_',head:[-130,13,1,1],back:1,arm:{s:.76,px:87,py:28,cut:165,ex:66,x:74,y:326,r:35,c:'#f0e5cb'},barefoot:1,candle:1}};

  const im = (k, n, x = 0, y = 0) => { const [w, h] = SIZE[k.p + n]; return `<image href="img/mascots/${k.p + n}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`; };
  const T = (a) => `translate(${a[0]} ${a[1]}) scale(${a[2]} ${a[3]})`;
function arm(k,s,id){const a=k.arm,W=SIZE[k.p+'aLu'][0],px=s=='L'?a.px:W-a.px,ex=s=='L'?a.ex:W-a.ex;
 return `<g data-p="arm${s}"><g transform="scale(${a.s}) translate(${-px} ${-a.py})"><circle cx="${ex}" cy="${a.cut}" r="${a.r}" fill="${a.c}" stroke="${K}" stroke-width="5"/><g data-p="fore${s}">${im(k,'a'+s+'f',0,a.cut-3)}${k.candle&&s=='R'?`<g data-p="candle"><circle data-p="glow" cy="-215" r="120" fill="url(#${id}g)"/><g transform="scale(1.02) translate(-92 -262)">${im(k,'candle')}</g></g>`:''}</g>${im(k,'a'+s+'u')}${a.under?'':`<circle cx="${ex}" cy="${a.cut}" r="${a.r-3}" fill="${a.c}"/>`}</g></g>`}
function face(k,id){const e=k.eye;let o='';
 for(const s of[-1,1]){const n=s<0?'L':'R';o+=`<g transform="translate(${s*e.x} ${e.y})"><g data-p="eye${n}"><clipPath id="${id}${n}"><ellipse rx="${e.rx}" ry="${e.ry}"/></clipPath><ellipse rx="${e.rx}" ry="${e.ry}" fill="#fff"/><g clip-path="url(#${id}${n})"><g data-p="pup${n}"><circle r="11.5" fill="#2b1712"/><circle cx="-4" cy="-4.5" r="3.6" fill="#fff"/></g><g data-p="lid${n}"><rect x="-50" y="-90" width="100" height="90" fill="${k.skin}"/><path d="M-50 0H50" stroke="${K}" stroke-width="6"/></g></g><ellipse rx="${e.rx}" ry="${e.ry}" fill="none" stroke="${K}" stroke-width="3.6"/>${k.lash?`<path d="M${s*(e.rx-3)} -9l${s*11} -8" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`:''}</g><path data-p="shut${n}" d="M${-e.rx} 6Q0 -18 ${e.rx} 6" fill="none" stroke="${K}" stroke-width="5.5" stroke-linecap="round"/></g>
 <g transform="translate(${s*e.x} ${k.browY})"><path data-p="brow${n}" d="M-25 4Q0 -9 25 2" fill="none" stroke="${k.brow}" stroke-width="${k.lash?8:11}" stroke-linecap="round"/></g>`}
 return o+`<g transform="translate(0 ${k.mouth})" data-p="mouth"></g>`}
  // Mouths.
const M={smile:(w)=>`<path d="M${-w} -2Q0 13 ${w} -2" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`,
 smirk:(w)=>`<path d="M${-w} 4Q${w*.3} 10 ${w} -7" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`,
 grin:(w)=>`<path d="M${-w*1.25} -8Q0 -3 ${w*1.25} -8Q${w*1.1} 21 0 22Q${-w*1.1} 21 ${-w*1.25} -8Z" fill="#6e1c1c" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M${-w*1.08} -5Q0 -1 ${w*1.08} -5L${w} 3Q0 6 ${-w} 3Z" fill="#fff"/><path d="M${-w*.6} 17Q0 5 ${w*.6} 17Q0 23 ${-w*.6} 17Z" fill="#e0696a"/>`,
 sad:(w)=>`<path d="M${-w} 8Q0 -9 ${w} 8" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`,
 oh:(w)=>`<ellipse cy="4" rx="${w*.5}" ry="12" fill="#6e1c1c" stroke="${K}" stroke-width="4"/>`};
  // Every number a pose can change, at rest: position, stretch, lean, head, arms, forearms, legs, eyes and brows.
const Z={x:0,y:0,sx:1,sy:1,r:0,tr:0,hr:0,hy:0,aL:8,aR:8,fL:0,fR:0,lL:0,lR:0,kL:0,kR:0,open:1,lidA:0,bY:0,bAL:0,bAR:0,px:0,py:0,shut:0,mouth:'smile'};
const S = Math.sin, PI = Math.PI, ab = Math.abs;
  // Each mood gives the pose for a moment in time (seconds). Every part then eases towards it.
  // Standing still uses leaning only, never stretching: browsers round the size of upright pictures to whole
  // pixels, so a slow stretch judders.
const MOOD={
 idle:(t,k)=>({tr:.9+.7*S(t*1.1),hr:1.8*S(t*1.1-.9),aL:14+2.5*S(t*1.7),aR:14+2.5*S(t*1.7+.5),fL:4,fR:4,px:5*S(t*.7),open:.86,bAL:k.lash?13:7,bAR:k.lash?1:7,bY:k.lash?0:2,mouth:k.lash?'smirk':'smile'}),
 sly:(t)=>({hr:-5+1.5*S(t*1.5),tr:2,aL:9,fL:0,aR:48,fR:-104,open:.55,bAL:13,bAR:-2,px:6,mouth:'smirk'}),
 right:(t)=>{const j=ab(S(t*5.2));return{y:-70*j,sy:.95+.08*j,sx:1.04-.05*j,aL:112+12*S(t*10),aR:112-12*S(t*10),fL:26,fR:26,hr:5*S(t*5.2),lL:14*j,lR:14*j,bY:-9,open:1,shut:0,mouth:'grin'}},
 wrong:(t)=>({y:0,sy:.965,hr:-13+2*S(t*1.6),hy:16,tr:-4,aL:92,fL:92,aR:4,fR:0,open:.45,py:6,bAL:-15,bAR:-15,bY:-2,mouth:'sad'}),
 worried:(t)=>({x:2.5*S(t*34),hr:2*S(t*2),hy:4,aL:30,fL:-70,aR:30,fR:-70,open:1,bAL:-15,bAR:-15,bY:-11,py:-1,px:9*S(t*2.2),mouth:'oh'}),
 dance:(t,k,o)=>{const b=t*2.05+o.beat,B=Math.floor(b),f=b-B,m=Math.floor(B/8)%4,sd=B%2?1:-1,bo=ab(S(b*PI)),sw=S(b*PI);
  if(m==0)return{y:-26*bo,x:16*S(b*PI/1),r:5*sw,hr:-7*sw,aL:112+16*sw,aR:112-16*sw,fL:26+10*sw,fR:26-10*sw,lL:5*bo,lR:5*bo,sy:.97+.05*bo,bY:-7,mouth:'grin'};
  if(m==1){const L=Math.floor(B/2)%2;return{x:(L?-1:1)*20,y:-12*bo,r:(L?-1:1)*5,tr:(L?-1:1)*5,hr:(L?1:-1)*8,aL:L?120+6*bo:48,fL:L?14:-104,aR:L?48:120+6*bo,fR:L?-104:14,lL:L?16:2,lR:L?2:16,sy:.965+.045*bo,open:.6,bAL:L?-4:14,bAR:L?14:-4,mouth:'smirk'}}
  if(m==2){const j=S(f*PI);return{y:-120*j,sx:1.05-.07*j,sy:.93+.1*j,r:sd*7*j,aL:50+68*j,aR:50+68*j,fL:24*j,fR:24*j,lL:34*j,lR:34*j,kL:1,hr:-sd*6*j,shut:1,bY:-8,mouth:'grin'}}
  return{x:26*sw,y:-10*bo,r:-3*sw,tr:7*sw,hr:-11*sw,aL:44+42*sw,aR:44-42*sw,fL:-18+24*sw,fR:-18-24*sw,lL:-7*sw+4,lR:7*sw+4,sy:.97+.04*bo,mouth:'grin',bY:-4}}
};
class Puppet {
 constructor(el,name,o={}){this.el=el;this.o={beat:0,...o};this.build(name);
  this.v={...Z};this.mood='idle';this.t0=0;this.sp={a:0,v:0};this.cl={a:0,v:0};this.blink=2+Math.random()*3;this.step(0,.001,true)}
 build(name){const el=this.el,k=this.k=OUTFITS[name];this.id='pp'+(++uid);
  const pl=s=>{const q=k.plait,W=SIZE['lq_p'+s][0];return `<g data-p="plait${s}"><g transform="scale(${s=='L'?q.s:q.s} ${q.s}) translate(${-W/2} ${-q.py})">${im({p:'lq_'},'p'+s)}</g></g>`};
  const leg=s=>{const q=k.leg,cx=s=='L'?q.cx:SIZE[k.p+'legR'][0]-q.cx;return `<g data-p="leg${s}">${q.rect?`<rect x="-33" y="-52" width="66" height="86" rx="20" fill="#3b3034" stroke="${K}" stroke-width="5"/>`:''}<g transform="translate(${-cx} ${q.dy})">${im(k,'leg'+s)}</g></g>`};
  const shoe=s=>`<g data-p="leg${s}"><path d="M-15 -70V-6Q${s=='L'?-44:-20} 0 ${s=='L'?-42:-18} 13H${s=='L'?18:42}Q${s=='L'?20:44} 0 15 -6V-70Z" fill="${k.barefoot?k.skin:'#6b3f2a'}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/></g>`;
  el.innerHTML=`<svg viewBox="${k.candle?"-200 -40 500":"-215 -40 430"} ${k.h+60}" xmlns="http://www.w3.org/2000/svg"><ellipse data-p="shadow" cx="0" cy="${k.h}" rx="150" ry="15" fill="#000" opacity=".22"/>${k.candle?`<radialGradient id="${this.id}g"><stop offset="0" stop-color="#ffd97a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd97a" stop-opacity="0"/></radialGradient>`:''}<g data-p="root">${k.shoe?shoe('L')+shoe('R'):leg('L')+leg('R')}<g data-p="torso">${k.back?`<g data-p="back"><g transform="${T(k.head)}">${im(k,'back')}</g></g>`:''}${k.cloak?`<g data-p="cloak"><g transform="${T(k.cloak)}">${im(k,'cloak')}</g></g>`:''}${arm(k,'L')}${arm(k,'R',this.id)}<g transform="${T(k.body)}">${im(k,'body')}</g>${k.plait?pl('L')+pl('R'):''}<g data-p="head"><g transform="${T(k.head)}">${im(k,'head')}</g>${face(k,this.id)}</g></g></g></svg>`;
  this.p={};el.querySelectorAll('[data-p]').forEach(n=>this.p[n.dataset.p]=n)}
 set(m){if(m!=this.mood){this.mood=m;this.t0=null}}
 step(t,dt,snap){const k=this.k,v=this.v,px=v.x,py=v.y,phr=v.hr;if(this.t0==null)this.t0=t;
  const calm=this.o.calm;const tt=calm?.3:t-this.t0,g={...Z,...MOOD[this.mood](tt,k,this.o)};
  if(k.candle&&this.mood=='idle'){g.aR=34;g.fR=62;g.open=.95;g.px=0;g.bAL=g.bAR=-10;g.bY=-3;g.mouth='sad'}
  if(k.lash){if(g.fL<0){g.fL*=.55;g.aL*=.9}if(g.fR<0){g.fR*=.55;g.aR*=.9}}
  if(calm){g.y=0;g.x=0;g.r=0}
  const e=snap||calm?1:1-Math.exp(-dt*(this.mood=='dance'||this.mood=='right'?20:9));
  for(const n in g)if(typeof g[n]=='number')v[n]+=(g[n]-v[n])*e;
  if(g.mouth!=this.mm){this.mm=g.mouth;this.p.mouth.innerHTML=M[g.mouth](k.mw)}
  // loose bits swing behind the movement
  const vx=(v.x-px)/dt,vy=(v.y-py)/dt,vh=(v.hr-phr)/dt;
  for(const[s,tg,st,dm]of[[this.sp,-v.r-v.tr-v.hr*.75+vx*.055,90,7],[this.cl,-v.tr*.6+vx*.03,60,6]]){s.v+=((tg-s.a)*st-s.v*dm)*Math.min(dt,.03);s.a+=s.v*Math.min(dt,.03)}
  if(calm){this.sp.a=this.cl.a=0}
  const lift=Math.max(-18,Math.min(26,vy*.035));
  const s=(n,a)=>this.p[n]&&this.p[n].setAttribute('transform',a),h=k.h,f=x=>x.toFixed(2);
  s('root',`translate(${f(v.x)} ${f(v.y)}) translate(0 ${h}) rotate(${f(v.r)}) scale(${f(v.sx)} ${f(v.sy)}) translate(0 ${-h})`);
  this.p.shadow.setAttribute('rx',f(150+v.y*.45));this.p.shadow.setAttribute('cx',f(v.x));
  s('torso',`rotate(${f(v.tr)} 0 ${k.hip})`);
  s('head',`translate(0 ${f(v.hy)}) rotate(${f(v.hr)} 0 ${k.chin-14})`);
  s('back',`translate(0 ${f(v.hy)}) rotate(${f(v.hr)} 0 ${k.chin-14})`);
  const a=k.arm,E=(w)=>`${w} ${a.cut}`,W=SIZE[k.p+'aLu'][0];
  s('armL',`translate(${-a.x} ${a.y}) rotate(${f(v.aL)})`);s('armR',`translate(${a.x} ${a.y}) rotate(${f(-v.aR)})`);
  s('foreL',`rotate(${f(v.fL)} ${E(a.ex)})`);s('foreR',`rotate(${f(-v.fR)} ${E(W-a.ex)})`);
  if(k.candle){const on=this.mood=='idle';this.p.candle.style.display=on?'':'none';const hx=W-(a.px-45),hy=SIZE[k.p+'aRf'][1]+a.cut-42;this.p.candle.setAttribute('transform',`translate(${hx} ${hy}) rotate(${f(v.aR+v.fR-v.tr-v.r)})`);this.p.glow.setAttribute('r',f(118+8*S(t*9)+5*S(t*23)))}
  if(k.leg){s('legL',`translate(${-k.leg.x} ${k.leg.y}) rotate(${f(v.lL)})`);s('legR',`translate(${k.leg.x} ${k.leg.y}) rotate(${f(-v.lR)})`)}
  else{s('legL',`translate(-46 ${h-14}) rotate(${f(v.lL*.8)} 0 -90)`);s('legR',`translate(46 ${h-14}) rotate(${f(-v.lR*.8)} 0 -90)`)}
  if(k.plait){const q=k.plait,r=v.hr*PI/180,cy=k.chin-14;for(const[n,sg]of[['plaitL',-1],['plaitR',1]]){const x=sg*q.x,y=q.y-cy;s(n,`translate(${f(x*Math.cos(r)-y*S(r))} ${f(cy+v.hy+x*S(r)+y*Math.cos(r))}) rotate(${f(this.sp.a-sg*lift+sg*-2)})`)}}
  if(k.cloak)s('cloak',`translate(0 300) rotate(${f(this.cl.a)}) scale(${f(1+Math.abs(lift)*.006)} 1) translate(0 -300)`);
  this.blink-=dt;if(this.blink<-.13)this.blink=2+Math.random()*3.5;
  const shut=v.shut>.5||(this.blink<0&&!calm),op=v.open;
  for(const[n,sg,ba]of[['L',1,v.bAL],['R',-1,v.bAR]]){
   this.p['eye'+n].style.display=shut?'none':'';this.p['shut'+n].style.display=shut?'':'none';
   s('pup'+n,`translate(${f(v.px)} ${f(v.py+1)})`);
   s('lid'+n,`translate(0 ${f(k.eye.ry*(1-2*op)-3)}) rotate(${f(sg*ba*.7)})`);
   s('brow'+n,`translate(0 ${f(v.bY)}) rotate(${f(sg*ba)})`)}
 }}

  // The pictures one outfit needs (the queen's plaits are also worn with the first gown).
  const pictures = (name) => {
    const k = OUTFITS[name];
    return Object.keys(SIZE).filter((n) => n.startsWith(k.p) || (k.plait && /^lq_p[LR]$/.test(n))).map((n) => `img/mascots/${n}.webp`);
  };
  return { Puppet, OUTFITS, SIZE, pictures };
})();
