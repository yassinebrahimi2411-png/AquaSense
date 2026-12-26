const Q=s=>document.querySelector(s);
let showPool=()=>{};
(()=>{
  if(!window.THREE){Q('#stage').textContent='3D view unavailable';return}
  let r; try{r=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch{Q('#stage').textContent='3D view unavailable';return}
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(36,2,.1,100); cam.position.set(0,5,8); cam.lookAt(0,0,0);
  Q('#stage').append(r.domElement); r.setPixelRatio(Math.min(devicePixelRatio,2));
  scene.add(new THREE.HemisphereLight(0xffffff,0x1b4f72,1)); const sun=new THREE.DirectionalLight(0xffffff,.6); sun.position.set(3,6,2); scene.add(sun);
  const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.3,...o});
  const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
  const water=(g,p,color)=>{const w=mesh(g,mat(color,{transparent:true,opacity:.85,roughness:.1,flatShading:true}),0,.25,0,p);w.rotation.x=-Math.PI/2;p.userData.water=w;return w};
  const pools=[0,1,2].map(i=>{const g=new THREE.Group();scene.add(g);g.userData.extra=[];
    if(i===0){ water(new THREE.PlaneGeometry(5,2.8,40,24),g,0x17a2e8);
      for(const [w,d,x,z] of [[5.4,.2,0,-1.5],[5.4,.2,0,1.5],[.2,2.8,-2.6,0],[.2,2.8,2.6,0]])mesh(new THREE.BoxGeometry(w,.7,d),mat(0xf2f7fa),x,0,z,g);
      for(const z of [-.5,.5])for(let x=-2.2;x<=2.2;x+=.4)mesh(new THREE.SphereGeometry(.07),mat(x%.8?0xe5383b:0xffffff),x,.33,z,g);
    }else{ const R=i===1?1.9:1.6, col=i===1?0x35d0d8:0x3f8fe0;
      water(new THREE.RingGeometry(0,R,48,12),g,col);
      const rim=mesh(new THREE.TorusGeometry(R,i===1?.28:.22,16,48),mat(i===1?0xffb13d:0x9c6b48),0,.3,0,g);rim.rotation.x=Math.PI/2;
      if(i===1){const duck=new THREE.Group();g.add(duck);mesh(new THREE.SphereGeometry(.35,20,20),mat(0xffd60a),0,0,0,duck);mesh(new THREE.SphereGeometry(.22,20,20),mat(0xffd60a),.25,.35,0,duck);mesh(new THREE.ConeGeometry(.09,.22,12),mat(0xff7b00),.52,.33,0,duck).rotation.z=-Math.PI/2;g.userData.duck=duck}
      else for(let k=0;k<45;k++)g.userData.extra.push(mesh(new THREE.SphereGeometry(.05+Math.random()*.06,8,8),mat(0xffffff,{transparent:true,opacity:.7}),(Math.random()-.5)*2,.3,(Math.random()-.5)*2,g));
    }
    return g});
  let cur, born=0; showPool=i=>{pools.forEach((p,j)=>p.visible=i===j);cur=pools[i];born=performance.now()}; showPool(0);
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const size=()=>{const w=Q('#stage').clientWidth;r.setSize(w,w*.55);cam.aspect=1/.55;cam.updateProjectionMatrix()}; addEventListener('resize',size); size();
  let drag=0,x0=null; const el=r.domElement; el.style.touchAction='pan-y';
  el.onpointerdown=e=>x0=e.clientX; el.onpointerup=el.onpointerleave=()=>x0=null; el.onpointermove=e=>{if(x0!==null){drag+=(e.clientX-x0)*.01;x0=e.clientX}};
  r.setAnimationLoop(ms=>{const s=still?0:ms/1000, k=still?1:Math.min(1,(ms-born)/600);
    cur.scale.setScalar(.6+.4*k*(2-k)); cur.rotation.y=Math.sin(s*.3)*.5+drag;
    const pos=cur.userData.water.geometry.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(pos.getX(i)*3+s*2)*.05+Math.cos(pos.getY(i)*4+s*1.6)*.04); pos.needsUpdate=true;
    if(cur.userData.duck){const d=cur.userData.duck;d.position.set(Math.cos(s*.6),.45+Math.sin(s*3)*.05,Math.sin(s*.6));d.rotation.y=-s*.6-Math.PI/2}
    cur.userData.extra.forEach((b,i)=>{b.position.y=.25+((s*.5+i*.13)%1)*.8});
    r.render(scene,cam)});
})();
