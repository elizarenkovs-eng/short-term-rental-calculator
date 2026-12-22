'use strict';
const names=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const labels=['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
const icons={
  layers:'M12 3 2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',
  book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  edit:'M4 16 16 4l4 4L8 20H4z M14 6l4 4',
  download:'M12 3v12 M7 10l5 5 5-5 M4 15v5h16v-5'
};
const icon=key=>`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="${icons[key]}"/></svg>`;
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const ratio=(n,total)=>total?fmt(n*100/total)+'%':'—';
const dot=k=>`<span class="dot ${k}"></span>`;
const operator=k=>dot(k)+'Оператор '+(k==='a'?'А':'Б');
const table=(heads,rows,id='')=>`<table id="${id}"><thead><tr>${heads.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(([label,...row])=>`<tr class="${label.startsWith('*')?'strong':''}"><td>${label.replace(/^\*/,'')}</td>${row.map(v=>'<td>'+v+'</td>').join('')}</tr>`).join('')}</tbody></table>`;
let state=Rental.example(0),month=10,year=false,dirty=false,exampleIndex=0;
const current=()=>state.months[month];
const period=()=>year?'2026 год':names[month]+' 2026';
const rates=()=>state.months.map(m=>Rental.calculate(state,m));
const basis=()=>Rental.demand(current(),state.stay,state.fee);
const avgPrice=()=>basis().nights?basis().revenue/100/basis().nights:current().price;
const modal=$('#modal');
function monthPanel(){
  const m=current(), d=basis();
  $('#month').value=month;
  $('#basis').querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',!!m.bookings===(button.dataset.mode==='bookings')));
  if(m.bookings){
    const summary=[['Проживание',money(d.revenue)],['Сборы за уборку',money(d.fees)],['Оплачено ночей',d.nights],['Средняя цена ночи',money(avgPrice()*100)]];
    $('#monthFields').innerHTML='<div class="pair">'+summary.map(([key,v])=>`<div class="metric">${key}<strong>${v}</strong></div>`).join('')+`</div><button class="secondary" id="book"><i>${icon('edit')}</i>Редактировать брони (${d.count})</button>`;
    $('#book').onclick=editBookings;
  }else{
    $('#monthFields').innerHTML='<div class="pair">'+field('price',m.price,'₽','Цена ночи')+field('nights',m.nights,'','Занято ночей',Rental.days(month),0,1)+'</div>';
  }
  $('.shared').innerHTML=`<h3>Для прогнозных месяцев</h3><div class="pair">${field('stay',state.stay,'','Ночей за заезд',31,1)}${field('fee',state.fee,'₽','Сбор за уборку')}</div><p class="hint" id="stayNote"></p>`;
}
const historic=()=>!!current().history;
const stayForMonth=()=>historic()?current().history.nights/current().history.bookings:state.stay;
const mean=row=>fmt(row.nights/row.bookings);
const singleShare=row=>fmt(Math.round(1000*row.single/row.bookings)/10)+'%';
function historyPanel(){
  const item=Bnovo.months[month];
  $('#stat').textContent=names[month]+' 2025 · '+fmt(item.bookings)+' броней. В среднем '+mean(item)+' ночи за бронь. На одну ночь — '+singleShare(item)+'.';
  $('#useHistory').checked=historic();
  const input=$('[data-key="stay"]');
  input.disabled=historic();
  if(historic()) input.value=stayForMonth().toFixed(2);
  const scope=year?state.months.map((_,i)=>i):[month];
  const simulate=use=>Rental.annual(scope.map(i=>{
    const row=Bnovo.months[i];
    return Rental.calculate(state,{...state.months[i],history:use?row:undefined});
  }));
  const manual=simulate(false),history=simulate(true);
  const change=k=>{
    const delta=history[k].net-manual[k].net;
    return (delta>0?'+':'')+money(delta);
  };
  $('#effect').textContent=scope.every(i=>state.months[i].bookings)
    ?(year?'Все месяцы заданы бронями. Срок из Bnovo не применяется.':'Здесь считаем по списку броней. Включите «Год», чтобы увидеть влияние на прогноз.')
    :period()+'. Выезды при вашем сроке ('+fmt(state.stay)+' ночи) — '+manual.a.count+', по Bnovo — '+history.a.count+'. Разница в выплате у А '+change('a')+', у Б '+change('b')+'.';
}
$('#sample').onclick=()=>{
  const row=(name,x)=>[name,fmt(x.bookings),fmt(x.nights),mean(x),singleShare(x)];
  openPanel('Длительность заездов в 2025 году',
    '<p>По данным Bnovo для портфеля InHome24. Учтены завершённые брони с положительной суммой по месяцу выезда. Отмены исключены.</p>'+
    table(['Месяц','Брони','Ночи','Ночей за бронь','На одну ночь'],[...Bnovo.months.map((x,i)=>row(labels[i],x)),row('*Год',Bnovo.annual)],'historyRows')+
    '<p>Годовая медиана — '+fmt(Bnovo.annual.median)+' ночь. Для прогноза берём все ночи месяца и делим на число броней. Одна бронь означает одну уборку только в модели. Реальные продления и смены гостей могут отличаться.</p>'+
    '<p>Состав портфеля менялся. Для своей квартиры укажите цену, число занятых ночей, сборы и тарифы. Сняв галочку, вы вернёте свой средний срок.</p>'+
    '<p><a href="docs/bnovo-2025.csv" download>Скачать таблицу CSV</a> · <a href="research/2025/stays.html">Как считали</a></p>');
};
$('#useHistory').onchange=e=>{
  if(!valid()){e.target.checked=historic();return}
  Rental.applyHistory(state,e.target.checked?Bnovo.months:null);
  dirty=true;
  monthPanel();
  refresh();
};
function controls(){
  monthPanel();
  const lines=[
    ['rate','Ставка УК','%',100],['platform','Площадка','%',100],
    ['clean','За уборку','₽'],['fixed','Фикс. плата в месяц','₽'],['other','Прочие в месяц','₽']
  ];
  const bases=['a','b'].map(k=>`<label class="basisRow">${operator(k)}<select aria-label="Схема оплаты / ${k==='a'?'А':'Б'}" data-key="${k}.mode">${opt(fullModes,state[k].mode)}</select></label>`).join('');
  $('#terms').innerHTML=bases+'<span></span><b>'+operator('a')+'</b><b>'+operator('b')+'</b>'+lines.map(([key,label,unit,max])=>{
    return '<span>'+label+'</span>'+['a','b'].map(k=>{
      const title=label+' / '+(k==='a'?'А':'Б');
      const value=state[k][key];
      return number(k+'.'+key,value,unit,title,max);
    }).join('');
  }).join('');
  if(!$('#operators .note'))$('#terms').insertAdjacentHTML('afterend','<p class="note">Укажите стоимость одной уборки для собственника. Если платит оператор, введите 0.</p>');
  $('#alternativeFields').innerHTML='<h3>Самостоятельно</h3><div class="pair">'+
    field('ownPlatform',state.ownPlatform,'%','Комиссия площадки',100)+field('ownClean',state.ownClean,'₽','Стоимость уборки')+
    field('ownCost',state.ownCost,'₽','Прочие в месяц')+'</div><h3>Долгосрочно</h3><div class="pair">'+
    field('rent',state.rent,'₽','Ставка в месяц')+field('vacancy',state.vacancy,'','Месяцев простоя в год',12,0,1)+field('longCost',state.longCost,'₽','Расходы в месяц')+'</div>';
  refresh();
}
function valid(){
  for(const key of ['a','b']){
    const rate=$('[data-key="'+key+'.rate"]');
    rate.disabled=state[key].mode==='fixed';
    if(rate.disabled) rate.value=0;
    else if(rate.value==='0' && state[key].rate) rate.value=state[key].rate;
  }
  const bad=$('.inputs input:invalid');
  $('#error').hidden=!bad;
  $('#error').textContent=bad?'Проверьте поле «'+bad.getAttribute('aria-label')+'». Допустимо от '+bad.min+' до '+bad.max+', шаг '+bad.step+'.':'';
  document.body.classList.toggle('invalid',!!bad);
  $('#pdf').disabled=!!bad;
  $('#shareResult').disabled=!!bad;
  return !bad;
}
function breakdown(r){
  const lines=[
    ['За проживание','revenue'],['Сборы от гостей','fees'],['Площадка','platform',-1],
    ['База комиссии УК','base'],['Комиссия УК','commission',-1],['Уборки','cleaning',-1],
    ['Фиксированная плата','fixed',-1],['Прочие расходы','other',-1],['*К выплате','net']
  ];
  const rows=lines.map(([label,key,sign=1])=>[label,...[r.a,r.b].map(x=>money(x[key]*sign))]);
  rows.push(['Ставка УК с фикс. платой',...[r.a,r.b].map(x=>ratio(x.management,x.revenue))],
    ['Все удержания',...[r.a,r.b].map(x=>ratio(x.deductions,x.total))]);
  const contributions=[['площадка','platform'],['комиссия УК','commission'],['уборки','cleaning'],['фиксированная плата','fixed'],['прочие','other']]
    .map(([name,key])=>[name,r.a[key]-r.b[key]]).filter(([,n])=>n!==0);
  const difference=contributions.map(([name,n])=>name+' '+(n>0?'+':'')+money(n)).join(', ');
  return table(['Статья',operator('a'),operator('b')],rows)+
    (difference?'<p class="explain"><b>Вклад в разницу Б − А.</b> '+difference[0].toUpperCase()+difference.slice(1)+'.</p>':'')+
    '<p class="note">Эффективная ставка УК — комиссия и фиксированная плата в процентах от проживания. Все удержания считаются от полной суммы, которую заплатили гости. Прочерк означает, что база равна нулю.</p>';
}
function comparison(r){
  const options=[['Оператор А',r.a.net,'#635e58'],['Оператор Б',r.b.net,'#c9a96e'],['Самостоятельно',r.self.net,'#9a9087'],['Долгосрочно',r.long,'#9a9087']];
  const max=Math.max(1,...options.map(x=>x[1]));
  return options.map(([name,value,color])=>`<div class="model"><div class="row"><span>${name}</span><b>${money(value)}</b></div><div class="rail"><div style="width:${Math.max(0,value/max*100)}%;background:${color}"></div></div></div>`).join('');
}
function chart(rows){
  const amounts=rows.flatMap(r=>[r.a.net,r.b.net]);
  const step=Math.max(1,Math.ceil((Math.max(0,...amounts)-Math.min(0,...amounts))/3/1000000))*1000000;
  const bottom=Math.floor(Math.min(...amounts,0)/step)*step;
  const top=Math.max(step,Math.ceil(Math.max(...amounts)/step)*step);
  const height=$('#chart').clientHeight-30;
  const pixels=n=>n/(top-bottom)*height;
  const baseline=24+pixels(-bottom);
  let html='';
  for(let n=bottom;n<=top;n+=step)html+=`<div class="gridline" style="bottom:${24+pixels(n-bottom)}px"><span>${fmt(n/100000)}</span></div>`;
  $('#chart').innerHTML=html+rows.map((r,i)=>{
    const tip=names[i]+' 2026. А '+money(r.a.net)+', Б '+money(r.b.net);
    const stick=(key,n)=>`<span class="stick ${key}" style="height:${pixels(Math.abs(n))}px;bottom:${baseline+pixels(Math.min(0,n))}px"></span>`;
    return `<button title="${tip}" aria-label="${tip}" class="barMonth" data-month="${i}" aria-pressed="${i===month&&!year}">${stick('a',r.a.net)}${stick('b',r.b.net)}<em>${labels[i]}</em></button>`;
  }).join('');
}
function sensitivity(){
  const price=Math.round(avgPrice()*100)/100;
  const points=Rental.thresholds(state,month,price);
  $('#scenario').textContent=names[month]+' 2026. Прогноз при цене '+money(price*100)+' за ночь и среднем сроке '+fmt(stayForMonth())+' ночи. При половине выезда округляем вверх.';
  const ranges=[['Выгоднее А',x=>x.diff<0],['Выгоднее Б',x=>x.diff>0],['Выплаты равны',x=>x.diff===0],['Лучшая УК выгоднее долгосрока',x=>x.vsRent>0]];
  $('#thresholds').innerHTML=table(['Условие','Занято ночей'],ranges.map(([name,test])=>[name,Rental.intervals(points,test)]));
  const d=basis();
  const rows=[1,2,3,5,7].map(stay=>{
    const count=Rental.forecastCount(d.nights,stay);
    const demand={...d,count,fees:count*Math.round(state.fee*100)};
    return [String(stay),count,...[state.a,state.b].map(op=>money(Rental.payout(demand,op).net))];
  });
  const variants=[d.count-1,d.count,d.count+1].filter(n=>n>=1 && n<=d.nights).map(count=>{
    // Для ручных броней сохраняем фактические сборы и меняем только один выезд.
    const delta=count-d.count;
    const adjusted={...d,count,fees:d.fees+delta*Math.round(state.fee*100)};
    if(adjusted.fees<0)return null;
    const a=Rental.payout(adjusted,state.a).net,b=Rental.payout(adjusted,state.b).net;
    return [(delta?'':'*')+String(count),money(a),money(b),a===b?'Поровну':(b>a?'Б':'А')+' +'+money(Math.abs(a-b))];
  }).filter(Boolean);
  const around=variants.length>1 ? '<h3>Что изменит один выезд</h3><p class="note">'+names[month]+'. Проживание и число ночей те же. При изменении на один выезд прибавляем или вычитаем одну уборку и сбор '+money(state.fee*100)+'. Жирным показан текущий расчёт.</p>'+table(['Выезды','А','Б','Преимущество'],variants):'';
  $('#duration').innerHTML=around+'<h3>Как срок проживания влияет на выплату</h3><p class="note">При том же доходе от проживания и числе ночей меняются число уборок и сборы с гостей. Сбор за выезд в прогнозе — '+money(state.fee*100)+'.</p>'+table(['Ночей за заезд','Выездов','А','Б'],rows);
}
function refresh(){
  if(!valid())return;
  historyPanel();
  $('#switcher').hidden=!(exampleIndex===3||exampleIndex===4);
  $('#switcher .tabs').querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.test===exampleIndex&&!dirty&&month===10&&!year));
  $('#switcher b').textContent=dirty||month!==10||year?'Вернуться к учебному сравнению':'Когда 22% выгоднее 20%?';
  const rows=rates(),r=year?Rental.annual(rows):rows[month],diff=r.b.net-r.a.net;
  $('#returnToTotals').textContent='А  '+money(r.a.net)+'     /     Б  '+money(r.b.net)+'  ↑';
  $('#scope').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',year===(i===1)));
  const headline=['a','b'].map(key=>{
    const n=r[key].net;
    return `<div><div class="op">${operator(key)}</div><div class="figure ${n===Math.max(r.a.net,r.b.net)?'best':''}">${fmt(n/100)} <small>₽</small></div></div>`;
  }).join('');
  $('#totals').innerHTML=`<div class="pair">${headline}</div><div class="lead">${diff?'<b>+'+money(Math.abs(diff))+'</b> у оператора '+(diff>0?'Б':'А'):'Выплаты равны'}<span>${period()} · учебный календарь</span></div>`;
  document.querySelectorAll('.period').forEach(el=>el.textContent=period());
  $('#stayNote').textContent=current().bookings
    ? 'В этом месяце срок и сборы взяты из броней по дате выезда. Ночи могут относиться к предыдущему месяцу.'
    : 'Расчётное число выездов за месяц — '+basis().count+'.'+(current().savedBookings?' Список выездов сохранён. Нажмите «По броням», чтобы вернуться.':'');
  $('#models').innerHTML=comparison(r);
  $('#breakdown').innerHTML=breakdown(r);
  chart(rows);
  sensitivity();
}
function openPanel(title,html){
  $('#modalTitle').textContent=title;
  $('#content').innerHTML=html;
  modal.showModal();
}
function edit(title,html,commit){
  openPanel(title,'<form>'+html+'<p class="err" role="alert" hidden></p><div class="actions"><button type="button" id="cancel">Отмена</button><button class="primary">Применить</button></div></form>');
  $('#cancel').onclick=()=>modal.close();
  $('#content form').onsubmit=event=>{
    event.preventDefault();
    const error=commit();
    if(error){$('.err').hidden=false;$('.err').textContent=error;$('.err').scrollIntoView({block:'nearest'});return}
    modal.close();
    dirty=true;
    monthPanel();
    refresh();
  };
}
function entry(v,label,max=10000000,min=0,step=.01,disabled=false){
  return `<input type="number" aria-label="${label}" required min="${min}" max="${max}" step="${step}" value="${v}" ${disabled?'disabled':''}>`;
}
const readRow=row=>Array.from(row.querySelectorAll('input'),input=>input.valueAsNumber);
function editBookings(){
  const m=current();
  const bookingRow=([day,n,rate,fee])=>[entry(day,'День выезда',Rental.days(month),1,1),entry(n,'Ночей',31,1,1),entry(rate,'Цена ночи'),entry(fee,'Сбор гостя'),'<button type="button" aria-label="Удалить бронь" class="remove">×</button>'];
  edit(names[month]+' 2026. Бронирования',
    '<p>По строке на выезд, в порядке дат. Укажите день месяца, цену за ночь и сбор за уборку со всего заезда. Пустая таблица означает месяц без выездов. Сверяем пересечения со всеми месяцами в режиме «По броням» за 2026 год.</p>'+
    table(['Выезд','Ночей','Цена, ₽','Сбор, ₽',''],(m.bookings||m.savedBookings||[]).map(bookingRow),'bookingRows')+
    '<button type="button" class="secondary" id="add">+ Добавить бронь</button>',()=>{
      const rows=Array.from($('#bookingRows tbody').rows,readRow);
      const error=Rental.bookingsError(rows,month,state.months);
      if(error)return error;
      if(!m.bookings) m.hasForecast=true;
      m.bookings=rows;
      m.entered=true;
      delete m.savedBookings;
    });
  const body=$('#bookingRows tbody');
  body.onclick=event=>{if(event.target.matches('.remove'))event.target.closest('tr').remove()};
  $('#add').onclick=()=>{
    if(body.rows.length>=Rental.days(month))return;
    const row=body.insertRow();
    bookingRow(['',1,m.price,state.fee]).forEach(html=>row.insertCell().innerHTML=html);
    row.querySelector('input').focus();
  };
}
function seasonPanel(){
  const rows=state.months.map((m,i)=>{
    const d=Rental.demand(m,state.stay,state.fee);
    const price=d.nights?Math.round(d.revenue/d.nights)/100:m.price;
    return [names[i],entry(price,'Цена, '+names[i],10000000,0,.01,!!m.bookings),entry(d.nights,'Ночи, '+names[i],Rental.days(i),0,1,!!m.bookings),m.bookings?'По броням':historic()?mean(Bnovo.months[i])+' ночи':'Прогноз'];
  });
  edit('Сезонность на 2026 год','<p>Цены и число занятых ночей задаёте вы. '+(historic()?'В последнем столбце указан средний срок из Bnovo за 2025 год.':'')+' Для месяца с бронями откройте его на графике и отредактируйте выезды.</p>'+table(['Месяц','Цена ночи, ₽','Ночей','Источник'],rows,'seasonRows'),()=>{
    Array.from($('#seasonRows tbody').rows).forEach((row,i)=>{
      if(!state.months[i].bookings){
        const [price,nights]=readRow(row);
        const m=state.months[i];
        if(m.price!==price || m.nights!==nights)Object.assign(m,{price,nights,enteredForecast:true});
      }
    });
  });
}
function changeMonth(index){
  if(!valid()){$('#month').value=month;return}
  month=index;
  year=false;
  syncExample();
  monthPanel();
  refresh();
}
function loadExample(i,view={}){
  if(dirty&&!confirm('Заменить введённые данные исходными значениями примера?')){
    $('#example').selectedIndex=exampleIndex;
    return false;
  }
  exampleIndex=i;
  state=Rental.example(i);
  if(i===5)Rental.applyHistory(state,Bnovo.months);
  $('#example').selectedIndex=i;
  dirty=false;
  month=Number.isInteger(view.month)&&view.month>=0&&view.month<12?view.month:10;
  year=view.year===true;
  syncExample();
  controls();
  return true;
}
$('#month').innerHTML=opt(names.map(n=>n+' 2026'),'10');
$('#month').onchange=e=>changeMonth(+e.target.value);
$('#chart').onclick=e=>{
  const button=e.target.closest('button');
  if(button)changeMonth(+button.dataset.month);
};
$('#scope').onclick=e=>{
  if(e.target.matches('button')){year=e.target===e.currentTarget.lastElementChild;syncExample();refresh()}
};
$('#basis').onclick=e=>{
  if(!e.target.dataset.mode||!valid())return;
  const m=current();
  if(e.target.dataset.mode==='bookings'){
    if(!m.bookings)editBookings();
  }else if(m.bookings){
    const d=basis();
    const crosses=m.bookings.some(([day,n])=>n>day-1);
    const price=m.hasForecast?m.price:(d.nights?Math.round(d.revenue/d.nights)/100:m.price);
    const nights=m.hasForecast?m.nights:(crosses?'':d.nights);
    edit(names[month]+' 2026. Прогноз по средним',
      '<p>Брони останутся в памяти до смены примера или перезагрузки. В прогнозе действуют средний срок и сбор за уборку.</p>'+
      (crosses?'<p>Часть проживания относится к предыдущему месяцу. По выездам учтено ночей — '+d.nights+'. Укажите занятые ночи именно в этом месяце, от 0 до '+Rental.days(month)+'.</p>':'')+
      (m.hasForecast?'<p>Подставлен сохранённый прогноз.</p>':'')+
      '<div class="pair"><label>Цена ночи, ₽'+entry(price,'Цена ночи')+'</label><label>Занято ночей'+entry(nights,'Занято ночей',Rental.days(month),0,1)+'</label></div>',()=>{
        const [price,nights]=readRow($('#content form'));
        Object.assign(m,{price,nights,enteredForecast:true,savedBookings:m.bookings,bookings:null});
      });
  }
};
$('.inputs').addEventListener('input',e=>{
  const input=e.target,key=input.dataset.key;
  if(!key)return;
  dirty=true;
  const [op,name]=key.split('.');
  if(input.validity.valid){
    const value=input.tagName==='SELECT'?input.value:input.valueAsNumber;
    if(name)state[op][name]=value;
    else if(key==='nights'||key==='price'){current()[key]=value;current().enteredForecast=true}
    else state[key]=value;
    if(name==='mode')$('[data-key="'+op+'.rate"]').value=value==='fixed'?0:state[op].rate;
  }
  refresh();
});
$('#seasons').onclick=seasonPanel;
$('#example').onchange=e=>loadExample(e.target.selectedIndex);
$('#reset').onclick=()=>loadExample(exampleIndex);
$('#close').onclick=()=>modal.close();
$('#help').onclick=()=>openPanel('Как считается выплата',`
  <h3>Одинаковые брони для обоих операторов</h3>
  <p>Проживание — сумма цен ночей. Бронь целиком относится к месяцу выезда. Сборы гостей за уборку поступают собственнику сверх проживания. Один выезд означает одну уборку.</p>
  <h3>Что вычитаем</h3>
  <p>Из поступлений гостей вычитаем комиссию площадки от проживания, вознаграждение оператора, стоимость уборок за счёт собственника и прочие расходы. Обе комиссии округляются до копеек за месяц. Отрицательный итог — сумма расходов сверх поступлений.</p>
  <h3>База комиссии оператора</h3>
  <p>В базу можно включить всё проживание или вычесть комиссию площадки. Третий вариант дополнительно вычитает стоимость уборок, нижний предел базы равен нулю. Фиксированную плату можно выбрать отдельно или добавить к процентной ставке.</p>
  <h3>Прогноз и сравнение</h3>
  <p>Выезды — число ночей, делённое на средний срок, с округлением до целого. Половину округляем вверх. При занятых ночах учитываем минимум один выезд. Долгосрок — ставка за занятые месяцы минус расходы за 12 месяцев, делённые вместе с доходом на 12 для среднемесячного сравнения.</p>
  <p>Цены и договоры в примерах вымышлены. Переключатель Bnovo заменяет только средний срок для прогнозов. По каждому месяцу 2025 года берём отношение суммы ночей к числу завершённых броней без округления. Список броней всегда важнее прогноза. Ввод хранится только до смены примера или перезагрузки. В ссылке на пример нет ваших изменений. В карточке и PDF видны суммы. Перед пересылкой проверьте содержимое. Сохраните расчёт через «Сохранить PDF» и выберите PDF в окне печати.</p>
  <p><a href="research/method.html">Подробная методика</a> · <a href="calculator.xlsx" download>Базовый пример XLSX</a></p>`);
function printReport(){
  if(!valid()){$('#report').replaceChildren();return}
  const rows=rates(),r=year?Rental.annual(rows):rows[month];
  const opRows=['a','b'].map(k=>state[k]);
  const terms=table(['Условия','А','Б'],[
    ['База',...opRows.map(o=>fullModes[o.mode])],
    ['Ставка УК',...opRows.map(o=>fmt(o.mode==='fixed'?0:o.rate)+'%')],
    ['Площадка',...opRows.map(o=>fmt(o.platform)+'%')],
    ['Уборка за выезд',...opRows.map(o=>money(o.clean*100))],
    ['Плата за месяц',...opRows.map(o=>money(o.fixed*100))],
    ['Прочие за месяц',...opRows.map(o=>money(o.other*100))]
  ]);
  const annual=Rental.annual(rows);
  const source=m=>m.bookings?(m.entered?'Введённые брони':'Учебные брони'):(m.enteredForecast?'Ваш прогноз':'Прогноз примера');
  const monthly=rows.map((v,i)=>[names[i]+' · '+source(state.months[i]),v.a.nights,v.a.count,money(v.a.revenue),money(v.a.fees),money(v.a.net),money(v.b.net)]);
  monthly.push(['*Год',annual.a.nights,annual.a.count,money(annual.a.revenue),money(annual.a.fees),money(annual.a.net),money(annual.b.net)]);
  $('#report').innerHTML=`<h1>Выплата до налогов за период — ${period()}</h1>
    <div class="reportBrand" id="reportBrand"></div>
    <p>Elizarenko Group · Учебный календарь 2026. ${year?'Источники по месяцам на следующей странице.':source(current())+' · '+r.a.nights+' ночей · '+r.a.count+' выездов.'} Разница Б − А составляет ${money(r.b.net-r.a.net)}. ${historic()&&(year||!current().bookings)?'Срок для прогноза взят из Bnovo за 2025 год.':''}</p>
    ${breakdown(r)}${terms}
    <h2>Альтернативы за тот же период</h2>
    <p>Самостоятельно — ${money(r.self.net)}. Долгосрочно — ${money(r.long)}.</p>
    <p>Своя сдача — площадка ${state.ownPlatform}%, уборка ${state.ownClean} ₽, прочие расходы ${state.ownCost} ₽/мес. Долгосрок — ${state.rent} ₽/мес., простой ${state.vacancy} мес., расходы ${state.longCost} ₽/мес.</p>
    ${year?`<h1 class="next">Источники расчёта · учебный 2026 год</h1>
    <p>${historic()?'Прогноз по срокам InHome24 из Bnovo за 2025 год.':'Прогнозный срок — '+fmt(state.stay)+' ночи.'} В прогнозе гостевой сбор за уборку — ${state.fee} ₽ за выезд.</p>
    ${table(['Месяц','Ночи','Выезды','Проживание','Сборы','А','Б'],monthly)}
    <h2>Как меняется выплата при другой загрузке</h2><p>${$('#scenario').textContent}</p>
    ${$('#thresholds').innerHTML}${$('#duration').innerHTML}`:'<p>Печатная версия за выбранный месяц. Для полного отчёта переключитесь на год. Исходные строки броней в PDF не включены.</p>'}`;
  renderReportBrand();
}
window.addEventListener('beforeprint',printReport);
$('#returnToTotals').onclick=()=>$('.summary').scrollIntoView({block:'center'});
new IntersectionObserver(([entry])=>{
  $('#returnToTotals').hidden=entry.isIntersecting||entry.boundingClientRect.top>0;
}).observe($('#totals'));
$('#pdf').onclick=()=>{printReport();window.print()};
window.addEventListener('resize',()=>{if(!document.body.classList.contains('invalid'))chart(rates())});
controls();
