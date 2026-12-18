// Una sola intersección frontal decide la visibilidad. Las piezas que rodean
// el ancla pueden ocluirla, incluso cuando la seleccionada es un conjunto.
export function drawLabels(v){
 const st=v.state,ov=v.overlay,w=v.host.clientWidth,h=v.host.clientHeight;
 const mode=v.labelMode||'essential';
 if(!st.labels||['off','exam'].includes(mode)||v.exam||v._lowRes){ov.replaceChildren();v._labStale=true;return}
 v._labStale=false;
 const {l=0,r=0}=v.insets||{},mid=(w+l-r)/2,usable=w-l-r,small=usable<620;
 const distance=v.camera.position.distanceTo(v.controls.target);
 const max=Math.min(mode==='extended'?14:10,(small?4:6)+(distance<1.8?3:0)+(mode==='extended'?4:0));
 const side=small?6:18,width=Math.min(small?118:214,usable*.31);
 if(width<65||h<150){ov.replaceChildren();return}
 const nodes=[],buttons=document.createDocumentFragment();
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width',w);svg.setAttribute('height',h);
 const viewport=v.host.getBoundingClientRect();
 const blocks=[...document.querySelectorAll('#zoomRail,#orientation,#layerbar,#regionchip,#multibar,#quizbanner,#monitor')].map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height);
 const candidates=mode==='selected'?[st.selected]:(v.labelKeys||[]);
 const occluders=(v.pickables||[]).filter(m=>v.S.get(m.userData.key)?.op>=.5);
 let tests=0;
 for(const k of candidates){
  if(nodes.length>=max||tests>=40)break;
  let s=v.S.get(k);if(!s)continue;
  const members=s.replaced?v.members(k):[k];
  if(s.replaced)s=members.map(x=>v.S.get(x)).filter(x=>x?.vis).sort((a,b)=>b.radius-a.radius)[0];
  if(!s?.vis)continue;
  const pt=s.anchor.clone().add(s.mesh.position),p=pt.clone().project(v.camera);
  if(Math.abs(p.z)>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;
  const x=(p.x+1)*w/2,y=(1-p.y)*h/2,left=x<mid;
  if(x<l+side||x>w-r-side||y<12||y>h-12)continue;
  if(v.clipPlanes.length&&v.clipPlane.distanceToPoint(pt)<0)continue;
  const dir=pt.sub(v.camera.position),dist=dir.length();
  tests++;v.raycaster.set(v.camera.position,dir.normalize());v.raycaster.far=dist+.002;
  const hit=v.raycaster.intersectObjects(occluders,false).find(o=>!v.clipPlanes.length||v.clipPlane.distanceToPoint(o.point)>=0);
  v.raycaster.far=Infinity;
  if(hit&&!members.includes(hit.object.userData.key))continue;
  if(!hit&&s.op<.5&&k!==st.selected)continue;
  const room=(left?x-l:w-r-x)-side-14,limit=Math.min(room,width);
  if(limit<60)continue;
  const lx=left?Math.max(l+side+limit,x-88):Math.min(w-r-side-limit,x+88);
  const x0=viewport.left+lx-(left?limit:0),x1=x0+limit;
  const ly=[0,-48,48,-96,96].map(d=>d+y).find(t=>{
    if(t<25||t>=h-24||nodes.some(n=>n.left===left&&Math.abs(t-n.ly)<46))return false;
    const sy=viewport.top+t;
    return !blocks.some(b=>b.right>x0-4&&b.left<x1+4&&b.bottom>sy-24&&b.top<sy+24);
  });
  if(ly===undefined)continue;
  const cls=k===st.selected?' sel':'';
  const btn=document.createElement('button');
  btn.className='lab '+(left?'l':'r')+cls;btn.dataset.k=k;btn.title=v.meta(k)?.name||k;
  const text=document.createElement('span');
  btn.setAttribute('aria-label',btn.title);btn.append(text);
  text.textContent=btn.title.replace(/músculo /gi,'').replace(/^./,c=>c.toUpperCase());
  Object.assign(btn.style,{top:ly+'px',maxWidth:limit+'px',[left?'right':'left']:(left?w-lx:lx)+'px'});
  buttons.append(btn);
  nodes.push({left,ly,x,y,lx,cls});
 }
 svg.innerHTML=nodes.map(({x,y,lx,ly,cls})=>`<path class="ll${cls}" d="M${x} ${y} L${(x+lx)/2} ${ly} H${lx}"/><circle class="ld${cls}" cx="${x}" cy="${y}" r="2.8"/>`).join('');
 ov.replaceChildren(svg,buttons);
}
