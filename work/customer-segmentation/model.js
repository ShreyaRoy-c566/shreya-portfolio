/* The page's own math, kept apart from the drawing so the tests can compare it with Python. */
const Model={
  /* Puts income and score on the same scale the Python model used. */
  scale(shoppers,r){
    return shoppers.map(s=>[(s[1]-r.scaler.mean[0])/r.scaler.sd[0],(s[2]-r.scaler.mean[1])/r.scaler.sd[1]]);
  },
  /* One K-Means step, part 1: every shopper joins the nearest center. */
  assign(X,centers){
    return X.map(p=>{
      let best=0,far=Infinity;
      centers.forEach((c,i)=>{const d=(p[0]-c[0])**2+(p[1]-c[1])**2;if(d<far){far=d;best=i}});
      return best;
    });
  },
  /* One K-Means step, part 2: every center moves to the middle of its group. */
  move(X,labels,centers){
    return centers.map((c,i)=>{
      let n=0,x=0,y=0;
      X.forEach((p,j)=>{if(labels[j]===i){n++;x+=p[0];y+=p[1]}});
      return n?[x/n,y/n]:c;
    });
  },
  /* K-Means to the end, from the given centers. */
  settle(X,centers){
    let labels=Model.assign(X,centers);
    for(let i=0;i<100;i++){
      centers=Model.move(X,labels,centers);
      const next=Model.assign(X,centers);
      if(next.every((g,j)=>g===labels[j]))break;
      labels=next;
    }
    return{labels,centers};
  },
  /* Total squared distance from each shopper to their center. Lower means tighter groups. */
  spread(X,labels,centers){
    return X.reduce((a,p,j)=>a+(p[0]-centers[labels[j]][0])**2+(p[1]-centers[labels[j]][1])**2,0);
  },
  /* Adjusted Rand index: how far two groupings agree. 1 is identical, about 0 is chance. */
  agreement(a,b){
    const pairs=n=>n*(n-1)/2,cell={},row={},col={};
    a.forEach((x,i)=>{const y=b[i];cell[x+"_"+y]=(cell[x+"_"+y]||0)+1;row[x]=(row[x]||0)+1;col[y]=(col[y]||0)+1});
    const sum=o=>Object.values(o).reduce((t,n)=>t+pairs(n),0),r=sum(row),c=sum(col),expected=r*c/pairs(a.length);
    return(sum(cell)-expected)/((r+c)/2-expected);
  },
  /* The closest group to one shopper, and how near the next one is. Closeness near 1 means it is almost a tie. */
  closest(income,score,r){
    const z=(x,i)=>(x-r.scaler.mean[i])/r.scaler.sd[i],best=r.k[r.settings.best_k];
    const far=best.centers.map((c,g)=>({g,d:Math.hypot(z(income,0)-z(c[0],0),z(score,1)-z(c[1],1))})).sort((a,b)=>a.d-b.d);
    return{group:far[0].g,next:far[1].g,closeness:far[0].d/far[1].d};
  },
  /* Weighted average of the four scores for each group. */
  totals(card,weights){
    const keys=Object.keys(card),sum=keys.reduce((a,k)=>a+weights[k],0)||1;
    return card[keys[0]].map((_,g)=>keys.reduce((a,k)=>a+card[k][g]*weights[k],0)/sum);
  },
  /* People needed in each half to detect a change from rate a to rate b (two-sided 5% test, 80% power). */
  sampleSize(a,b){
    const za=1.959964,zb=.841621,m=(a+b)/2;
    return Math.ceil((za*Math.sqrt(2*m*(1-m))+zb*Math.sqrt(a*(1-a)+b*(1-b)))**2/(a-b)**2);
  }
};
if(typeof module!=="undefined")module.exports=Model;
