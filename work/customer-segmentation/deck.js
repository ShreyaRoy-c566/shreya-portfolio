/* The same 200 dots, one for each shopper, are on every slide. Each slide gives them a new place to stand. */
const $=id=>document.getElementById(id);
const PAL=["#ff4f8b","#ffd84d","#3ad0ee","#ff8a3d","#8f7bff","#7be0a4","#f2a7e8","#c7b48a","#9fb4c9","#ffffff"];
const WHITE=9,TAU=Math.PI*2,CALM=matchMedia("(prefers-reduced-motion:reduce)").matches;
const NICK={"high-high":"Big Spenders","high-low":"Holdouts","mid-mid":"Middle Crowd","low-high":"Young Enthusiasts","low-low":"Careful Spenders"};
const ROOMS=[["Premium stores",0,0,5.4,4.2],["Services and parking",6.6,0,5.4,4.2],["Food court",1.5,5,9,2.6],["Fast fashion",0,8.4,5.4,4.2],["Grocery and value",6.6,8.4,5.4,4.2]];
/* Copied from analysis.py. A test checks that they still match. */
const CODE={
  "Make groups":`def kmeans(X, k, seed=SEED, starts=STARTS):
    model = KMeans(n_clusters=k, n_init=starts, random_state=seed)
    return model.fit(X)


def scores(X, model):
    return {
        "inertia": round(float(model.inertia_), 2),
        "silhouette": round(float(silhouette_score(X, model.labels_)), 4),
        "davies_bouldin": round(float(davies_bouldin_score(X, model.labels_)), 4),
    }`,
  "Shake them":`def resample(X, labels):
    """Rebuild the groups from random shoppers and compare with the main model."""
    rng = np.random.default_rng(SEED)
    out = []
    for i in range(RESAMPLES):
        rows = rng.integers(0, len(X), len(X))
        again = kmeans(X[rows], BEST_K, seed=i, starts=10)
        out.append(adjusted_rand_score(labels, again.predict(X)))
    return np.array(out)`,
  "Rank them":`def scorecard(groups, plan):
    """Four scores from 0 to 100. Reach is a judgment in plan.json."""
    income = np.array([g["income"]["mean"] for g in groups])
    score = np.array([g["score"]["mean"] for g in groups])
    raw = {
        "size": np.array([g["n"] for g in groups], float),
        "potential": income * (100 - score),
        "reach": np.array([plan["groups"][g["key"]]["reach"] for g in groups]),
        "confidence": np.array([g["silhouette"] for g in groups]),
    }
    return {c: v if c == "reach" else v / v.max() * 100 for c, v in raw.items()}`
};

fetch("results.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(start).catch(e=>{
  document.body.classList.remove("dull");
  $("say").textContent="The results didn't load. Open this page from the website, or run python -m http.server in this folder.";
  if(e)console.error(e);
});

function start(R){
const P=R.shoppers,N=P.length,X=Model.scale(P,R),best=R.k[R.settings.best_k],groups=best.groups,own=best.labels;
const main=best.centers.map(c=>[(c[0]-R.scaler.mean[0])/R.scaler.sd[0],(c[1]-R.scaler.mean[1])/R.scaler.sd[1]]);
const nick=g=>NICK[groups[g].key],money=v=>"$"+Math.round(v)+"K",raw=c=>[c[0]*R.scaler.sd[0]+R.scaler.mean[0],c[1]*R.scaler.sd[1]+R.scaler.mean[1]];
/* Fixed random numbers, so the scenes look the same on every visit. */
let seed=7;const fixed=()=>(seed=seed*16807%2147483647)/2147483647;
const luck=P.map(()=>[fixed(),fixed(),fixed(),fixed()]);
const place=[0,0,0,0,0],inGroup=own.map(g=>place[g]++);
const half=P.map((_,i)=>i).sort((a,b)=>luck[a][3]-luck[b][3]),coin=[];half.forEach((p,i)=>coin[p]=[i%2,i>>1]);

/* ---------- Text that comes from the results ---------- */
const RING=.8;
const byWins=R.ranking.first_place.map((w,g)=>({g,w})).sort((a,b)=>b.w-a.w),share=w=>Math.round(w/R.ranking.mixes*100)+"%";
const words={avgIncome:money(R.quality.averages.income),avgScore:Math.round(R.quality.averages.score),ringIncome:money(RING*R.scaler.sd[0]),ringScore:Math.round(RING*R.scaler.sd[1]),
  bestK:R.settings.best_k,resamples:R.settings.resamples,ari:R.reliability.mean.toFixed(2),wardMoved:R.second_opinion.hierarchical.moved,mixMoved:R.second_opinion.mixture.moved,
  border:R.border.length,rows:N,sil2:best.silhouette.toFixed(2),sil3:R.three_traits[R.settings.best_k].silhouette.toFixed(2),
  topName:nick(byWins[0].g),topWins:share(byWins[0].w),nextName:nick(byWins[1].g),nextWins:share(byWins[1].w)};
document.querySelectorAll("[data-v]").forEach(e=>e.textContent=words[e.dataset.v]);

/* ---------- Drawing ---------- */
const cv=$("dots"),ctx=cv.getContext("2d");let W=0,H=0,px=1;
function size(){px=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*px;cv.height=H*px;field=null}
const ball=PAL.map(c=>{
  const s=document.createElement("canvas");s.width=s.height=96;const g=s.getContext("2d");
  const glow=g.createRadialGradient(48,48,18,48,48,48);glow.addColorStop(0,c+"66");glow.addColorStop(1,c+"00");g.fillStyle=glow;g.fillRect(0,0,96,96);
  g.fillStyle=c;g.beginPath();g.arc(48,48,24,0,TAU);g.fill();
  const lit=g.createRadialGradient(40,38,1,48,48,25);lit.addColorStop(0,"rgba(255,255,255,.85)");lit.addColorStop(.35,"rgba(255,255,255,.12)");lit.addColorStop(1,"rgba(20,0,50,.28)");g.fillStyle=lit;g.beginPath();g.arc(48,48,24,0,TAU);g.fill();
  return s;
});
const text=(s,x,y,o={})=>{ctx.font=`${o.w||600} ${o.s||14}px ${getComputedStyle(document.body).fontFamily}`;ctx.textAlign=o.a||"left";ctx.textBaseline=o.b||"alphabetic";ctx.fillStyle=o.c||"#cdc9ea";ctx.fillText(s,x,y)};
const line=(a,b,c,d,o="rgba(255,255,255,.25)",w=1)=>{ctx.strokeStyle=o;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()};
const toward=(a,b,dt,k=7)=>CALM?b:a+(b-a)*(1-Math.exp(-dt*k));
const unit=()=>W<900?3.6:5.4;

/* Income across, spending score up. Shared by four slides. */
function plot(S,foot=0){
  const l=S.x+(W<900?26:44),r=S.x+S.w-10,t=S.y+14,b=S.y+S.h-(W<900?30:44)-foot;
  return{l,r,t,b,x:v=>l+(v-10)/130*(r-l),y:v=>b-v/100*(b-t)};
}
function axes(A){
  ctx.save();
  for(const v of[0,50,100]){line(A.l,A.y(v),A.r,A.y(v),v?"rgba(255,255,255,.13)":"rgba(255,255,255,.4)");text(v,A.l-8,A.y(v)+5,{a:"right",s:13})}
  for(const v of[20,60,100,140])text("$"+v+"K",A.x(v),A.b+18,{a:v===140?"right":"center",s:13});
  if(W>=900)text("Yearly income",(A.l+A.r)/2,A.b+38,{a:"center"});
  text("Spending score",A.l+8,A.t-1,{s:13});
  ctx.restore();
}
function crosses(A,centers,color,when=1){
  centers.forEach((c,i)=>{const[a,b]=raw(c),x=A.x(a),y=A.y(b),r=W<900?10:14;ctx.save();ctx.globalAlpha*=when;ctx.fillStyle="#fff";ctx.strokeStyle="#1b1145";ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle=PAL[color[i]];ctx.beginPath();ctx.arc(x,y,r*.55,0,TAU);ctx.fill();ctx.restore()});
}
const spot=(A,i,c,s=unit(),a=1)=>({x:A.x(P[i][1]),y:A.y(P[i][2]),s,c,a});

/* Rows of the spreadsheet, for the first and last picture. */
function sheet(S,cols){
  const rows=N/cols,cw=S.w/cols,rh=S.h/rows;
  return{cols,rows,cw,rh,at:i=>[S.x+(i/rows|0)*cw,S.y+i%rows*rh]};
}
function drawSheet(S,G,ink,rule,pad){
  const f=Math.min(13,G.rh*.72);
  for(let r=0;r<=G.rows;r++)line(S.x,S.y+r*G.rh,S.x+S.w,S.y+r*G.rh,rule);
  for(let c=0;c<=G.cols;c++)line(S.x+c*G.cw,S.y,S.x+c*G.cw,S.y+S.h,rule);
  if(f<8.5||G.cw<60)return;
  ctx.font=`${f}px ${pad?getComputedStyle(document.body).fontFamily:"Arial,sans-serif"}`;ctx.fillStyle=ink;ctx.textAlign="left";ctx.textBaseline="middle";
  P.forEach((p,i)=>{const[x,y]=G.at(i);ctx.fillText(G.cw<100?p.join(" "):`${p[0]},  ${p[1]},  ${p[2]}`,x+(pad||6),y+G.rh/2+.5)});
}
const desk=()=>({x:0,y:46,w:W,h:H-46});

/* ---------- The slides ---------- */
const slides=[...document.querySelectorAll(".slide")];let cur=-1,now=0,entered=0,field=null;
const sc={};

sc.dull={
  at(i){const S=desk(),G=sheet(S,W<700?5:10),[x,y]=G.at(i);return{x:x+G.cw/2,y:y+G.rh/2,s:4,c:own[i],a:0}},
  under(){const S=desk();drawSheet(S,sheet(S,W<700?5:10),"#333","#d5d5d5",0)}
};
sc["s-open"]={
  at(i,S,t){
    const[a,b,c]=luck[i],r=.22+.8*Math.sqrt(a),w=b*TAU+t*(.1+.16*(1-a)),k=Math.min(S.w*.47,S.h*.52);
    const x=Math.cos(w)*r,z=Math.sin(w)*r,y=(c-.5)*.75*(1.15-r*.6)+Math.sin(t*.8+b*9)*.03,d=2.6/(2.6+z);
    return{x:S.x+S.w/2+x*k*d*1.05,y:S.y+S.h/2+(z*.42+y)*k*d,s:unit()*1.65*d*d,c:own[i],a:Math.min(1,.45+d*.5),z};
  }
};

const ring={x:0,y:0};
sc["s-average"]={
  at(i,S){const near=Math.hypot(X[i][0]-ring.x,X[i][1]-ring.y)<=RING;return spot(plot(S),i,near?1:WHITE,unit()*(near?1.15:.9),near?1:.5)},
  under(S){
    const A=plot(S);axes(A);const[a,b]=raw([ring.x,ring.y]),x=A.x(a),y=A.y(b),rx=A.x(10+RING*R.scaler.sd[0])-A.l,ry=A.b-A.y(RING*R.scaler.sd[1]);
    ctx.fillStyle="rgba(255,216,77,.16)";ctx.strokeStyle="#ffd84d";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill();ctx.stroke();
    text("Your message",x,y-ry-9,{a:"center",c:"#ffd84d",w:700,s:15});
  },
  enter(){ring.x=ring.y=0;ringText()},
  drag(S,x,y){const A=plot(S);ring.x=((x-A.l)/(A.r-A.l)*130+10-R.scaler.mean[0])/R.scaler.sd[0];ring.y=((A.b-y)/(A.b-A.t)*100-R.scaler.mean[1])/R.scaler.sd[1];ring.x=Math.max(-1.8,Math.min(3,ring.x));ring.y=Math.max(-1.9,Math.min(1.9,ring.y));ringText()}
};
function ringText(){const n=X.filter(p=>Math.hypot(p[0]-ring.x,p[1]-ring.y)<=RING).length;$("inside").textContent=n;$("insideText").textContent=`of ${N} shoppers are inside the ring. ${N-n} are not.`}
$("ringBack").onclick=()=>{ring.x=ring.y=0;ringText()};

/* 100 coupons each way. Tesco's reported range is 15 to 20 used, the usual is 1 to 2. */
sc["s-firms"]={
  at(i,S){
    const F=coupons(S),b=i>=100,n=i%100,used=b?n<15?1:n<20?.6:0:n<1?1:n<2?.6:0;
    return{x:F.x(n%20),y:F.y(b,n/20|0),s:F.u*(used?.34:.22),c:used?1:WHITE,a:used||.3};
  },
  under(S){const F=coupons(S);[["Usual coupons: 1 or 2 used of every 100",0],["Tesco's coupons: 15 to 20 used of every 100",1]].forEach(([n,b])=>text(n,F.x(0)-F.u*.35,F.y(b,0)-F.u*.75,{c:"#fff",w:700,s:W<900?15:20}))}
};
function coupons(S){const u=Math.min(S.w/20,S.h/13),l=S.x+(S.w-u*20)/2+u/2,t=S.y+(S.h-u*12.6)/2+u*1.6;return{u,x:n=>l+n*u,y:(b,r)=>t+r*u+(b?u*7:0)}}

/* K-Means, live. Colors are matched to the final groups so they stay the same through the deck. */
const km={c:[],show:[],l:null,next:"assign",color:[],rounds:0,done:false,timer:0};
function match(centers){
  const all=[];centers.forEach((c,i)=>main.forEach((m,g)=>all.push([Math.hypot(c[0]-m[0],c[1]-m[1]),i,g])));
  const out=[],used=new Set();all.sort((a,b)=>a[0]-b[0]).forEach(([,i,g])=>{if(out[i]===undefined&&!used.has(g)){out[i]=g;used.add(g)}});return out;
}
const randomStart=(from,k)=>{const s=new Set();while(s.size<k)s.add(Math.random()*from.length|0);return[...s].map(i=>from[i].slice())};
function kmStop(){clearInterval(km.timer);km.timer=0;$("kmPlay").textContent="Play"}
function kmNew(play){
  kmStop();km.c=randomStart(X,R.settings.best_k);km.show=km.c.map(c=>c.slice());km.color=match(Model.settle(X,km.c).centers);km.l=null;km.next="assign";km.rounds=0;km.done=false;
  kmShow(0,"Five shoppers, picked at random, are the first centers.");if(play&&!CALM)kmPlay();
}
function kmShow(row,say){[...$("algo").children].forEach((d,i)=>d.classList.toggle("on",i===row));$("kmSay").textContent=say;$("kmStep").disabled=$("kmPlay").disabled=km.done}
function kmStep(){
  if(km.done)return;
  if(km.next==="assign"){
    const l=Model.assign(X,km.c),n=km.l?l.filter((g,i)=>g!==km.l[i]).length:N;km.l=l;
    if(!n){
      km.done=true;kmStop();const s=Model.spread(X,l,km.c),ok=s<best.inertia*1.005;
      kmShow(1,ok?`Settled after ${km.rounds} rounds. The total spread is ${s.toFixed(1)}, as tight as Python's best of ${R.settings.starts} tries.`:`Settled, but stuck. The spread is ${s.toFixed(1)} and Python's best of ${R.settings.starts} tries is ${best.inertia.toFixed(1)}. Try a new start.`);return;
    }
    km.next="move";km.rounds++;kmShow(2,`Round ${km.rounds}: ${n} ${n===1?"shopper joins a new center":"shoppers join a new center"}.`);
  }else{km.c=Model.move(X,km.l,km.c);km.next="assign";kmShow(3,`Round ${km.rounds}: the centers move. Spread is now ${Model.spread(X,km.l,km.c).toFixed(1)}.`)}
}
function kmPlay(){if(km.timer){kmStop();return}$("kmPlay").textContent="Pause";km.timer=setInterval(kmStep,850)}
$("kmPlay").onclick=kmPlay;$("kmStep").onclick=()=>{kmStop();kmStep()};$("kmNew").onclick=()=>kmNew(true);
sc["s-kmeans"]={
  at(i,S){return spot(plot(S),i,km.l?km.color[km.l[i]]:WHITE,unit(),km.l?1:.6)},
  under(S,dt){
    const A=plot(S);axes(A);km.show=km.show.map((c,i)=>c.map((v,j)=>toward(v,km.c[i][j],dt)));
    if(km.l)P.forEach((p,i)=>{const g=km.l[i],[a,b]=raw(km.show[g]);line(A.x(p[1]),A.y(p[2]),A.x(a),A.y(b),PAL[km.color[g]]+"55")});
  },
  over(S){crosses(plot(S),km.show,km.color)},
  enter(){kmNew(true)},leave:kmStop
};

let k=R.settings.best_k;
const ks=Object.keys(R.k),tall=Math.max(...ks.map(i=>R.k[i].silhouette));
$("cols").innerHTML=ks.map(i=>`<button data-k="${i}" aria-label="${i} groups, silhouette ${R.k[i].silhouette.toFixed(2)}"><em>${R.k[i].silhouette.toFixed(2)}</em><i style="height:${R.k[i].silhouette/tall*72}%"></i>${i}</button>`).join("");
function setK(n){
  k=n;document.querySelectorAll("#cols button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.k===k));
  const s=R.k[k].silhouette.toFixed(2),small=Math.min(...R.k[k].groups.map(g=>g.n));
  $("countSay").textContent=k===R.settings.best_k?`${k} groups score ${s}, the best of the nine options, and each one is easy to describe.`:k<R.settings.best_k?`${k} groups score ${s}. Shoppers who behave differently are lumped together.`:`${k} groups score ${s}. Good groups start to split, and the smallest has only ${small} people.`;
}
$("cols").onclick=e=>{const b=e.target.closest("button");if(b)setK(+b.dataset.k)};
sc["s-count"]={
  at(i,S){const m=R.k[k];return spot(plot(S),i,m.slots[m.labels[i]])},
  under(S){const A=plot(S),m=R.k[k];axes(A);P.forEach((p,i)=>{const c=m.centers[m.labels[i]];line(A.x(p[1]),A.y(p[2]),A.x(c[0]),A.y(c[1]),PAL[m.slots[m.labels[i]]]+"55")})},
  enter(){setK(R.settings.best_k)}
};

/* Meet the five, in three dimensions. */
let picked=1,yaw=.6,tilt=.42,turning=true;
function chips(id){$(id).innerHTML=groups.map((g,i)=>`<button class="btn" data-g="${i}" style="--c:${PAL[i]}"><i></i>${nick(i)}</button>`).join("");$(id).onclick=e=>{const b=e.target.closest("button");if(b)pick(+b.dataset.g)}}
function pick(g){
  picked=g;const G=groups[g],plan=R.plan.groups[G.key];
  document.querySelectorAll("#pickMeet button,#pickMall button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.g===g));
  $("who").style.setProperty("--c",PAL[g]);$("planBox").style.setProperty("--c",PAL[g]);
  $("who").innerHTML=`<h3>${nick(g)}</h3><div class="data">${G.name}, ${G.n} shoppers</div><div class="trio"><div><strong>${Math.round(G.age.mean)}</strong>average age</div><div><strong>${money(G.income.mean)}</strong>income</div><div><strong>${Math.round(G.score.mean)}</strong>spending score</div></div><p>${plan.why}</p>`;
  $("planBox").innerHTML=`<h3>${plan.goal}</h3><div class="data">${nick(g)}, ${G.n} shoppers</div><dl><dt>Say</dt><dd>${plan.message}</dd><dt>Reach them by</dt><dd>${plan.channel}</dd><dt>Put ads</dt><dd>${plan.ad}</dd><dt>Open</dt><dd>${plan.store}</dd><dt>Measure</dt><dd>${plan.measure}</dd></dl>`;
}
chips("pickMeet");chips("pickMall");
function cube(S,a,b,c){
  const s=Math.min(S.w*.31,S.h*.27),ca=Math.cos(yaw),sa=Math.sin(yaw),x=a*ca-c*sa,z=a*sa+c*ca,ct=Math.cos(tilt),st=Math.sin(tilt),y=b*ct-z*st,q=b*st+z*ct,d=4/(4+q);
  return[S.x+S.w/2+x*s*d,S.y+S.h*.57-y*s*d,d,q];
}
const in3=i=>[(P[i][1]-76)/61,(P[i][0]-44)/26,(P[i][2]-50)/50];
sc["s-meet"]={
  at(i,S){const[x,y,d,z]=cube(S,...in3(i)),on=own[i]===picked;return{x,y,s:unit()*1.2*d*d*(on?1.25:.8),c:own[i],a:on?1:.3,z}},
  under(S,dt){
    if(turning&&!CALM)yaw+=dt*.16;
    const v=[-1,1],e=(a,b)=>{const p=cube(S,...a),q=cube(S,...b);line(p[0],p[1],q[0],q[1],"rgba(255,255,255,.2)")};
    for(const a of v)for(const b of v){e([-1,a,b],[1,a,b]);e([a,-1,b],[a,1,b]);e([a,b,-1],[a,b,1])}
    for(let g=-.5;g<1;g+=.5){e([g,-1,-1],[g,-1,1]);e([-1,-1,g],[1,-1,g])}
    [["More income",1.12,-1,0],["Higher score",0,-1,1.12],["Older",-1,1.13,-1]].forEach(([s,...p])=>{const q=cube(S,...p);text(s,q[0],q[1],{a:"center",c:"#fff",s:W<900?13:15})});
  },
  over(S){const c=groups[picked],q=cube(S,(c.income.mean-76)/61,(c.age.mean-44)/26,(c.score.mean-50)/50);text(nick(picked),q[0],q[1]-(W<900?34:54),{a:"center",c:"#fff",w:800,s:W<900?16:21})},
  enter(){turning=true;pick(picked)},
  drag(S,x,y,dx,dy){turning=false;yaw-=dx*.008;tilt=Math.max(.05,Math.min(1.2,tilt+dy*.006))}
};

/* Try a shopper. The visitor's own dot is drawn on top of the 200. */
const you={x:75,y:65,sx:75,sy:65};
function land(){
  you.x=+$("youIncome").value;you.y=+$("youScore").value;const m=Model.closest(you.x,you.y,R),tie=m.closeness>R.settings.border;
  $("youIncome").nextElementSibling.textContent="$"+you.x+"K";$("youScore").nextElementSibling.textContent=you.y;
  $("youSay").style.setProperty("--c",PAL[m.group]);
  $("youSay").innerHTML=`<h3>${nick(m.group)}</h3><div class="data">${groups[m.group].name}</div><p>${tie?`It's a close call. The ${nick(m.next)} are almost as near.`:m.closeness<.4?"A clear match, deep inside the group.":`A fair match. The next closest group is the ${nick(m.next)}.`}</p>`;
}
$("youIncome").oninput=$("youScore").oninput=land;
sc["s-you"]={
  at(i,S){return spot(plot(S),i,own[i],unit(),.6)},
  under(S,dt){
    const A=plot(S),m=Model.closest(you.x,you.y,R);axes(A);you.sx=toward(you.sx,you.x,dt,12);you.sy=toward(you.sy,you.y,dt,12);
    [m.next,m.group].forEach((g,i)=>{const q=best.centers[g];ctx.setLineDash(i?[]:[5,7]);line(A.x(you.sx),A.y(you.sy),A.x(q[0]),A.y(q[1]),PAL[g],i?4:2);ctx.setLineDash([])});
  },
  over(S){
    const A=plot(S);R.border.forEach(i=>{ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(A.x(P[i][1]),A.y(P[i][2]),unit()*1.9,0,TAU);ctx.stroke()});crosses(A,main,[0,1,2,3,4],.75);
    const x=A.x(you.sx),y=A.y(you.sy);ctx.fillStyle="#fff";ctx.beginPath();ctx.roundRect(x-25,y-15,50,30,15);ctx.fill();text("You",x,y+6,{a:"center",c:"#0b3547",w:800,s:17});
  },
  enter:land,
  drag(S,x,y){const A=plot(S);$("youIncome").value=(x-A.l)/(A.r-A.l)*130+10;$("youScore").value=(A.b-y)/(A.b-A.t)*100;land()}
};

/* Shake: a resample and a fresh K-Means in the browser. */
const sh={l:own,show:main,c:main,times:P.map(()=>1),moved:[],runs:[],at:-9};
function shake(){
  const rows=P.map(()=>Math.random()*N|0),B=rows.map(i=>X[i]);let win=null;
  for(let i=0;i<10;i++){const m=Model.settle(B,randomStart(B,5)),s=Model.spread(B,m.labels,m.centers);if(!win||s<win.s)win={...m,s}}
  const to=match(win.centers),c=[];to.forEach((g,i)=>c[g]=win.centers[i]);
  sh.c=c;sh.l=Model.assign(X,c);sh.times=P.map(()=>0);rows.forEach(i=>sh.times[i]++);sh.moved=P.map((_,i)=>i).filter(i=>sh.l[i]!==own[i]);sh.at=now;
  const a=Model.agreement(own,sh.l);sh.runs.push(a);$("agree").textContent=a.toFixed(2);
  $("agreeText").textContent=`agreement. ${sh.moved.length===0?"Nobody":sh.moved.length+" of "+N} switched groups.`;$("shake").textContent="Shake it again";
}
$("shake").onclick=shake;
sc["s-shake"]={
  at(i,S,t){
    const o=spot(plot(S,W<900?46:64),i,sh.l[i],unit()*(.75+.22*Math.min(sh.times[i],3)),sh.times[i]?1:.45),q=CALM?0:Math.max(0,1-(now-sh.at)/.7);
    o.x+=Math.sin(now*52+i*7)*q*16;o.y+=Math.cos(now*47+i*5)*q*16;return o;
  },
  under(S,dt){
    const f=W<900?46:64,A=plot(S,f);axes(A);sh.show=sh.show.map((c,i)=>c.map((v,j)=>toward(v,sh.c[i][j],dt,5)));
    const y=S.y+S.h-(W<900?6:12),x=v=>A.l+(Math.max(.85,v)-.85)/.15*(A.r-A.l);
    line(A.l,y,A.r,y,"rgba(255,255,255,.35)");R.reliability.all.forEach(v=>line(x(v),y-13,x(v),y,"rgba(255,255,255,.4)",2));
    sh.runs.slice(-12).forEach((v,i,a)=>{ctx.fillStyle="#ffd84d";ctx.globalAlpha*=i===a.length-1?1:.6;ctx.beginPath();ctx.arc(x(v),y-6,i===a.length-1?7:4,0,TAU);ctx.fill();ctx.globalAlpha/=i===a.length-1?1:.6});
    text(W<900?"0.85 to 1":"0.85",A.l,y-20,{s:13});text("Lines are Python's runs, yellow is yours",A.r,y-20,{a:"right",s:13});
  },
  over(S){const A=plot(S,W<900?46:64);crosses(A,sh.show,[0,1,2,3,4]);if(now-sh.at>.7)sh.moved.forEach(i=>{ctx.strokeStyle="#fff";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(A.x(P[i][1]),A.y(P[i][2]),unit()*2.1,0,TAU);ctx.stroke()})},
  enter(){Object.assign(sh,{l:own,show:main,c:main,times:P.map(()=>1),moved:[],runs:[]});$("agree").textContent="1.00";$("agreeText").textContent="agreement, before any shaking.";$("shake").textContent="Shake the data";if(!CALM)sh.timer=setTimeout(shake,1500)},
  leave(){clearTimeout(sh.timer)}
};

/* The race. */
const LABEL={size:"Group size",potential:"Room to grow",reach:"Ease of reach",confidence:"Confidence"};
let w={...R.ranking.weights},goal=[],shown=[0,0,0,0,0];
$("weights").innerHTML=Object.keys(LABEL).map(c=>`<label class="sl"><span>${LABEL[c]}</span><input type="range" data-w="${c}" min="0" max="100" step="5"><output></output></label>`).join("");
function weigh(){
  goal=Model.totals(R.scorecard,w);document.querySelectorAll("[data-w]").forEach(e=>{e.value=w[e.dataset.w];e.nextElementSibling.textContent=w[e.dataset.w]});
  const o=goal.map((v,g)=>({v,g})).sort((a,b)=>b.v-a.v),all=Object.values(w).some(Boolean);
  $("raceSay").innerHTML=all?`The <b>${nick(o[0].g)}</b> lead with ${o[0].v.toFixed(0)} points. The ${nick(o[1].g)} ${o[0].v-o[1].v<6?"are close behind":"come second"} with ${o[1].v.toFixed(0)}.`:"Give at least one thing some weight to start the race.";
}
$("weights").oninput=e=>{w[e.target.dataset.w]=+e.target.value;weigh()};
$("wBack").onclick=()=>{w={...R.ranking.weights};weigh()};$("wEven").onclick=()=>{Object.keys(w).forEach(c=>w[c]=25);weigh()};
const track=S=>({l:S.x+20,r:S.x+S.w-(W<900?46:70),lane:S.h/5});
sc["s-race"]={
  at(i,S,t){const T=track(S),g=own[i],j=inGroup[i],u=Math.min(T.lane*.036,(T.r-T.l)*.0062),r=Math.sqrt(j+.5)*u,a=j*2.39996+(CALM?0:t*.25);return{x:T.l+shown[g]/100*(T.r-T.l)+Math.cos(a)*r*1.25,y:S.y+T.lane*(g+.6)+Math.sin(a)*r,s:u*1.0,c:g,a:1}},
  under(S,dt){
    const T=track(S),lead=goal.indexOf(Math.max(...goal));shown=shown.map((v,g)=>toward(v,goal[g],dt,4));
    groups.forEach((G,g)=>{const y=S.y+T.lane*(g+.6);line(T.l,y,T.r,y,PAL[g]+"66",g===lead?4:2);text(nick(g),T.l,S.y+T.lane*g+(W<900?13:18),{c:g===lead?"#fff":"#cdc9ea",w:g===lead?800:600,s:W<900?14:17});
      text(goal[g].toFixed(0),S.x+S.w,y+8,{a:"right",c:"#fff",w:800,s:W<900?20:30})});
  },
  enter(){shown=[0,0,0,0,0];w={...R.ranking.weights};weigh()}
};

/* The mall, drawn from above at an angle. */
function iso(S,x,y,z=0){const u=Math.min(S.w/24.8,S.h/15.6);return[S.x+S.w/2+(x-y+.3)*u,S.y+S.h/2+(x+y-12.3)*u*.56-z*u+u*.4]}
function slab(S,x,y,a,b,z,h,top,side){
  const p=(i,j,q)=>iso(S,i,j,q),poly=(c,v)=>{ctx.fillStyle=c;ctx.beginPath();v.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();ctx.fill()};
  poly(side,[p(x,y+b,z),p(x+a,y+b,z),p(x+a,y+b,z-h),p(x,y+b,z-h)]);poly(side,[p(x+a,y,z),p(x+a,y+b,z),p(x+a,y+b,z-h),p(x+a,y,z-h)]);poly(top,[p(x,y,z),p(x+a,y,z),p(x+a,y+b,z),p(x,y+b,z)]);
}
const lift=[0,0,0,0,0];
sc["s-mall"]={
  at(i,S,t){
    const g=own[i],[,x,y,a,b]=ROOMS[g],[p,q,r,s]=luck[i],v=CALM?0:t*(.12+r*.2),m=.45;
    const X0=x+m+(a-2*m)*(.5+.5*Math.sin(v+p*TAU)*(.35+.65*q)),Y0=y+m+(b-2*m)*(.5+.5*Math.cos(v*.83+s*TAU)*(.35+.65*p)),[u,w]=iso(S,X0,Y0,.18+lift[g]);
    return{x:u,y:w-3,s:unit()*(g===picked?1.15:.85),c:g,a:g===picked?1:.75,z:-(X0+Y0)};
  },
  under(S,dt){
    slab(S,-.6,-.6,13.2,13.8,-.1,.5,"#0e5058","#08282e");
    ROOMS.forEach(([n,x,y,a,b],g)=>{const on=g===picked;lift[g]=toward(lift[g],on?.9:0,dt);slab(S,x,y,a,b,.18+lift[g],.28+lift[g],mix(PAL[g],on?.55:.24),mix(PAL[g],on?.4:.16))});
  },
  over(S){ROOMS.forEach(([n,x,y,a,b],g)=>{const f=W<900?12:15,[u,v]=iso(S,x+a/2,y+b/2,.2+lift[g]+(W<900?.9:.8));ctx.font=`700 ${f}px ${getComputedStyle(document.body).fontFamily}`;const l=ctx.measureText(n).width+16;ctx.fillStyle=g===picked?"#fff":"rgba(6,28,34,.82)";ctx.beginPath();ctx.roundRect(u-l/2,v-f,l,f*1.75,f);ctx.fill();text(n,u,v+f*.32,{a:"center",c:g===picked?"#0b3a40":"#fff",w:700,s:f})})},
  enter(){pick(picked)},
  tap(S,x,y){let b=0,far=1e9;ROOMS.forEach(([,a,c,d,e],g)=>{const[u,v]=iso(S,a+d/2,c+e/2,.2),q=Math.hypot(u-x,(v-y)*1.6);if(q<far){far=q;b=g}});if(far<S.w*.25)pick(b)}
};
function mix(c,a){const n=parseInt(c.slice(1),16),b=[11,58,64];return`rgb(${[n>>16,n>>8&255,n&255].map((v,i)=>Math.round(v*a+b[i]*(1-a)))})`}

/* The coin flip: one dot for each person the test needs. */
let need=0;
function setLift(){const v=+$("lift").value;need=Model.sampleSize(.02,v/100);$("liftOut").textContent=v+"%";$("need").textContent=need.toLocaleString("en-US");field=null}
$("lift").oninput=setLift;
function halves(S){const gap=W<900?16:30,wd=(S.w-gap)/2,top=S.y+30,h=S.h-34,cell=Math.sqrt(wd*h/need),cols=Math.max(10,Math.floor(wd/cell)),step=wd/cols;return{wd,top,h,cols,step:Math.min(step,h/Math.ceil(need/cols)),x:s=>S.x+s*(wd+gap)}}
sc["s-coin"]={
  at(i,S){const F=halves(S),[s,n]=coin[i],z=Math.max(F.step,W<900?3.4:5);return{x:F.x(s)+(n%10+.5)*z,y:F.top+((n/10|0)+.5)*z,s:Math.max(z*.42,1.8),c:own[i],a:1}},
  under(S){
    const F=halves(S);["Sees the offer","No offer"].forEach((n,s)=>text(n,F.x(s),S.y+18,{c:"#fff",w:700,s:W<900?15:18}));
    const key=[S.w,S.h,need].join();
    if(!field||field.key!==key){
      const c=document.createElement("canvas");c.width=S.w*px;c.height=S.h*px;c.key=key;const g=c.getContext("2d");g.scale(px,px);g.fillStyle="rgba(255,255,255,.34)";const r=Math.max(F.step*.6,.7),z=Math.max(F.step,W<900?3.4:5)*10;
      for(let s=0;s<2;s++)for(let n=0;n<need;n++){const x=n%F.cols*F.step,y=(n/F.cols|0)*F.step;if(x<z&&y<z)continue;g.fillRect(F.x(s)-S.x+x,F.top-S.y+y,r,r)}
      field=c;
    }
    ctx.drawImage(field,S.x,S.y,S.w,S.h);
  },
  enter(){$("lift").value=3;setLift()}
};

/* The code. The dots spell "py". */
const letters=(()=>{
  const c=document.createElement("canvas");c.width=240;c.height=200;const g=c.getContext("2d");g.font="800 170px Arial,sans-serif";g.textAlign="center";g.fillText("py",120,125);
  const d=g.getImageData(0,0,240,200).data,all=[];for(let y=0;y<200;y+=3)for(let x=0;x<240;x+=3)if(d[(y*240+x)*4+3]>128)all.push([x,y]);
  /* Spread the dots evenly: each next dot takes the free place farthest from the others. */
  const out=[all[0]],far=all.map(()=>1e9);while(out.length<N){const l=out[out.length-1];let b=0;all.forEach((p,i)=>{far[i]=Math.min(far[i],Math.hypot(p[0]-l[0],p[1]-l[1]));if(far[i]>far[b])b=i});out.push(all[b])}
  return out.sort((a,b)=>a[0]-b[0]);
})();
const across=own.map((g,i)=>i).sort((a,b)=>own[a]-own[b]),seat=[];across.forEach((p,i)=>seat[p]=i);
sc["s-code"]={
  at(i,S,t){const[x,y]=letters[seat[i]],u=Math.min(S.w/230,S.h/185),b=CALM?0:Math.sin(t*1.6+x*.03)*3;return{x:S.x+S.w/2+(x-120)*u,y:S.y+S.h/2+(y-100)*u+b,s:Math.max(2.2,3.6*u),c:own[i],a:1}},
  enter(){showCode($("tabs").querySelector("[aria-pressed=true]")?.textContent||Object.keys(CODE)[0])}
};
function paint(s){
  const esc=t=>t.replace(/&/g,"&amp;").replace(/</g,"&lt;");
  return s.split(/("""[\s\S]*?"""|"[^"\n]*"|#.*|\b(?:def|return|for|in|import|from|if|else)\b|\b\d+\b|\b[a-zA-Z_]\w*(?=\())/).map((t,i)=>i%2?`<span class="${t.startsWith('"""')||t[0]==="#"?"c":t[0]==='"'?"s":/^\d/.test(t)?"o":/^(def|return|for|in|import|from|if|else)$/.test(t)?"k":"n"}">${esc(t)}</span>`:esc(t)).join("");
}
function showCode(n){$("code").innerHTML=paint(CODE[n]);$("code").scrollTop=$("code").scrollLeft=0;$("tabs").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.textContent===n))}
$("tabs").innerHTML=Object.keys(CODE).map(n=>`<button class="btn">${n}</button>`).join("");$("tabs").onclick=e=>{const b=e.target.closest("button");if(b)showCode(b.textContent)};

const first=R.ranking.totals.indexOf(Math.max(...R.ranking.totals)),second=R.ranking.totals.map((v,g)=>({v,g})).sort((a,b)=>b.v-a.v)[1].g;
$("endPick").textContent=`Start with the ${nick(first)}`;
$("endWhy").textContent=`${groups[first].n} people with an average income of ${money(groups[first].income.mean)} and a spending score of just ${Math.round(groups[first].score.mean)}. Ask what holds them back, then test one message. The ${nick(second)} are a close second.`;
const endCols=S=>S.w<480?10:5;
sc["s-end"]={
  at(i,S){const G=sheet(S,endCols(S)),[x,y]=G.at(i);return{x:x+(endCols(S)===5?13:G.cw/2),y:y+G.rh/2,s:Math.min(5,G.rh*.32),c:own[i],a:1}},
  under(S){drawSheet(S,sheet(S,endCols(S)),"#e6e3f8","rgba(255,255,255,.16)",26)}
};
$("again").onclick=()=>go(0);

/* ---------- Moving the dots ---------- */
const dot=P.map((_,i)=>({...sc.dull.at(i),z:0})),seen=dot.map(d=>({...d}));let from=dot,scene=sc.dull,move=1.25,box={x:0,y:0,w:1,h:1},last=0,old=null,clock=0;
function stand(next){from=seen.map(d=>({...d}));old=scene===sc.dull?scene:null;scene=next;entered=now}
const ease=u=>u<.5?4*u*u*u:1-(-2*u+2)**3/2;
function frame(ms){
  requestAnimationFrame(frame);if(document.hidden)return;
  const dt=Math.min(.05,(ms-last)/1e3||0);last=ms;now+=dt;if(!CALM)clock+=dt;
  if(cur>=0){const r=slides[cur].querySelector(".stage").getBoundingClientRect();box={x:r.left,y:r.top,w:r.width,h:r.height}}
  ctx.setTransform(px,0,0,px,0,0);ctx.clearRect(0,0,W,H);
  const age=now-entered,fade=CALM?1:Math.max(0,Math.min(1,(age-.55)/.6));
  if(scene===sc.dull){scene.under();return}
  if(old&&age<.5){ctx.globalAlpha=1-age/.5;old.under();ctx.globalAlpha=1}
  ctx.globalAlpha=fade;scene.under?.(box,dt);ctx.globalAlpha=1;
  for(let i=0;i<N;i++){
    const to=scene.at(i,box,clock),f=from[i],o=seen[i],u=CALM?1:ease(Math.max(0,Math.min(1,(age-luck[i][3]*.4)/.95))),bend=Math.sin(u*Math.PI)*(luck[i][0]-.5)*140;
    o.x=f.x+(to.x-f.x)*u+bend*.6;o.y=f.y+(to.y-f.y)*u+bend;o.s=f.s+(to.s-f.s)*u;o.a=f.a+(to.a-f.a)*u;o.c=u>.45?to.c:f.c;o.z=to.z||0;
  }
  const order=scene.at(0,box,clock).z===undefined?null:seen.map((_,i)=>i).sort((a,b)=>seen[b].z-seen[a].z);
  for(let j=0;j<N;j++){const o=seen[order?order[j]:j],s=o.s*4;ctx.globalAlpha=Math.max(0,Math.min(1,o.a));ctx.drawImage(ball[o.c],o.x-s/2,o.y-s/2,s,s)}
  if(hot>=0){const o=seen[hot];ctx.globalAlpha=1;ctx.strokeStyle="#fff";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(o.x,o.y,o.s+5,0,TAU);ctx.stroke();$("tip").style.left=Math.max(8,Math.min(W-$("tip").offsetWidth-8,o.x-$("tip").offsetWidth/2))+"px";$("tip").style.top=Math.max(8,o.y-o.s-48)+"px"}
  ctx.globalAlpha=fade;scene.over?.(box);ctx.globalAlpha=1;
}

/* ---------- Getting around ---------- */
let typing=0;
function say(s){
  clearInterval(typing);const e=$("say");e.setAttribute("aria-label",s);if(CALM){e.textContent=s;return}
  let n=0;e.textContent="";typing=setInterval(()=>{e.textContent=s.slice(0,n+=3);if(n>=s.length)clearInterval(typing)},16);
}
$("steps").innerHTML=slides.map((s,i)=>`<button aria-label="Slide ${i+1}: ${s.querySelector("h1,h2").textContent}" style="--c:${PAL[i%5]}"></button>`).join("");
[...$("steps").children].forEach((b,i)=>b.onclick=()=>go(i));
function wake(){if(document.body.classList.contains("dull")){clearTimeout(opening);document.body.classList.remove("dull");go(0)}}
function go(n){
  n=Math.max(0,Math.min(slides.length-1,n));if(n===cur)return;
  if(cur>=0){slides[cur].classList.remove("on");sc[slides[cur].id].leave?.()}
  cur=n;hot=-1;$("tip").classList.remove("on");const s=slides[n];s.scrollTop=0;s.classList.add("on");document.body.style.backgroundColor=s.dataset.bg;$("light").style.backgroundColor=s.dataset.light;
  [...$("steps").children].forEach((b,i)=>{b.classList.toggle("done",i<=n);b.toggleAttribute("aria-current",i===n)});
  $("count").textContent=`${n+1} / ${slides.length}`;$("prev").disabled=n===0;$("prev").style.opacity=n?1:.35;
  stand(sc[s.id]);sc[s.id].enter?.();say(s.dataset.say);
}
$("next").onclick=()=>cur===slides.length-1?go(0):go(cur+1);$("prev").onclick=()=>go(cur-1);$("start").onclick=wake;
addEventListener("keydown",e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(document.body.classList.contains("dull")){if(["ArrowRight","PageDown"," ","Enter"].includes(e.key)){e.preventDefault();wake()}return}
  const t=e.target;if(t.type==="range"||t.id==="code"&&e.key.startsWith("Arrow"))return;
  if(e.key==="ArrowRight"||e.key==="PageDown"||e.key===" "&&t.tagName!=="BUTTON"){e.preventDefault();go(cur+1)}
  if(e.key==="ArrowLeft"||e.key==="PageUp"){e.preventDefault();go(cur-1)}
});

/* Pointing at a dot, dragging on a stage, tapping a room, and swiping between slides. */
let hot=-1,held=null;
const inside=e=>e.clientX>=box.x&&e.clientX<=box.x+box.w&&e.clientY>=box.y&&e.clientY<=box.y+box.h&&!e.target.closest("button,a,input,.code,header,footer");
function point(e){
  let b=-1,far=e.pointerType==="touch"?22:15;if(inside(e)&&now-entered>1.2&&scene!==sc["s-firms"])seen.forEach((o,i)=>{const d=Math.hypot(o.x-e.clientX,o.y-e.clientY);if(o.a>.2&&d<far){far=d;b=i}});
  hot=b;const p=P[b];$("tip").classList.toggle("on",b>=0);if(b>=0)$("tip").textContent=`Age ${p[0]}, earns $${p[1]}K, spending score ${p[2]}`;
}
addEventListener("pointerdown",e=>{held=null;if(cur<0)return;const s=scene;held={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,on:inside(e),range:e.target.closest("input,.code")};if(held.on&&(s===sc["s-average"]||s===sc["s-you"]))s.drag(box,e.clientX,e.clientY,0,0)});
addEventListener("pointermove",e=>{
  if(cur<0)return;
  if(held&&e.buttons&&held.on&&scene.drag){scene.drag(box,e.clientX,e.clientY,e.clientX-held.x,e.clientY-held.y);held.x=e.clientX;held.y=e.clientY;hot=-1;$("tip").classList.remove("on")}
  else if(e.pointerType!=="touch")point(e);
  if(cur>=0)document.body.style.cursor=inside(e)&&(scene.drag?(held?"grabbing":"grab"):scene.tap?"pointer":"")||"";
});
addEventListener("pointerup",e=>{if(!held)return;const dx=e.clientX-held.x0,dy=e.clientY-held.y0;if(held.on&&Math.hypot(dx,dy)<8){scene.tap?.(box,e.clientX,e.clientY);if(e.pointerType==="touch")point(e)}held=null});
let touch=null;
addEventListener("touchstart",e=>{const t=e.touches[0];touch=e.target.closest("input,.code,.algo,[data-touch]")?null:[t.clientX,t.clientY]},{passive:true});
addEventListener("touchend",e=>{if(!touch||cur<0)return;const t=e.changedTouches[0],dx=t.clientX-touch[0],dy=t.clientY-touch[1];touch=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.6)go(cur+(dx<0?1:-1))});

addEventListener("resize",size);size();requestAnimationFrame(frame);
let opening=setTimeout(wake,CALM?0:1500);
if(location.hash){const n=+location.hash.slice(1);if(n>0){clearTimeout(opening);document.body.classList.remove("dull");go(n-1)}}
}
