function setupReplies(speak){
  const key='aoi-replies-v1';
  const defaults=[
    ['Chọn kích thước','Anh chị cho em xin chiều ngang, chiều dài và độ dày của nệm để mình chọn ga phù hợp nhé.'],
    ['Phối màu','Phòng mình đang dùng tông màu gì ạ? Nếu rèm đã có họa tiết thì mình thử phối với ga trơn cùng tông nhé.'],
    ['Xem từng món','Anh chị mở phân loại sản phẩm giúp em nhé. Mình xem kỹ phần mô tả để biết bộ này gồm những món nào ạ.'],
    ['Xem giỏ hàng','Anh chị chọn đúng mẫu trong giỏ hàng để kiểm tra giá hiện tại giúp em nhé, vì giá có thể thay đổi mỗi ngày.']
  ];
  let replies=defaults;
  const input=$('reply'), editor=$('replyEditor');
  function send(i){
    if(i!==undefined)input.value=replies[i][1];
    if(input.value.trim())speak(input.value.trim());
    else input.focus();
  }
  function refresh(){
    try{replies=JSON.parse(localStorage.getItem(key))||defaults}catch{replies=defaults}
    $('chips').replaceChildren(...replies.map(([name,text],i)=>{
      const b=document.createElement('button');
      b.textContent=(i<4?'F'+(i+1)+' · ':'')+name;
      b.title=text;b.onclick=()=>send(i);return b;
    }));
  }
  function add([name='',text='']=['','']){
    const row=document.createElement('fieldset');
    const label=document.createElement('input'), line=document.createElement('textarea'), del=document.createElement('button');
    label.placeholder='Tên nút';label.value=name;label.maxLength=45;
    line.placeholder='Nội dung đọc';line.value=text;line.maxLength=3000;line.rows=3;
    del.textContent='Xóa mẫu';del.onclick=()=>row.remove();
    row.append(label,line,del);editor.append(row);
  }
  function edit(list){editor.replaceChildren();list.forEach(add)}
  $('editReplies').onclick=()=>{edit(replies);$('replyDialog').showModal()};
  $('addReply').onclick=()=>add();
  $('defaultReplies').onclick=()=>edit(defaults);
  $('closeReplies').onclick=()=>$('replyDialog').close();
  $('saveReplies').onclick=()=>{
    const rows=[...editor.children].map(r=>[r.children[0].value.trim(),r.children[1].value.trim()]);
    if(!rows.length||rows.some(r=>!r[0]||!r[1]))return alert('Cần ít nhất một mẫu và điền đủ cả tên lẫn nội dung.');
    try{localStorage.setItem(key,JSON.stringify(rows))}catch{return alert('Không lưu được trên trình duyệt.')}
    refresh();$('replyDialog').close();
  };
  $('sendReply').onclick=()=>send();
  $('stopReply').onclick=stopVoice;
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||$('replyDialog').open||!/^F[1-4]$/.test(e.key))return;
    const i=Number(e.key[1])-1;
    if(replies[i]){e.preventDefault();if(!e.repeat)send(i)}
  });
  window.addEventListener('storage',e=>{if(e.key===key)refresh()});
  refresh();
}
