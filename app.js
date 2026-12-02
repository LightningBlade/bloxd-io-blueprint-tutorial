(() => {
"use strict";
const CHUNK=32, VOLUME=CHUNK*CHUNK*CHUNK;
const FALLBACK=new Map([[0,"Air"],[2,"Dirt"],[4,"Grass Block"],[5,"Sand"],[7,"Gravel"],[8,"Snow"],[15,"Maple Wood Planks"],[28,"Stone"],[29,"Messy Stone"],[31,"Smooth Stone"],[45,"Diamond Ore"],[106,"Glass"],[108,"Blue Glass"],[113,"Green Glass"],[117,"Orange Glass"],[119,"Purple Glass"],[120,"Red Glass"],[122,"Yellow Glass"],[126,"Water"],[128,"Bricks"],[129,"Stone Bricks"],[140,"Obsidian"],[147,"Bedrock"],[932,"Pear Trapdoor|meta|rot3|closed"],[952,"Board"],[953,"Board|meta|rot2"],[954,"Board|meta|rot3"],[955,"Board|meta|rot4"],[1273,"Wood Spikes"],[1277,"Diamond Spikes"],[1491,"Lava"],[1492,"Fat Brown Mushroom"]]);
const state={builds:[],active:0,layer:0,names:FALLBACK,view3d:"progress",textureOverrides:null,textureImages:new Map(),camera:{yaw:Math.PI/4,pitch:0.58,zoom:1,panX:0,panY:0}};
const $=id=>document.getElementById(id), fmt=n=>Number(n).toLocaleString("en-US");
function uvar(bytes,pos){let n=0,shift=0;for(let i=0;i<10;i++){if(pos.i>=bytes.length)throw Error("Unexpected end of file while reading a number.");const b=bytes[pos.i++];n+=(b&127)*Math.pow(2,shift);if(!(b&128))return n;shift+=7;}throw Error("Invalid number in schematic.");}
function avint(bytes,pos){const n=uvar(bytes,pos);return n%2===0?n/2:-(n+1)/2;}
function avbytes(bytes,pos){const len=avint(bytes,pos);if(len<0||pos.i+len>bytes.length)throw Error("Invalid byte field length.");const v=bytes.slice(pos.i,pos.i+len);pos.i+=len;return v;}
function avstring(bytes,pos){return new TextDecoder().decode(avbytes(bytes,pos));}
function decodeChunk(bytes){const out=new Uint32Array(VOLUME),p={i:0};let at=0;while(at<VOLUME){const count=uvar(bytes,p),id=uvar(bytes,p);if(!count||at+count>VOLUME)throw Error("Invalid block run in chunk.");out.fill(id,at,at+count);at+=count;}if(p.i!==bytes.length)throw Error("Unexpected extra bytes in chunk data.");return out;}
function parse(buffer,fileName){
 const bytes=new Uint8Array(buffer);if(bytes.length<8)throw Error("File is too small to be a Bloxd schematic.");
 const marker=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0,true);if(marker!==0&&marker!==4)throw Error("Unsupported schematic header marker: "+marker);
 const p={i:4},name=avstring(bytes,p),origin={x:avint(bytes,p),y:avint(bytes,p),z:avint(bytes,p)},declared={x:avint(bytes,p),y:avint(bytes,p),z:avint(bytes,p)};
 const raw=[];let chunks=0;
 while(true){
  let n=avint(bytes,p);if(n===0)break;if(n<0){n=-n;avint(bytes,p);}if(n>20000)throw Error("Schematic declares too many chunks.");
  for(let c=0;c<n;c++){
   const cx=avint(bytes,p),cy=avint(bytes,p),cz=avint(bytes,p),data=avbytes(bytes,p),blocks=decodeChunk(data);chunks++;
   for(let x=0;x<CHUNK;x++)for(let y=0;y<CHUNK;y++)for(let z=0;z<CHUNK;z++){
    const id=blocks[x*1024+y*32+z];
    if(id!==0){
     if(raw.length>=2000000)throw Error("This build contains over 2 million non-air blocks; the browser limit is 2 million.");
     // origin is the selection's offset inside the padded chunk grid.
     raw.push({x:cx*CHUNK+x-origin.x,y:cy*CHUNK+y-origin.y,z:cz*CHUNK+z-origin.z,id});
    }
   }
  }
 }
 if(!raw.length)throw Error("No non-air blocks were found. The file may use an unsupported format variant.");
 const min={x:Infinity,y:Infinity,z:Infinity},max={x:-Infinity,y:-Infinity,z:-Infinity};
 raw.forEach(b=>{min.x=Math.min(min.x,b.x);min.y=Math.min(min.y,b.y);min.z=Math.min(min.z,b.z);max.x=Math.max(max.x,b.x);max.y=Math.max(max.y,b.y);max.z=Math.max(max.z,b.z);});
 const occupiedSize={x:max.x-min.x+1,y:max.y-min.y+1,z:max.z-min.z+1};
 const validDeclared=Object.values(declared).every(v=>Number.isInteger(v)&&v>0&&v<=4096);
 let size=validDeclared?declared:occupiedSize;
 if(!validDeclared){raw.forEach(b=>{b.x-=min.x;b.y-=min.y;b.z-=min.z;});}
 const outOfBounds=raw.filter(b=>b.x<0||b.y<0||b.z<0||b.x>=size.x||b.y>=size.y||b.z>=size.z).length;
 const voxels=raw,layersMap=new Map(),idCounts=new Map();
 voxels.forEach(b=>{if(!layersMap.has(b.y))layersMap.set(b.y,[]);layersMap.get(b.y).push(b);idCounts.set(b.id,(idCounts.get(b.id)||0)+1);});
 const layers=[...layersMap.entries()].sort((a,b)=>a[0]-b[0]).map(([y,blocks])=>({y,blocks}));
 return {fileName,name:name||fileName.replace(/\.bloxdschem$/i,""),origin,declared,size,occupiedSize,outOfBounds,metadataBytes:bytes.length-p.i,voxels,layers,idCounts,chunks};
}
function blockName(id){return state.names.get(id)||("Unknown Bloxd block #"+id);}
function rootName(n){return n.split("|")[0].trim()||n;}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function totals(build){const m=new Map();for(const [id,count] of build.idCounts){const name=rootName(blockName(id));if(!m.has(name))m.set(name,{name,count:0,ids:[]});const item=m.get(name);item.count+=count;item.ids.push(id);}return [...m.values()].sort((a,b)=>a.name.localeCompare(b.name));}
const BLOCK_COLORS=new Map([[2,"#8b6548"],[4,"#68a84b"],[5,"#d8c17a"],[7,"#8b8b86"],[8,"#e8f3fa"],[15,"#a4774c"],[28,"#858b94"],[29,"#77766f"],[31,"#b6b9bd"],[45,"#49a6d7"],[106,"#c4e9ef"],[108,"#4b91dc"],[113,"#4eae72"],[117,"#e49a45"],[119,"#9368cb"],[120,"#d95858"],[122,"#e4cf4c"],[126,"#328bd0"],[128,"#a95e48"],[129,"#a0a4a8"],[140,"#343747"],[147,"#373b43"],[1491,"#ef7138"],[1492,"#9a6246"]]);
function color(id){return BLOCK_COLORS.get(id)||"#9a91b8";}
function shade(hex,factor){const n=parseInt(hex.slice(1),16),r=Math.max(0,Math.min(255,Math.round((n>>16)*factor))),g=Math.max(0,Math.min(255,Math.round(((n>>8)&255)*factor))),b=Math.max(0,Math.min(255,Math.round((n&255)*factor)));return "rgb("+r+","+g+","+b+")";}
const TEXTURE_ALIASES={2:"dirt",4:"grass",5:"sand",7:"gravel",8:"snow",15:"planks_maple",28:"stone",29:"messy_stone",31:"smooth_stone",45:"diamond_ore",106:"glass",108:"glass_blue",113:"glass_green",117:"glass_orange",119:"glass_purple",120:"glass_red",122:"glass_yellow",126:"water",128:"brick",129:"stonebrick",140:"obsidian",147:"bedrock",1491:"lava0"};
function textureCandidates(id,face){
 const name=rootName(blockName(id)).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
 const base=TEXTURE_ALIASES[id]||name;
 const list=[];
 if(id===4){list.push(face==="top"?"grass_top":"grass_block_side");}
 else if(id===15){list.push("planks_maple");}
 else if(id===5){list.push("sand");}
 else if(id===8){list.push("snow");}
 else if(id===106||[108,113,117,119,120,122].includes(id)){list.push(base);}
 else {list.push(base,base+"_side",base+"_top");}
 return [...new Set(list)];
}
function textureImage(id,face){
 if(!state.textureOverrides)return null;
 for(const key of textureCandidates(id,face)){
  const src=state.textureOverrides[key];if(!src)continue;
  if(state.textureImages.has(key))return state.textureImages.get(key);
  const img=new Image();state.textureImages.set(key,img);img.onload=()=>{if(state.builds.length)draw3D();};img.onerror=()=>state.textureImages.delete(key);img.src=src;return img;
 }
 return null;
}
function texturedPoly(ctx,pts,img,fallback){
 ctx.save();ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();
 if(img&&img.complete&&img.naturalWidth){ctx.save();ctx.clip();const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;ctx.drawImage(img,x,y,w,h);ctx.restore();}
 else{ctx.fillStyle=fallback;ctx.fill();}
 ctx.strokeStyle="rgba(7,12,24,.45)";ctx.lineWidth=.65;ctx.stroke();ctx.restore();
}
async function loadDefaultTextures(){
 try{
  const response=await fetch("https://raw.githubusercontent.com/LightningBlade/bloxd-io-textures/main/_json/default.json",{cache:"force-cache"});
  if(!response.ok)throw Error("Default texture pack request failed ("+response.status+")");
  const pack=await response.json();if(!pack.textureOverrides||typeof pack.textureOverrides!=="object")throw Error("Default texture pack has no textureOverrides");
  state.textureOverrides=pack.textureOverrides;state.textureImages.clear();
  if(state.builds.length){draw3D();status("Default Bloxd textures loaded ("+Object.keys(pack.textureOverrides).length+" textures).");}
 }catch(error){console.warn("Could not load the forked default Bloxd texture pack:",error);status("Using fallback block colours because the default texture pack could not be loaded.",true);}
}
function draw3D(){
 const canvas=$("blueprint-3d"),b=state.builds[state.active];if(!canvas||!b)return;
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),width=Math.max(320,Math.floor(rect.width)),height=Math.max(280,Math.floor(rect.height||360));
 canvas.width=Math.floor(width*dpr);canvas.height=Math.floor(height*dpr);
 const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
 const source=state.view3d==="current"?b.layers[state.layer].blocks:state.view3d==="progress"?b.voxels.filter(v=>v.y<=b.layers[state.layer].y):b.voxels;
 const blocks=source.slice(0,18000),cam=state.camera,cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 const project=(x,y,z)=>{const rx=x*cy-z*sy,rz=x*sy+z*cy;return [rx,rz*sp-y*cp];};
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const v of blocks)for(const c of [[0,0,0],[1,0,0],[0,0,1],[1,0,1],[0,1,0],[1,1,0],[0,1,1],[1,1,1]]){const q=project(v.x+c[0],v.y+c[1],v.z+c[2]);minX=Math.min(minX,q[0]);maxX=Math.max(maxX,q[0]);minY=Math.min(minY,q[1]);maxY=Math.max(maxY,q[1]);}
 const spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY),fit=Math.min((width-44)/spanX,(height-52)/spanY),scale=fit*cam.zoom;
 const ox=(width-(minX+maxX)*scale)/2+cam.panX,oy=(height-(minY+maxY)*scale)/2+cam.panY;
 const point=(x,y,z)=>{const q=project(x,y,z);return [ox+q[0]*scale,oy+q[1]*scale];};
 const shade=(hex,factor)=>{const n=parseInt(hex.slice(1),16),r=Math.round((n>>16)*factor),g=Math.round(((n>>8)&255)*factor),bl=Math.round((n&255)*factor);return "rgb("+r+","+g+","+bl+")";};
 const faces=[];
 for(const v of blocks){
  const co=color(v.id),top=[[v.x,v.y+1,v.z],[v.x+1,v.y+1,v.z],[v.x+1,v.y+1,v.z+1],[v.x,v.y+1,v.z+1]].map(p=>point(...p));
  const xFace=(cy>=0?[[v.x+1,v.y,v.z],[v.x+1,v.y,v.z+1],[v.x+1,v.y+1,v.z+1],[v.x+1,v.y+1,v.z]]:[[v.x,v.y,v.z+1],[v.x,v.y,v.z],[v.x,v.y+1,v.z],[v.x,v.y+1,v.z+1]]).map(p=>point(...p));
  const zFace=(sy>=0?[[v.x,v.y,v.z+1],[v.x+1,v.y,v.z+1],[v.x+1,v.y+1,v.z+1],[v.x,v.y+1,v.z+1]]:[[v.x+1,v.y,v.z],[v.x,v.y,v.z],[v.x,v.y+1,v.z],[v.x+1,v.y+1,v.z]]).map(p=>point(...p));
  const depth=(v.x*cy-v.z*sy)+(v.x*sy+v.z*cy)+v.y*.35;
  faces.push({depth,items:[[xFace,textureImage(v.id,"side"),shade(co,.66)],[zFace,textureImage(v.id,"side"),shade(co,.82)],[top,textureImage(v.id,"top"),co]]});
 }
 faces.sort((a,b)=>a.depth-b.depth);
 for(const face of faces)for(const item of face.items)texturedPoly(ctx,item[0],item[1],item[2]);
 if(source.length>blocks.length){ctx.fillStyle="#b9c6dd";ctx.font="12px Segoe UI";ctx.fillText("Showing "+fmt(blocks.length)+" of "+fmt(source.length)+" block placements.",12,20);}
 ctx.fillStyle="#98a8c3";ctx.font="11px Segoe UI";
 ctx.fillText((state.view3d==="all"?"Full build":state.view3d==="progress"?"Build progress · through layer "+(state.layer+1)+" of "+b.layers.length:"Current layer")+" · drag to rotate · wheel to zoom · right-drag to move",12,height-12);
}
function resetCamera(){state.camera={yaw:Math.PI/4,pitch:0.58,zoom:1,panX:0,panY:0};draw3D();}
function setup3DControls(){
 const canvas=$("blueprint-3d");if(!canvas||canvas.dataset.controlsReady)return;canvas.dataset.controlsReady="1";
 let active=null,lastX=0,lastY=0;
 canvas.addEventListener("contextmenu",e=>e.preventDefault());
 canvas.addEventListener("pointerdown",e=>{active=(e.button===2||e.shiftKey)?"pan":"rotate";lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.classList.add("dragging");});
 canvas.addEventListener("pointermove",e=>{if(!active)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;if(active==="rotate"){state.camera.yaw+=dx*.009;state.camera.pitch=Math.max(-1.15,Math.min(1.15,state.camera.pitch+dy*.008));}else{state.camera.panX+=dx;state.camera.panY+=dy;}draw3D();});
 const stop=()=>{active=null;canvas.classList.remove("dragging");};canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);canvas.addEventListener("lostpointercapture",stop);
 canvas.addEventListener("wheel",e=>{e.preventDefault();state.camera.zoom=Math.max(.25,Math.min(5,state.camera.zoom*Math.exp(-e.deltaY*.001)));draw3D();},{passive:false});
 $("zoom-in").addEventListener("click",()=>{state.camera.zoom=Math.min(5,state.camera.zoom*1.2);draw3D();});
 $("zoom-out").addEventListener("click",()=>{state.camera.zoom=Math.max(.25,state.camera.zoom/1.2);draw3D();});
 $("reset-camera").addEventListener("click",resetCamera);
}
function renderColorLegend(b){
 const seen=new Map();for(const [id,count] of b.idCounts){const name=rootName(blockName(id));if(!seen.has(name))seen.set(name,{ids:[],count:0});seen.get(name).ids.push(id);seen.get(name).count+=count;}
 $("color-legend").innerHTML=[...seen.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([name,v])=>'<span class="legend-item"><i style="background:'+color(v.ids[0])+'"></i><span>'+esc(name)+'</span><b>×'+fmt(v.count)+'</b></span>').join("");
}
async function loadCatalog(){try{const r=await fetch("https://raw.githubusercontent.com/imu31465/Bloxd-Entries-Data/main/entries.json");if(!r.ok)throw Error("Catalog unavailable");const a=await r.json();if(!Array.isArray(a))throw Error("Unexpected catalogue format");const m=new Map(FALLBACK);a.forEach(e=>{if(Number.isFinite(Number(e.id))&&e.name)m.set(Number(e.id),String(e.name));});if(m.size>100)state.names=m;}catch(e){console.info("Using built-in Bloxd block names.",e.message);}if(state.builds.length)renderBuild();}
function status(message,error){$("upload-status").textContent=message;$("upload-status").classList.toggle("error",!!error);}
async function addFiles(list){const files=[...list].filter(f=>f.name.toLowerCase().endsWith(".bloxdschem"));if(!files.length){status("Please choose a .bloxdschem file.",true);return;}let added=0;for(const f of files){try{state.builds.push(parse(await f.arrayBuffer(),f.name));added++;}catch(e){status(f.name+": "+e.message,true);}}if(added){state.active=state.builds.length-1;state.layer=0;$("workspace").hidden=false;$("file-tabs").hidden=state.builds.length<2;renderTabs();renderBuild();status(added+" schematic file(s) read locally. Block counts and layer placements are decoded; custom block/entity metadata ("+state.builds[state.active].metadataBytes+" trailing bytes) is not interpreted yet. Please verify this beta decoder's results.");}}
function renderTabs(){$("file-tabs").innerHTML=state.builds.map((b,i)=>'<button class="file-tab '+(i===state.active?"active":"")+'" data-index="'+i+'">'+esc(b.name)+'</button>').join("");$("file-tabs").querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>{state.active=Number(btn.dataset.index);state.layer=0;renderTabs();renderBuild();}));}
function renderBuild(){const b=state.builds[state.active];if(!b)return;$("build-name").textContent=b.name;$("build-subtitle").textContent=b.fileName+" · Selection offset "+b.origin.x+", "+b.origin.y+", "+b.origin.z+" · "+b.chunks+" chunk(s) · occupied bounds "+b.occupiedSize.x+" × "+b.occupiedSize.y+" × "+b.occupiedSize.z+(b.outOfBounds?" · warning: "+b.outOfBounds+" block(s) outside stored dimensions":"");$("stat-blocks").textContent=fmt(b.voxels.length);$("stat-layers").textContent=fmt(b.layers.length);$("stat-dimensions").textContent=b.size.x+" × "+b.size.y+" × "+b.size.z;$("stat-types").textContent=fmt(b.idCounts.size);renderMaterials(b);renderLayer();}
function renderMaterials(b){const ms=totals(b),q=$("material-search").value.trim().toLowerCase();$("material-count").textContent=ms.length+" items";$("materials-list").innerHTML=ms.filter(m=>m.name.toLowerCase().includes(q)).map(m=>'<label class="material-row"><input type="checkbox"><span class="material-name">'+esc(m.name)+'<span class="material-id">ID '+m.ids.join(", ")+'</span></span><b class="material-qty">'+fmt(m.count)+'</b></label>').join("")||'<p class="muted">No materials found.</p>';$("materials-list").querySelectorAll("input").forEach(i=>i.addEventListener("change",()=>i.closest(".material-row").classList.toggle("checked",i.checked)));}
function renderLayer(){
 const b=state.builds[state.active],layer=b.layers[state.layer];if(!layer)return;
 draw3D();renderColorLegend(b);
 $("view-all").classList.toggle("active",state.view3d==="all");$("view-current").classList.toggle("active",state.view3d==="current");$("view-progress").classList.toggle("active",state.view3d==="progress");
 $("layer-counter").textContent="Layer "+(state.layer+1)+" / "+b.layers.length;
 $("layer-title").textContent="Local Y = "+layer.y;
 $("layer-info").textContent=fmt(layer.blocks.length)+" block placements on this layer. X runs left to right; Z runs top to bottom.";
 $("prev-step").disabled=state.layer===0;$("next-step").disabled=state.layer===b.layers.length-1;
 const mat=new Map();layer.blocks.forEach(v=>{const n=rootName(blockName(v.id));mat.set(n,(mat.get(n)||0)+1);});
 $("layer-materials").innerHTML=[...mat.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([n,c])=>'<span class="layer-chip">'+esc(n)+' <b>×'+c+'</b></span>').join("");
 const map=$("layer-map"),w=b.size.x,d=b.size.z,cell=Math.max(5,Math.min(15,Math.floor(350/Math.max(w,d)))),cells=new Map(layer.blocks.map(v=>[v.x+","+v.z,v]));
 $("axis-x").innerHTML="";$("axis-y").innerHTML="";map.style.width="auto";map.style.height="auto";map.style.gridTemplateColumns="";map.style.gridTemplateRows="";
 if(w*d>65536){
  map.style.display="block";map.innerHTML='<p class="muted">The schematic footprint is too large to draw safely as a full grid. Use the coordinates table below or export JSON for the complete layer.</p>';
  $("block-inspector").textContent="Map hidden for performance; block coordinates remain available below.";
 }else{
  map.style.display="grid";map.style.gridTemplateColumns="repeat("+w+","+cell+"px)";map.style.gridTemplateRows="repeat("+d+","+cell+"px)";map.style.setProperty("--cell",cell+"px");map.style.width=(w*(cell+1))+"px";let html="";
  for(let z=0;z<d;z++)for(let x=0;x<w;x++){const v=cells.get(x+","+z);html+=v?'<button class="map-cell" style="background:'+color(v.id)+'" data-x="'+x+'" data-z="'+z+'" title="'+esc(blockName(v.id))+' · ('+x+', '+layer.y+', '+z+')"></button>':'<span class="map-cell" style="background:#1a2530;opacity:.35"></span>';}
  map.innerHTML=html;$("axis-x").innerHTML="<span>0</span><span>"+Math.floor((w-1)/2)+"</span><span>"+(w-1)+"</span>";$("axis-y").innerHTML="<span>0</span><span>"+Math.floor((d-1)/2)+"</span><span>"+(d-1)+"</span>";
  $("block-inspector").textContent="Select a coloured square to inspect its block and coordinates.";
  map.querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>{const x=Number(btn.dataset.x),z=Number(btn.dataset.z),v=cells.get(x+","+z);map.querySelectorAll("button").forEach(el=>el.classList.toggle("selected",el===btn));$("block-inspector").textContent=blockName(v.id)+" · local coordinates ("+x+", "+layer.y+", "+z+") · Bloxd block ID "+v.id;}));
 }
 const rows=layer.blocks.slice().sort((a,b)=>a.z-b.z||a.x-b.x);
 $("coordinate-rows").innerHTML=rows.slice(0,500).map(v=>"<tr><td>"+esc(blockName(v.id))+"</td><td>"+v.x+"</td><td>"+v.y+"</td><td>"+v.z+"</td><td>"+v.id+"</td></tr>").join("");
 $("coordinate-footer").textContent=rows.length>500?"Showing 500 of "+fmt(rows.length)+" blocks. Export JSON for the complete coordinates.":fmt(rows.length)+" block placements in this layer.";
}
function guideJSON(b){return {format:"Bloxd.io .bloxdschem tutorial (beta decoder)",sourceFile:b.fileName,schematicName:b.name,selectionOffsetInPaddedChunkGrid:b.origin,storedDimensions:b.size,occupiedNonAirBounds:b.occupiedSize,outOfBoundsBlockCount:b.outOfBounds,unparsedTrailingMetadataBytes:b.metadataBytes,totalBlocks:b.voxels.length,chunks:b.chunks,metadataNote:"Custom block/entity metadata after the chunk array is not decoded by this version.",materials:totals(b).map(m=>({name:m.name,count:m.count,blockIds:m.ids})),steps:b.layers.map(l=>({localY:l.y,blockCount:l.blocks.length,blocks:l.blocks.map(v=>({x:v.x,y:v.y,z:v.z,blockId:v.id,blockName:blockName(v.id)}))}))};}
function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);}
$("file-input").addEventListener("change",e=>addFiles(e.target.files));const dz=$("dropzone");["dragenter","dragover"].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add("dragover");}));["dragleave","drop"].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.remove("dragover");}));dz.addEventListener("drop",e=>addFiles(e.dataTransfer.files));
$("view-all").addEventListener("click",()=>{state.view3d="all";renderLayer();});$("view-current").addEventListener("click",()=>{state.view3d="current";renderLayer();});$("view-progress").addEventListener("click",()=>{state.view3d="progress";renderLayer();});window.addEventListener("resize",()=>{if(state.builds.length)draw3D();});
$("prev-step").addEventListener("click",()=>{if(state.layer>0){state.layer--;renderLayer();}});$("next-step").addEventListener("click",()=>{if(state.layer<state.builds[state.active].layers.length-1){state.layer++;renderLayer();}});$("material-search").addEventListener("input",()=>renderMaterials(state.builds[state.active]));$("reset-checks").addEventListener("click",()=>{$("materials-list").querySelectorAll("input").forEach(i=>{i.checked=false;i.closest(".material-row").classList.remove("checked");});});
$("export-json").addEventListener("click",()=>{const b=state.builds[state.active];download(b.name.replace(/[^a-z0-9-_]+/gi,"-")+"-guide.json",JSON.stringify(guideJSON(b),null,2),"application/json");});
function printGuide(){
 const b=state.builds[state.active];if(!b)return;
 const printWindow=window.open("","_blank");
 if(!printWindow){status("Your browser blocked the print window. Allow pop-ups for this site and try again.",true);return;}
 const materials=totals(b).map(m=>"<tr><td>"+esc(m.name)+"</td><td>"+fmt(m.count)+"</td></tr>").join("");
 const steps=b.layers.map((layer,index)=>{
  const rows=layer.blocks.slice().sort((a,c)=>a.z-c.z||a.x-c.x).slice(0,500).map(v=>"<tr><td>"+esc(blockName(v.id))+"</td><td>"+v.x+"</td><td>"+v.y+"</td><td>"+v.z+"</td><td>"+v.id+"</td></tr>").join("");
  const cells=new Map(layer.blocks.map(v=>[v.x+","+v.z,v]));
  let map="";
  if(b.size.x*b.size.z<=4096){let html="";for(let z=0;z<b.size.z;z++)for(let x=0;x<b.size.x;x++){const v=cells.get(x+","+z);html+="<span style='background:"+(v?color(v.id):"#edf0f2")+"'></span>";}map="<div class='print-map' style='grid-template-columns:repeat("+b.size.x+",9px)'>"+html+"</div>";}
  else map="<p class='muted'>Layer map omitted because the footprint is large. Use the coordinate list and JSON export.</p>";
  return "<section class='step'><h2>Step "+(index+1)+" — local Y "+layer.y+"</h2><p>"+fmt(layer.blocks.length)+" block placements on this layer.</p>"+map+"<table><thead><tr><th>Block</th><th>X</th><th>Y</th><th>Z</th><th>ID</th></tr></thead><tbody>"+rows+"</tbody></table>"+(layer.blocks.length>500?"<p class='muted'>Only the first 500 coordinate rows are printed. Export JSON for all placements.</p>":"")+"</section>";
 }).join("");
 const html="<!doctype html><html><head><meta charset='utf-8'><title>"+esc(b.name)+" — Bloxd Blueprint guide</title><style>body{font:12px Arial,sans-serif;color:#17202a;margin:28px;line-height:1.4}h1{font-size:24px}h2{font-size:17px;border-bottom:2px solid #ddd;padding-bottom:6px}table{border-collapse:collapse;width:100%;margin:10px 0 20px}th,td{text-align:left;border-bottom:1px solid #ddd;padding:5px 7px;font-size:10px}th{background:#eef2f5}.meta,.muted{color:#617080}.summary{display:flex;gap:25px;margin:18px 0}.summary b{font-size:18px;display:block}.print-map{display:grid;gap:1px;width:max-content;padding:3px;background:#ddd;margin:12px 0;break-inside:avoid}.print-map span{width:9px;height:9px;display:block}.step{break-before:page}.step:first-of-type{break-before:auto}@media print{body{margin:12mm}.step{break-before:page}tr{break-inside:avoid}}</style></head><body><h1>"+esc(b.name)+" — Bloxd building guide</h1><p class='meta'>"+esc(b.fileName)+" · stored dimensions "+b.size.x+" × "+b.size.y+" × "+b.size.z+" · selection offset "+b.origin.x+", "+b.origin.y+", "+b.origin.z+"</p><div class='summary'><div><b>"+fmt(b.voxels.length)+"</b>Blocks</div><div><b>"+fmt(b.layers.length)+"</b>Occupied layers</div><div><b>"+fmt(b.chunks)+"</b>Chunks</div></div><h2>Materials required</h2><table><thead><tr><th>Material</th><th>Quantity</th></tr></thead><tbody>"+materials+"</tbody></table>"+steps+"</body></html>";
 printWindow.document.open();printWindow.document.write(html);printWindow.document.close();printWindow.focus();setTimeout(()=>printWindow.print(),400);
}
$("print-guide").addEventListener("click",printGuide);
$("copy-coordinates").addEventListener("click",async()=>{const b=state.builds[state.active],l=b.layers[state.layer],txt=l.blocks.map(v=>[blockName(v.id),v.x,v.y,v.z,v.id].join("\t")).join("\n");try{await navigator.clipboard.writeText(txt);$("copy-coordinates").textContent="Copied ✓";}catch(e){download("layer-"+l.y+"-coordinates.tsv",txt,"text/tab-separated-values");}});
setup3DControls();loadCatalog();loadDefaultTextures();
})();