/* ══════════════════════════════════════════════
   Remove Spline watermark by injecting into shadow DOM
   ══════════════════════════════════════════════ */
function killSplineLogo(){
  const sv=document.querySelector('spline-viewer');
  if(!sv||!sv.shadowRoot)return;
  const style=document.createElement('style');
  style.textContent=`
    #logo,a[href*="spline"],canvas+a,[class*="logo"],[id*="logo"],
    a[target="_blank"],div[style*="position: absolute"][style*="bottom"],
    div[style*="position:absolute"][style*="bottom"]
    {display:none!important;opacity:0!important;pointer-events:none!important;}
  `;
  sv.shadowRoot.appendChild(style);
}
window.addEventListener('load',()=>{
  killSplineLogo();
  setTimeout(killSplineLogo,1000);
  setTimeout(killSplineLogo,3000);
});
const _sObs=new MutationObserver(()=>{
  const sv=document.querySelector('spline-viewer');
  if(sv&&sv.shadowRoot){killSplineLogo();_sObs.disconnect();}
});
document.addEventListener('DOMContentLoaded',()=>{
  _sObs.observe(document.body,{childList:true,subtree:true});
  killSplineLogo();
});

/* ══ ROBOT — keeps trying if the network drops, rests while it is off screen ══ */
(function(){
  const VIEWER='https://unpkg.com/@splinetool/viewer@1.9.82/build/spline-viewer.js';
  const sv=document.querySelector('spline-viewer');
  let seen=false,asked=false;
  async function keepTrying(get){
    for(let n=0;;n++){
      try{return await get(n);}
      catch{await new Promise(r=>setTimeout(r,Math.min(15000,1000*2**n)));}
    }
  }
  async function fetchRobot(){
    if(asked)return;
    asked=true;
    const [scene]=await Promise.all([
      keepTrying(async()=>{const r=await fetch(sv.dataset.scene);if(!r.ok)throw r.status;return r.blob();}),
      keepTrying(n=>import(VIEWER+(n?'?try='+n:''))),
    ]);
    sv.setAttribute('url',URL.createObjectURL(scene));
    killSplineLogo();
  }
  function sync(){
    const app=sv._spline;
    if(app?.stop&&app.isStopped===seen)seen?app.play():app.stop();
  }
  new IntersectionObserver(es=>{seen=es.at(-1).isIntersecting;if(seen)fetchRobot();sync();}).observe(sv);
  sv.addEventListener('load-complete',()=>{killSplineLogo();sync();});
  /* phones wait until the section is reached, to save data */
  if(!matchMedia('(max-width:768px)').matches)addEventListener('load',fetchRobot);
})();

/* ══ LOADER — Liquid Ball ══ */
(function(){
  const site=document.getElementById('site');
  const loader=document.getElementById('loader');
  function revealSite(){
    if(!site)return;
    site.classList.add('visible','ready');
    if(loader){loader.style.opacity='0';setTimeout(()=>loader.style.display='none',400);}
    const lb=document.getElementById('lb');
    if(lb)lb.remove();
  }
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){addEventListener('DOMContentLoaded',revealSite);return;}
  const fallbackTimer=setTimeout(revealSite,8000);

  try{
    const ballCanvas=document.getElementById('loaderBallCanvas');
    if(!ballCanvas){revealSite();return;}
    const bCtx=ballCanvas.getContext('2d');
    if(!bCtx){revealSite();return;}
    const ln=document.getElementById('ln');
    const lb=document.getElementById('lb');

    const SIZE=64,R=32,dpr=window.devicePixelRatio||1;
    ballCanvas.width=ballCanvas.height=SIZE*dpr;bCtx.scale(dpr,dpr);
    let pct=0,waveT=0;

    function ease(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;}

    function drawBall(fill){
      bCtx.clearRect(0,0,SIZE,SIZE);
      bCtx.save();
      bCtx.beginPath();bCtx.arc(R,R,R,0,Math.PI*2);bCtx.clip();
      bCtx.fillStyle='rgba(0,0,0,0.04)';
      bCtx.fillRect(0,0,SIZE,SIZE);
      const liquidY=SIZE*(1-fill);
      const amp=3*(1-Math.abs(fill*2-1));
      bCtx.beginPath();
      bCtx.moveTo(0,SIZE);
      bCtx.lineTo(0,liquidY);
      for(let x=0;x<=SIZE;x++){
        const y=liquidY+Math.sin(x*0.18+waveT)*amp+Math.sin(x*0.3-waveT*1.3)*amp*0.5;
        bCtx.lineTo(x,y);
      }
      bCtx.lineTo(SIZE,SIZE);
      bCtx.closePath();
      bCtx.fillStyle='#0a0a0c';
      bCtx.fill();
      const grad=bCtx.createLinearGradient(0,liquidY,0,SIZE);
      grad.addColorStop(0,'rgba(236,232,223,0.08)');
      grad.addColorStop(1,'rgba(236,232,223,0)');
      bCtx.fillStyle=grad;
      bCtx.fillRect(0,liquidY,SIZE,SIZE-liquidY);
      bCtx.restore();
    }

    const t0=performance.now();
    let done=false;

    function tick(now){
      if(done)return;
      const raw=Math.min((now-t0)/1400,1);
      const e=ease(raw);
      pct=Math.floor(e*100);
      waveT=(now-t0)*0.004;
      drawBall(e);
      ln.textContent=pct;
      if(raw<1)requestAnimationFrame(tick);
      else{
        done=true;
        pct=100;ln.textContent=100;
        drawBall(1);
        setTimeout(()=>startFall().catch(revealSite),120);
      }
    }
    requestAnimationFrame(tick);

    /* the ball drops, then grows from the bottom edge until it is the page background */
    async function startFall(){
      const r=ballCanvas.getBoundingClientRect(),y=r.top+R,D=2.6*Math.hypot(innerWidth/2,innerHeight);
      const go=(frames,duration,easing)=>lb.animate(frames,{duration,easing,fill:'forwards'}).finished;
      const size=(d,top)=>{lb.style.cssText=`display:block;transform:none;left:50%;top:${top}px;width:${d}px;height:${d}px;margin:${-d/2}px`;};
      size(SIZE,y);ballCanvas.style.opacity='0';
      site.classList.add('visible');
      await go([{transform:'none'},{transform:`translateY(${innerHeight-y+SIZE}px)`}],480,'cubic-bezier(.5,0,1,.7)');
      await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)));
      size(D,innerHeight);
      const clear={duration:700,delay:605,easing:'ease',fill:'both'};
      lb.animate([{transform:'scale(0)'},{transform:'scale(1)'}],{duration:900,easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'});
      loader.animate([{opacity:1},{opacity:0}],{duration:1,delay:600,fill:'both'});
      const done=lb.animate([{opacity:1},{opacity:0}],clear).finished;
      setTimeout(()=>site.classList.add('ready'),800);
      await done;
      clearTimeout(fallbackTimer);
      loader.style.display='none';
      lb.remove();
    }
  }catch(err){
    revealSite();
  }
})();

/* ══ INTRODUCTION — typed once, and it stays ══ */
(function(){
  const site=document.getElementById('site'),lines=document.getElementById('heroLines'),rows=[...document.querySelectorAll('.hero-row')];
  const html=lines.innerHTML,letters=[],caret=document.createElement('i');
  caret.className='hero-caret';
  const show=()=>['heroLines','heroFacts','scrollHint'].forEach(id=>document.getElementById(id).classList.add('show'));
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){gsap.set(rows,{'--p':1});show();return;}
  /* every letter already stands in its final place, so nothing moves while typing */
  (function split(node){
    [...node.childNodes].forEach(c=>{
      if(c.nodeType!==3){split(c);return;}
      const f=document.createDocumentFragment();
      for(const ch of c.data){
        if(!ch.trim()){f.append(ch);continue;}
        const l=document.createElement('span');l.textContent=ch;f.append(l);letters.push(l);
      }
      c.replaceWith(f);
    });
  })(lines);
  const follow=l=>{const a=l.getBoundingClientRect(),b=lines.getBoundingClientRect();caret.style.transform=`translate(${a.right-b.left}px,${a.top-b.top}px)`;};
  async function run(){
    await gsap.timeline()
      .fromTo(rows[0],{'--p':0},{'--p':1,duration:.6,ease:'sine.inOut'})
      .fromTo(rows[1],{'--p':0},{'--p':1,duration:.9,ease:'sine.inOut'},'-=.25');
    rows[1].classList.add('typed');
    show();
    follow(letters[0]);lines.append(caret);
    const tl=gsap.timeline();
    let t=0,line=null;
    letters.forEach(l=>{
      const p=l.closest('p');
      if(p!==line){t+=line?.22:0;line=p;}
      tl.to(l,{opacity:1,duration:.24,ease:'none',onStart:follow,onStartParams:[l]},t);
      t+=.015;
    });
    await tl;
    lines.innerHTML=html;
    caret.removeAttribute('style');caret.classList.add('end');lines.lastElementChild.append(caret);
  }
  const mo=new MutationObserver(()=>{if(site.classList.contains('ready')){mo.disconnect();run();}});
  mo.observe(site,{attributes:true,attributeFilter:['class']});
})();
document.querySelectorAll('.hero-fact').forEach(b=>b.addEventListener('click',()=>window._goTo(+b.dataset.go)));

/* ══ FLOWING MENU ══ */
(function(){
  const SI=n=>`https://cdn.simpleicons.org/${n}`;
  const DV=n=>`https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${n}/${n}-original.svg`;

  const items=[
    {text:'Python',tools:[{name:'Flask',img:DV('flask')},{name:'FastAPI',img:DV('fastapi')},{name:'Pandas',img:DV('pandas')},{name:'NumPy',img:DV('numpy')},{name:'Scapy'}]},
    {text:'Algorithms',tools:[{name:'LeetCode',img:SI('leetcode')},{name:'HackerRank',img:SI('hackerrank')},{name:'Codeforces',img:SI('codeforces')},{name:'CodeChef',img:SI('codechef')}]},
    {text:'Web development',tools:[{name:'React',img:DV('react')},{name:'Node.js',img:DV('nodejs')},{name:'Tailwind',img:SI('tailwindcss')},{name:'Docker',img:DV('docker')},{name:'TypeScript',img:DV('typescript')}]},
    {text:'Penetration testing',tools:[{name:'Burp Suite',img:SI('burpsuite')},{name:'Metasploit',img:SI('metasploit')},{name:'Wireshark',img:SI('wireshark')},{name:'Nmap'},{name:'sqlmap'}]},
    {text:'Reverse engineering',tools:[{name:'IDA Pro'},{name:'Ghidra'},{name:'GDB'},{name:'x64dbg'},{name:'radare2'}]},
    {text:'Bug hunting',tools:[{name:'HackerOne',img:SI('hackerone')},{name:'Bugcrowd',img:SI('bugcrowd')},{name:'Intigriti',img:SI('intigriti')},{name:'nuclei'},{name:'ffuf'}]},
    {text:'Linux',tools:[{name:'Arch',img:SI('archlinux')},{name:'Debian',img:SI('debian')},{name:'Kali',img:SI('kalilinux')},{name:'Ubuntu',img:SI('ubuntu')},{name:'Fedora',img:SI('fedora')}]},
    {text:'CTFs',tools:[{name:'TryHackMe',img:SI('tryhackme')},{name:'Hack The Box',img:SI('hackthebox')},{name:'pwntools'},{name:'CyberChef'}]},
  ];

  const ul=document.getElementById('flowMenu');
  items.forEach((item,i)=>{
    const li=document.createElement('li');
    li.className='menu-item';
    const singleSet=item.tools.map(tool=>
      `<div class="marquee-part">
        ${tool.img?`<img class="marquee-logo" src="${tool.img}" alt="" onerror="this.remove()">`:''}
        <span>${tool.name}</span>
      </div>`
    ).join('');
    const parts=singleSet.repeat(6);
    li.innerHTML=`
      <div class="menu-label"><span>${item.text}</span><span class="menu-tools">${item.tools.map(t=>t.name).join(', ')}</span></div>
      <div class="marquee-overlay" data-name="${item.text}">
        <div class="marquee-track" id="mt${i}">${parts}</div>
      </div>`;
    ul.appendChild(li);
  });

  items.forEach((_,i)=>{
    const t=document.getElementById('mt'+i);
    t.style.animation=`band ${t.scrollWidth/900}s linear infinite ${i%2?'reverse':'normal'}`;
  });

  const allItems=document.querySelectorAll('.menu-item');
  allItems.forEach(item=>{
    item.addEventListener('click',()=>{
      if(matchMedia('(hover:hover)').matches)return;
      const wasActive=item.classList.contains('mob-active');
      allItems.forEach(i=>i.classList.remove('mob-active'));
      if(!wasActive) item.classList.add('mob-active');
    });
  });
})();

/* ══ INTERNSHIP PREVIEW ══ */
(function(){
  const preview=document.getElementById('internPrev');
  const img=document.getElementById('iPrevImg');
  const lbl=document.getElementById('iPrevLbl');
  let mx=0,my=0;

  document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;});

  function place(){
    const pw=280,ph=200,pad=20;
    let px=mx+pad,py=my-ph/2;
    if(px+pw>window.innerWidth)px=mx-pw-pad;
    if(py<0)py=0;
    if(py+ph>window.innerHeight)py=window.innerHeight-ph;
    preview.style.left=px+'px';
    preview.style.top=py+'px';
  }
  document.querySelectorAll('.intern-card').forEach(card=>{
    card.addEventListener('mouseenter',e=>{
      if(!card.dataset.preview)return;
      mx=e.clientX;my=e.clientY;place();
      img.src=card.dataset.preview;
      lbl.textContent=card.dataset.label||'';
      preview.classList.add('show');
    });
    card.addEventListener('mousemove',place);
    card.addEventListener('mouseleave',()=>preview.classList.remove('show'));
  });

  const INTERN_DETAILS=[
    {tag:"Tiruchirappalli",role:"Research Intern",org:"National Institute of Technology, Tiruchirappalli",year:"October 2026 to now",body:"Research with Dr. Ghanshyam S. Bopche, Computer Applications, on detecting deceptive network artifacts: spoofed ARP, IP and MAC traffic.\n\nI configure and run Zeek and Suricata for traffic monitoring and inspection, then analyse their logs with Java and SQL to isolate anomalous flows and measure how effective the detection rules are.",tags:["Zeek", "Suricata", "Log analysis", "SQL"]},
    {tag:"Chennai",role:"Network Security Intern",org:"SRM Institute of Science and Technology",year:"June to July 2026",body:"Vulnerability assessment and firmware security review of consumer routers, part of a CVE research programme with Prof. John D Prasanna.\n\nI audited configurations and tested three router models against published advisories and security bulletins, assessed exploitability, scored each finding with CVSS and documented proof-of-concept evidence. The result was eight vulnerabilities, with remediation recommendations. Disclosure was still pending in July 2026. The department issued a Letter of Appreciation.",tags:["Firmware", "CVE research", "CVSS"]},
    {tag:"Remote",role:"Cybersecurity Analyst",org:"Human Initials",year:"August to September 2025",body:"Security testing of web applications and internal network components: network mapping with Nmap, exploit validation with Metasploit in test environments, and web application testing with Burp Suite.\n\nI triaged findings and wrote reports covering each issue, its impact and its remediation, and joined client debriefs to explain the technical results.",tags:["Vulnerability assessment", "Nmap", "Metasploit", "Reporting"]},
    {tag:"Coimbatore",role:"Cyber Forensics Intern",org:"Tamil Nadu Police, Cybercrime and Forensics",year:"May to June 2025",body:"Digital forensics with the cybercrime unit in Coimbatore: forensic imaging of mobile devices and storage media, data extraction from damaged drives, deleted-file recovery and browser history analysis.\n\nI maintained chain of custody so that evidence stayed admissible from seizure to court, and supported log analysis and incident documentation on active cases.",tags:["Forensic imaging", "File recovery", "Chain of custody"]},
    {tag:"Coimbatore",role:"Security Mentorship",org:"BCBUZZ Technologies",year:"March 2025 to now",body:"Mentorship in vulnerability assessment and penetration testing. I run black-box and grey-box assessments of web applications, APIs and internal networks.\n\nFindings documented so far include authentication bypass, broken access control and server misconfiguration. I use the same methods in my own bug bounty research.",tags:["Web", "API", "Network"]},
    {tag:"Remote",role:"Security Engineering Intern",org:"Hacktify Cyber Security",year:"January to March 2025",body:"Offensive security team assessing client web applications, with manual and automated testing. Findings covered SQL injection, XSS, broken access control, broken authentication and server misconfiguration.\n\nI mapped each application with Burp Suite, OWASP ZAP and my own scripts, then wrote reports with CVSS scores and remediation steps.",tags:["Burp Suite", "OWASP ZAP", "CVSS"]},
  ];

  document.querySelectorAll('.intern-card').forEach((card,i)=>{
    card.addEventListener('click',()=>{
      const d=INTERN_DETAILS[i];
      if(!d)return;
      const modal=document.getElementById('detailModal');
      const modalBox=document.getElementById('modalBox');
      const imgEl=document.getElementById('modalImg');
      const imgPanel=document.getElementById('modalImgPanel');
      document.getElementById('modalTag').textContent=d.tag;
      document.getElementById('modalTitle').textContent=d.role;
      document.getElementById('modalSub').textContent=d.org+', '+d.year;
      document.getElementById('modalBody').textContent=d.body;
      document.getElementById('modalTagsEl').innerHTML=d.tags.map(t=>`<span class="modal-tag-pill">${t}</span>`).join('');
      document.getElementById('modalImgCat').textContent=d.tag;
      const pic=card.dataset.preview;
      if(pic)imgEl.src=pic;
      imgPanel.style.display=pic?'':'none';
      modalBox.classList.toggle('no-img-panel',!pic);
      const lnk=document.getElementById('modalLink');
      lnk.style.display='none';
      modal.classList.add('open');
    });
  });
})();

/* ══ CERTIFICATIONS — GRAVITY FIELD ══ */
(function(){
  const CERTS=[
    {num:1,name:'API Documentation Best Practices',issuer:'APISEC University',year:'2025'},
    {num:2,name:'API Authentication',issuer:'APISEC University',year:'2025'},
    {num:3,name:'API Penetration Testing',issuer:'APISEC University',year:'2025'},
    {num:4,name:'API Security Fundamentals',issuer:'APISEC University',year:'2025'},
    {num:5,name:'Building Security into AI',issuer:'APISEC University',year:'2026'},
    {num:6,name:'OWASP API Security Top 10',issuer:'APISEC University',year:'2025'},
    {num:7,name:'Securing API Servers',issuer:'APISEC University',year:'2025'},
    {num:8,name:'Creating With Git',issuer:'Taggart Institute',year:'2025'},
    {num:9,name:'Practical Web Application Security and Testing',issuer:'Taggart Institute',year:'2025'},
    {num:10,name:'Cryptography',issuer:'IT Masters',year:'2025'},
    {num:11,name:'Next-Gen Network Security',issuer:'IT Masters',year:'2025'},
    {num:12,name:'Pen Testing',issuer:'IT Masters',year:'2025'},
    {num:13,name:'Enterprise Cyber Security Fundamentals',issuer:'IT Masters',year:'2025'},
    {num:14,name:'Introduction to Kali Linux Basics',issuer:'Simplilearn',year:'2025'},
    {num:15,name:'Cyber Security and Privacy',issuer:'NPTEL',year:'2025'},
    {num:16,name:'Generative AI Overview for Project Managers',issuer:'PMI',year:'2025'},
    {num:17,name:'Introduction to Cybersecurity',issuer:'Cisco Networking Academy',year:'2025'},
    {num:18,name:'Networking Basics',issuer:'Cisco Networking Academy',year:'2025'},
    {num:19,name:'Cybersecurity Fundamentals Associate (OCFA)',issuer:'OPSWAT Academy',year:'2026'},
    {num:20,name:'Legacy Systems Security Associate (OLSA)',issuer:'OPSWAT Academy',year:'2026'},
    {num:21,name:'Penetration Testing, Threat Hunting & Cryptography',issuer:'IBM · Coursera',year:'2024'},
    {num:22,name:'Cybersecurity Foundations',issuer:'Google · Coursera',year:'2024'},
    {num:23,name:'Introduction to DevOps',issuer:'IBM · Coursera',year:'2024'},
    {num:24,name:'Hacking WEP/WPA/WPA2 Wi-Fi Networks',issuer:'Packt · Coursera',year:'2024'},
    {num:25,name:'Linux Essentials',issuer:'Cisco Networking Academy',year:'2026'},
    {num:26,name:'Linux Unhatched',issuer:'Cisco Networking Academy',year:'2026'},
    {num:27,name:'Introduction to Linux (LFS101)',issuer:'Linux Foundation',year:'2026'},
    {num:28,name:'Introduction to Critical Infrastructure Protection (ICIP)',issuer:'OPSWAT Academy',year:''},
  ];

  document.querySelectorAll('[data-cert-count]').forEach(e=>e.textContent=CERTS.length);

  const cv=document.getElementById('certCanvas');
  if(!cv)return;
  const ctx=cv.getContext('2d');
  const sec=document.getElementById('p5');
  const hudNum=document.getElementById('certHudNum');
  const hudLabel=document.getElementById('certHudLabel');
  const filtersBar=document.getElementById('certFiltersBar');

  /* where each certificate sits in the star chart, as % of the field, kept close to its issuer */
  const POS={1:[17,36],2:[27,12],3:[38,30],4:[30,52],5:[42,58],6:[15,62],7:[5,46],
    10:[50,6],11:[61,18],12:[53,36],13:[64,46],
    21:[77,10],22:[93,6],23:[97,32],24:[83,40],
    17:[4,84],18:[15,96],25:[25,80],26:[34,97],
    19:[45,82],20:[58,74],28:[52,99],
    8:[69,72],9:[70,97],
    15:[81,72],16:[96,62],14:[84,98],27:[97,92]};
  /* phones: where each issuer sits, as % of the chart */
  const SPOT={'APISEC University':[27,10],'Taggart Institute':[76,14],'IT Masters':[22,31],'Cisco Networking Academy':[69,35],Coursera:[26,51],'OPSWAT Academy':[74,55],
    'Linux Foundation':[23,69],NPTEL:[70,73],Simplilearn:[30,86],PMI:[77,89]};
  const TINTS=['255,206,158','236,232,223','172,206,255'];

  const small=matchMedia('(max-width:768px),(max-height:500px)'); /* same rule as the list in style.css */
  const flow=matchMedia('(max-width:768px)');
  let counting,U=1,FONT,SERIF; /* U grows the chart on big screens */
  let W,H,nodes=[],names=[],links=[],mouse={x:null,y:null},hovered=null,activeFilter='All',tick=0,onScreen=false;

  const group=c=>c.issuer.split(' · ').pop();
  const issuers=['All',...new Set(CERTS.map(group))];
  const tint=c=>TINTS[issuers.indexOf(group(c))%TINTS.length];
  function sr(s){return((Math.sin(s*127.1+311.7)*43758.5453)%1+1)%1;}
  const dust=Array.from({length:130},(_,i)=>({x:sr(i*2+500),y:sr(i*3+900),r:.4+sr(i*5+70)*.8,p:sr(i*7+30)*6.28,d:sr(i*9+11)}));
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const width=t=>ctx.measureText(t).width;

  function wrap(text){
    if(width(text)<=150*U)return[text];
    const w=text.split(' ');let best=null;
    for(let i=1;i<w.length;i++){
      const l=[w.slice(0,i).join(' '),w.slice(i).join(' ')],m=Math.max(...l.map(width));
      if(!best||m<best.m)best={l,m};
    }
    return best?best.l:[text];
  }

  /* push overlapping boxes apart until every label is readable */
  function spread(all,top,floor){
    const[l,r]=flow.matches?[12,12]:[36,64];
    const fit=a=>{a.bx=clamp(a.bx,a.hw+l,W-a.hw-r);a.by=clamp(a.by,top+a.up,floor-a.dn);};
    all.forEach(fit);
    for(let pass=0;pass<400;pass++){
      let hit=false;
      for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
        const a=all[i],b=all[j];
        const ox=a.hw+b.hw-Math.abs(a.bx-b.bx);
        const oy=Math.min(a.by+a.dn,b.by+b.dn)-Math.max(a.by-a.up,b.by-b.up);
        if(ox<=0||oy<=0)continue;
        hit=true;
        const ax=ox<oy*2.2?'bx':'by',d=(Math.min(ox,oy)/2+.5)*(a[ax]<b[ax]?-1:1);
        a[ax]+=d;b[ax]-=d;fit(a);fit(b);
      }
      if(!hit)break;
    }
  }

  function buildNodes(filter){
    const vis=filter==='All'?CERTS:CERTS.filter(c=>group(c)===filter);
    const n=vis.length,tall=small.matches,flat=flow.matches,map=flat&&filter==='All',golden=Math.PI*(3-Math.sqrt(5));
    /* the chart starts just under the title; whatever that saves goes below it */
    const title=sec.querySelector('.page-title'),top=flat?0:Math.min(H*.14,title.offsetTop+title.offsetHeight+10);
    const floor=flat?H:tall?H*.94:filtersBar.offsetTop-14-(H*.14-top);
    hovered=null;
    ctx.font=FONT;
    const seen={};
    nodes=vis.map((cert,i)=>{
      const lines=map?[]:wrap(cert.name),r=(2.4+sr(i*7)*1.8)*U;
      let bx,by;
      if(map){const g=group(cert),k=seen[g]=(seen[g]||0)+1,m=k>1?14+12*Math.sqrt(k-1):0;bx=W*SPOT[g][0]/100+Math.cos(golden*k)*m*1.25;by=H*SPOT[g][1]/100+Math.sin(golden*k)*m*.72;}
      else if(filter==='All'){const[px,py]=POS[cert.num];bx=W*(.06+.86*px/100);by=top+30+(floor-top-70)*py/100;}
      else{const k=.1+.3*Math.sqrt(i/n);bx=W/2+Math.cos(golden*i)*k*Math.min(W*(flat?.95:.8),H*1.7);by=(top+floor)/2+Math.sin(golden*i)*k*H*(flat?1.05:.75);}
      return{cert,lines,r,bx,by,hw:Math.max(0,...lines.map(width))/2+9,up:r+9,dn:r+(10+lines.length*17)*U,vx:0,vy:0,phase:sr(i*5)*Math.PI*2,spd:.3+sr(i*11)*.45,op:0,targetOp:1,f:1,born:Date.now()+i*35};
    });
    ctx.font=SERIF;
    names=filter==='All'?[...new Set(vis.map(group))].map(g=>{
      const own=nodes.filter(a=>group(a.cert)===g);
      return{g,bx:map?W*SPOT[g][0]/100:own.reduce((t,a)=>t+a.bx,0)/own.length,by:map?H*SPOT[g][1]/100+(own.length>1?47:32):Math.min(...own.map(a=>a.by))-26*U,hw:width(g)/2+12,up:24*U,dn:13*U,f:1,op:0};
    }):[];
    if(flat?!map:!tall)spread([...nodes,...names],top,floor);
    nodes.forEach(a=>{a.x=a.bx;a.y=a.by;});
    /* join each issuer's stars by their shortest links */
    links=[];
    issuers.forEach(g=>{
      const out=nodes.filter(a=>group(a.cert)===g),inn=out.splice(0,1);
      while(out.length){
        let m=null;
        inn.forEach(a=>out.forEach(b=>{const d=Math.hypot(a.bx-b.bx,a.by-b.by);if(!m||d<m.d)m={a,b,d};}));
        links.push(m);inn.push(m.b);out.splice(out.indexOf(m.b),1);
      }
    });
    const from=parseInt(hudNum.textContent)||0;let s=0;
    clearInterval(counting);
    counting=setInterval(()=>{
      hudNum.textContent=Math.round(from+(n-from)*++s/12);
      if(s===12)clearInterval(counting);
    },40);
    hudLabel.textContent=filter==='All'?(flat?`from ${issuers.length-1} issuers`:''):filter;
  }

  function resize(){
    const dpr=Math.min(2,devicePixelRatio||1);
    W=cv.offsetWidth;H=cv.offsetHeight;
    U=clamp(Math.min(W/1536,H/760),1,1.7);
    FONT=`400 ${(flow.matches?15:13)*U}px 'DM Sans'`;SERIF=`italic 400 ${(flow.matches?20:24)*U}px 'Instrument Serif'`;
    cv.width=W*dpr;cv.height=H*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    buildNodes(activeFilter);
  }

  const list=document.getElementById('certMobileList');
  list.open=!flow.matches;
  flow.addEventListener('change',()=>{list.open=!flow.matches;});
  list.innerHTML+=issuers.slice(1).map((g,i)=>{
    const own=CERTS.filter(c=>group(c)===g);
    return`<details class="cml-group"${i?'':' open'}><summary class="cml-issuer"><span>${g}</span><span class="cml-count">${own.length}</span></summary>${own.map(c=>`<div class="cml-item"><span class="cml-name">${c.name}</span><span class="cml-yr">${c.year}</span></div>`).join('')}</details>`;
  }).join('');

  issuers.forEach(iss=>{
    const b=document.createElement('button');
    b.className='c-filt cursor-target'+(iss==='All'?' on':'');
    b.textContent=iss;
    b.addEventListener('click',()=>pick(iss));
    filtersBar.appendChild(b);
  });

  function pick(iss){
    activeFilter=iss;
    const on=filtersBar.children[issuers.indexOf(iss)];
    [...filtersBar.children].forEach(f=>f.classList.toggle('on',f===on));
    filtersBar.scrollTo({left:on.offsetLeft-(filtersBar.clientWidth-on.offsetWidth)/2,behavior:'smooth'});
    nodes.forEach(n=>n.targetOp=0);
    setTimeout(()=>buildNodes(iss),260);
  }
  /* phones: tap an issuer to open it, tap again to go back to all of them */
  cv.addEventListener('click',e=>{
    if(!flow.matches)return;
    const r=cv.getBoundingClientRect(),d=a=>Math.hypot(a.bx-e.clientX+r.left,(a.by-24-e.clientY+r.top)*1.6);
    pick(activeFilter==='All'?names.reduce((m,a)=>d(a)<d(m)?a:m).g:'All');
    mouse.x=mouse.y=null;
  });

  cv.addEventListener('mousemove',e=>{
    const rect=cv.getBoundingClientRect();
    mouse.x=e.clientX-rect.left;mouse.y=e.clientY-rect.top;
    hovered=nodes.find(a=>Math.hypot(a.x-mouse.x,a.y-mouse.y)<20)||nodes.find(a=>Math.abs(mouse.x-a.x)<a.hw&&mouse.y>a.y&&mouse.y<a.y+a.dn)||null;
  });
  cv.addEventListener('mouseleave',()=>{mouse.x=null;mouse.y=null;hovered=null;});

  function label(text,x,y,font,color){
    ctx.font=font;
    if(!flow.matches){ctx.strokeStyle='rgba(10,10,12,.9)';ctx.lineWidth=5;ctx.lineJoin='round';ctx.strokeText(text,x,y);}
    ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  function glow(x,y,r,c,a){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(.25,`rgba(${c},${a*.32})`);g.addColorStop(1,`rgba(${c},0)`);
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
  }

  function draw(){
    if(!onScreen)return;
    ctx.clearRect(0,0,W,H);
    tick+=0.009;
    const now=Date.now(),hg=hovered&&group(hovered.cert);
    const px=mouse.x===null?0:(mouse.x/W-.5),py=mouse.y===null?0:(mouse.y/H-.5);
    dust.forEach(s=>{
      ctx.beginPath();ctx.arc(s.x*W-px*s.d*26,s.y*H-py*s.d*18,s.r,0,Math.PI*2);
      ctx.fillStyle=`rgba(236,232,223,${.16+.14*Math.sin(tick*3+s.p)})`;ctx.fill();
    });
    if(small.matches&&!flow.matches){requestAnimationFrame(draw);return;}
    const ease=(a,g)=>{a.f+=((!hg||hg===g?1:.32)-a.f)*.12;return a.f*a.op;};
    nodes.forEach(a=>{
      if(now<a.born)return;
      a.op+=(a.targetOp-a.op)*.06;
      a.al=ease(a,group(a.cert));
      if(mouse.x!==null){
        const dx=mouse.x-a.x,dy=mouse.y-a.y,dist=Math.hypot(dx,dy);
        if(dist<110&&dist>1){const f=(1-dist/110)*.12;a.vx+=dx/dist*f;a.vy+=dy/dist*f;}
      }
      a.vx+=(a.bx+Math.sin(tick*a.spd+a.phase)*3-a.x)*.02;
      a.vy+=(a.by+Math.cos(tick*a.spd*.7+a.phase+1)*2.2-a.y)*.02;
      a.vx*=.78;a.vy*=.78;a.x+=a.vx;a.y+=a.vy;
    });
    links.forEach(({a,b})=>{
      const al=Math.min(a.al||0,b.al||0)*(hg===group(a.cert)?.7:.24);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      ctx.strokeStyle=`rgba(${tint(a.cert)},${al})`;ctx.lineWidth=1;ctx.stroke();
    });
    nodes.forEach(a=>{
      if(!a.al)return;
      const h=a===hovered,r=a.r*(h?1.7:1),tw=1+.16*Math.sin(tick*9*a.spd+a.phase);
      glow(a.x,a.y,r*(h?13:flow.matches?5.5:7.5)*tw,tint(a.cert),a.al*.75);
      if(h){
        ctx.strokeStyle=`rgba(${tint(a.cert)},${a.al*.5})`;ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(a.x-r*6,a.y);ctx.lineTo(a.x+r*6,a.y);ctx.moveTo(a.x,a.y-r*6);ctx.lineTo(a.x,a.y+r*6);ctx.stroke();
      }
      ctx.beginPath();ctx.arc(a.x,a.y,r,0,Math.PI*2);ctx.fillStyle=`rgba(255,252,245,${a.al})`;ctx.fill();
    });
    ctx.textAlign='center';ctx.textBaseline='middle';
    names.forEach(a=>{a.op+=(1-a.op)*.03;label(a.g,a.bx,a.by,SERIF,`rgba(236,232,223,${ease(a,a.g)*(hg===a.g?1:flow.matches?.88:.62)})`);});
    ctx.textBaseline='top';
    nodes.forEach(a=>{
      if(!a.al)return;
      const h=a===hovered;
      a.lines.forEach((t,i)=>label(t,a.x,a.y+a.r+(10+i*17)*U,FONT,`rgba(236,232,223,${a.al*(h?1:.82)})`));
      if(h&&a.cert.year)label(a.cert.year,a.x,a.y+a.r+(12+a.lines.length*17)*U,`400 ${12*U}px 'DM Mono'`,`rgba(${tint(a.cert)},1)`);
    });
    requestAnimationFrame(draw);
  }

  new IntersectionObserver(([e])=>{
    const was=onScreen;onScreen=e.isIntersecting;
    if(onScreen&&!was){if(!W)resize();requestAnimationFrame(draw);}
  },{threshold:.1}).observe(sec);
  window.addEventListener('resize',()=>{if(W&&(W!==cv.offsetWidth||H!==cv.offsetHeight))resize();});
})();

/* ══ XP DATA & MODAL ══ */

function openDetailModal(tag,title,sub,body,tags,link){
  document.getElementById('modalTag').textContent=tag;
  document.getElementById('modalTitle').textContent=title;
  document.getElementById('modalSub').textContent=sub||'';
  document.getElementById('modalBody').textContent=body;
  document.getElementById('modalTagsEl').innerHTML=(tags||[]).map(t=>`<span class="modal-tag-pill">${t}</span>`).join('');
  document.getElementById('modalImg').src='';
  document.getElementById('modalBox').classList.add('no-img-panel');
  const lnk=document.getElementById('modalLink');
  if(link&&link!=='#'){lnk.href=link;lnk.textContent='Open Project ↗';lnk.classList.remove('disabled');lnk.style.display='';}
  else if(link==='#'){lnk.href='#';lnk.textContent='View Project ↗';lnk.classList.remove('disabled');lnk.style.display='';}
  else{lnk.style.display='none';}
  document.getElementById('detailModal').classList.add('open');
}

function closeDetailModal(){
  document.getElementById('detailModal').classList.remove('open');
}

document.getElementById('modalClose').addEventListener('click',closeDetailModal);
document.getElementById('detailModal').addEventListener('click',e=>{
  if(e.target===document.getElementById('detailModal'))closeDetailModal();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDetailModal();});

/* ══ EXPERIENCE XCARDS ══ */
(function(){
  const XP=[
    {tag:"Systems",title:"Linux",sub:"Arch, Debian, Kali, Ubuntu",body:"Linux has been my primary operating system for about four years, across more than twenty distributions. I have kept Arch, Debian, Kali and Ubuntu installs running for months and years at a time.\n\nI configure packages, window managers and system services from scratch, under both systemd and runit, and debug at the system level: boot failures, kernel panics, driver and hardware conflicts. I hold Cisco Linux Essentials (97.78%) and Linux Foundation LFS101 (100%).",tags:["systemd", "runit", "Kernel", "Arch", "Debian"]},
    {tag:"Security",title:"CTFs",sub:"TryHackMe top 1%",body:"CTF work across web and binary exploitation, privilege escalation, cryptography and forensics: SQL injection, SSRF, XSS, file inclusion, broken access control and buffer overflows.\n\nTryHackMe top 1%, global rank 8,474 with 219 rooms completed as of May 2026. I led the offensive side of the team that won CyberClash 2026 at PES University. When no existing tool fits a challenge, I write one.",tags:["Web", "Binary exploitation", "Privilege escalation", "Cryptography", "Forensics"]},
    {tag:"Tools",title:"Security tools",sub:"Manual testing and reconnaissance",body:"Burp Suite is the main one: Repeater and Intruder for request manipulation, Collaborator for out-of-band interactions. Around it I use Nmap, sqlmap, ffuf, Gobuster, Nikto, Metasploit, Wireshark, Shodan and OWASP ZAP.\n\nScanners return false positives and miss real flaws, so I reproduce suspicious results by hand with curl. Endpoint and service enumeration is scripted, because it repeats on every target.",tags:["Burp Suite", "Nmap", "sqlmap", "ffuf", "Metasploit"]},
    {tag:"Hardware",title:"Hardware repair",sub:"Laptops and phones",body:"I ran a local repair service for laptops and phones. Common faults were bad RAM, corrupted eMMC storage, failed display controllers and charging circuits.\n\nI isolated each fault from its symptoms before replacing any part. The software side covered driver conflicts, corrupted bootloaders and drives that failed in use.",tags:["Fault isolation", "eMMC", "Charging circuits", "Bootloaders"]},
    {tag:"ML",title:"Local models",sub:"Mistral and LLaMA variants",body:"I run and fine-tune language models on my own hardware, mostly Mistral and LLaMA variants, quantized to fit in the VRAM I have.\n\nI also built ROOK, a voice agent that controls my desktop: a LiveKit agent, an MCP tools server and a WhatsApp bridge, running as separate processes. That is where I worked through context limits, sampling temperature and hallucination in practice.",tags:["Quantization", "Fine-tuning", "LiveKit", "MCP", "Python"]},
    {tag:"Web",title:"Web development",sub:"Front end, API, deployment",body:"Front ends in plain JavaScript, React and Tailwind, with APIs in Flask and FastAPI. Untrusted input is validated before it reaches the page, and load time is kept low.\n\nThis portfolio is static HTML, CSS and JavaScript with no framework and no build step: WebGL for the contact globe, Canvas 2D for the badge and certificate map, GSAP for motion. I also take freelance work.",tags:["JavaScript", "React", "Tailwind", "Flask", "FastAPI"]},
    {tag:"Desktop",title:"Linux setup",sub:"Hyprland, i3, tmux",body:"Tiling window managers, Hyprland on Wayland and i3 on X11, with Alacritty and tmux.\n\nThe configuration is documented and kept in version control, so I can rebuild the full environment on a new machine in under an hour. Shell scripts and cron jobs handle recurring tasks.",tags:["Hyprland", "i3", "Alacritty", "tmux", "Shell"]},
    {tag:"Research",title:"Bug hunting",sub:"Web applications and firmware",body:"I test live web applications and router firmware, and report what I find to the owner. Classes so far: SQL injection, XSS, broken access control, CSRF, authentication bypass, exposed API keys and misconfigured cloud storage.\n\nOne example is a time-based blind SQL injection in the TNSTC bus booking site: unauthenticated, tested with written permission, acknowledged and patched. Each report covers the issue, a CVSS score and remediation. The disclosures page has six of them, with the status of each.",tags:["SQL injection", "Access control", "CSRF", "XSS", "CVSS"]},
  ];
  document.querySelectorAll('.xcard').forEach((card,i)=>{
    card.style.cursor='pointer';
    card.addEventListener('click',()=>{
      const d=XP[i];
      if(!d)return;
      openDetailModal(d.tag,d.title,d.sub,d.body,d.tags,null);
    });
  });
})();

/* ══ FINDER PROJECTS ══ */
(function(){
  const PROJECTS=[
    {id:0,name:"pendulum",icon:"ti-fingerprint",domain:"Authentication",cat:"auth",stack:["Python", "Flask", "SQLite"],status:"Copyright registered",desc:"A second factor based on keystroke dynamics. An n-key password yields 2n−1 dwell and flight timings, matched against a template enrolled over three repetitions, with tolerance scaled to each feature's standard deviation. It has replay detection, lockout after 5 failed attempts and JWT sessions. It is an experiment, not a replacement for MFA.",link:"https://github.com/padmesh6119/Chrono-Authentication",reg:{title:'Temporal Authentication System',no:'LD-20260185358',date:'16 April 2026',office:'Copyright Office, Government of India',pdf:'assets/temporal-authentication-roc.pdf',img:'assets/temporal-authentication-roc.webp'}},
    {id:18,name:"offbyone",icon:"ti-database",domain:"SQL practice",cat:"tools",stack:["Java", "Spring Boot", "PostgreSQL", "Docker"],status:"Open source",desc:"A competitive SQL platform with 184 challenges, timed best-of-N matches and private duels. Each query runs in a fresh in-memory database, read-only, with instruction, time and result-size limits. A row lock decides every round, so concurrent submissions cannot produce two winners.",link:"https://github.com/padmesh6119/OffbyOne"},
    {id:19,name:"whenfs",icon:"ti-history",domain:"Linux filesystem",cat:"tools",stack:["Rust", "FUSE", "fanotify", "SQLite"],status:"Open source",desc:"A FUSE filesystem where the first path component is a time expression, so /when/yesterday/etc/nginx.conf opens the file as it was. A daemon uses fanotify and the netlink process connector to attribute each change to a process and its ancestry, stored as a causal graph in SQLite. A traced command can be reverted.",link:"https://github.com/padmesh6119/whenfs"},
    {id:20,name:"netrikan",icon:"ti-timeline",domain:"Attack forecasting",cat:"security",stack:["Python", "PyTorch", "LSTM", "ONNX"],status:"Open source",desc:"An LSTM that forecasts the next attack stage from 30 windows of 24 traffic features, trained on 6.16 million CIC-IDS-2018 windows. Stage detection scores 0.837 macro-F1. Onset AUC five windows ahead is 0.901 on a single split and 0.636 under leave-one-day-out testing. Reads PCAP and NetFlow, and runs offline.",link:"https://github.com/padmesh6119/Netrikan"},
    {id:1,name:"maliketh",icon:"ti-key",domain:"Password manager",cat:"auth",stack:["Python", "PySide6", "Argon2id", "XChaCha20-Poly1305"],status:"Personal project",desc:"A local password vault sealed with XChaCha20-Poly1305 under an Argon2id key (t=3, 64 MiB, p=4), with the header authenticated as additional data. The unlocked key stays in the RAM of an agent process, behind a 0600 Unix socket with a peer-UID check, never on disk or in the browser. Autofill is scoped to the exact origin.",link:"https://github.com/padmesh6119/Maliketh"},
    {id:2,name:"nids",icon:"ti-radar",domain:"Network defense",cat:"security",stack:["Python", "JA3", "IsolationForest", "nftables"],status:"Personal project",desc:"A flow-based IDS/IPS with seven engines: sliding-window signatures, JA3 TLS fingerprinting, threat-intelligence IOC matching, IsolationForest, an autoencoder, RITA-style C2 beacon detection and nftables blocking. It has a WebSocket dashboard and Suricata EVE JSON output. My 60,000-packet benchmark gave 94.1% F1 at 18,828 packets per second.",link:null},
    {id:3,name:"dossier",icon:"ti-search",domain:"OSINT",cat:"security",stack:["Python", "FastAPI", "Redis", "Docker"],status:"Open source",desc:"Takes a username or email and runs 32 async probes in parallel across more than 35 platforms, with no paid APIs and no login scraping. Results stream over server-sent events and are cached in Redis. Analysis adds an identity graph, entity recognition, timezone inference and stylometry.",link:"https://github.com/padmesh6119/Dossier"},
    {id:4,name:"rook",icon:"ti-microphone",domain:"Voice assistant",cat:"tools",stack:["Python", "LiveKit", "FastMCP", "Node.js"],status:"Built solo, May 2026",desc:"A desktop voice agent split into three processes: a LiveKit voice agent, an MCP tools server and a WhatsApp bridge, all started by one launcher. It handles media, messaging and desktop control, and keeps context between conversations.",link:null},
    {id:5,name:"aeids",icon:"ti-brain",domain:"Intrusion detection research",cat:"security",stack:["Python", "XGBoost", "SHAP", "Streamlit"],status:"Research",desc:"Classifies UNSW-NB15 network flows with XGBoost and explains each decision with SHAP values. The second phase adds concept-drift detection, a reinforcement learning agent that decides when to retrain, and cross-dataset validation on CIC-IDS-2018.",link:null},
    {id:6,name:"unveil",icon:"ti-eye",domain:"Website checks",cat:"security",stack:["Python", "TLS", "DNS", "WHOIS"],status:"Personal project",desc:"A command-line checker for a domain's TLS certificate, DNS resolution and WHOIS registration age. Domains less than a year old are flagged.",link:"https://github.com/padmesh6119/Unveil"},
    {id:7,name:"revealt",icon:"ti-file-search",domain:"File forensics",cat:"security",stack:["Python", "File signatures"],status:"Personal project",desc:"Detects file-type spoofing by comparing magic numbers with the extension. It covers more than 100 signatures, scans single files or whole directories, and rates the risk of each mismatch.",link:"https://github.com/padmesh6119/Revealt"},
    {id:8,name:"esp-audit",icon:"ti-cpu",domain:"Firmware security",cat:"security",stack:["Python", "ESP32", "esptool"],status:"Personal project",desc:"Audits an ESP32 over serial or from a saved flash dump. It reads the eFuse state for secure boot, flash encryption and JTAG, parses the partition table, searches NVS for plaintext credentials, and gives each finding a severity.",link:null},
    {id:9,name:"web-prowler",icon:"ti-radar-2",domain:"Reconnaissance",cat:"security",stack:["Python", "Tor", "Nmap"],status:"1st place, Science Expo 2024",desc:"Automates reconnaissance and vulnerability scanning in one workflow. Nmap scans for known vulnerabilities, traffic is routed through Tor, and results are collected for review.",link:null},
    {id:10,name:"nfc-vault",icon:"ti-nfc",domain:"Hardware authentication",cat:"hardware",stack:["ESP32", "PN532", "SHA-256", "Supabase"],status:"Hardware prototype",desc:"NFC card login for a web application. A PN532 reads the card over I2C, the ESP32 hashes the UID on the device with SHA-256 (mbedTLS), and a serial bridge posts the token to Supabase over HTTPS. A UID can still be cloned, so this is a prototype of the tap-to-login path.",link:"https://github.com/padmesh6119/Proximal-Identity-Fortress"},
    {id:11,name:"nfc-puf",icon:"ti-cpu",domain:"Hardware identity research",cat:"hardware",stack:["ESP32", "NFC", "PUF"],status:"Research",desc:"NFC-triggered device authentication on an ESP32 using a physically unclonable function. Identity comes from silicon manufacturing variance instead of a stored ID that can be copied.",link:"https://github.com/padmesh6119/NFC-Conditioned-PUF-Authentication-System"},
    {id:12,name:"munch",icon:"ti-terminal",domain:"CTF tools",cat:"tools",stack:["Python", "CLI"],status:"Personal project",desc:"A terminal tool for Base64, Base32, hex, Atbash and all 25 ROT shifts, MD5 through SHA-512 hashing, and hash identification by length.",link:"https://github.com/padmesh6119/Munch"},
    {id:13,name:"wind0c",icon:"ti-brand-windows",domain:"Windows utility",cat:"tools",stack:["Python"],status:"Personal project",desc:"A Windows system monitor: running processes with safety ratings, registry startup entries with estimated boot delay, telemetry services, installed applications, and live TCP and UDP connections by process.",link:"https://github.com/padmesh6119/Wind0c"},
    {id:14,name:"fraud-shield",icon:"ti-shield-check",domain:"Transaction analysis",cat:"security",stack:["Python", "Streamlit"],status:"Prototype",desc:"A transaction fraud detection pipeline: preprocessing, behavioural feature profiling, model training and evaluation, with a dashboard for reviewing flagged transactions.",link:null},
    {id:15,name:"stocks-ml",icon:"ti-chart-line",domain:"Time-series research",cat:"tools",stack:["Python", "pandas", "scikit-learn"],status:"Research",desc:"Estimates whether a large Indian stock recovers within 30 trading days of a one-day drop of 4% or more. Recovery was 66% when the whole market fell and 39% for isolated drops (p = 0.0003). On unusually high volume it was 43%, against 71% on normal volume. Models are logistic regression and random forest, scored by ROC AUC.",link:null},
    {id:16,name:"nfc-auth-desk",icon:"ti-device-mobile",domain:"Hardware authentication",cat:"indev",stack:["ESP32", "NFC", "Node.js"],status:"In progress",desc:"A desktop NFC reader on an ESP32 that unlocks a session with a card tap.",link:null},
    {id:17,name:"crypto-suite",icon:"ti-lock-code",domain:"Cryptography",cat:"indev",stack:["Python"],status:"In progress",desc:"Attempts to identify the encryption scheme behind a ciphertext from its structure.",link:null},
  ];
  document.querySelectorAll('[data-project-count]').forEach(e=>e.textContent=PROJECTS.length);

  const section=document.getElementById('p6');
  const host=document.getElementById('finderHost');
  if(!section||!host)return;

  host.innerHTML=`<div class="finder-window">
    <div class="titlebar">
      <div class="traffic-lights"><div class="tl tl-close"></div><div class="tl tl-min"></div><div class="tl tl-max"></div></div>
      <span class="window-title">Projects</span>
    </div>
    <div class="finder-body">
      <div class="finder-sidebar">
        <div class="sidebar-section">
          <div class="sidebar-header">Library</div>
          <div class="sidebar-item active" data-cat="all"><i class="ti ti-folder" style="font-size:14px"></i>All projects</div>
        </div>
        <div class="sidebar-section">
          <div class="sidebar-header">Categories</div>
          <div class="sidebar-item" data-cat="auth"><i class="ti ti-lock" style="font-size:14px"></i>Auth</div>
          <div class="sidebar-item" data-cat="security"><i class="ti ti-shield-lock" style="font-size:14px"></i>Security</div>
          <div class="sidebar-item" data-cat="hardware"><i class="ti ti-cpu" style="font-size:14px"></i>Hardware</div>
          <div class="sidebar-item" data-cat="tools"><i class="ti ti-terminal" style="font-size:14px"></i>Tools</div>
          <div class="sidebar-item" data-cat="indev"><i class="ti ti-code" style="font-size:14px"></i>In progress</div>
        </div>
      </div>
      <div class="finder-file-area"><div class="file-grid" id="fileGrid"></div></div>
      <div class="finder-preview">
        <div class="preview-empty" id="previewEmpty">
          <i class="ti ti-folder-open" style="font-size:36px;color:#CCC"></i>
          <p style="font-size:11px;color:#BBB;text-align:center">Select a project<br>to inspect</p>
        </div>
        <div id="previewFilled" style="display:none;flex-direction:column;height:100%">
          <div class="preview-header"><div class="preview-title" id="previewName"></div><button type="button" class="sheet-close" aria-label="Close">✕</button></div>
          <div class="preview-content" id="previewContent"></div>
          <div class="preview-open-wrap" id="previewOpenWrap"></div>
        </div>
      </div>
    </div>
    <div class="finder-statusbar"><span class="finder-status-text" id="statusText"></span></div>
  </div>`;

  let selectedId=null,activeCat='all';

  host.querySelectorAll('.sidebar-item').forEach(item=>{
    item.addEventListener('click',()=>{
      host.querySelectorAll('.sidebar-item').forEach(i=>i.classList.remove('active'));
      item.classList.add('active');
      activeCat=item.dataset.cat||'all';
      selectedId=null;
      renderGrid();
      showEmpty();
    });
  });

  function visible(){return activeCat==='all'?PROJECTS:PROJECTS.filter(p=>p.cat===activeCat);}

  function renderGrid(){
    const grid=document.getElementById('fileGrid');
    if(!grid)return;
    grid.innerHTML='';
    visible().forEach((p,i)=>{
      const el=document.createElement('div');
      el.className='file-item';el.dataset.id=p.id;
      el.style.animationDelay=(i*0.04)+'s';
      el.innerHTML=`<div class="tile" data-cat="${p.cat}"><i class="ti ${p.icon}"></i></div><div class="file-label">${p.name}</div>`;
      el.addEventListener('click',()=>{selectProject(p.id);sheet(selectedId!==null);});
      grid.appendChild(el);
    });
    document.getElementById('statusText').textContent=visible().length+' items';
  }

  function selectProject(id){
    if(selectedId===id){
      selectedId=null;
      host.querySelectorAll('.file-item').forEach(e=>e.classList.remove('selected'));
      showEmpty();
      document.getElementById('statusText').textContent=visible().length+' items';
      return;
    }
    selectedId=id;
    host.querySelectorAll('.file-item').forEach(e=>e.classList.toggle('selected',parseInt(e.dataset.id)===id));
    const p=PROJECTS.find(p=>p.id===id);
    showPreview(p);
    document.getElementById('statusText').textContent=p.name+' selected';
  }

  /* on phones the details are a sheet that slides up over the page */
  const win=host.querySelector('.finder-window');
  function sheet(open){
    win.classList.toggle('sheet',open);
    if(open||!matchMedia('(max-width:768px)').matches)return;
    selectedId=null;
    host.querySelectorAll('.file-item').forEach(e=>e.classList.remove('selected'));
    document.getElementById('statusText').textContent=visible().length+' items';
  }
  win.addEventListener('click',e=>{if(e.target===win||e.target.closest('.sheet-close'))sheet(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&win.classList.contains('sheet'))sheet(false);});

  function showEmpty(){
    document.getElementById('previewEmpty').style.display='flex';
    document.getElementById('previewFilled').style.display='none';
  }

  function showPreview(p){
    document.getElementById('previewEmpty').style.display='none';
    document.getElementById('previewFilled').style.display='flex';
    document.getElementById('previewName').textContent=p.name;
    document.getElementById('previewContent').innerHTML=`
      <div class="tile tile--big" data-cat="${p.cat}"><i class="ti ${p.icon}"></i></div>
      <p class="preview-desc">${p.desc}</p>
      <div class="preview-tags">${p.stack.map(s=>`<span class="preview-tag">${s}</span>`).join('')}</div>
      <div class="preview-meta">
        <div class="meta-row"><span class="meta-key">Domain</span><span class="meta-val">${p.domain}</span></div>
        <div class="meta-row"><span class="meta-key">Status</span><span class="meta-val">${p.status}</span></div>
      </div>
      ${p.reg?`<div class="preview-meta">
        <div class="meta-row"><span class="meta-key">Title</span><span class="meta-val">${p.reg.title}</span></div>
        <div class="meta-row"><span class="meta-key">Certificate</span><span class="meta-val">${p.reg.no}</span></div>
        <div class="meta-row"><span class="meta-key">Issued</span><span class="meta-val">${p.reg.date}</span></div>
        <div class="meta-row"><span class="meta-key">By</span><span class="meta-val">${p.reg.office}</span></div>
        <a href="${p.reg.pdf}" target="_blank" rel="noopener"><img class="preview-cert" src="${p.reg.img}" alt="Copyright certificate for ${p.reg.title}" loading="lazy"></a>
      </div>`:''}`;
    document.getElementById('previewContent').scrollTop=0;
    const wrap=document.getElementById('previewOpenWrap');
    wrap.innerHTML=p.link
      ?`<a class="finder-open-btn" href="${p.link}" target="_blank" rel="noopener">View source ↗</a>`
      :`<span class="finder-open-btn disabled">Source not public</span>`;
  }

  const obs=new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting){section.classList.add('revealed');obs.disconnect();}
  },{rootMargin:'-30% 0px'});
  obs.observe(section);

  renderGrid();
  if(!matchMedia('(max-width:768px)').matches)selectProject(0);
})();

/* ══ GLOBE (Contact) ══ */
(function(){
  const {mat4,quat,vec2,vec3}=glMatrix;
  const ITEMS=[
    {title:'GitHub',desc:'padmesh6119',link:'https://github.com/padmesh6119',draw:dGH},
    {title:'Instagram',desc:'@mightbepadmesh',link:'https://instagram.com/mightbepadmesh',draw:dIG},
    {title:'Gmail',desc:'padmesh77123',link:'mailto:padmesh77123'+'@gmail.com',draw:dGM},
    {title:'LinkedIn',desc:'padmesh6119',link:'https://linkedin.com/in/padmesh6119',draw:dLI},
    {title:'TryHackMe',desc:'PontiffSullyvahn',link:'https://tryhackme.com/p/PontiffSullyvahn',draw:dTHM},
  ];
  function base(ctx,s,bg){ctx.fillStyle=bg;ctx.beginPath();ctx.arc(s/2,s/2,s*0.46,0,Math.PI*2);ctx.fill();}
  const DISC='#ece8df',GLYPH='#0a0a0c';
  function drawSVG(ctx,s,bg,fg,d,vbW,vbH){
    bg=DISC;fg=GLYPH;
    base(ctx,s,bg);
    const pad=s*0.2,availW=s-pad*2,availH=s-pad*2;
    const scX=availW/vbW,scY=availH/vbH,sc=Math.min(scX,scY);
    const offX=pad+(availW-vbW*sc)/2;
    const offY=pad+(availH-vbH*sc)/2;
    ctx.save();ctx.translate(offX,offY);ctx.scale(sc,sc);
    ctx.fillStyle=fg;ctx.fill(new Path2D(d));ctx.restore();
  }
  function dGH(ctx,s){drawSVG(ctx,s,'#24292e','#fff','M12 2c5.5228 0 10 4.47715 10 10 0 4.5716-3.0686 8.4239-7.2578 9.6162v-3.0117c0-.7275-.1595-1.4465-.4678-2.1055 2.1883-.7822 4.2783-2.4447 4.2783-4.4355 0-1.2663-.4671-2.75174-1.5127-3.63186V6l-2.9462.98828c-.6589-.16036-1.3628-.24706-2.0938-.24707-.731 0-1.4349.08673-2.09375.24707L6.95996 6v2.43164c-1.04555.88009-1.51163 2.36566-1.51172 3.63186 0 1.9907 2.08913 3.6533 4.27735 4.4355-.26358.5635-.41862 1.1711-.45801 1.7901-.13854.0283-.25191.0415-.34473.04-.20756-.0033-.36606-.06-.51953-.1562-1.11532-.7-1.54401-1.9835-3.05566-2.1543-.19076-.0214-.3474.1371-.34766.3291 0 .1922.15921.3423.34473.3925 1.44216.39 1.42755 3.2266 3.54785 3.2598.11976.0019.24101-.0069.36426-.0186v1.6348C5.06807 20.4236 2 16.5713 2 12 2 6.47715 6.47715 2 12 2',24,24);}
  function dIG(ctx,s){ctx.fillStyle=DISC;ctx.beginPath();ctx.arc(s/2,s/2,s*0.46,0,Math.PI*2);ctx.fill();const pad=s*0.2,sz=s-pad*2,sc=sz/24;ctx.save();ctx.translate(pad,pad);ctx.scale(sc,sc);ctx.fillStyle=GLYPH;ctx.fill(new Path2D('M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z'));ctx.restore();}
  function dGM(ctx,s){drawSVG(ctx,s,'#EA4335','#fff','M111.5 3.8L103 10.1L66.7 37.4L30.3 10.1L21.8 3.7C12.8 -3 0 3.4 0 14.7V26.8V92C0 97 4.1 101.1 9.1 101.1H30.3V49.5L66.7 76.8L103 49.5V101H124.2C129.2 101 133.3 96.9 133.3 91.9V26.8V14.7C133.3 3.4 120.5 -3 111.5 3.8Z',133.3,101.1);}
  function dLI(ctx,s){drawSVG(ctx,s,'#0A66C2','#fff','M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',24,24);}
  function dTHM(ctx,s){drawSVG(ctx,s,'#212c42','#fff','M10.705 0C7.54 0 4.902 2.285 4.349 5.291a4.525 4.525 0 0 0-4.107 4.5 4.525 4.525 0 0 0 4.52 4.52h6.761a0.625 0.625 0 1 0 0-1.25H4.761a3.273 3.273 0 0 1-3.27-3.27A3.273 3.273 0 0 1 6.59 7.08a0.625 0.625 0 0 0 0.7-1.035 4.488 4.488 0 0 0-1.68-0.69 5.223 5.223 0 0 1 5.096-4.104 5.221 5.221 0 0 1 5.174 4.57 4.489 4.489 0 0 0-0.488 0.305 0.625 0.625 0 1 0 0.731 1.013 3.245 3.245 0 0 1 1.912-0.616 3.278 3.278 0 0 1 3.203 2.61 0.625 0.625 0 0 0 1.225-0.251 4.533 4.533 0 0 0-4.428-3.61 4.54 4.54 0 0 0-0.958 0.105C16.556 2.328 13.9 0 10.705 0zm5.192 10.64a0.925 0.925 0 0 0-0.462 0.108 0.913 0.913 0 0 0-0.313 0.29 1.27 1.27 0 0 0-0.175 0.427 2.39 2.39 0 0 0-0.054 0.514c0 0.181 0.018 0.353 0.054 0.517 0.036 0.164 0.095 0.307 0.175 0.43a0.899 0.899 0 0 0 0.313 0.297c0.127 0.073 0.281 0.11 0.462 0.11 0.18 0 0.334-0.037 0.46-0.11a0.897 0.897 0 0 0 0.309-0.296c0.08-0.124 0.137-0.267 0.173-0.431 0.036-0.164 0.054-0.336 0.054-0.517 0-0.18-0.018-0.352-0.054-0.514a1.271 1.271 0 0 0-0.173-0.426 0.901 0.901 0 0 0-0.309-0.291 0.917 0.917 0 0 0-0.46-0.108zm6.486 0a0.925 0.925 0 0 0-0.462 0.108 0.913 0.913 0 0 0-0.313 0.29 1.27 1.27 0 0 0-0.175 0.427 2.39 2.39 0 0 0-0.053 0.514c0 0.181 0.017 0.353 0.053 0.517 0.036 0.164 0.095 0.307 0.175 0.43a0.899 0.899 0 0 0 0.313 0.297c0.127 0.073 0.281 0.11 0.462 0.11 0.18 0 0.334-0.037 0.46-0.11a0.897 0.897 0 0 0 0.31-0.296c0.078-0.124 0.136-0.267 0.172-0.431 0.036-0.164 0.054-0.336 0.054-0.517 0-0.18-0.018-0.352-0.054-0.514a1.271 1.271 0 0 0-0.173-0.426 0.901 0.901 0 0 0-0.308-0.291 0.916 0.916 0 0 0-0.461-0.108zm-8.537 0.068-0.84 0.618 0.313 0.43 0.476-0.368v1.877h0.603v-2.557zm6.486 0-0.841 0.618 0.314 0.43 0.477-0.368v1.877h0.603v-2.557z',24,24);}

  const N=ITEMS.length,ATLS=Math.ceil(Math.sqrt(N)),CELL=512;
  const ac=document.createElement('canvas');ac.width=ATLS*CELL;ac.height=ATLS*CELL;
  const actx=ac.getContext('2d');
  actx.fillStyle=GLYPH;actx.fillRect(0,0,ac.width,ac.height);
  ITEMS.forEach((item,i)=>{const x=(i%ATLS)*CELL,y=Math.floor(i/ATLS)*CELL;actx.save();actx.translate(x,y);item.draw(actx,CELL);actx.restore();});

  class F{constructor(a,b,c){this.a=a;this.b=b;this.c=c;}}
  class V{constructor(x,y,z){this.p=vec3.fromValues(x,y,z);this.n=vec3.create();this.uv=vec2.create();}}
  class G{constructor(){this.v=[];this.f=[];}av(...a){for(let i=0;i<a.length;i+=3)this.v.push(new V(a[i],a[i+1],a[i+2]));return this;}af(...a){for(let i=0;i<a.length;i+=3)this.f.push(new F(a[i],a[i+1],a[i+2]));return this;}get last(){return this.v[this.v.length-1];}sub(d=1){let f=this.f;const mp={};for(let dv=0;dv<d;dv++){const nf=new Array(f.length*4);f.forEach((face,ndx)=>{const mAB=this._m(face.a,face.b,mp),mBC=this._m(face.b,face.c,mp),mCA=this._m(face.c,face.a,mp);const i=ndx*4;nf[i]=new F(face.a,mAB,mCA);nf[i+1]=new F(face.b,mBC,mAB);nf[i+2]=new F(face.c,mCA,mBC);nf[i+3]=new F(mAB,mBC,mCA);});f=nf;}this.f=f;return this;}sph(r=1){this.v.forEach(v=>{vec3.normalize(v.n,v.p);vec3.scale(v.p,v.n,r);});return this;}get vd(){return new Float32Array(this.v.flatMap(v=>Array.from(v.p)));}get ud(){return new Float32Array(this.v.flatMap(v=>Array.from(v.uv)));}get id(){return new Uint16Array(this.f.flatMap(f=>[f.a,f.b,f.c]));}_m(a,b,c){const k=a<b?`${b}_${a}`:`${a}_${b}`;if(c[k]!=null)return c[k];const va=this.v[a].p,vb=this.v[b].p;const n=this.v.length;c[k]=n;this.av((va[0]+vb[0])*.5,(va[1]+vb[1])*.5,(va[2]+vb[2])*.5);return n;}}
  class Ico extends G{constructor(){super();const t=Math.sqrt(5)*.5+.5;this.av(-1,t,0,1,t,0,-1,-t,0,1,-t,0,0,-1,t,0,1,t,0,-1,-t,0,1,-t,t,0,-1,t,0,1,-t,0,-1,-t,0,1).af(0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1);}}
  class Disc extends G{constructor(steps=4,r=1){super();steps=Math.max(4,steps);const a=(2*Math.PI)/steps;this.av(0,0,0);this.last.uv[0]=.5;this.last.uv[1]=.5;for(let i=0;i<steps;i++){const x=Math.cos(a*i),y=Math.sin(a*i);this.av(r*x,r*y,0);this.last.uv[0]=x*.5+.5;this.last.uv[1]=y*.5+.5;if(i>0)this.af(0,i,i+1);}this.af(0,steps,1);}}
  const VT=`#version 300 es\nuniform mat4 uW,uV,uP;uniform vec4 uRAV;\nin vec3 aP;in vec2 aUV;in mat4 aIM;\nout vec2 vUV;out float vA;flat out int vIID;\nvoid main(){vec4 wp=uW*aIM*vec4(aP,1.);vec3 cp=(uW*aIM*vec4(0.,0.,0.,1.)).xyz;float rad=length(cp);\nif(gl_VertexID>0){vec3 ra=uRAV.xyz;float rv=min(.15,uRAV.w*15.);vec3 sd=normalize(cross(cp,ra));vec3 rp=normalize(wp.xyz-cp);float s=dot(sd,rp);float ias=min(0.,abs(s)-1.);s=rv*sign(s)*abs(ias*ias*ias+1.);wp.xyz+=sd*s;}\nwp.xyz=rad*normalize(wp.xyz);gl_Position=uP*uV*wp;vA=smoothstep(.5,1.,normalize(wp.xyz).z)*.9+.1;vUV=aUV;vIID=gl_InstanceID;}`;
  const FT=`#version 300 es\nprecision highp float;uniform sampler2D uTex;uniform int uIC,uAS;\nout vec4 oC;in vec2 vUV;in float vA;flat in int vIID;\nvoid main(){int idx=vIID%uIC,cpr=uAS,cx=idx%cpr,cy=idx/cpr;vec2 cs=vec2(1.)/vec2(float(cpr)),co=vec2(float(cx),float(cy))*cs;vec2 st=vec2(vUV.x,1.-vUV.y);st=clamp(st,0.,1.);st=st*cs+co;oC=texture(uTex,st);oC.a*=vA;}`;
  function mkS(gl,t,src){const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);return s;}
  function mkP(gl,srcs){const p=gl.createProgram();[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].forEach((t,i)=>{const s=mkS(gl,t,srcs[i]);if(s)gl.attachShader(p,s);});gl.bindAttribLocation(p,0,'aP');gl.bindAttribLocation(p,2,'aUV');gl.bindAttribLocation(p,3,'aIM');gl.linkProgram(p);return p;}
  function mkB(gl,d){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,null);return b;}
  const canvas=document.getElementById('globe-canvas');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});if(!gl)return;
  const prog=mkP(gl,[VT,FT]);
  const L={uW:gl.getUniformLocation(prog,'uW'),uV:gl.getUniformLocation(prog,'uV'),uP:gl.getUniformLocation(prog,'uP'),uRAV:gl.getUniformLocation(prog,'uRAV'),uTex:gl.getUniformLocation(prog,'uTex'),uIC:gl.getUniformLocation(prog,'uIC'),uAS:gl.getUniformLocation(prog,'uAS')};
  const aP=gl.getAttribLocation(prog,'aP'),aUV=gl.getAttribLocation(prog,'aUV'),aIM=gl.getAttribLocation(prog,'aIM');
  const SR=2;const dg=new Disc(56,1);const dd=dg.vd,du=dg.ud,di=dg.id;
  const ig=new Ico();ig.sub(1).sph(SR);const iPos=ig.v.map(v=>v.p);const IC=ig.v.length;
  const va=gl.createVertexArray();gl.bindVertexArray(va);
  const bP=mkB(gl,dd);gl.bindBuffer(gl.ARRAY_BUFFER,bP);gl.enableVertexAttribArray(aP);gl.vertexAttribPointer(aP,3,gl.FLOAT,false,0,0);
  const bUV=mkB(gl,du);gl.bindBuffer(gl.ARRAY_BUFFER,bUV);gl.enableVertexAttribArray(aUV);gl.vertexAttribPointer(aUV,2,gl.FLOAT,false,0,0);
  const ib2=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib2);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,di,gl.STATIC_DRAW);
  const iArr=new Float32Array(IC*16),iMats=[];const instBuf=gl.createBuffer();
  for(let i=0;i<IC;i++){const s=new Float32Array(iArr.buffer,i*64,16);s.set(mat4.create());iMats.push(s);}
  gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferData(gl.ARRAY_BUFFER,iArr.byteLength,gl.DYNAMIC_DRAW);
  for(let j=0;j<4;j++){const loc=aIM+j;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,64,j*16);gl.vertexAttribDivisor(loc,1);}
  gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindVertexArray(null);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ac);
  const cam={pos:vec3.fromValues(0,0,3),up:vec3.fromValues(0,1,0),view:mat4.create(),proj:mat4.create()};
  function updCam(){mat4.lookAt(cam.view,cam.pos,[0,0,0],cam.up);}
  function updProj(){const asp=canvas.clientWidth/canvas.clientHeight;const h=SR*.5,d=cam.pos[2];const fov=asp>1?2*Math.atan(h/d):2*Math.atan(h/asp/d);mat4.perspective(cam.proj,fov,asp,.1,40);}
  updCam();updProj();
  let isDown2=false,pPos=vec2.create(),ppPos=vec2.create();
  let ori=quat.create(),pRot=quat.create(),_cq=quat.create(),rotVel=0,rotAxis=vec3.fromValues(1,0,0),snapTarget=null;
  const IDQ=quat.create();
  canvas.addEventListener('pointerdown',e=>{vec2.set(pPos,e.clientX,e.clientY);vec2.copy(ppPos,pPos);isDown2=true;});
  canvas.addEventListener('pointerup',()=>isDown2=false);canvas.addEventListener('pointerleave',()=>isDown2=false);
  canvas.addEventListener('pointermove',e=>{if(isDown2)vec2.set(pPos,e.clientX,e.clientY);});canvas.style.touchAction='pan-y';
  function proj2(pos){const r=2,w=canvas.clientWidth,h=canvas.clientHeight,s=Math.max(w,h)-1;const x=(2*pos[0]-w-1)/s,y=(2*pos[1]-h-1)/s;const xySq=x*x+y*y,rSq=r*r;return vec3.fromValues(-x,y,xySq<=rSq/2?Math.sqrt(rSq-xySq):rSq/Math.sqrt(xySq));}
  function qFV(a,b,out,af=1){const ax=vec3.normalize(vec3.create(),vec3.cross(vec3.create(),a,b));quat.setAxisAngle(out,ax,Math.acos(Math.max(-1,Math.min(1,vec3.dot(a,b))))*af);}
  function updateArc(dt){
    const ts=dt/16+.00001;let snap=quat.create();
    if(isDown2){const INT=.3*ts,AMP=5/ts;const mid=vec2.sub(vec2.create(),pPos,ppPos);vec2.scale(mid,mid,INT);if(vec2.sqrLen(mid)>.1){vec2.add(mid,ppPos,mid);const p=proj2(mid),q=proj2(ppPos);const a=vec3.normalize(vec3.create(),p),b=vec3.normalize(vec3.create(),q);vec2.copy(ppPos,mid);qFV(a,b,pRot,ts*AMP);}else quat.slerp(pRot,pRot,IDQ,.1*ts);}
    else{quat.slerp(pRot,pRot,IDQ,.1*ts);if(snapTarget){const df=Math.max(.1,1-vec3.squaredDistance(snapTarget,vec3.fromValues(0,0,-1))*10);qFV(snapTarget,vec3.fromValues(0,0,-1),snap,ts*.2*df);}}
    const cq=quat.multiply(quat.create(),snap,pRot);ori=quat.normalize(quat.create(),quat.multiply(quat.create(),cq,ori));
    quat.slerp(_cq,_cq,cq,.8*ts);quat.normalize(_cq,_cq);
    const rad=Math.acos(_cq[3])*2,s=Math.sin(rad/2);
    if(s>.000001){rotVel=(rad/(2*Math.PI))/ts;rotAxis[0]=_cq[0]/s;rotAxis[1]=_cq[1]/s;rotAxis[2]=_cq[2]/s;}else rotVel*=0.9;
  }
  const titleEl=document.getElementById('faceTitle'),descEl=document.getElementById('faceDesc'),btnEl=document.getElementById('actionBtn');
  let isMoving2=false,lastActive=-1;
  function setActive(idx){if(idx===lastActive)return;lastActive=idx;const item=ITEMS[idx%ITEMS.length];titleEl.textContent=item.title;descEl.textContent=item.desc;btnEl.href=item.link;if(item.link.startsWith('mailto'))btnEl.removeAttribute('target');else btnEl.setAttribute('target','_blank');}
  function setMoving(m){if(m===isMoving2)return;isMoving2=m;const on=m?'inactive':'active';titleEl.className='face-title '+on;descEl.className='face-description '+on;btnEl.className='action-button '+on;}
  let prevT2=0;const wM=mat4.create();
  function frame(time){
    const dt=Math.min(32,time-prevT2);prevT2=time;updateArc(dt);setMoving(isDown2||Math.abs(rotVel)>.01);
    let targetZ=3,damp=5/(dt/16+.00001);
    if(!isDown2){const invO=quat.conjugate(quat.create(),ori);const nt=vec3.transformQuat(vec3.create(),vec3.fromValues(0,0,-1),invO);let mx3=-1,ni=0;for(let i=0;i<iPos.length;i++){const d=vec3.dot(nt,iPos[i]);if(d>mx3){mx3=d;ni=i;}}setActive(ni);snapTarget=vec3.normalize(vec3.create(),vec3.transformQuat(vec3.create(),iPos[ni],ori));}else{targetZ+=rotVel*80+2.5;damp=7/(dt/16+.00001);}
    cam.pos[2]+=(targetZ-cam.pos[2])/damp;updCam();
    iPos.forEach((p,i)=>{const wp=vec3.transformQuat(vec3.create(),p,ori);const sc=((Math.abs(wp[2])/SR)*.6+(1-.6))*.25;const m=mat4.create();mat4.multiply(m,m,mat4.fromTranslation(mat4.create(),vec3.negate(vec3.create(),wp)));mat4.multiply(m,m,mat4.targetTo(mat4.create(),[0,0,0],wp,[0,1,0]));mat4.multiply(m,m,mat4.fromScaling(mat4.create(),[sc,sc,sc]));mat4.multiply(m,m,mat4.fromTranslation(mat4.create(),[0,0,-SR]));mat4.copy(iMats[i],m);});
    gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,iArr);gl.bindBuffer(gl.ARRAY_BUFFER,null);
    const dpr=Math.min(2,devicePixelRatio);const cw=Math.round(canvas.clientWidth*dpr),ch=Math.round(canvas.clientHeight*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch);}updProj();
    gl.useProgram(prog);gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.clearColor(10/255,10/255,12/255,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(L.uW,false,wM);gl.uniformMatrix4fv(L.uV,false,cam.view);gl.uniformMatrix4fv(L.uP,false,cam.proj);
    gl.uniform4f(L.uRAV,rotAxis[0],rotAxis[1],rotAxis[2],rotVel*1.1);gl.uniform1i(L.uIC,ITEMS.length);gl.uniform1i(L.uAS,ATLS);
    gl.uniform1i(L.uTex,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.bindVertexArray(va);gl.drawElementsInstanced(gl.TRIANGLES,di.length,gl.UNSIGNED_SHORT,0,IC);
    if(seen)requestAnimationFrame(frame);
  }
  let seen=false;
  new IntersectionObserver(es=>{const was=seen;seen=es.at(-1).isIntersecting;if(seen&&!was)requestAnimationFrame(frame);}).observe(canvas);
  window.addEventListener('resize',updProj);
})();

/* ══ SCROLL TRANSITION + NAV ══ */
(function(){
  const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;z-index:400;background:#000;pointer-events:none;opacity:0;transition:opacity .32s cubic-bezier(.4,0,.6,1);';document.body.appendChild(ov);
  const sc=document.getElementById('sc');let scrolling=false;
  const flow=matchMedia('(max-width:768px)'); /* phones: one long page, same rule as PHONES in style.css */
  const current=()=>[...sc.querySelectorAll('section')].findLastIndex(s=>s.offsetTop<=sc.scrollTop+innerHeight/2);
  function goTo(n){
    const ps=sc.querySelectorAll('section');
    if(n<0||n>=ps.length){scrolling=false;return;}
    ov.style.opacity='1';
    setTimeout(()=>{sc.scrollTop=ps[n].offsetTop;setTimeout(()=>{ov.style.opacity='0';setTimeout(()=>{scrolling=false;},360);},55);},320);
  }
  function safeGoTo(n){
    if(!document.getElementById('site').classList.contains('visible'))return;
    if(scrolling)return;
    scrolling=true;
    goTo(n);
  }
  window._goTo=safeGoTo;
  window._curSection=current;
  const isTouch=()=>flow.matches||window.matchMedia('(hover:none) and (pointer:coarse)').matches;
  const modalOpen=()=>document.getElementById('detailModal').classList.contains('open');
  /* a panel that can still scroll gets the wheel first; the page only turns once it reaches its end */
  let panelAt=0;
  function panelScrolls(el,dy){
    for(;el&&el!==sc&&el!==document.body;el=el.parentElement){
      if(el.scrollHeight<=el.clientHeight+1||!/auto|scroll/.test(getComputedStyle(el).overflowY))continue;
      if(dy>0?el.scrollTop+el.clientHeight<el.scrollHeight-1:el.scrollTop>0)return true;
    }
    return false;
  }
  window.addEventListener('wheel',e=>{
    if(isTouch())return;
    if(!document.getElementById('site').classList.contains('visible'))return;
    if(e.deltaY&&panelScrolls(e.target,e.deltaY)){panelAt=performance.now();return;}
    e.preventDefault();
    if(!e.deltaY||scrolling||modalOpen()||performance.now()-panelAt<300)return;
    const cur=current();
    const next=cur+(e.deltaY>0?1:-1);
    const ps=sc.querySelectorAll('section');
    if(next<0||next>=ps.length)return;
    scrolling=true;
    goTo(next);
  },{passive:false});
  /* on touch devices, native scroll-snap handles section-by-section swiping */
  let ty=0;
  window.addEventListener('touchstart',e=>{ty=e.touches[0].clientY;},{passive:true});
  window.addEventListener('touchend',e=>{
    if(isTouch())return; /* let native snap handle it */
    if(!document.getElementById('site').classList.contains('visible'))return;
    if(scrolling)return;
    const dy=ty-e.changedTouches[0].clientY;
    if(Math.abs(dy)<40)return;
    const cur=current();
    const next=cur+(dy>0?1:-1);
    const ps=sc.querySelectorAll('section');
    if(next<0||next>=ps.length)return;
    scrolling=true;
    goTo(next);
  },{passive:true});
  /* keyboard navigation — works on every section, escape hatch from contact globe */
  window.addEventListener('keydown',e=>{
    if(!document.getElementById('site').classList.contains('visible'))return;
    if(modalOpen())return;
    const ps=sc.querySelectorAll('section');
    const cur=current();
    let next=null;
    if(e.key==='ArrowDown'||e.key==='PageDown'||e.key===' '||e.key==='j')next=cur+1;
    else if(e.key==='ArrowUp'||e.key==='PageUp'||e.key==='k')next=cur-1;
    else if(e.key==='Home')next=0;
    else if(e.key==='End')next=ps.length-1;
    if(next===null||scrolling)return;
    e.preventDefault();
    if(next<0||next>=ps.length)return;
    scrolling=true;goTo(next);
  });
})();

/* ══ LANYARD PHYSICS ══ */
(function(){
  const sec=document.getElementById('pAbout');
  const cv=document.getElementById('lanyardCanvas');
  if(!cv||!sec)return;
  const ctx=cv.getContext('2d');
  let W,H,dragging=false,dragOffX=0,dragOffY=0;

  const SEGS=12;
  const nodes=[];

  function initNodes(){
    const dpr=window.devicePixelRatio||1;
    W=cv.offsetWidth;
    H=cv.offsetHeight;
    cv.width=W*dpr;
    cv.height=H*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    nodes.length=0;
    const ox=W*0.5,oy=H*0.04;
    for(let i=0;i<=SEGS;i++){
      nodes.push({
        x:ox+Math.sin(i*0.3)*8,
        y:oy+i*(H*0.32/SEGS),
        px:ox+Math.sin(i*0.3)*8,
        py:oy+i*(H*0.32/SEGS),
        pinned:i===0
      });
    }
  }
  initNodes();

  const card={
    get w(){return Math.min(W*(innerWidth>768?0.56:0.42),H*0.4);},
    get h(){return this.w*1.5;},
    get pivot(){return this.h*0.46;}, /* hole sits near the top edge */
    cx:0,cy:0,angle:0,vAngle:0
  };
  function resetCard(){
    const last=nodes[nodes.length-1];
    card.cx=last.x;card.cy=last.y+card.pivot;
    card.angle=0;card.vAngle=0;
  }
  resetCard();

  const GRAV=1800,DAMP=0.985,ITERS=18,SEGLEN=()=>H*0.32/SEGS;

  function simulate(dt){
    const sl=SEGLEN();
    nodes.forEach(n=>{
      if(n.pinned)return;
      const vx=n.x-n.px,vy=n.y-n.py;
      n.px=n.x;n.py=n.y;
      n.x+=vx*DAMP;
      n.y+=vy*DAMP+GRAV*dt*dt;
    });
    for(let k=0;k<ITERS;k++){
      for(let i=0;i<nodes.length-1;i++){
        const a=nodes[i],b=nodes[i+1];
        if(a.pinned&&b.pinned)continue;
        const dx=b.x-a.x,dy=b.y-a.y;
        const d=Math.hypot(dx,dy)||0.001;
        const diff=(d-sl)/d*0.5;
        if(!a.pinned){a.x+=dx*diff;a.y+=dy*diff;}
        if(!b.pinned){b.x-=dx*diff;b.y-=dy*diff;}
      }
    }
    const last=nodes[nodes.length-1];
    const prev=nodes[nodes.length-2];
    const ropeAngle=Math.atan2(last.y-prev.y,last.x-prev.x);
    const d=card.pivot; /* hole→centre distance */
    if(!dragging){
      const targetAngle=ropeAngle-Math.PI/2;
      card.vAngle+=(targetAngle-card.angle)*0.06;
      card.vAngle*=0.85;
      card.angle+=card.vAngle;
      /* keep the card's hole pinned exactly at the last rope node */
      card.cx=last.x-d*Math.sin(card.angle);
      card.cy=last.y+d*Math.cos(card.angle);
    }else{
      /* card is dragged: rope follows the hole */
      last.x=card.cx+d*Math.sin(card.angle);
      last.y=card.cy-d*Math.cos(card.angle);
    }
  }

  const photoImg=new Image();
  let photoCache=null,photoCacheSize=0;
  function getScaledPhoto(targetPx){
    if(photoCache&&Math.abs(photoCacheSize-targetPx)<2)return photoCache;
    let src=photoImg,sw=photoImg.naturalWidth,sh=photoImg.naturalHeight;
    while(sw>targetPx*2||sh>targetPx*2){
      sw=Math.max(Math.ceil(sw/2),targetPx);
      sh=Math.max(Math.ceil(sh/2),targetPx);
      const tmp=document.createElement('canvas');tmp.width=sw;tmp.height=sh;
      const tc=tmp.getContext('2d');tc.imageSmoothingEnabled=true;tc.imageSmoothingQuality='high';
      tc.drawImage(src,0,0,sw,sh);src=tmp;
    }
    photoCache=src;photoCacheSize=targetPx;return src;
  }
  photoImg.src='assets/Idcard.png';

  function drawRope(){
    const last=nodes[nodes.length-1];
    const sl=nodes[nodes.length-2];
    function path(){
      ctx.beginPath();
      ctx.moveTo(nodes[0].x,nodes[0].y);
      for(let i=1;i<nodes.length-1;i++){
        const p=nodes[i-1],c=nodes[i];
        ctx.quadraticCurveTo(p.x,p.y,(p.x+c.x)/2,(p.y+c.y)/2);
      }
      ctx.quadraticCurveTo(sl.x,sl.y,last.x,last.y);
    }
    path();
    ctx.strokeStyle='rgba(236,232,223,0.06)';ctx.lineWidth=7;ctx.lineCap='round';ctx.stroke();
    path();
    ctx.strokeStyle='rgba(236,232,223,0.26)';ctx.lineWidth=2.5;ctx.stroke();
  }

  function drawCard(){
    const cw=card.w,ch=card.h,r=cw*0.07;
    ctx.save();
    ctx.translate(card.cx,card.cy);
    ctx.rotate(card.angle);

    /* card body */
    ctx.shadowColor='rgba(0,0,0,0.75)';ctx.shadowBlur=40;ctx.shadowOffsetY=16;
    ctx.beginPath();ctx.roundRect(-cw/2,-ch/2,cw,ch,r);
    ctx.fillStyle='#0b0b0e';ctx.fill();
    ctx.shadowColor='transparent';

    ctx.save();
    ctx.beginPath();ctx.roundRect(-cw/2,-ch/2,cw,ch,r);ctx.clip();

    /* subtle top sheen */
    const sheen=ctx.createLinearGradient(0,-ch/2,0,-ch/2+ch*0.5);
    sheen.addColorStop(0,'rgba(236,232,223,0.05)');sheen.addColorStop(1,'rgba(236,232,223,0)');
    ctx.fillStyle=sheen;ctx.fillRect(-cw/2,-ch/2,cw,ch*0.5);

    /* clip-on tab notch at the very top */
    const notchW=cw*0.2,notchH=ch*0.022;
    ctx.fillStyle='rgba(236,232,223,0.10)';
    ctx.beginPath();ctx.roundRect(-notchW/2,-ch/2+ch*0.018,notchW,notchH,notchH/2);ctx.fill();

    /* photo */
    const phPad=cw*0.07;
    const phX=-cw/2+phPad;
    const phY=-ch/2+ch*0.085;
    const phW=cw-phPad*2;
    const phH=ch*0.5;
    if(photoImg.complete&&photoImg.naturalWidth>0){
      ctx.save();
      ctx.beginPath();ctx.roundRect(phX,phY,phW,phH,cw*0.05);ctx.clip();
      const iAR=photoImg.naturalWidth/photoImg.naturalHeight;
      const fAR=phW/phH;
      let dw,dh,dx,dy;
      if(iAR>fAR){dh=phH;dw=dh*iAR;dx=phX-(dw-phW)/2;dy=phY;}
      else{dw=phW;dh=dw/iAR;dx=phX;dy=phY-(dh-phH)/2;}
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      const dpr=window.devicePixelRatio||1;
      const src=photoImg.naturalWidth>dw*dpr*2?getScaledPhoto(Math.ceil(dw*dpr*2)):photoImg;
      ctx.drawImage(src,dx,dy,dw,dh);
      ctx.restore();
    }else{
      ctx.fillStyle='rgba(236,232,223,0.05)';
      ctx.beginPath();ctx.roundRect(phX,phY,phW,phH,cw*0.05);ctx.fill();
      ctx.fillStyle='rgba(236,232,223,0.22)';
      ctx.font=`${Math.round(cw*0.16)}px 'Instrument Serif',serif`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText('PS',0,phY+phH/2);
    }

    /* name */
    const nameY=phY+phH+ch*0.05;
    ctx.fillStyle='rgba(236,232,223,0.96)';
    ctx.font=`${Math.round(cw*0.13)}px 'Instrument Serif',serif`;
    ctx.textAlign='center';ctx.textBaseline='top';
    ctx.fillText('Padmesh P S',0,nameY);

    /* role */
    ctx.fillStyle='rgba(236,232,223,0.66)';
    ctx.font=`${Math.round(cw*0.056)}px 'DM Sans',sans-serif`;
    ctx.fillText('Security researcher',0,nameY+ch*0.085);

    /* footer strip */
    const stripY=ch/2-ch*0.085;
    ctx.strokeStyle='rgba(236,232,223,0.08)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-cw*0.4,stripY);ctx.lineTo(cw*0.4,stripY);ctx.stroke();
    ctx.fillStyle='rgba(236,232,223,0.6)';
    ctx.textAlign='left';
    ctx.font=`${Math.round(cw*0.05)}px 'DM Sans',sans-serif`;
    ctx.fillText('Coimbatore',-cw*0.4,stripY+ch*0.022);
    ctx.textAlign='right';
    ctx.fillText('2026',cw*0.4,stripY+ch*0.022);

    ctx.restore();

    /* border */
    ctx.beginPath();ctx.roundRect(-cw/2,-ch/2,cw,ch,r);
    ctx.strokeStyle='rgba(236,232,223,0.16)';ctx.lineWidth=1;ctx.stroke();

    /* punch hole near the top — the rope's anchor point */
    ctx.beginPath();ctx.arc(0,-ch/2+ch*0.04,cw*0.04,0,Math.PI*2);
    ctx.fillStyle='#050508';ctx.fill();
    ctx.strokeStyle='rgba(236,232,223,0.35)';ctx.lineWidth=1.4;ctx.stroke();

    ctx.restore();
  }

  function drawPin(){
    ctx.beginPath();
    ctx.arc(nodes[0].x,nodes[0].y,4,0,Math.PI*2);
    ctx.fillStyle='rgba(236,232,223,0.5)';ctx.fill();
    ctx.strokeStyle='rgba(236,232,223,0.2)';ctx.lineWidth=8;ctx.stroke();
  }

  let raf,last=0;
  function loop(ts){
    const dt=Math.min((ts-last)/1000,0.033);last=ts;
    ctx.clearRect(0,0,W,H);
    simulate(dt);
    drawRope();
    drawCard();
    drawPin();
    raf=requestAnimationFrame(loop);
  }

  function getPos(e){
    const r=cv.getBoundingClientRect();
    const cl=e.touches?e.touches[0]:e;
    return{x:(cl.clientX-r.left)*(W/r.width),y:(cl.clientY-r.top)*(H/r.height)};
  }
  function onDown(e){
    const p=getPos(e);
    if(Math.hypot(p.x-card.cx,p.y-card.cy)<Math.max(card.w,card.h)*0.6){
      dragging=true;dragOffX=p.x-card.cx;dragOffY=p.y-card.cy;
      if(!e.touches)e.preventDefault();
    }
  }
  function onMove(e){
    const p=getPos(e);
    if(dragging){card.cx=p.x-dragOffX;card.cy=p.y-dragOffY;if(!e.touches)e.preventDefault();}
  }
  function onUp(){dragging=false;}
  cv.addEventListener('mousedown',onDown);
  cv.addEventListener('mousemove',onMove);
  cv.addEventListener('mouseup',onUp);
  cv.addEventListener('touchstart',onDown,{passive:true});
  cv.addEventListener('touchmove',onMove,{passive:true});
  cv.addEventListener('touchend',onUp);
  cv.addEventListener('touchcancel',onUp);

  /* preload fonts so canvas text renders correctly */
  document.fonts.load(`16px 'Instrument Serif'`).catch(()=>{});
  document.fonts.load(`16px 'DM Mono'`).catch(()=>{});

  const obs=new IntersectionObserver(entries=>{
    cancelAnimationFrame(raf);
    raf=entries.at(-1).isIntersecting?requestAnimationFrame(loop):null;
  });
  obs.observe(cv);
  window.addEventListener('resize',()=>{if(!raf)return;photoCache=null;initNodes();resetCard();});
})();

/* ══ ABOUT BENTO — ANIMATIONS ══ */
(function(){
  const sec=document.getElementById('pAbout');
  if(!sec)return;
  const spotlight=document.getElementById('abSpotlight');
  const bento=document.getElementById('abGrid');
  if(!bento)return;
  const cards=[...bento.querySelectorAll('.ab-card')];
  gsap.set(cards,{y:22});

  const entrObs=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return;
    entrObs.disconnect();
    cards.forEach((c,i)=>{
      setTimeout(()=>{
        c.classList.add('ab-in');
        gsap.to(c,{y:0,duration:.55,ease:'expo.out'});
        const sw=document.createElement('div');
        sw.style.cssText='position:absolute;inset:0;z-index:10;pointer-events:none;border-radius:12px;overflow:hidden;';
        const sh=document.createElement('div');
        sh.style.cssText='position:absolute;top:0;left:-100%;width:60%;height:100%;background:linear-gradient(90deg,transparent,rgba(236,232,223,0.06),transparent);';
        sw.appendChild(sh);c.appendChild(sw);
        gsap.to(sh,{left:'160%',duration:.6,ease:'power2.inOut',delay:.12,onComplete:()=>sw.remove()});
      },i*55);
    });
  },{threshold:0.05});
  entrObs.observe(sec);

  let spotActive=false;
  sec.addEventListener('mousemove',e=>{
    if(!spotlight)return;
    const r=sec.getBoundingClientRect();
    const sx=e.clientX-r.left,sy=e.clientY-r.top;
    if(!spotActive){spotActive=true;gsap.to(spotlight,{opacity:1,duration:.3});}
    gsap.to(spotlight,{left:sx,top:sy,duration:.08,ease:'none'});
    cards.forEach(card=>{
      const cr=card.getBoundingClientRect();
      const dist=Math.max(0,Math.hypot(e.clientX-(cr.left+cr.width/2),e.clientY-(cr.top+cr.height/2))-Math.max(cr.width,cr.height)/2);
      const gi=dist<=140?1:dist<=240?(240-dist)/100:0;
      card.style.setProperty('--gx',((e.clientX-cr.left)/cr.width*100).toFixed(1)+'%');
      card.style.setProperty('--gy',((e.clientY-cr.top)/cr.height*100).toFixed(1)+'%');
      card.style.setProperty('--gi',gi.toFixed(3));
    });
  });
  sec.addEventListener('mouseleave',()=>{
    spotActive=false;gsap.to(spotlight,{opacity:0,duration:.4});
    cards.forEach(c=>c.style.setProperty('--gi','0'));
  });

  cards.forEach(card=>{
    let pts=[];
    card.addEventListener('mousemove',e=>{
      const r=card.getBoundingClientRect();
      const nx=(e.clientX-r.left)/r.width-.5,ny=(e.clientY-r.top)/r.height-.5;
      gsap.to(card,{rotateX:-ny*10,rotateY:nx*10,duration:.18,ease:'power2.out',transformPerspective:800});
      const inn=card.querySelector('.ab-card-inner');
      if(inn)gsap.to(inn,{x:nx*5,y:ny*5,duration:.22,ease:'power2.out'});
    });
    card.addEventListener('mouseleave',()=>{
      gsap.to(card,{rotateX:0,rotateY:0,scale:1,duration:.45,ease:'elastic.out(1,.6)',transformPerspective:800});
      const inn=card.querySelector('.ab-card-inner');
      if(inn)gsap.to(inn,{x:0,y:0,duration:.4,ease:'elastic.out(1,.6)'});
      pts.forEach(p=>gsap.to(p,{scale:0,opacity:0,duration:.22,onComplete:()=>p.remove()}));pts=[];
    });
    card.addEventListener('mouseenter',()=>{
      gsap.to(card,{scale:1.012,duration:.18,ease:'power2.out'});
      for(let i=0;i<8;i++)setTimeout(()=>{
        if(!card.matches(':hover'))return;
        const p=document.createElement('div');p.className='ab-particle';
        const r=card.getBoundingClientRect();
        p.style.cssText=`left:${Math.random()*r.width}px;top:${Math.random()*r.height}px;opacity:0;`;
        card.appendChild(p);pts.push(p);
        gsap.fromTo(p,{scale:0,opacity:0},{scale:1,opacity:.55,duration:.28,ease:'back.out(1.7)'});
        gsap.to(p,{x:(Math.random()-.5)*80,y:(Math.random()-.5)*65,duration:1.8+Math.random()*2,ease:'none',repeat:-1,yoyo:true});
        gsap.to(p,{opacity:.12,duration:1.1,ease:'power2.inOut',repeat:-1,yoyo:true});
      },i*65);
    });
    card.addEventListener('click',e=>{
      const r=card.getBoundingClientRect();
      const x=e.clientX-r.left,y=e.clientY-r.top;
      const maxD=Math.max(Math.hypot(x,y),Math.hypot(x-r.width,y),Math.hypot(x,y-r.height),Math.hypot(x-r.width,y-r.height));
      const rip=document.createElement('div');rip.className='ab-ripple';
      rip.style.cssText=`width:${maxD*2}px;height:${maxD*2}px;left:${x-maxD}px;top:${y-maxD}px;background:radial-gradient(circle,rgba(236,232,223,.14) 0%,rgba(236,232,223,.05) 40%,transparent 70%);`;
      card.appendChild(rip);setTimeout(()=>rip.remove(),900);
      gsap.fromTo(card,{boxShadow:'0 0 0 1px rgba(236,232,223,.4)'},{boxShadow:'0 0 0 1px rgba(236,232,223,0)',duration:.55,ease:'power2.out'});
    });
  });
})();

/* ══ PAGE TITLE DECRYPT ══ */
function decryptPageTitle(el){
  const text=el.dataset.decrypt;
  if(!text||el.dataset.busy)return;
  el.dataset.busy='1';
  const CHARS='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#';
  const t0=performance.now(),dur=text.length*40;
  (function tick(){
    const done=Math.floor((performance.now()-t0)/dur*text.length);
    el.textContent=[...text].map((c,i)=>i<done||c===' '?c:CHARS[Math.floor(Math.random()*CHARS.length)]).join('');
    if(done<text.length)requestAnimationFrame(tick);
    else delete el.dataset.busy;
  })();
}

/* ══ SECTION FADE-IN ══ */
(function(){
  const obs=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        const sec=e.target;
        sec.classList.add('revealed');
        sec.querySelectorAll('.anim-el').forEach((el,i)=>{
          el.style.transitionDelay=(el.style.transitionDelay||((i*0.12)+'s'));
        });
        const t=sec.querySelector('.page-title[data-decrypt]');
        if(t)setTimeout(()=>decryptPageTitle(t),180);
      }
    });
  },{rootMargin:'-20% 0px'});
  document.querySelectorAll('.page-section').forEach(s=>obs.observe(s));
  document.querySelectorAll('.page-section').forEach(s=>{
    if(s.getBoundingClientRect().top<window.innerHeight)s.classList.add('revealed');
  });
  const siteEl=document.getElementById('site');
  const mo=new MutationObserver(()=>{
    if(siteEl.classList.contains('visible')){
      mo.disconnect();
      const p1=document.getElementById('p1');
      p1.classList.add('revealed');
      const t=p1.querySelector('.page-title[data-decrypt]');
      if(t)setTimeout(()=>decryptPageTitle(t),400);
    }
  });
  mo.observe(siteEl,{attributes:true,attributeFilter:['class']});
})();

/* ══ SECURITY FINDINGS ══ */
(function(){
  const sec=document.getElementById('pFindings');
  const L1=document.getElementById('dsL1'),L2=document.getElementById('dsL2');
  const attrId=document.getElementById('dsAttrId'),attrTg=document.getElementById('dsAttrTg'),sum=document.getElementById('dsSum');
  const pager=document.getElementById('dsPager');
  const FINDINGS=DISCLOSURES;
  document.getElementById('dsHits').innerHTML=disclosureRows('research.html');
  pager.innerHTML=FINDINGS.map((_,i)=>`<button class="ds-pager-dot${i===0?' on':''}" data-i="${i}" aria-label="Finding ${i+1}"></button>`).join('');

  /* scramble animation */
  const glyphs="abcdefghijklmnopqrstuvwxyz";
  function scrambleSet(el,html,dur,delay=0){
    const txt=html.replace(/<[^>]+>/g,'');
    const tags=html.match(/<[^>]+>/g)||[];
    const useTags=html.includes('<em>');
    return new Promise(res=>{
      setTimeout(()=>{
        const s=performance.now();
        (function tick(now){
          const p=Math.min((now-s)/dur,1);
          const rev=Math.floor(p*txt.length);
          let scrambled=txt.split("").map((c,i)=>{
            if(i<rev)return c;
            if(c===" "||c===","||c==="."||c===":")return c;
            return glyphs[Math.floor(Math.random()*glyphs.length)];
          }).join("");
          if(useTags){
            el.innerHTML=`<em>${scrambled}</em>`;
          }else{
            el.textContent=scrambled;
          }
          if(p<1)requestAnimationFrame(tick);
          else{ el.innerHTML=html; res(); }
        })(s);
      },delay);
    });
  }

  const stamp=document.getElementById('dsStamp');
  const dustCv=document.getElementById('dsDust');

  function fireStamp(){
    if(!stamp)return;
    stamp.classList.remove('stamped');
    void stamp.offsetWidth;
    setTimeout(()=>{
      stamp.classList.add('stamped');
      if(dustCv)burstDust(dustCv);
    },680);
  }

  function burstDust(cv){
    const W=200,H=200;
    cv.width=W;cv.height=H;
    const ctx2=cv.getContext('2d');
    const N=38;
    const particles=Array.from({length:N},()=>({
      x:W/2,y:H/2,
      vx:(Math.random()-0.5)*7.5,
      vy:(Math.random()-0.5)*7.5-(Math.random()*2),
      life:1,
      r:Math.random()*2.2+0.6,
      c:`rgba(242,${170+Math.floor(Math.random()*40)},${115+Math.floor(Math.random()*50)},`
    }));
    let af;
    function tick(){
      ctx2.clearRect(0,0,W,H);
      let alive=false;
      particles.forEach(p=>{
        p.x+=p.vx;p.y+=p.vy;
        p.vy+=0.12;/* gravity */
        p.vx*=0.97;p.life-=0.028;
        if(p.life>0){
          alive=true;
          ctx2.beginPath();
          ctx2.arc(p.x,p.y,p.r,0,Math.PI*2);
          ctx2.fillStyle=p.c+p.life+')';
          ctx2.fill();
        }
      });
      if(alive)af=requestAnimationFrame(tick);
      else{ctx2.clearRect(0,0,W,H);}
    }
    af=requestAnimationFrame(tick);
  }

  let idx=0,timer=null;
  function show(i){
    idx=i;
    const f=FINDINGS[i];
    pager.querySelectorAll('.ds-pager-dot').forEach((d,j)=>d.classList.toggle('on',j===i));
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){L1.textContent=f.l1;L2.innerHTML=`<em>${f.l2}.</em>`;}
    else{scrambleSet(L1,f.l1,700);scrambleSet(L2,`<em>${f.l2}.</em>`,850,150);}
    fireStamp();
    attrId.textContent=f.when;attrTg.textContent=f.who;sum.textContent=f.sum;
    stamp.textContent=f.status;stamp.className='ds-stamp st-'+f.st;
  }
  function stop(){clearInterval(timer);}
  function start(){stop();if(!matchMedia('(prefers-reduced-motion:reduce)').matches)timer=setInterval(()=>show((idx+1)%FINDINGS.length),6000);}
  pager.addEventListener('click',e=>{
    const b=e.target.closest('.ds-pager-dot');
    if(b){show(+b.dataset.i);stop();}
  });
  new IntersectionObserver(es=>{
    if(!es[0].isIntersecting){stop();return;}
    if(!sec.dataset.seen){sec.dataset.seen='1';show(0);}
    start();
  },{rootMargin:'-30% 0px'}).observe(sec);
})();

/* ══ SIDE NAV DOTS ══ */
(function(){
  const dots=[...document.querySelectorAll('.sn-dot')];
  if(!dots.length)return;
  const sc=document.getElementById('sc'),nav=dots[0].parentElement;
  let at=-1;
  dots.forEach(d=>{
    d.addEventListener('click',()=>{
      if(window._goTo)window._goTo(+d.dataset.n);
    });
  });
  function sync(){
    const cur=window._curSection();
    if(cur===at)return;
    at=cur;
    dots.forEach((d,i)=>{d.classList.toggle('on',i===cur);d.toggleAttribute('aria-current',i===cur);});
    nav.scrollTo({left:dots[cur].offsetLeft-(nav.clientWidth-dots[cur].offsetWidth)/2,behavior:'smooth'});
  }
  sc.addEventListener('scroll',sync,{passive:true});
  sync();
})();

/* ══ HERO LIGHT — follows the mouse across the name ══ */
(function(){
  if(matchMedia('(hover:none)').matches)return;
  const name=document.getElementById('twLine');
  document.getElementById('p1').addEventListener('mousemove',e=>{
    const r=name.getBoundingClientRect();
    gsap.to(name,{'--mx':e.clientX-r.left+'px','--my':e.clientY-r.top+'px',duration:.8,ease:'power3.out',overwrite:true});
  });
})();

/* ══ ROWS RISE IN ONE AFTER ANOTHER ══ */
document.querySelectorAll('#flowMenu,.intern-right .panel,.exp-ring,#dsHits,.cm-list').forEach(l=>[...l.children].forEach((c,i)=>c.style.setProperty('--i',l.matches('.exp-ring')?i%4:i)));
/* phones: each row waits until it is on screen, and the skill in the middle opens its band */
(function(){
  if(!matchMedia('(max-width:768px)').matches)return;
  const io=new IntersectionObserver(es=>es.filter(e=>e.isIntersecting).forEach((e,i)=>{
    io.unobserve(e.target);
    e.target.style.setProperty('--d',i*60+'ms');
    e.target.classList.replace('wait','in');
  }),{rootMargin:'0px 0px -7% 0px'});
  document.querySelectorAll('.lead,.menu-item,.intern-stat,.intern-card,.exp-ring,.file-item,.ds-hit,.ab-card,.cm-link').forEach(r=>{r.classList.add('wait');io.observe(r);});

  const skills=[...document.querySelectorAll('#flowMenu .menu-item')];
  const mid=new IntersectionObserver(es=>es.forEach(e=>{
    if(e.isIntersecting)skills.forEach(s=>s.classList.toggle('mob-active',s===e.target));
    else e.target.classList.remove('mob-active');
  }),{rootMargin:'-44% 0px -55% 0px'});
  skills.forEach(s=>mid.observe(s));
})();
