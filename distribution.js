'use strict';
const demoLink=source=>Sharing.link(location.href,Sharing.ids[exampleIndex],source,{month,year});
const serviceLink=source=>Traffic.service($('#contact').href,{source:'unknown',via:source},source);
const urlForQR=source=>demoLink(source)||serviceLink(source);
const qrLabel=()=>demoLink('card')?'Открыть учебный пример':'Сайт компании';
function drawCode(ctx,url,x,y,size){
  const matrix=OfflineQR(url);
  const step=Math.floor(size/(matrix.length+8));
  const pad=Math.floor((size-matrix.length*step)/2);
  ctx.fillStyle='white';
  ctx.fillRect(x,y,size,size);
  ctx.fillStyle='#0e0e0e';
  matrix.forEach((row,i)=>row.forEach((v,j)=>{
    if(v)ctx.fillRect(x+pad+j*step,y+pad+i*step,step,step);
  }));
}
function renderReportBrand(){
  const url=urlForQR('pdf');
  const box=$('#reportBrand');
  const a=document.createElement('a');
  a.href=url;
  a.textContent=qrLabel()+' ↗';
  const qr=document.createElement('canvas');
  qr.width=qr.height=440;
  drawCode(qr.getContext('2d'),url,0,0,440);
  const logo=document.getElementById('egLogo').cloneNode();
  logo.removeAttribute('id');
  box.append(logo,a,qr);
}
function resultCard(canvas,r){
  canvas.width=1200;
  canvas.height=720;
  const c=canvas.getContext('2d');
  const rect=(x,y,w,h,radius,color)=>{
    c.fillStyle=color;
    c.beginPath();
    c.roundRect(x,y,w,h,radius);
    c.fill();
  };
  const write=(text,x,y,size,color='#fff',maxWidth=1080,weight=600)=>{
    c.fillStyle=color;
    c.font=weight+' '+size+'px Arial, sans-serif';
    c.fillText(text,x,y,maxWidth);
  };
  const gold='#c9a96e',paper='#e8e3db',ink='#0e0e0e',pale='#bfb6ad';
  rect(0,0,1200,720,0,ink);
  c.drawImage(document.getElementById('egLogo'),58,19,166,96);
  write('ПОСУТОЧНАЯ АРЕНДА',808,72,24,pale);
  write('Выплата до налогов',56,183,59);
  write(period()+'   /   Ночей — '+r.a.nights+'   /   Выездов — '+r.a.count,58,230,31,pale,1060,400);
  const diff=r.b.net-r.a.net;
  ['a','b'].forEach((k,i)=>{
    const x=58+i*550;
    const color=diff && (i?diff>0:diff<0)?gold:paper;
    rect(x,284,518,164,22,'#252525');
    write('Оператор '+(i?'Б':'А'),x+28,334,28,color);
    write(money(r[k].net),x+27,411,56,'white',462);
  });
  const result=diff?'У '+(diff>0?'Б':'А')+' на '+money(Math.abs(diff))+' больше':'Выплаты равны';
  write(result,58,535,42,gold,845);
  write(dirty?'Расчёт по введённым условиям':'Учебный пример · условные тарифы',58,600,26,pale);
  write('elizarenkogroup.ru    /    '+qrLabel()+' →',58,663,26,'#fff',850);
  drawCode(c,urlForQR('card'),953,485,172);
}
$('#shareResult').onclick=()=>{
  if(!valid())return;
  const result=year?Rental.annual(rates()):rates()[month];
  const url=demoLink('share'),title=$('#example').selectedOptions[0].textContent;
  const example=url||'Откройте калькулятор Elizarenko Group из архива и выберите «'+title+'», затем «'+period()+'».';
  openPanel('Поделиться расчётом',
    '<p>На карточке и в тексте видны итоговые суммы. Перед пересылкой проверьте их. Ссылка на учебный пример не содержит ваших правок.</p>'+
    '<canvas id="cardPreview" aria-label="Предпросмотр карточки"></canvas>'+
    '<div class="copyActions"><button class="primary" id="saveCard">Скачать PNG</button><button id="copyResult">Скопировать итог</button><span id="copyStatus" role="status"></span></div>');
  const canvas=$('#cardPreview');
  resultCard(canvas,result);
  $('#saveCard').onclick=()=>{
    const a=document.createElement('a');
    a.href=canvas.toDataURL('image/png');
    a.download='Elizarenko-Group-'+(year?'2026':'2026-'+String(month+1).padStart(2,'0'))+'.png';
    a.click();
  };
  const summary=document.createElement('textarea');
  summary.readOnly=true;
  summary.rows=4;
  summary.setAttribute('aria-label','Итоги для копирования');
  summary.value=period()+' · Выплата до налогов. Ночей — '+result.a.nights+', выездов — '+result.a.count+
    '. Оператор А — '+money(result.a.net)+', Б — '+money(result.b.net)+'.\n'+
    (dirty?'По введённым условиям. ':'Учебный расчёт. ')+'Калькулятор Elizarenko Group.'+(url?' Исходный пример — '+url:'');
  $('#copyResult').onclick=()=>copyField(summary,$('#copyStatus'));
  $('#content').append(summary,...copyBox(example,url?'Учебный пример без ваших данных':'Локальная версия. У получателя должна быть копия калькулятора.',url?'Копировать ссылку':'Копировать инструкцию'));
};
$('#askOperator').onclick=()=>{
  if(!valid())return;
  const r=rates()[month].a;
  openPanel('Скопировать запрос для двух УК',
    '<p>Для сравнения отправьте один текст двум компаниям. В ссылке и файле формы нет ваших сумм. Ничего не отправляется автоматически.</p>'+
    '<label class="copyLabel">Основа запроса<select id="requestKind"><option value="demo">Учебные 8 и 9 выездов</option><option value="own">Итоги за месяц · '+names[month]+' 2026</option></select></label>'+
    '<p id="requestNote"></p><div id="requestBody"></div>');
  const kind=$('#requestKind');
  function renderRequest(){
    const custom=kind.value==='own';
    $('#requestNote').textContent=custom?'В тексте будут только ночи, выезды, проживание и сборы за выбранный месяц. Проверьте суммы перед отправкой.':'Шаблон на 20 ночей и 99 000 ₽. Ваши правки в него не входят.';
    const url=Sharing.link(location.href,'offer','request');
    $('#requestBody').replaceChildren(...copyBox(Sharing.request(url,custom?r:null),'Предпросмотр сообщения','Скопировать запрос'));
  }
  kind.onchange=renderRequest;
  renderRequest();
  const reply=document.createElement('button');
  reply.textContent='Проверить расчёт в форме ответа →';
  reply.onclick=()=>{const initial=kind.value==='own'?r:null;modal.close();operatorPanel(initial)};
  const standalone=document.createElement('a');
  standalone.href='offer.html';
  standalone.download='Elizarenko-Group-offer.html';
  standalone.textContent='Скачать форму для УК одним файлом ↗';
  standalone.className='offerDownload';
  $('#content').append(reply,standalone);
};
$('#reply').onclick=()=>operatorPanel();
function choose(i,view){
  if(loadExample(i,view)===false){syncExample();return}
  if(exampleIndex===i&&!dirty)window.scrollTo(0,0);
}
$('#tryNine').onclick=()=>choose(3);
$('#switcher .tabs').onclick=e=>{if(e.target.dataset.test)choose(+e.target.dataset.test)};
function openRoute(){
  const id=location.hash.slice(1);
  if(!id)return;
  const i=Sharing.ids.indexOf(id);
  if(modal.open){syncExample();return}
  const q=new URLSearchParams(location.search);
  const m=Number(q.get('month'));
  if(i>=0)choose(i,{month:Number.isInteger(m)&&m>=1&&m<=12?m-1:10,year:q.get('scope')==='year'});
  if(id==='offer')operatorPanel();
}
function syncExample(){
  const u=new URL(location.href);
  u.hash=Sharing.ids[exampleIndex];
  if(u.protocol==='https:'){
    u.searchParams.delete('month');u.searchParams.delete('scope');
    if(month!==10)u.searchParams.set('month',month+1);
    if(year)u.searchParams.set('scope','year');
  }
  if(location.href!==u.href)history.replaceState(null,'',u.href);
}
window.addEventListener('hashchange',openRoute);
modal.addEventListener('close',()=>{if(location.hash==='#offer'&&!modal.open)syncExample()});
openRoute();

