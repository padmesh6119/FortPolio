/* ══ TARGET CURSOR ══ */
(function(){
  const wrap=document.getElementById('tcW'),dot=document.getElementById('tcD');
  const corners=[document.getElementById('tcTL'),document.getElementById('tcTR'),document.getElementById('tcBR'),document.getElementById('tcBL')];
  const CS=12,BW=3;let spinTl=null,activeTarget=null,snapTgt=null;
  gsap.set(wrap,{xPercent:-50,yPercent:-50,x:window.innerWidth/2,y:window.innerHeight/2,opacity:0});
  window.addEventListener('mousemove',()=>gsap.to(wrap,{opacity:1,duration:.3}),{once:true});
  function spin(){if(spinTl)spinTl.kill();spinTl=gsap.timeline({repeat:-1}).to(wrap,{rotation:'+=360',duration:2,ease:'none'});}
  spin();
  window.addEventListener('mousemove',e=>gsap.to(wrap,{x:e.clientX,y:e.clientY,duration:.1,ease:'power3.out'}));
  window.addEventListener('mousedown',()=>{gsap.to(dot,{scale:.7,duration:.2});gsap.to(wrap,{scale:.9,duration:.15});});
  window.addEventListener('mouseup',()=>{gsap.to(dot,{scale:1,duration:.2});gsap.to(wrap,{scale:1,duration:.15});});
  function defCorners(){const p=[{x:-CS*1.5,y:-CS*1.5},{x:CS*.5,y:-CS*1.5},{x:CS*.5,y:CS*.5},{x:-CS*1.5,y:CS*.5}];corners.forEach((c,i)=>gsap.to(c,{x:p[i].x,y:p[i].y,duration:.3,ease:'power3.out'}));}
  function attach(el){
    if(activeTarget===el)return;activeTarget=el;
    spinTl.pause();gsap.set(wrap,{rotation:0});
    const rect=el.getBoundingClientRect(),cx=gsap.getProperty(wrap,'x'),cy=gsap.getProperty(wrap,'y');
    const pts=[{x:rect.left-BW,y:rect.top-BW},{x:rect.right+BW-CS,y:rect.top-BW},{x:rect.right+BW-CS,y:rect.bottom+BW-CS},{x:rect.left-BW,y:rect.bottom+BW-CS}];
    corners.forEach((c,i)=>gsap.to(c,{x:pts[i].x-cx,y:pts[i].y-cy,duration:.25,ease:'power2.out'}));
    snapTgt=pts;
    el.addEventListener('mouseleave',()=>{activeTarget=null;snapTgt=null;defCorners();setTimeout(()=>{if(!activeTarget)spin();},60);},{once:true});
  }
  window.addEventListener('mouseover',e=>{let el=e.target;while(el&&el!==document.body){if(el.matches('.cursor-target')){attach(el);return;}el=el.parentElement;}});
  gsap.ticker.add(()=>{
    if(!snapTgt||!activeTarget)return;
    const cx=gsap.getProperty(wrap,'x'),cy=gsap.getProperty(wrap,'y');
    const rect=activeTarget.getBoundingClientRect();
    const pts=[{x:rect.left-BW,y:rect.top-BW},{x:rect.right+BW-CS,y:rect.top-BW},{x:rect.right+BW-CS,y:rect.bottom+BW-CS},{x:rect.left-BW,y:rect.bottom+BW-CS}];
    corners.forEach((c,i)=>gsap.to(c,{x:pts[i].x-cx,y:pts[i].y-cy,duration:.2,ease:'power1.out',overwrite:'auto'}));
  });
})();
