function filterList(){
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
  const q=norm($('query').value.trim());
  let count=0;
  items.forEach(({id,name,options},i)=>{
    const hit=String(id).startsWith($('filter').value)&&norm(name+' '+id+' '+JSON.stringify(options||{})).includes(q);
    $('list').children[i].hidden=!hit;
    if(hit)count++;
  });
  $('count').textContent=count+' / '+items.length+' mục';
}
const defaultPosition={x:5,y:45,size:32,visible:true};
let position={...defaultPosition};
function clamp(v,min,max){return Math.min(max,Math.max(min,v))}
function limits(size){
  const frame=$('frame');
  const height=frame.clientHeight||1;
  const caption=frame.querySelector('.caption');
  const bottom=caption.offsetTop?caption.offsetTop/height*100:76;
  return {x:100-size,y:Math.max(17,bottom-2-size*9/16)};
}
function stickerDrag(active){
  const box=$('sticker');
  // Align the phase across preview and OBS, even when opened at different times.
  if(!active){
    const period=2*Math.PI/0.003;
    box.style.setProperty('--float-delay',-(Date.now()%period)+'ms');
  }
  box.classList.toggle('dragging',active);
}
function placeSticker(pos){
  const box=$('sticker'), {x,y}=limits(pos.size);
  box.style.width=pos.size+'%';
  box.style.left=clamp(pos.x,0,x)+'%';
  box.style.top=clamp(pos.y,17,y)+'%';
}
function drawSticker(src,pos,name){
  position=pos;
  const box=$('sticker'), img=$('stickerImg');
  const wasHidden=box.hidden;
  box.hidden=!src||!pos.visible;
  if(wasHidden&&!box.hidden)stickerDrag(false);
  $('stickerText').textContent=name.trim();
  box.title=name;
  img.alt=name;
  if(!box.hidden && img.src!==src){
    img.onerror=()=>{box.hidden=true};
    img.src=src;
  }
  placeSticker(pos);
}
function setupSticker(){
  try{
    const p=JSON.parse(localStorage.aoiPos);
    if(Number.isFinite(p?.x)&&Number.isFinite(p.y))
      position={x:p.x,y:p.y,size:clamp(Number(p.size)||32,20,50),visible:p.visible!==false};
  }catch{}
  const box=$('sticker');
  function save(){try{localStorage.aoiPos=JSON.stringify(position)}catch{}}
  function update(changes,persist=true){
    const next={...position,...changes}, max=limits(next.size);
    next.x=clamp(next.x,0,max.x);next.y=clamp(next.y,17,max.y);
    position=next;
    $('visibleSticker').checked=next.visible;
    $('cardSize').value=next.size;
    $('cardPercent').textContent=next.size+'%';
    $('cardX').value=100*next.x/max.x;
    $('cardY').value=100*(next.y-17)/(max.y-17||1);
    placeSticker(next);
    channel.postMessage({move:next});
    if(persist)save();
  }
  update({},false);
  $('visibleSticker').onchange=e=>{update({visible:e.target.checked});sync()};
  $('cardSize').oninput=e=>update({size:+e.target.value});
  $('cardX').oninput=e=>update({x:limits(position.size).x*e.target.value/100});
  $('cardY').oninput=e=>update({y:17+(limits(position.size).y-17)*e.target.value/100});
  $('stickerFile').onchange=()=>{
    const file=$('stickerFile').files[0];
    if(!file?.type.startsWith('image/'))return;
    const reader=new FileReader(), item=items[index];
    reader.onload=()=>{item.sticker=reader.result;update({visible:true});sync()};
    reader.readAsDataURL(file);
  };
  $('clearSticker').onclick=()=>{items[index].sticker='';$('stickerFile').value='';update({visible:true});sync()};
  $('centerSticker').onclick=()=>{update(defaultPosition);sync()};
  $('randomSticker').onclick=()=>{
    const max=limits(position.size);
    update({visible:true,x:Math.random()*max.x,y:17+Math.random()*(max.y-17)});sync();
  };
  let start;
  box.onpointerdown=e=>{
    if(start || e.button!==0)return;
    box.setPointerCapture(e.pointerId);
    stickerDrag(true);
    channel.postMessage({dragging:true});
    start={x:e.clientX,y:e.clientY,pos:position};
  };
  box.onpointermove=e=>{
    if(!start)return;
    const r=$('frame').getBoundingClientRect();
    update({x:start.pos.x+100*(e.clientX-start.x)/r.width,
      y:start.pos.y+100*(e.clientY-start.y)/r.height},false);
  };
  box.onlostpointercapture=()=>{
    start=null;
    stickerDrag(false);
    channel.postMessage({dragging:false});
    save();
  };
}
window.addEventListener('resize',()=>placeSticker(position));
const localDay=()=>new Date().toLocaleDateString('sv-SE');
let banner={text:'Tư vấn chọn ga theo kích thước nệm',color:'#00385c',ink:'#ffffff',enabled:false,today:true,day:localDay()};
function paintBanner(config){
  if(!config)return;
  banner=config;
  const panel=$('liveBanner');
  $('productInfo').hidden=config.showInfo===false;
  panel.textContent=config.text;
  panel.style.backgroundColor=config.color;
  panel.style.color=config.ink;
  panel.hidden=!config.enabled||!config.text.trim()||(config.today&&config.day!==localDay());
  $('captionBox').hidden=$('productInfo').hidden;
  panel.classList.toggle('shine',config.effect!=='still');
  positionBanner(config.pos);
}
function positionBanner(pos){
  const frame=$('frame'), panel=$('liveBanner'), caption=$('captionBox');
  if(panel.hidden)return;
  const h=frame.clientHeight||1, w=frame.clientWidth||1;
  const bottom=caption.hidden?95:100*(caption.offsetTop||h*.75)/h-1;
  const maxY=Math.max(17,bottom-100*(panel.offsetHeight||0)/h);
  const maxX=Math.max(0,100-100*(panel.offsetWidth||0)/w);
  panel.style.left=clamp(pos?.x??maxX/2,0,maxX)+'%';
  panel.style.top=clamp(pos?.y??maxY,17,maxY)+'%';
}
window.addEventListener('resize',()=>positionBanner(banner.pos));
function setupBanner(){
  try{Object.assign(banner,JSON.parse(localStorage.aoiBanner))}catch{}
  if(banner.today&&banner.day!==localDay())banner.enabled=false;
  $('showInfo').checked=banner.showInfo!==false;
  $('bannerEffect').value=banner.effect||'shine';
  $('bannerText').value=banner.text;
  $('bannerColor').value=banner.color;
  $('bannerInk').value=banner.ink;
  $('todayOnly').checked=banner.today;
  $('showBanner').checked=banner.enabled;
  function apply(){
    banner={pos:banner.pos,effect:$('bannerEffect').value,showInfo:$('showInfo').checked,text:$('bannerText').value,color:$('bannerColor').value,ink:$('bannerInk').value,
      enabled:$('showBanner').checked,today:$('todayOnly').checked,day:localDay()};
    const empty=banner.enabled&&!banner.text.trim();
    if(empty)$('bannerPanel').open=true;
    $('bannerHint').textContent=empty?'Nhập nội dung để hiện banner.':banner.today?'Banner tự tắt lúc 0 giờ trên máy này.':'Giữ nội dung qua ngày mới.';
    try{localStorage.aoiBanner=JSON.stringify(banner)}catch{$('bannerHint').textContent='Không lưu được trên trình duyệt.'}
    sync();
  }
  for(const id of ['bannerText','bannerColor','bannerInk'])$(id).oninput=apply;
  const panel=$('liveBanner');
  let origin;
  panel.onpointerdown=e=>{
    if(origin||e.button!==0)return;
    panel.setPointerCapture(e.pointerId);
    origin={x:e.clientX,y:e.clientY,left:panel.offsetLeft,top:panel.offsetTop};
  };
  panel.onpointermove=e=>{
    if(!origin)return;
    const f=$('frame');
    positionBanner({x:100*(origin.left+e.clientX-origin.x)/f.clientWidth,
      y:100*(origin.top+e.clientY-origin.y)/f.clientHeight});
    banner.pos={x:parseFloat(panel.style.left),y:parseFloat(panel.style.top)};
    channel.postMessage({bannerMove:banner.pos});
  };
  panel.onlostpointercapture=()=>{origin=null;apply()};
  $('resetBanner').onclick=()=>{banner.pos=null;apply()};
  $('bannerEffect').onchange=$('showInfo').onchange=$('todayOnly').onchange=$('showBanner').onchange=apply;
}
setInterval(()=>{
  if(banner.enabled&&banner.today&&banner.day!==localDay()){
    banner.enabled=false;
    $('showBanner').checked=false;
    paintBanner(banner);
    if(!screenMode&&items[index])sync();
  }
},1000);
