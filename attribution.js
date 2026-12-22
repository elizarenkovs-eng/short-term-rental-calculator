'use strict';
// Передаём только известные метки. Брони, поля калькулятора и полный адрес входа не используются.
const Traffic=(()=>{
  function read(href,ref=''){
    const q=new URL(href).searchParams;
    let host='';
    try{host=new URL(ref).hostname}catch{}
    const allowed=['github','chatgpt.com','yandex','google'];
    const known=q.get('utm_source');
    const source=allowed.includes(known)?known:
      host==='github.com'?'github':host==='chatgpt.com'?'chatgpt.com':
      /(^|\.)yandex\.(ru|com)$/.test(host)?'yandex':/(^|\.)google\.(ru|com)$/.test(host)?'google':'unknown';
    const via=['pdf','card','share','request'].includes(q.get('via'))?q.get('via'):'';
    return {source,via};
  }
  function service(link,{source,via},place){
    const u=new URL(link);
    if(u.hostname!=='elizarenkogroup.ru')return link;
    u.search=new URLSearchParams({utm_source:source,utm_medium:source==='unknown'?'unattributed':'referral',
      utm_campaign:'short_term_rental_calculator',utm_content:place||u.searchParams.get('utm_content')||'link',
      via:via||'web'}).toString();
    return u.href;
  }
  if(typeof document!=='undefined'){
    const entry=read(location.href,document.referrer);
    document.querySelectorAll('a[href]').forEach(a=>{
      const u=new URL(a.href);
      if(u.hostname==='elizarenkogroup.ru')a.href=service(a.href,entry);
      else if(location.protocol==='https:'&&u.origin===location.origin&&u.pathname.endsWith('.html')){
        if(entry.source!=='unknown')u.searchParams.set('utm_source',entry.source);
        if(entry.via)u.searchParams.set('via',entry.via);
        a.href=u.href;
      }
    });
  }
  return {read,service};
})();
if(typeof module!=='undefined')module.exports=Traffic;
