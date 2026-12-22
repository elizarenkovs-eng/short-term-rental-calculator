// Сборка статической библиотеки из проверенных Markdown и агрегатов. Без сетевых вызовов.
const fs=require('node:fs'),path=require('node:path');
const {parse}=require('marked');
const data=require('./bnovo.js');
const logo='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'docs/elizarenko-group.png')).toString('base64');
// В file:// рисунок из другого файла делает холст недоступным для выгрузки.
const entry=path.join(__dirname,'index.html');
fs.writeFileSync(entry,fs.readFileSync(entry,'utf8').replace(/id="egLogo" src="[^"]+"/,'id="egLogo" src="'+logo+'"'));
const root=__dirname, dir=path.join(root,'research');
const save=(name,body)=>fs.writeFileSync(path.join(dir,name),body);
const text=p=>fs.readFileSync(path.join(root,p),'utf8');
if(data.year!==2025)throw Error('Для следующего года создайте отдельную версию исследования.');
fs.mkdirSync(path.join(dir,'2025'),{recursive:true});
const guide={
  'report.md':'report.html','cleaning.md':'cleaning.html',
  'stays.md':'2025/stays.html','booking-window.md':'2025/booking-window.html',
  'calculation-methodology.md':'method.html','how-to-choose-operator.md':'operator.html',
  'rental-profitability.md':'rent.html','management-fees.md':'fees.html',
  '../examples/operator-comparison.md':'example.html'
};
const papers=[
  {id:'stays',metric:'64,1%',title:'Сколько уборок заложить при 20 занятых ночах?',
   lead:'броней длились одну ночь. На них пришлось 30,7% ночей.',
   quote:'В 2025 году на одну ночь пришлось 64,1% броней и 30,7% ночей. В выборке 22 697 завершённых броней с положительной суммой и 47 468 ночей по месяцу выезда.',
   heading:'Сколько ночей длится бронь?',rows:data.duration,labels:['1 ночь','2–3 ночи','4–6 ночей','От 7 ночей'],unit:'min_nights'},
  {id:'booking-window',metric:'70,1%',title:'За сколько дней до заезда появляются брони?',
   lead:'броней зарегистрировали за 0–3 дня до заезда. Как читать календарь оператора?',
   quote:'В 2025 году 70,1% из 22 559 завершённых броней с положительной суммой внесли в день заезда или за 1–3 дня до него. Доля ночей в этой группе составила 57,7%. Записи после дня заезда исключены.',
   heading:'Когда в Bnovo появилась запись?',rows:data.lead,labels:['В день заезда','За 1–3 дня','За 4–7 дней','За 8–30 дней','За 31 день и ранее'],unit:'min_days'}
];
const credit='Elizarenko Group · портфель InHome24 · Bnovo · выезды в 2025 году · без отмен';
const company='Elizarenko Group управляет жилой недвижимостью в Москве и области. InHome24 — бренд посуточной аренды группы.';
function chart(p){
  const total=k=>p.rows.reduce((s,r)=>s+r[k],0);
  const number=n=>n.toLocaleString('ru-RU');
  const label=v=>(100*v).toFixed(1).replace('.',',')+'%';
  const scale=780,colors=['#34302c','#aa7a31'];
  const bars=p.rows.map((r,i)=>{
    const y=214+i*91;
    return `<text x="54" y="${y+27}" font-size="24">${p.labels[i]}</text>`+
    ['bookings','nights'].map((k,j)=>{
      const share=r[k]/total(k);
      const width=share*scale;
      return `<rect x="325" y="${y+j*31}" width="${width}" height="22" rx="5" fill="${colors[j]}"/><text x="${339+width}" y="${y+j*31+19}" font-size="22" font-weight="bold">${label(share)}</text>`;
    }).join('');
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="800" viewBox="0 0 1080 800">
  <title>${p.heading} InHome24, 2025</title><rect width="1080" height="800" rx="28" fill="#f6f4f0"/>
  <g font-family="Arial,sans-serif" fill="#252525">
  <rect x="0" y="0" width="1080" height="82" fill="#0E0E0E"/><image href="${logo}" x="54" y="7" width="118" height="68" /><text x="1026" y="51" text-anchor="end" font-size="22" fill="#F0E0C0" letter-spacing="2">ELIZARENKO GROUP   /   ИССЛЕДОВАНИЯ   2025</text>
  <text x="53" y="134" font-size="42" font-weight="bold">${p.heading}</text>
  <circle cx="65" cy="170" r="10" fill="#34302c"/><text x="86" y="178" font-size="23">Доля броней</text>
  <circle cx="300" cy="170" r="10" fill="#aa7a31"/><text x="321" y="178" font-size="23">Доля ночей</text>
  ${bars}
  <path d="M54 675H1026" stroke="#e4ded4"/>
  <text x="54" y="715" font-size="22">InHome24 · Bnovo · ${number(total('bookings'))} броней · ${number(total('nights'))} ночей</text>
  <text x="54" y="747" font-size="19">Выезды за 2025 год, один портфель. Учтены завершённые брони с положительной суммой.</text>
  <text x="54" y="776" font-size="19">${p.id==='stays'?'Длительность по календарным датам. Продление может быть отдельной бронью.':'Записи после дня заезда исключены. Дата внесения может отличаться от даты покупки.'}</text>
  </g></svg>`;
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
function page(title,desc,body,sub=false,id='library'){

  const a=sub?'../':'',b=a+'../';
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Elizarenko Group</title><meta name="description" content="${escape(desc)}">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(desc)}">
<meta property="og:image" content="${sub||id==='cleaning'?id+'-og.png':b+'docs/social.png'}"><meta property="og:type" content="article">
<meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="Elizarenko Group">
<meta name="author" content="Elizarenko Group">
<script defer src="${b}attribution.js"></script><link rel="stylesheet" href="${a}library.css"><script defer src="${b}sharing.js"></script><script defer src="${a}cite.js"></script>
</head><body><header><nav><a class="brand" href="${a}index.html"><img src="${b}docs/elizarenko-group.png" alt="Elizarenko Group"></a><a href="${a}index.html">Библиотека</a><a class="btn" href="${b}index.html">Калькулятор ↗</a></nav></header>
<main>${body}</main>
<footer><span>${company} · <a rel="license" href="https://creativecommons.org/licenses/by/4.0/">Тексты и данные · CC BY 4.0</a></span><a href="https://elizarenkogroup.ru/?utm_source=unknown&amp;utm_medium=unattributed&amp;utm_campaign=short_term_rental_calculator&amp;utm_content=research_${id}">Сайт Elizarenko Group ↗</a></footer>
</body></html>`;
}
const links=[['report','Образец отчёта за месяц'],['cleaning','Сколько собственник доплачивает за уборку'],['operator','Что спросить у оператора'],['fees','Комиссия в рублях'],['rent','Посуточно или долгосрочно'],['example','Проверка двух договоров'],['method','Как считаются выплаты']];
const intro=`<section class="hero"><small>БИБЛИОТЕКА СОБСТВЕННИКА &nbsp; / &nbsp; 2025</small>
<h1>Посуточная аренда<br>в цифрах</h1>
<p>${company} Здесь мы разбираем данные одного портфеля из Bnovo. Показываем, как проверить предложение оператора на своих цифрах.</p>
<a href="../index.html#eight">Когда 22% выгоднее 20%? Проверить →</a></section>
<div class="between"><h2>Исследования</h2><span>Выезды за 2025 год</span></div>
<div class="grid">${papers.map(p=>`<a class="paper" href="2025/${p.id}.html"><small>INHOME24 &nbsp; / &nbsp; BNOVO</small><strong>${p.metric}</strong><p>${p.lead}</p><h3>${p.title} ↗</h3></a>`).join('')}</div>
<p class="muted">Учитываем только завершённые брони с положительной суммой. В первом исследовании 22 697 броней, во втором — 22 559 после исключения записей, внесённых позже дня заезда.</p>
<h2>Перед подписанием договора</h2><div class="list">${links.map(([id,t])=>`<a href="${id}.html">${t} <span>→</span></a>`).join('')}</div>
<h2>Архив и данные</h2><p>Выпуск за 2025 год · срез от 17 декабря 2026 года. В приложенных CSV только сводные показатели. Границы интервалов указаны по включённому минимуму.</p>
<div class="list"><a download href="../docs/bnovo-2025.csv">Помесячная статистика <span>CSV ↓</span></a>${papers.map(p=>`<a download href="2025/${p.id}.csv">${p.heading} <span>CSV ↓</span></a>`).join('')}</div>`;
save('index.html',page('Исследования посуточной аренды',company,intro));
for(const [file,out] of Object.entries(guide)){
  const sub=out.startsWith('2025/'),a=sub?'../':'',b=a+'../';
  const p=papers.find(x=>file===x.id+'.md');
  let html=parse(text('docs/'+file)).replace(/href="([^"]+)"/g,(match,href)=>{
    if(href.startsWith('../docs/'))href=href.slice(8);
    if(href.startsWith('https:'))return match.replace(/utm_source=github(&(?:amp;)?)utm_medium=referral/,'utm_source=unknown$1utm_medium=unattributed');
    const dest=guide[href]?a+guide[href]:href==='../README.md'?b+'index.html':b+path.posix.normalize('docs/'+href);
    return 'href="'+dest+'"';
  }).replaceAll('<table>','<div class="scroll"><table>').replaceAll('</table>','</table></div>');
  const title=html.match(/<h1>(.*?)<\/h1>/)[1];
  let end='';
  if(p){
    save('2025/'+p.id+'.svg',chart(p));
    save('2025/'+p.id+'.csv',[p.unit+',bookings,nights',...p.rows.map(r=>[r.min,r.bookings,r.nights].join(','))].join('\n')+'\n');
    const fig=`<figure><img src="${p.id}.svg" alt="${p.heading} Точные доли приведены в таблице ниже."><figcaption><a download href="${p.id}.svg">Скачать график SVG ↓</a> <a download href="${p.id}.csv">Данные CSV ↓</a></figcaption></figure>`;
    html=html.replace('<div class="scroll">',fig+'<div class="scroll">');
    end=`<aside><small>ДЛЯ ЦИТИРОВАНИЯ</small><p id="quote">${p.quote} Источник — «${title}». ${credit}. Срез от 17 декабря 2026 года.</p>
    <button id="copyQuote">Скопировать цитату</button> <span id="feedback" role="status"></span></aside>
    <div class="next"><a class="btn" href="../../index.html#bnovo">Проверить на 20 ночах →</a>
    <a href="${p.id==='stays'?'booking-window':'stays'}.html">Второе исследование →</a></div>`;
  }else{
    const scenario=out==='cleaning.html'?'bnovo':['example.html','report.html','fees.html','method.html'].includes(out)?'six':'eight';
    end=`<div class="next"><a class="btn" href="../index.html#${scenario}">${scenario==='bnovo'?'Открыть ноябрь с профилем Bnovo':scenario==='six'?'Проверить шесть броней':'Сравнить договоры'} →</a><a href="index.html">Все материалы</a></div>`;
  }
  if(out==='cleaning.html'){
    const counts=data.months.map(m=>Math.round(20*m.bookings/m.nights));
    if(counts.join(',')!=='10,8,9,9,10,9,9,9,10,10,11,11')throw Error('Обновите таблицу расходов на уборку');
    save('2025/cleaning-model.csv',['month,scenario_nights,modeled_checkouts,guest_fees_rub,owner_cost_1500_rub,owner_cost_1200_rub',...counts.map((n,i)=>[i+1,20,n,n*1000,n*500,n*200].join(','))].join('\n')+'\n');
    end=`<aside><small>ДЛЯ ЦИТИРОВАНИЯ</small><p id="quote">При 20 занятых ночах в месяц и доплате 500 ₽ за уборку модель даёт от 4 000 до 5 500 ₽ расходов в месяц. Суммы учебные. Использована средняя длительность броней одного портфеля по месяцам. Источник — «${title}». ${credit}. Срез от 17 декабря 2026 года.</p>
    <button id="copyQuote">Скопировать цитату</button> <span id="feedback" role="status"></span></aside>
    <a download href="2025/cleaning-model.csv">Учебные расходы по месяцам · CSV ↓</a>`+end;
  }
  const header=sub?'ИССЛЕДОВАНИЕ &nbsp; / &nbsp; INHOME24 &nbsp; / &nbsp; 2025':'ПАМЯТКА СОБСТВЕННИКУ';
  const summary=html.match(/<p>(.*?)<\/p>/)?.[1]?.replace(/<[^>]*>/g,'').match(/^.{1,190}[.?!](?= |$)/)?.[0];
  save(out,page(title,p?.quote||summary||company,`<article><small>${header}</small>${html}${end}</article>`,sub,path.basename(out,'.html')));
}


// Одно автономное вложение для оператора без данных собственника.
const companyLink='https://elizarenkogroup.ru/?utm_source=unknown&amp;utm_medium=unattributed&amp;utm_campaign=short_term_rental_calculator&amp;utm_content=offer';
const responsePage=`<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ответ управляющей компании — Elizarenko Group</title>
<style>${text('style.css')}</style></head>
<body><dialog id="offerPage" open aria-labelledby="modalTitle">
<a class="offerBrand" href="${companyLink}" target="_blank" rel="noopener"><img src="${logo}" alt="Elizarenko Group"></a>
<h2 id="modalTitle">Ответ управляющей компании</h2><div id="content">Для расчёта включите JavaScript в браузере.</div>
<p>Форма работает локально. Программа не передаёт введённые данные. Скопируйте ответ и передайте его собственнику самостоятельно.</p>
</dialog>${['calculator.js','sharing.js','offer-ui.js','attribution.js'].map(file=>'<script>'+text(file)+'</script>').join('')}
<script>
function openPanel(title,body){
  document.querySelector('#modalTitle').textContent=title;
  document.querySelector('#content').innerHTML=body;
}
operatorPanel();
</script></body></html>`;
fs.writeFileSync(path.join(root,'offer.html'),responsePage);

