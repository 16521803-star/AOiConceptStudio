const $ = id => document.getElementById(id);
const models=[], originals=new Map();
const blank = i => ({name:'Tencel 60S · '+models[i][0],price:'',photo:'',id:models[i][2],stages:[]});
const items = models.map((_,i)=>blank(i));
let index = 0;
const screenMode = location.search === '?screen';
const channel = new BroadcastChannel('aoiconceptstudio-'+location.pathname);
function render({name,price,photo,tone,sticker,position,banner}) {

  $('title').textContent=name;
  $('amount').textContent=Number(price)>0 ? Number(price).toLocaleString('vi-VN')+' ₫':'';
  $('frame').style.setProperty('--tone',tone);
  $('frame').style.backgroundImage=photo ? 'url("'+photo+'")':'';
  $('frame').classList.toggle('real',!!photo);
  $('captionLabel').textContent='SHOPEE LIVE';
  paintBanner(banner);
  drawSticker(sticker,position,name);
}
function sync(){
  const {name,price,photo}=items[index];
  const data={banner,name,price,photo:photo||items[index].image||"",sticker:items[index].sticker||items[index].image,position,tone:models[index][1]};
  render(data);
  channel.postMessage(data);
}
function guide(){
  const depth=Number($('depth').value);
  $('fit').textContent='Nệm '+$('size').value+' cm'+(depth>0 && depth<=100?', dày '+depth+' cm.':'. Hãy đo thêm độ dày nệm.')+' Kiểm tra chiều cao ga trước khi đặt.';
}
function defaultStage(item){
  const text='Chào cả nhà đến với À Ơi Concept! Mình đang giới thiệu '+item.name+'. '+$('fit').textContent+' Cả nhà kiểm tra giá trong giỏ hàng nhé, vì giá có thể thay đổi mỗi ngày!';
  return {stage:'Giới thiệu',text:spokenDimensions(text),duration:15};
}
function generate(){
  stopVoice();
  const n=$('stage').selectedIndex;
  items[index].stages[n]=defaultStage(items[index]);
  showStages(n);saveScripts();
}
function select(i){
  stopVoice();
  index=i;
  for(const key of ['name','price']) $(key).value=items[i][key];
  $('photo').value='';
  $('list').children[i].title='Đọc ngay · '+items[i].name;
  $('source').hidden=!items[i].url;
  $('source').href=items[i].url||'#';
  $('stickerFile').value='';
  [...$('list').children].forEach((el,n)=>el.classList.toggle('active',n===i));
  showStages();
  sync();
}
setupMC();
if(screenMode){
  document.body.className='screen';
  document.title='À Ơi Concept · OBS';
  channel.onmessage=e=>{if(e.data.bannerMove){banner.pos=e.data.bannerMove;positionBanner(banner.pos)}else if(typeof e.data.dragging==="boolean")stickerDrag(e.data.dragging);else if(e.data.move){position=e.data.move;placeSticker(position)}else if(e.data!=='ready') render(e.data)};
  channel.postMessage('ready');
}else{
  init().catch(e=>{$('jsonNote').textContent='Không mở được danh mục. '+e.message});
}
async function init(){
  const response=await fetch('aoiconcept.json');
  if(!response.ok)throw Error('HTTP '+response.status);
  const defaults=parseScripts(await response.text());
  defaults.forEach(p=>originals.set(String(p.id),structuredClone(p)));
  setupSticker();
  setupBanner();
  channel.onmessage=e=>{if(e.data==='ready') sync()};
  for(const w of [120,140,160,180,200,220]) $('size').add(new Option(w+' × 200'));
  $('size').selectedIndex=2;
  $('size').onchange=$('depth').oninput=guide;
  guide();
  items.forEach(item=>item.stages=[defaultStage(item)]);
  setupScripts(defaults);
  select(0);
  for(const key of ['name','price']) $(key).oninput=()=>{
    items[index][key]=$(key).value;
    if(key==='name'){ $('list').children[index].querySelector('.itemTitle').textContent=items[index].name;saveScripts() }
    sync();
  };
  $('photo').onchange=()=>{
    const file=$('photo').files[0];
    if(!file?.type.startsWith('image/')) return;
    const reader=new FileReader(), item=items[index];
    reader.onload=()=>{item.photo=reader.result;sync()};
    reader.readAsDataURL(file);
  };
  $('reset').onclick=()=>{
    if(!confirm('Khôi phục mẫu và thay kịch bản hiện tại?'))return;
    const item=items[index], original=originals.get(String(item.id));
    item.photo=item.sticker='';
    if(original){
      item.name=original.name;
      item.stages=structuredClone(original.script);
    }else item.stages=[defaultStage(item)];
    $('list').children[index].querySelector('.itemTitle').textContent=item.name;
    select(index);saveScripts();
  };
  $('generate').onclick=generate;
  $('output').onclick=()=>window.open('?screen','aoiOBS','width=405,height=720');
  setupVoice();
}
