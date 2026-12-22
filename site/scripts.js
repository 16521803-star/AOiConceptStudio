const libraryKey='aoi-script-library-v1';
function parseScripts(raw){
  const rows=JSON.parse(raw.replace(/^\uFEFF/,'')).products;
  if(!Array.isArray(rows)||!rows.length) throw Error('Thiếu danh sách products.');
  const ids=new Set();
  const valid=s=>typeof s==='string' && s.trim().length>0;
  return rows.map(({id,name,script,url,options,image,imageReference},i)=>{
    if(!(valid(id)||Number.isFinite(id))||ids.has(String(id))) throw Error('ID thiếu hoặc trùng ở sản phẩm '+(i+1));
    ids.add(String(id));
    if(!Array.isArray(script)||!script.length) throw Error('Thiếu kịch bản của '+id);
    const stages=script.map(({stage,text,duration},n)=>{
      if(!valid(text)||text.length>3000) throw Error('Đoạn '+(n+1)+' của '+id+' cần từ 1 đến 3.000 ký tự.');
      if(duration!=null&&(!Number.isFinite(duration)||duration<0)) throw Error('Thời lượng không hợp lệ ở '+id);
      text=spokenDimensions(text);
      return {stage:valid(stage)?stage:'Đoạn '+(n+1),text,duration:duration??Math.ceil(text.trim().split(/\s+/).length/3)};
    });
    const row={id,name:valid(name)?name:String(id),script:stages};
    if(typeof url==='string' && /^https:\/\/(aoiconcept\.com\/products|shopee\.vn\/product\/280674544)\//.test(url)) row.url=url;
    if(options && typeof options==='object') row.options=options;
    if(typeof image==='string'&&/^https:\/\/(cdn\.hstatic\.net\/products\/200000122453|product\.hstatic\.net\/200000122453\/product)\//.test(image))row.image=image;
    if(typeof imageReference==='string'&&imageReference.startsWith('https://aoiconcept.com/products/'))row.imageReference=imageReference;
    return row;
  });
}
function snapshot(){
  return JSON.stringify({version:'2.0',exportDate:new Date().toISOString(),
    products:items.map(item=>({id:item.id,name:item.name,url:item.url,image:item.image,imageReference:item.imageReference,options:item.options,script:item.stages.map(s=>({...s,text:spokenDimensions(s.text)}))}))},null,2);
}
function saveScripts(){
  if(items.some(p=>p.stages.some(s=>!s.text.trim()))){
    $('jsonNote').textContent='Điền các đoạn còn trống để tự lưu.';
    return;
  }
  try{
    localStorage.setItem(libraryKey,snapshot());
    $('jsonNote').textContent='Đã lưu kịch bản trên trình duyệt.';
  }
  catch{$('jsonNote').textContent='Không lưu được trên máy. Hãy xuất JSON để giữ bản sửa.'}
}
function mergeScripts(rows){
  for(const {id,name,script,...meta} of rows){
    let i=items.findIndex(item=>String(item.id)===String(id));
    if(i<0){
      i=items.length;
      models.push([name,'#c5b6a4',null]);
      items.push({...blank(i),id});
    }
    Object.assign(items[i],{...meta,name,stages:script});
  }
  $('list').replaceChildren();
  items.forEach((item,i)=>{
    const b=document.createElement('button');
    const icon=document.createElement('span'), desc=document.createElement('span'), tag=document.createElement('small'), title=document.createElement('span');
    icon.className='thumb';
    if(item.image){
      const img=document.createElement('img');
      img.loading='lazy';img.alt='';img.src=item.image.replace(/(\.\w+)$/, '_thumb$1');
      img.onerror=()=>{img.onerror=null;img.src=item.image};
      icon.append(img);
    }else icon.textContent='S';
    tag.textContent=item.id.toString().startsWith('shopee-')?'Shopee':item.image?'À Ơi Concept':'JSON';
    title.className='itemTitle';title.textContent=item.name;
    desc.append(tag,title);
    b.append(icon,desc);
    b.title='Đọc ngay · '+item.name;
    b.style.setProperty('--tone',models[i][1]);
    b.onclick=()=>playProduct(i);
    $('list').append(b);
  });
}
function showStages(n=0){
  const stages=items[index].stages;
  $('stage').replaceChildren(...stages.map((s,i)=>new Option((i+1)+' · '+s.stage,i)));
  $('stage').selectedIndex=n;
  $('script').value=stages[n].text;
  $('stageName').value=stages[n].stage;
  $('seconds').value=stages[n].duration;
  $('removeStage').disabled=stages.length===1;
}
function setupScripts(defaults){
  let rows=[];
  try{
    const saved=localStorage.getItem(libraryKey);
    if(saved) rows=parseScripts(saved);
  }catch{$('jsonNote').textContent='Không đọc được bản lưu. Hãy nạp lại JSON.'}
  mergeScripts(defaults);
  if(rows.length)mergeScripts(rows);
  $('query').oninput=$('filter').onchange=filterList;
  filterList();
  const pos=()=>$('stage').selectedIndex;
  const stages=()=>items[index].stages;
  $('stage').onchange=()=>{stopVoice();showStages(pos())};
  for(const [field,key] of [['stageName','stage'],['seconds','duration'],['script','text']]){
    $(field).oninput=()=>{
      const s=stages()[pos()];
      s[key]=key==='duration'?Math.max(0,Number($(field).value)):$(field).value;
      $('stage').selectedOptions[0].text=(pos()+1)+' · '+s.stage;
      saveScripts();
    };
  }
  $('addStage').onclick=()=>{
    stopVoice();
    const i=pos()+1;
    stages().splice(i,0,{stage:'Đoạn mới',duration:5,text:''});
    showStages(i);saveScripts();$('script').focus();
  };
  $('removeStage').onclick=()=>{
    if(stages().length<2||!confirm('Xóa đoạn đang chọn?'))return;
    stopVoice();stages().splice(pos(),1);showStages();saveScripts();
  };
  $('loadJson').onclick=()=>$('jsonFile').click();
  $('jsonFile').onchange=async()=>{
    const file=$('jsonFile').files[0];
    if(!file)return;
    $('jsonFile').value='';
    try{
      if(file.size>5*1024*1024)throw Error('File vượt quá 5 MB.');
      const rows=parseScripts(await file.text());
      const old=rows.filter(r=>items.some(p=>String(r.id)===String(p.id))).length;
      if(old&&!confirm('Thay tên và kịch bản của '+old+' sản phẩm trùng ID?'))return;
      mergeScripts(rows);
      $('query').value=$('filter').value='';
      filterList();
      select(items.findIndex(p=>String(p.id)===String(rows[0].id)));
      $('jsonNote').textContent='Đã nạp '+rows.length+' kịch bản.';
      saveScripts();
    }catch(e){$('jsonNote').textContent='Không nạp được JSON. '+e.message}
  };
  $('saveJson').onclick=()=>{
    const data=snapshot();
    try{parseScripts(data)}catch(e){$('jsonNote').textContent=e.message;return}
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
    a.download='aoiconcept-kich-ban.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  };
}
