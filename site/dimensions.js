// Expand Vietnamese bedding dimensions only in speech, never in SKU or product metadata.
function spokenDimensions(text){
  const words=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'];
  function number(n){
    if(n<10)return words[n];
    const tens=Math.floor(n/10),last=n%10;
    const first=tens===1?'mười':words[tens]+' mươi';
    return last===0?first:first+' '+(last===1&&tens>1?'mốt':last===5?'lăm':words[last]);
  }
  return text
    .replace(/<\s*(?=\d)/g, "dưới ").replace(/>\s*(?=\d)/g, "trên ")
    .replace(/\s*\((?:single|double|queen|king|super king)\)/gi, "")
    .replace(/(\d(?:[mM]\d{0,2}|\s*cm)?)\s*[xX×]\s*(?=\d+(?:[.,]\d+)?\s*(?:[mM]\d{0,2}|cm)(?![\p{L}\d]))/gu,'$1 nhân ')
    .replace(/(\d\s*[mM]\d{0,2})\s*[-–]\s*(?=\d+(?:[.,]\d+)?\s*[mM])/g,'$1 đến ')
    .replace(/(?<![\p{L}\d])([0-9]{1,2})(?:[.,](\d{1,2})\s*[mM]|\s*[mM](\d{0,2}))(?![\p{L}\d])/gu,
      (_,whole,decimal,tail)=>{
        const cm=Number((decimal||tail||'').padEnd(2,'0'));
        return number(+whole)+' mét'+(cm?' '+(cm<10?'lẻ ':'')+number(cm):'');
      })
    .replace(/(\d)\s*cm(?![\p{L}\d])/giu,'$1 xăng-ti-mét');
}
