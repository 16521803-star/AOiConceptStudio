function videoDB(action,key,data){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('aoi-mc-video-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('videos');
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('IndexedDB bị chặn'));
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('videos',action==='get'?'readonly':'readwrite');
      const store=tx.objectStore('videos');
      const op=action==='put'?store.put(data,key):store[action](key);
      tx.oncomplete=()=>resolve(op.result);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}
function makeVideoCache(video,enabled){
  const label=$('mcCacheStatus'), link=$('mcLink');
  let key='',objectURL='',generation=0,controller,loading=false;
  const size=b=>(b.size/1048576).toFixed(1)+' MB';
  const message=text=>{label.textContent=text};
  function source(src,record){
    const previous=objectURL;
    objectURL=record?URL.createObjectURL(record.blob):'';
    link.href=objectURL||src;
    link.hidden=false;
    if(record)link.download=record.name;
    else link.removeAttribute('download');
    video.autoplay=enabled();
    video.src=objectURL||src;
    if(previous)URL.revokeObjectURL(previous);
    loading=false;
    if(enabled())video.play().catch(()=>{});
    else video.pause();
    if(record)message('IndexedDB · '+record.name+' · '+size(record.blob));
  }
  async function fetchVideo(url,signal){
    const r=url===defaultMC
      ?await fetch(api+'/mc-default.mp4',{headers:{'X-Aoi-Video':'1'},signal})
      :await fetch(url,{signal,credentials:'omit'});
    if(r.status!==200||!/^video\//.test(r.headers.get('Content-Type')||''))throw Error();
    const blob=await r.blob();
    if(!blob.size)throw Error();
    return {blob,name:blob.type.includes('webm')?'MC.webm':'MC.mp4'};
  }
  async function open(url,force=false){
    const id=++generation;
    controller?.abort();
    controller=new AbortController();
    key=url;
    const local=url.startsWith('local:');
    loading=true;
    message('Đang kiểm tra bộ nhớ video…');
    try{
      const saved=force?null:await videoDB('get',url);
      if(id!==generation)return;
      if(saved){source(url,saved);return}
      if(local)throw Error();
      if(screenMode||!enabled()||(!force&&localStorage.aoiSkipVideoCache===url)){source(url);message('Phát trực tuyến · Chưa lưu video');return}
      message('Đang lưu video vào IndexedDB…');
      const record=await fetchVideo(url,AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]));
      if(id!==generation)return;
      await videoDB('put',url,record);
      if(id===generation)source(url,record);
    }catch{
      if(id!==generation)return;
      loading=false;
      if(local){
        video.pause();video.removeAttribute('src');video.load();video.hidden=true;link.hidden=true;
        message('Không tìm thấy video đã lưu. Nạp lại tệp hoặc chọn Mặc định.');
      }else{
        source(url);
        message('Phát trực tuyến · Chưa lưu được. Bật VieNeu rồi bấm Lưu lại video hoặc nạp tệp.');
      }
    }
  }
  function controls(current,change,refresh){
    const input=$('mcFile');
    $('mcPick').onclick=()=>input.click();
    input.onchange=async()=>{
      const file=input.files[0];input.value='';
      if(!file)return;
      const probe=document.createElement('video'), tmp=URL.createObjectURL(file);
      try{
        message('Đang kiểm tra '+file.name+'…');
        await new Promise((resolve,reject)=>{
          probe.onloadedmetadata=()=>probe.videoWidth&&Number.isFinite(probe.duration)?resolve():reject();
          probe.onerror=reject;probe.preload='metadata';probe.src=tmp;
        });
        const id='local:'+crypto.randomUUID();
        await videoDB('put',id,{blob:file,name:file.name});
        change(id,true);
      }catch(e){
        message(e?.name==='QuotaExceededError'?'Không đủ bộ nhớ trình duyệt.':'Không lưu được video. Hãy chọn MP4 hoặc WebM phát được trên trình duyệt.');
      }finally{URL.revokeObjectURL(tmp)}
    };
    $('mcSave').onclick=async()=>{
      const url=current();
      if(url.startsWith('local:')){message('Video đã lưu trên máy. Dùng Nạp video để thay tệp.');return}
      localStorage.removeItem('aoiSkipVideoCache');
      await open(url,true);
      if(url===current()&&objectURL)refresh();
    };
    $('mcClear').onclick=async()=>{
      if(!confirm('Xóa toàn bộ bản lưu video MC của Studio trong trình duyệt này? Tệp gốc trên máy được giữ nguyên.'))return;
      generation++;controller?.abort();loading=false;
      try{
        await videoDB('clear');
        localStorage.aoiSkipVideoCache=key.startsWith('local:')?defaultMC:key;
        if(key.startsWith('local:')){change(defaultMC,false)}
        else {source(key);refresh()}
        message('Đã xóa cache video.');
      }catch{message('Không xóa được cache video.')}
    };
  }
  function fallback(){
    if(!objectURL||key.startsWith('local:'))return false;
    source(key);
    message('Video lưu bị lỗi. Đang phát trực tuyến.');
    return true;
  }
  return {open,controls,fallback,get loading(){return loading}};
}
