// The scrolling worlds: a sky drawn in code with Gemini's silhouettes, changing as you scroll down the page.
// Macbeth: a storm on the heath, the castle at night, then Birnam Wood advancing at dawn.
// Jekyll and Hyde: the by-street in fog, Carew and Hyde by the river under a full moon, then the laboratory.
// An Inspector Calls: the dining room, the streets of Brumley, then the Inspector in the doorway.
// Frankenstein: the ship in the ice, the garret in a storm, then the Alps. Power and Conflict: the
// broken statue, the Light Brigade, then the poppies.
// Used by world-scenes.js. With Reduce motion on, it only redraws when the page is scrolled.
const clamp = (v) => Math.max(0, Math.min(1, v));
const sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;

const ScrollWorld = {
  SCENES: {
    macbeth: {
      objects: ["daggers"],
      names: ["heath", "castle", "windows", "wood"],
      // sky keyframes: progress, top, middle, horizon
      sky: [[0,"#151a2e","#3b3f63","#7d7190"],[.22,"#10142a","#343a5c","#6d7b74"],[.42,"#060a1e","#152046","#3a3f6e"],[.58,"#12060f","#4a0f1e","#a8332a"],[.74,"#1b1330","#7a3550","#e58a4e"],[1,"#27365c","#c46a5a","#f6c77a"]],
      night: (p) => sm(.2,.4,p) * (1 - sm(.66,.82,p)),
      paint(g) {
        const { x, W, H, U, p, t, still, night, glow, put, thing, poly, land, clouds, mist, R1, R2, R3, drops, storm } = g;
        // moon sinks, sun rises
        const my=H*mix(.5,.14,sm(.18,.45,p))+H*.6*sm(.6,.85,p),mx=W*mix(.8,.68,p);
        if(p<.86){glow(mx,my,90*U,'rgba(230,230,255,.35)');x.fillStyle=p>.52&&p<.7?'#e88a6c':'#eceafa';x.beginPath();x.arc(mx,my,26*U,0,7);x.fill()}
        const sun=sm(.72,1,p);if(sun){const sy=H*mix(.92,.42,sun);glow(W*.5,sy,300*U,'rgba(255,200,120,.55)');x.fillStyle='#ffe0a3';x.beginPath();x.arc(W*.5,sy,44*U,0,7);x.fill()}
        const sunny = sm(.72,1,p); clouds(sunny, "20,16,36");
        land(R1,H*(.66-.05*sm(0,1,p)),H*.16,'rgba(30,27,52,.72)');
        land(R2,H*(.74-.03*sm(0,.5,p)),H*.11,'rgba(20,18,36,.92)');
        // castle: far on the horizon, close up, then high on Dunsinane
        const near=sm(.22,.56,p),away=sm(.66,.84,p),cs=U*mix(mix(.28,1.12,near),.62,away),cy=mix(mix(H*.66,H*.8,near),H*.62,away),ca=sm(.14,.3,p);
        if(ca){const cw=520*cs,cx=W*mix(mix(.72,.5,near),.5,away),lit=sm(.3,.6,p)*(1-sm(.9,1,p));x.globalAlpha=ca;glow(cx,cy-cw*.12,cw*.55,"rgba(190,140,190,.3)");put("castle","#0a0713",cx,cy,cw,.7);
          if(lit>0){x.globalAlpha=ca*lit*.85;x.shadowColor="rgba(255,160,60,.8)";x.shadowBlur=6;put("windows","#ffcf7a",cx,cy,cw,.7);x.shadowBlur=0}x.globalAlpha=1}
        land(R3,H*(.86+.02*sm(.6,.8,p)),H*.08,'#0d0b17');
        // the heath: the witches round their cauldron slide past as you leave
        const gone=sm(.14,.34,p);if(gone<1){const hw=Math.max(W,Math.min(H*1.05,W*1.7))*(1+gone*.6),hh=hw*617/1099,base=H+gone*H*.45;
          x.globalAlpha=1-sm(.55,1,gone);const gy=base-hh*.27;glow(W/2,base-hh*.32,hw*.42,'rgba(160,150,215,.42)');glow(W/2,gy,hw*.2,'rgba(110,255,150,.4)');put("heath","#09070f",W/2,base,hw,1);
          x.fillStyle='#8dffab';x.beginPath();x.ellipse(W/2,gy,hw*.045,hw*.007,0,0,7);x.fill();
          if(!still)for(let i=0;i<12;i++){const k=(t*.25+i/12)%1;x.fillStyle=`rgba(150,255,170,${.4*(1-k)})`;x.beginPath();x.arc(W/2+Math.sin(i*2+t)*hw*.035*(.4+k),gy-k*hw*.16,(.004+k*.012)*hw,0,7);x.fill()}
          x.globalAlpha=1}
        // the dagger
        const da=sm(.5,.56,p)*(1-sm(.63,.69,p));if(da){const dy=H*.36+(still?0:Math.sin(t*1.4)*10);x.globalAlpha=da;glow(W*.5,dy,138*U,"rgba(190,215,255,.35)");x.globalAlpha=1;thing("daggers",W*.5,dy,U*210,Math.PI-.55,da)}
        // Birnam Wood: two ranks of the army, marching opposite ways, rise towards the castle
        const wood=sm(.66,.97,p);if(wood){const tw=Math.max(520*U,W*.75);
          [["#1c2829",.74,.86,1],["#0a1112",1,1,-1]].forEach(([colour,size,at,way],row)=>{const w=tw*size,y=H*at+(1-wood)*H*(.3+row*.1)+H*.02+(still?0:Math.sin(t*2.2+row*2)*2);
            const shift=(((way*wood*W*.5+row*w*.4)%w)+w)%w;
            for(let cx=shift-w/2;cx-w/2<W;cx+=w-2)put("wood",colour,cx,y,w,1);
            x.fillStyle=colour;x.fillRect(0,y-1,W,H-y+2)})}
        mist(.16*(1-night*.3), "170,170,200");
        storm(1-sm(.12,.3,p));
      },
    },
    "jekyll-hyde": {
      objects: ["cane"],
      names: ["street", "streetlit", "london", "londonlit", "lab", "carew", "carewlit"],
      sky: [[0,"#14161c","#2f3334","#75714c"],[.22,"#10131d","#262d3c","#5f6258"],[.42,"#070b18","#17213f","#48557a"],[.62,"#090a14","#1d1a33","#4f3550"],[.8,"#081512","#14362c","#4c7a50"],[1,"#2a2c45","#8a5a5e","#e3ab7c"]],
      night: (p) => sm(.24,.42,p) * (1 - sm(.7,.88,p)),
      paint(g) {
        const { x, W, H, U, p, t, still, night, glow, put, pic, thing, clouds, mist } = g;
        const flicker = still ? 1 : .9 + .06 * Math.sin(t * 7) + .04 * Math.sin(t * 17);
        // a full moon climbs over the city, then sinks before dawn
        const up = sm(.2,.5,p), down = sm(.7,.9,p), mx = W * .74, my = H * mix(.46,.17,up) + H * .7 * down;
        if (up && down < 1) { x.globalAlpha = up; glow(mx,my,120*U,"rgba(225,230,255,.4)"); x.fillStyle = "#eeecf6"; x.beginPath(); x.arc(mx,my,34*U,0,7); x.fill(); x.globalAlpha = 1; }
        const dawn = sm(.8,1,p);
        if (dawn) glow(W*.5, H*mix(.9,.6,dawn), 320*U, "rgba(255,190,130,.5)");
        clouds(dawn, "16,18,24");
        // London: far off behind the street, close for the middle of the book, then seen past the laboratory
        const near = sm(.2,.52,p), away = sm(.66,.86,p);
        // the lane by the river, where London steps back
        const lane = sm(.3,.42,p) * (1 - sm(.58,.68,p));
        const lw = Math.max(W, 620*U) * mix(mix(.75,1.3,near),.9,away), base = mix(mix(H*.8,H*1.02,near),H*.78,away);
        const colour = near > .5 && away < .5 ? "#0a0b15" : "#161826";
        [-1,0,1].forEach((i) => {
          const cx = W/2 + i*(lw-2);
          if (cx - lw/2 > W || cx + lw/2 < 0) return;
          put("london", colour, cx, base, lw, .86);
          x.globalAlpha = sm(.2,.45,p) * (1 - dawn) * (.65 - .45*away) * (1 - .7*lane);
          put("londonlit", "#ffcf7a", cx, base, lw, .86);
          x.globalAlpha = 1;
        });
        const h = (lw * 617) / 1099, floor = base + h * .13;
        x.fillStyle = colour; x.fillRect(0, floor, W, Math.max(0, H - floor));
        // the by-street, with its lamp and door, slides past as you leave
        const gone = sm(.16,.36,p);
        if (gone < 1) {
          const w = Math.max(W, Math.min(H*1.05, W*1.28)) * (1 + gone*.6), sh = (w*617)/1099, b = H + gone*H*.45;
          const left = W/2 - w/2, lampX = left + w*.167, lampY = b - sh*.76;
          x.globalAlpha = 1 - sm(.55,1,gone);
          glow(W/2, b - sh*.3, w*.5, "rgba(190,185,130,.34)");
          glow(lampX, lampY, w*.22, `rgba(255,196,100,${.6*flicker})`);
          put("street", "#08080c", W/2, b, w, 1);
          put("streetlit", "#ffc870", W/2, b, w, 1);
          x.fillStyle = `rgba(255,214,140,${.85*flicker})`; x.beginPath(); x.ellipse(lampX, lampY, w*.011, w*.018, 0, 0, 7); x.fill();
          x.globalAlpha = 1;
        }
        // Sir Danvers Carew, as the maid saw it from her window by the light of the full moon
        const come = sm(.3,.42,p), leave = sm(.58,.68,p);
        if (come && leave < 1) {
          const w = Math.max(W, Math.min(H*1.4, W*1.97)), sh = (w*619)/1101, b = H + (1-come)*H*.4 + leave*H*.5;
          const left = W/2 - w * (w > W*1.3 ? .42 : .5), at = (px, py) => [left + (w*px)/1101, b - sh + (w*py)/1101];
          x.globalAlpha = come * (1 - sm(.6,1,leave));
          glow(...at(520,440), w*.4, "rgba(190,200,245,.6)");
          x.fillStyle = "#07080f"; x.fillRect(0, b - sh*.08, W, H);
          put("carew", "#07080f", left + w/2, b, w, 1);
          glow(...at(268,265), w*.1, `rgba(255,196,100,${.55*flicker})`);
          put("carewlit", "#ffc870", left + w/2, b, w, 1);
          glow(...at(705,288), w*.09, `rgba(255,196,100,${.8*flicker})`);
          x.globalAlpha = 1;
        }
        // then the stick, broken in two
        const cane = sm(.57,.62,p) * (1 - sm(.68,.74,p));
        if (cane) {
          x.globalAlpha = cane; glow(W*.5, H*.36, 130*U, "rgba(255,220,180,.35)"); x.globalAlpha = 1;
          thing("cane", W*.5, H*.36, U*190, still ? 0 : Math.sin(t*1.2)*.06, cane);
        }
        // the laboratory rises into view, its glass glowing green
        const lab = sm(.68,.95,p), art = pic("lab");
        if (lab && art) {
          const w = Math.max(W, Math.min(H*1.05, W*1.12)), sh = (w*art.height)/art.width, b = H + (1-lab)*H*.5, top = b - sh;
          x.globalAlpha = sm(0,.4,lab);
          // a haze between the room and the city, so the bench stands out
          const haze = x.createLinearGradient(0, top - sh*.2, 0, top + sh*.5);
          haze.addColorStop(0, "rgba(40,80,62,0)"); haze.addColorStop(1, "rgba(62,108,82,.9)");
          x.fillStyle = haze; x.fillRect(0, top - sh*.2, W, H);
          glow(W/2, top + sh*.62, w*.44, `rgba(120,255,160,${.42*flicker})`);
          glow(W/2 - w/2 + w*.82, top + sh*.52, w*.16, "rgba(200,220,255,.4)");
          put("lab", "#07090c", W/2, b, w, 1);
          x.fillStyle = "#07090c"; x.fillRect(0, top + sh*.82, W, H);
          if (!still) for (let i = 0; i < 14; i++) {
            const k = (t*.18 + i/14) % 1;
            x.fillStyle = `rgba(160,255,180,${.35*(1-k)})`; x.beginPath();
            x.arc(W/2 + Math.sin(i*2.4 + t)*w*.02 + (i%5 - 2)*w*.05, top + sh*.55 - k*sh*.45, (.003 + k*.008)*w, 0, 7); x.fill();
          }
          x.globalAlpha = 1;
        }
        // London fog, thickest in the street
        mist(.3 - .14*sm(.2,.5,p), p < .66 ? "190,188,150" : "150,200,170");
        mist(.18*(1 - sm(.15,.4,p)), "190,188,150", -.18);
      },
    },
    inspector: {
      objects: ["ring"],
      names: ["dining", "town", "townlit", "door", "house", "houselit", "man"],
      // pink and intimate, then the streets of Brumley, then the hard light and the fire the Inspector warns of
      sky: [[0,"#2b121c","#6b2f42","#c0707a"],[.22,"#24101c","#5a2a44","#9a5a68"],[.42,"#0b101d","#1d2741","#5d4a50"],[.62,"#090b14","#201b2b","#6e4330"],[.8,"#141821","#474f60","#c4cad2"],[1,"#1a0705","#7c2012","#f2933e"]],
      night: (p) => sm(.3,.45,p) * (1 - sm(.66,.8,p)),
      paint(g) {
        const { x, W, H, U, p, t, still, glow, put, pic, thing, clouds, mist } = g;
        const flicker = still ? 1 : .9 + .06 * Math.sin(t * 6) + .04 * Math.sin(t * 15);
        // the town: far behind the party, then all around, then behind the Inspector
        const out = sm(.36,.5,p), end = sm(.66,.88,p);
        if (out) {
          const w = Math.max(W, 700*U) * mix(mix(.8,1.2,out),.95,end), base = mix(mix(H*.86,H*1.03,out),H*.84,end);
          x.globalAlpha = out;
          [-1,0,1].forEach((i) => {
            const cx = W/2 + i*(w-2);
            if (cx - w/2 > W || cx + w/2 < 0) return;
            put("town", "#0b0a12", cx, base, w, .86);
            x.globalAlpha = out * (1 - end*.8) * .7; put("townlit", "#ffc978", cx, base, w, .86); x.globalAlpha = out;
          });
          const floor = base + ((w*617)/1099)*.13;
          x.fillStyle = "#0b0a12"; x.fillRect(0, floor, W, Math.max(0, H - floor));
          x.globalAlpha = 1;
          clouds(end, "20,14,20");
        }
        // the dining room: champagne, candles and a warm pink light
        const gone = sm(.12,.24,p), room = pic("dining");
        if (gone < 1 && room) {
          const w = Math.max(W, Math.min(H*1.05, W*1.12)) * (1 + gone*.5), sh = (w*room.height)/room.width, b = H + gone*H*.5;
          const size = Math.min(w, H*1.05), high = (size*room.height)/room.width;
          x.globalAlpha = 1 - sm(.5,1,gone);
          glow(W/2, b - high*.38, size*.6, `rgba(255,190,150,${.55*flicker})`);
          x.fillStyle = "#14070c"; x.fillRect(0, b - high*.12, W, H);
          put("dining", "#14070c", W/2, b, size, 1);
          [-.077, .063].forEach((at) => { glow(W/2 + size*at, b - high*.5, size*.025, `rgba(255,214,130,${.95*flicker})`); });
          x.globalAlpha = 1;
        }
        // outside the Birlings' house: the Inspector waits under the lamp, then walks up to the door
        const come = sm(.13,.22,p), leave = sm(.4,.5,p), front = pic("house"), him = pic("man");
        if (come && leave < 1 && front && him) {
          const w = Math.max(W, Math.min(H*1.15, W*1.2)), sh = (w*front.height)/front.width, b = H + (1-come)*H*.4 + leave*H*.5, left = W/2 - w/2;
          x.globalAlpha = come * (1 - sm(.6,1,leave));
          glow(W/2, b - sh*.35, w*.55, "rgba(170,140,190,.4)");
          const lampX = left + w*.167, lampY = b - sh*.76;
          glow(lampX, lampY, w*.2, `rgba(255,196,100,${.6*flicker})`);
          x.fillStyle = "#0b0910"; x.fillRect(0, b - sh*.1, W, H);
          put("house", "#0b0910", W/2, b, w, 1);
          put("houselit", "#ffc0a0", W/2, b, w, 1);
          x.fillStyle = `rgba(255,214,140,${.85*flicker})`; x.beginPath(); x.ellipse(lampX, lampY, w*.011, w*.018, 0, 0, 7); x.fill();
          // he moves as you scroll: a slight rise and fall with each step
          const walk = sm(.25,.4,p), at = mix(.3,.73,walk), tall = sh*.42, wide = (tall*him.width)/him.height;
          const step = walk > 0 && walk < 1 ? Math.abs(Math.sin(walk*26))*tall*.015 : 0;
          glow(left + w*at, b - sh*.11 - tall*.55, tall*.55, "rgba(255,225,190,.32)");
          put("man", "#050308", left + w*at, b - sh*.1 - step, wide, 1);
          x.globalAlpha = 1;
        }
        // Gerald's ring
        const ring = sm(.49,.55,p) * (1 - sm(.62,.68,p));
        if (ring) {
          const ry = H*.36 + (still ? 0 : Math.sin(t*1.4)*9);
          x.globalAlpha = ring; glow(W*.5, ry, 140*U, "rgba(255,215,160,.4)"); x.globalAlpha = 1;
          thing("ring", W*.5, ry, U*180, 0, ring);
        }
        // the Inspector in the doorway, the family around him
        const door = sm(.68,.95,p), art = pic("door");
        if (door && art) {
          const w = Math.max(W, Math.min(H*1.1, W*1.14)), sh = (w*art.height)/art.width, b = H + (1-door)*H*.5, top = b - sh;
          const fire = sm(.9,1,p);
          x.globalAlpha = sm(0,.4,door);
          const haze = x.createLinearGradient(0, top - sh*.2, 0, top + sh*.55);
          const tone = fire > .5 ? "214,110,56" : "150,158,172";
          haze.addColorStop(0, `rgba(${tone},0)`); haze.addColorStop(1, `rgba(${tone},.85)`);
          x.fillStyle = haze; x.fillRect(0, top - sh*.2, W, H);
          glow(W*.5, top + sh*.55, w*.3, fire > .5 ? `rgba(255,190,90,${.9*flicker})` : "rgba(255,255,255,.85)");
          put("door", "#0b0708", W/2, b, w, 1);
          x.fillStyle = "#0b0708"; x.fillRect(0, b - sh*.11, W, H);
          if (!still && fire) for (let i = 0; i < 26; i++) {
            const k = (t*(.1 + (i%5)*.02) + i*.137) % 1;
            x.fillStyle = `rgba(255,${150 + (i%4)*25},60,${fire*(1-k)})`;
            x.fillRect(((i*.381) % 1)*W + Math.sin(t*2 + i)*8, H - k*H*.85, 2.5, 2.5);
          }
          x.globalAlpha = 1;
        }
        mist(.12*out, "170,150,160");
      },
    },
    frankenstein: {
      names: ["ship", "tower", "towerlit", "alps", "alpssnow"],
      // polar night, the storm over the university, then morning in the Alps
      sky: [[0,"#050b1a","#103052","#3c7a86"],[.24,"#070a18","#182544","#3a4a70"],[.45,"#07070f","#1c1a30","#3d3650"],[.62,"#0a0a14","#252238","#5a4e6a"],[.8,"#1a2740","#4f6a90","#b9c6d8"],[1,"#33263f","#a86478","#f2b98a"]],
      night: (p) => 1 - sm(.68,.84,p),
      paint(g) {
        const { x, W, H, U, p, t, still, glow, put, pic, clouds, mist } = g;
        // the northern lights over the ice
        const north = 1 - sm(.14,.34,p);
        if (north) for (let i = 0; i < 4; i++) {
          x.save(); x.translate(W*(.15+i*.25) + (still ? 0 : Math.sin(t*.25+i*2)*W*.08), H*(.16+(i%2)*.09)); x.rotate(-.35); x.scale(.45,1.9);
          glow(0,0,90*U,`rgba(90,255,190,${.3*north})`); x.restore();
        }
        const moon = 1 - sm(.6,.8,p);
        if (moon) { const mx = W*.78, my = H*(.2 + .05*p); x.globalAlpha = moon; glow(mx,my,90*U,"rgba(220,235,255,.35)"); x.fillStyle = "#e8f0fb"; x.beginPath(); x.arc(mx,my,22*U,0,7); x.fill(); x.globalAlpha = 1; }
        clouds(sm(.75,.9,p), "14,14,26");
        // the Alps, with the Creature alone on his rock
        const peaks = sm(.66,.93,p), art = pic("alps");
        if (peaks && art) {
          const w = Math.max(W, Math.min(H*1.2, W*1.25)), sh = (w*art.height)/art.width, b = H + (1-peaks)*H*.55;
          x.globalAlpha = sm(0,.35,peaks);
          glow(W*.6, b - sh*.7, w*.6, "rgba(255,200,160,.35)");
          put("alpssnow", "#c3d0e4", W/2, b, w, 1);
          put("alps", "#141a2c", W/2, b, w, 1);
          x.globalAlpha = 1;
        }
        // Ingolstadt and the garret where he works, with lightning finding the rod
        const town = sm(.18,.42,p) * (1 - sm(.66,.82,p)), tw = pic("tower");
        if (town && tw) {
          const w = Math.max(W, Math.min(H*1.05, W*1.3)), sh = (w*tw.height)/tw.width, b = H + (1-sm(.18,.42,p))*H*.35 + sm(.66,.82,p)*H*.4, top = b - sh;
          const beat = still ? 0 : (t % 3.2) / 3.2, strike = p > .34 && !still && (beat < .07 || (beat > .12 && beat < .16));
          x.globalAlpha = town;
          glow(W/2, top + sh*.4, w*.3, strike ? "rgba(190,210,255,.8)" : "rgba(150,140,210,.35)");
          put("tower", "#08070f", W/2, b, w, 1);
          x.shadowColor = "rgba(170,230,255,.9)"; x.shadowBlur = 8;
          put("towerlit", strike ? "#dff3ff" : "#ffcb7c", W/2, b, w, 1);
          x.shadowBlur = 0;
          if (strike || (still && p > .4)) {
            x.strokeStyle = "#e8f4ff"; x.lineWidth = 3*U; x.shadowColor = "#9cc4ff"; x.shadowBlur = 18;
            x.beginPath(); x.moveTo(W*.62, 0);
            const tipY = top + sh*.07;
            [[.57,.3],[.6,.42],[.52,.66],[.545,.74]].forEach(([a,c]) => x.lineTo(W*a, tipY*c));
            x.lineTo(W/2, tipY); x.stroke(); x.shadowBlur = 0;
          }
          x.fillStyle = "#08070f"; x.fillRect(0, b - 2, W, H);
          x.globalAlpha = 1;
        }
        // Walton's ship, held fast in the ice, slides past as you leave
        const gone = sm(.16,.36,p);
        if (gone < 1) {
          const w = Math.max(W, Math.min(H*1.1, W*1.3)) * (1 + gone*.6), sh = (w*577)/1028, b = H + gone*H*.45;
          x.globalAlpha = 1 - sm(.55,1,gone);
          glow(W/2, b - sh*.45, w*.55, "rgba(150,220,235,.45)");
          put("ship", "#06101d", W/2, b, w, 1);
          x.globalAlpha = 1;
        }
        // snow, thickest on the ice
        const flakes = still ? 0 : 90 - 55*sm(.2,.45,p);
        x.fillStyle = "rgba(235,245,255,.75)";
        for (let i = 0; i < flakes; i++) {
          const fx = (((i*.618) % 1) + .03*Math.sin(t*.7+i) + 1) % 1, fy = ((i*.377) % 1 + t*(.03+(i%5)*.008)) % 1;
          x.beginPath(); x.arc(fx*W, fy*H, (1+(i%3)*.7)*U*.9, 0, 7); x.fill();
        }
        mist(.12, "170,195,215");
      },
    },
    "power-conflict": {
      names: ["desert", "charge", "poppies", "heads"],
      // desert evening, the red of battle, then a clear morning
      sky: [[0,"#3b2452","#a8506a","#f0a05c"],[.24,"#2c1a3e","#8a3c58","#e08050"],[.45,"#160a12","#5a1a1c","#b8482a"],[.62,"#1a1016","#4a2424","#8a4a34"],[.8,"#1d2b4a","#5a6c94","#d9b9a8"],[1,"#2f4a78","#8fa6c8","#ffe2b4"]],
      night: (p) => sm(.36,.46,p) * (1 - sm(.62,.74,p)) * .6,
      paint(g) {
        const { x, W, H, U, p, t, still, glow, put, pic, clouds, mist } = g;
        // one sun: setting on the desert, rising over the poppies
        const set = sm(.14,.42,p), rise = sm(.72,1,p), sx = W*mix(.66,.5,rise);
        const sy = rise ? H*mix(.95,.4,rise) : H*(.42 + .5*set);
        if (set < 1 || rise) { glow(sx,sy,230*U,"rgba(255,200,120,.5)"); x.fillStyle = "#ffe2ab"; x.beginPath(); x.arc(sx,sy,44*U,0,7); x.fill(); }
        clouds(rise, "40,16,28");
        // Ozymandias: what is left of him
        const gone = sm(.18,.38,p);
        if (gone < 1) {
          const w = Math.max(W, Math.min(H*1.05, W*1.3)) * (1 + gone*.5), b = H + gone*H*.5;
          x.globalAlpha = 1 - sm(.55,1,gone);
          put("desert", "#1c0d16", W/2, b, w, 1);
          x.globalAlpha = 1;
        }
        // the Light Brigade rides across as you scroll
        const war = sm(.28,.42,p) * (1 - sm(.64,.76,p)), ride = pic("charge");
        if (war && ride) {
          const w = Math.max(W, Math.min(H*1.2, W*1.7)), sh = (w*ride.height)/ride.width, b = H + (1-war)*H*.25;
          const x0 = W/2 + mix(-.45,.12,sm(.28,.72,p))*w;
          x.globalAlpha = war;
          const flash = still ? 0 : Math.max(0, 1 - ((t % 2.6) / .25));
          glow(W*.92, b - sh*.3, w*.3, `rgba(255,190,90,${.3+.6*flash})`);
          const bob = still ? 0 : Math.sin(t*9)*2.5*U;
          put("charge", "#120708", x0, b + bob, w, 1);
          put("charge", "#120708", x0 - w + 2, b + bob, w, 1);
          put("charge", "#120708", x0 + w - 2, b + bob, w, 1);
          x.fillStyle = "#120708"; x.fillRect(0, b - sh*.19, W, H);
          x.globalAlpha = 1;
        }
        // poppies, for those who came home and those who did not
        const field = sm(.68,.94,p), art = pic("poppies");
        if (field && art) {
          const w = Math.max(W, Math.min(H*1.1, W*1.2)), b = H + (1-field)*H*.55;
          x.globalAlpha = sm(0,.35,field);
          put("poppies", "#12121a", W/2, b, w, 1);
          put("heads", "#d2263a", W/2, b, w, 1);
          x.globalAlpha = 1;
          if (!still) for (let i = 0; i < 16; i++) {
            const k = (t*(.035+(i%4)*.006) + i*.173) % 1;
            x.fillStyle = `rgba(220,50,60,${field*(1-k)*.9})`; x.beginPath();
            x.ellipse(((i*.381) % 1)*W + Math.sin(t+i)*14, H*(.85 - k*.6), 4*U, 2.6*U, t*2+i, 0, 7); x.fill();
          }
        }
        // drifting sand, then the smoke of the guns
        const smoke = sm(.34,.48,p) * (1 - sm(.66,.8,p));
        mist(.14 + .3*smoke, smoke > .3 ? "90,70,70" : "240,180,130", -.02);
      },
    },
  },
  // The silhouettes, then the detailed objects (img/objects) that float past.
  pictures: (id) => {
    const { names, objects = [] } = ScrollWorld.SCENES[id];
    return [...names.map((name) => `img/worlds/${id}-s-${name}.webp`), ...objects.map((name) => `img/objects/${name}.webp`)];
  },
  start(host) {
    const id = host.dataset.text, scene = ScrollWorld.SCENES[id];
    const c = host.querySelector("canvas"), body = host.querySelector(".sw-body"), trail = host.querySelector(".sw-trail");
    const x = c.getContext("2d");
    const still = Worlds.reduced();
    let W = 0, H = 0, D = 1, U = 1, P = null, flash = 0, next = 3, asked = false;
    const size = () => {
      const r = host.getBoundingClientRect();
      c.style.left = r.left + "px";
      c.style.width = r.width + "px";
      D = Math.min(window.devicePixelRatio || 1, 1.5);
      // Stop above the phone's tab bar, so the ground is not hidden behind it.
      const bar = document.querySelector(".nl-tabbar"), b = bar && bar.getBoundingClientRect();
      const under = b && b.top > window.innerHeight / 2 && b.width > window.innerWidth / 2 ? window.innerHeight - b.top : 0;
      c.style.height = window.innerHeight - under + "px";
      const w = c.clientWidth, h = c.clientHeight;
      if (w === W && h === H) return;
      W = w; H = h; c.width = W * D; c.height = H * D; U = Math.min(W, H * 0.8) / 400;
    };
    // Gemini's silhouettes, coloured in here. tint() keeps one coloured copy of each.
    const art = {}, tinted = {};
    ScrollWorld.pictures(id).forEach((src, i) => { const img = new Image(); img.onload = () => ask(); img.src = src; art[[...scene.names, ...(scene.objects || [])][i]] = img; img.onerror = () => ask(); });
    // Nothing of the scenery is drawn until every picture has arrived, so lit windows never float on their own.
    const ready = () => Object.values(art).every((img) => img.complete);
    const tint = (name, colour) => {
      const key = name + colour, img = art[name];
      if (!tinted[key]) {
        if (!img.naturalWidth) return null;
        const o = document.createElement("canvas");
        o.width = img.naturalWidth; o.height = img.naturalHeight;
        const g = o.getContext("2d");
        g.drawImage(img, 0, 0);
        g.globalCompositeOperation = "source-in";
        g.fillStyle = colour;
        g.fillRect(0, 0, o.width, o.height);
        tinted[key] = o;
      }
      return tinted[key];
    };
    // Draws a picture w wide, centred on cx, with the point "foot" of its height (0 to 1) at y.
    const put = (name, colour, cx, y, w, foot) => {
      const pic = tint(name, colour);
      if (!pic) return;
      const h = (w * pic.height) / pic.width;
      x.drawImage(pic, cx - w / 2, y - h * foot, w, h);
    };
    // 0 at the top of the page, 1 by the last quote (the practice cards below stay at dawn).
    const where = () => {
      const top = trail.getBoundingClientRect().top + window.scrollY, far = top + trail.offsetHeight - window.innerHeight;
      return far > 0 ? Math.max(0, Math.min(1, window.scrollY / far)) : 0;
    };
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: 140 }, () => [rnd(), rnd()*.6, rnd()*1.5+.3, rnd()*6]);
    const drops = Array.from({ length: 150 }, () => [rnd(), rnd(), .6+rnd()*.6]);
    const ridge = (n) => { let v = .5; return Array.from({ length: n+1 }, () => (v = clamp(v + (rnd()-.5)*.55))); };
    const R1 = ridge(14), R2 = ridge(11), R3 = ridge(9);
    const rgb = (h) => [1,3,5].map((i) => parseInt(h.slice(i,i+2),16));
    function sky(p){let i=0;while(i<scene.sky.length-2&&p>scene.sky[i+1][0])i++;const a=scene.sky[i],b=scene.sky[i+1],t=clamp((p-a[0])/(b[0]-a[0]));return [1,2,3].map(k=>{const A=rgb(a[k]),B=rgb(b[k]);return `rgb(${A.map((v,j)=>mix(v,B[j],t)|0)})`})}
    function land(r,base,amp,col){x.fillStyle=col;x.beginPath();x.moveTo(-10,H+10);const n=r.length-1;for(let i=0;i<=n;i++){const px=i/n*(W+20)-10,py=base-r[i]*amp;if(!i)x.lineTo(px,py);else{const qx=(i-.5)/n*(W+20)-10;x.bezierCurveTo(qx,base-r[i-1]*amp,qx,py,px,py)}}x.lineTo(W+10,H+10);x.fill()}
    function glow(px,py,r,col){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
    function poly(pts){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()}
    // A detailed object, h tall, turned about its middle.
    const thing = (name, cx, cy, h, turn, fade) => {
      const img = art[name];
      if (!img.naturalWidth) return;
      const w = (h * img.naturalWidth) / img.naturalHeight;
      x.save(); x.globalAlpha = fade; x.translate(cx, cy); x.rotate(turn); x.drawImage(img, -w / 2, -h / 2, w, h); x.restore();
    };
    let t = 0, p = 0;
    const clouds = (fade, colour) => {
      for (let i = 0; i < 7; i++) {
        const cx = ((i*.23 + (still ? 0 : t*.006*(1+i%3))) % 1.4 - .2)*W, cy = H*(.08+(i%4)*.09) - p*H*.15;
        x.save(); x.translate(cx,cy); x.scale(3.4,1); glow(0,0,44*U,`rgba(${colour},${.55-.3*fade})`); x.restore();
      }
    };
    const mist = (strength, colour, raise = 0) => {
      for (let i = 0; i < 5; i++) {
        const at = ((i*.29 + (still ? 0 : t*.012*(i%2 ? 1 : -1))) % 1.4 + 1.4) % 1.4 - .2;
        x.save(); x.translate(at*W, H*(.8+raise+(i%3)*.06)); x.scale(4,1); glow(0,0,60*U,`rgba(${colour},${strength})`); x.restore();
      }
    };
    // rain and lightning
    const storm = (rain) => {
     if(rain&&!still){x.strokeStyle=`rgba(200,210,240,${.35*rain})`;x.lineWidth=1;x.beginPath();drops.forEach(([a,b,v])=>{const yy=((b+t*v*1.3)%1)*H,xx=((a+1-(t*v*.25)%1)%1)*W;x.moveTo(xx,yy);x.lineTo(xx-4,yy+16*v)});x.stroke();
      if(t>next){flash=1;next=t+4+Math.random()*5}if(flash>.01){x.fillStyle=`rgba(225,230,255,${flash*.35*rain})`;x.fillRect(0,0,W,H);flash*=.86}}
    };
    const draw = (ms) => {
      asked = false;
      if (!c.isConnected) return stop();
      size();
      t = still ? 0 : ms / 1000;
      const target = where();
      P = P === null || still ? target : P + (target - P) * 0.09;
      p = P;
      x.setTransform(D,0,0,D,0,0);
      const S = sky(p), back = x.createLinearGradient(0,0,0,H*.82);
      back.addColorStop(0,S[0]); back.addColorStop(.6,S[1]); back.addColorStop(1,S[2]);
      x.fillStyle = back; x.fillRect(0,0,W,H);
      const night = scene.night(p);
      x.fillStyle = "#fff";
      stars.forEach(([a,b,r,f]) => { x.globalAlpha = night*(still ? .8 : .5+.5*Math.sin(t*1.5+f)); x.fillRect(a*W,b*H-p*60,r,r); });
      x.globalAlpha = 1;
      if (ready()) scene.paint({ thing, x, W, H, U, p, t, still, night, glow, put, pic: (n) => art[n].naturalWidth ? art[n] : null, poly, land, clouds, mist, storm, drops, R1, R2, R3 });
      if (!still) ask();
    };
    // The path: a winding line from each step to the next, solid gold once the step is done.
    const NS = "http://www.w3.org/2000/svg", line = document.createElementNS(NS, "svg");
    line.setAttribute("class", "sw-path");
    line.setAttribute("aria-hidden", "true");
    trail.prepend(line);
    const path = () => {
      if (!c.isConnected) return stop();
      const box = trail.getBoundingClientRect();
      const stops = [...trail.querySelectorAll(".sw-set")].map((el) => {
        const r = el.querySelector(".sw-disc").getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, done: el.classList.contains("is-complete"), group: el.parentElement };
      });
      line.setAttribute("width", box.width);
      line.setAttribute("height", box.height);
      line.innerHTML = stops.slice(1).map((b, i) => {
        const a = stops[i], mid = (a.y + b.y) / 2;
        // Between two groups the path goes round the quotation, down the left-hand edge.
        const d = a.group === b.group
          ? `M${a.x} ${a.y}C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`
          : `M${a.x} ${a.y}C${a.x} ${a.y + 90} 7 ${a.y + 70} 7 ${a.y + 170}L7 ${b.y - 170}C7 ${b.y - 70} ${b.x} ${b.y - 90} ${b.x} ${b.y}`;
        return `<path d="${d}"${a.done ? ` class="is-done"` : ""}/>`;
      }).join("");
    };
    path();
    if (window.ResizeObserver) new ResizeObserver(() => { if (c.isConnected) path(); }).observe(trail);
    const ask = () => { if (!asked) { asked = true; requestAnimationFrame(draw); } };
    const stop = () => { window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    ask();
  },
};
