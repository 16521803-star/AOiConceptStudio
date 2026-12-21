const $ = id => document.getElementById(id);
const models = [
  ['Spring Veil', '#b3beaa', 'hoa-tiet-spring-veil'],
  ['Xanh Khói × Kem Sữa', '#90a7ac', 'xanh-khoi-x-kem-sua']
];
const blank = i => ({name:'Tencel 60S · '+models[i][0],price:'',photo:'',script:''});
const items = models.map((_,i)=>blank(i));
let index = 0;
const screenMode = location.search === '?screen';
const channel = new BroadcastChannel('aoiconceptstudio-'+location.pathname);
function render({name,price,photo,tone}) {
  $('title').textContent=name;
  $('amount').textContent=Number(price)>0 ? Number(price).toLocaleString('vi-VN')+' ₫':'';
  $('frame').style.setProperty('--tone',tone);
  $('frame').style.backgroundImage=photo ? 'url("'+photo+'")':'';
  $('frame').classList.toggle('real',!!photo);
}
function sync(){
  const {name,price,photo}=items[index];
  const data={name,price,photo,tone:models[index][1]};
  render(data);
  channel.postMessage(data);
}
function guide(){
  const depth=Number($('depth').value);
  $('fit').textContent='Nệm '+$('size').value+' cm'+(depth>0 && depth<=100?', dày '+depth+' cm.':'. Hãy đo thêm độ dày nệm.')+' Kiểm tra chiều cao ga trước khi đặt.';
}
function generate(){
  $('script').value=items[index].script='Chào cả nhà đến với À Ơi Concept! Mình đang giới thiệu bộ chăn ga gối '+items[index].name+'. '+$('fit').textContent+' Cả nhà xem phân loại và giá hiện tại trong giỏ hàng nhé!';
}
function select(i){
  window.speechSynthesis?.cancel();
  index=i;
  for(const key of ['name','price','script']) $(key).value=items[i][key];
  $('photo').value='';
  $('source').href='https://aoiconcept.com/products/bo-chan-ga-goi-tencel-60s-'+models[i][2]+'-a-oi-concept';
  [...$('list').children].forEach((el,n)=>el.classList.toggle('active',n===i));
  if(!items[i].script) generate();
  sync();
}
if(screenMode){
  document.body.className='screen';
  document.title='À Ơi Concept · OBS';
  channel.onmessage=e=>{if(e.data!=='ready') render(e.data)};
  channel.postMessage('ready');
}else{
  channel.onmessage=e=>{if(e.data==='ready') sync()};
  models.forEach(([label,tone],i)=>{
    const b=document.createElement('button');
    b.textContent=label;
    b.style.setProperty('--tone',tone);
    b.onclick=()=>select(i);
    $('list').append(b);
  });
  for(const w of [120,140,160,180,200,220]) $('size').add(new Option(w+' × 200'));
  $('size').selectedIndex=2;
  $('size').onchange=$('depth').oninput=guide;
  guide();
  select(0);
  for(const key of ['name','price','script']) $(key).oninput=()=>{
    items[index][key]=$(key).value;
    if(key!=='script') sync();
  };
  $('photo').onchange=()=>{
    const file=$('photo').files[0];
    if(!file?.type.startsWith('image/')) return;
    const reader=new FileReader(), item=items[index];
    reader.onload=()=>{item.photo=reader.result;sync()};
    reader.readAsDataURL(file);
  };
  $('reset').onclick=()=>{items[index]=blank(index);select(index)};
  $('generate').onclick=generate;
  $('output').onclick=()=>window.open('?screen','aoiOBS','width=405,height=720');
  $('play').onclick=()=>{
    if(!window.speechSynthesis){$('status').textContent='Trình duyệt chưa hỗ trợ đọc lời dẫn.';return}
    speechSynthesis.cancel();
    const voice=new SpeechSynthesisUtterance($('script').value);
    voice.lang='vi-VN';
    voice.onerror=e=>{$('status').textContent=e.error==='interrupted'?'':'Kiểm tra giọng tiếng Việt trên thiết bị.'};
    speechSynthesis.speak(voice);
  };
  $('stop').onclick=()=>window.speechSynthesis?.cancel();
}
