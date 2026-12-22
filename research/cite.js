'use strict';
const copy=document.getElementById('copyQuote');
if(copy)copy.onclick=async()=>{
  const text=document.getElementById('quote').textContent;
  const url=Sharing.host(location.href);
  const output=document.getElementById('feedback');
  const message=text+(url?' '+url:'')+' CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/';
  try{
    await navigator.clipboard.writeText(message);
    output.textContent=url?'Скопировано со ссылкой':'Скопировано с названием и датой среза';
  }catch{
    const area=document.createElement('textarea');
    area.readOnly=true;
    area.value=message;
    output.replaceChildren(area);
    area.select();
  }
};
