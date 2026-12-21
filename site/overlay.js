let position={x:6,y:28};
function drawSticker(photo,pos){
  const img=$('sticker');
  img.hidden=!photo;
  if(photo && img.src!==photo)img.src=photo;
  img.style.left=pos.x+'%';
  img.style.top=pos.y+'%';
}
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
function setupSticker(){
  try{position=JSON.parse(localStorage.aoiPos)||position}catch{}
  const img=$('sticker');
  $('stickerFile').onchange=()=>{
    const file=$('stickerFile').files[0];
    if(!file?.type.startsWith('image/'))return;
    const reader=new FileReader(), item=items[index];
    reader.onload=()=>{item.sticker=reader.result;sync()};
    reader.readAsDataURL(file);
  };
  $('clearSticker').onclick=()=>{items[index].sticker='';$('stickerFile').value='';sync()};
  $('centerSticker').onclick=()=>{position={x:6,y:28};sync();localStorage.aoiPos=JSON.stringify(position)};
  let start;
  img.onpointerdown=e=>{
    img.setPointerCapture(e.pointerId);
    start={x:e.clientX,y:e.clientY,...{pos:position}};
  };
  img.onpointermove=e=>{
    if(!start)return;
    const r=$('frame').getBoundingClientRect();
    position={x:Math.min(68,Math.max(0,start.pos.x+100*(e.clientX-start.x)/r.width)),
      y:Math.min(55,Math.max(16,start.pos.y+100*(e.clientY-start.y)/r.height))};
    drawSticker(items[index].sticker,position);
    channel.postMessage({move:position});
  };
  img.onlostpointercapture=()=>{start=null;localStorage.aoiPos=JSON.stringify(position)};
}
