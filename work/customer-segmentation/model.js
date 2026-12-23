/* The page's own math, kept apart so the tests can compare it with Python. */
const Model={
  /* The closest of the five groups to one shopper, on the same scale the model used. */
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
