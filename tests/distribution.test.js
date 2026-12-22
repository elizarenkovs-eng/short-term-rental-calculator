const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const R=require('../calculator.js'),S=require('../sharing.js'),QR=require('../vendor/qr.js');
const bnovo=require('../bnovo.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');

test('Девятая уборка меняет лидера, форма УК даёт те же выплаты',()=>{
  for(const [index,count,a,b] of [[3,8,64000,63920],[4,9,63500,63720]]){
    const state=R.example(index),nov=R.calculate(state,state.months[10]);
    assert.deepEqual([nov.a.nights,nov.a.revenue,nov.a.count],[20,9900000,count]);
    assert.deepEqual([nov.a.net,nov.b.net],[a*100,b*100]);
    for(const k of ['a','b'])assert.deepEqual(S.offer(R,state[k])[count-8],nov[k]);
  }
});
test('Локальные пути и служебные адреса не выводятся в сообщениях',()=>{
  for(const uri of ['file:///private/project/index.html','http://localhost:8000','https://127.0.0.1/a','https://local.test/index.html','https://name:password@example.org/page']){
    const link=S.link(uri,'offer','request');
    assert.equal(link,'');
    assert.ok(!S.request(link).includes(uri));
  }
});
test('При пересылке отбрасываются исходная строка запроса и фрагмент',()=>{
  const base='https://demo.example.org/rent/index.html';
  for(const id of S.ids){
    assert.equal(S.link(base+'?fee=2222#private',id,'share'),base+'?via=share#'+id);
  }
  assert.equal(S.link(base,'private','pdf'),'');
  assert.equal(S.link(base,'nine','unexpected'),'https://demo.example.org/rent/index.html#nine');
  const msg=S.request(S.link(base,'offer','request'));
  assert.ok(msg.endsWith('?via=request#offer'));
});
test('QR собирается офлайн, матрица квадратная',()=>{
  const m=QR('https://demo.example.org/index.html?via=pdf#nine');
  assert.ok(m.length>=21 && m.every(row=>row.length===m.length && row.every(v=>typeof v==='boolean')));
  assert.ok(m.slice(0,7).every(row=>row[0]&&row[6]));
});
test('Архив и цитаты согласованы с проверенной выборкой',()=>{
  const sum=(rows,k)=>rows.reduce((s,r)=>s+r[k],0);
  assert.deepEqual([bnovo.annual.bookings,bnovo.annual.nights,bnovo.annual.single],[22697,47468,14549]);
  assert.deepEqual([sum(bnovo.lead,'bookings'),sum(bnovo.lead,'nights'),bnovo.afterArrival],[22559,47166,138]);
  assert.equal((sum(bnovo.lead.slice(0,2),'bookings')*100/22559).toFixed(1),'70.1');
  for(const [id,rows] of [['stays',bnovo.duration],['booking-window',bnovo.lead]]){
    const html=read('research/2025/'+id+'.html');
    assert.ok(html.includes('id="quote"')&&html.includes('<table>')&&html.includes('InHome24'));
    const csv=read('research/2025/'+id+'.csv').trim().split(/\r?\n/).slice(1);
    assert.deepEqual(csv,rows.map(r=>[r.min,r.bookings,r.nights].join(',')));
    assert.ok(read('research/2025/'+id+'.svg').includes('ELIZARENKO GROUP'));
  }
});
test('У формы ответа нет внешних ресурсов и доступа к броням',()=>{
  const panel=read('offer.html');
  assert.ok(!/<script[^>]+src=|<link |fetch\(|localStorage|const Bnovo =/.test(panel));
  for(const file of ['offer-ui.js','sharing.js','calculator.js'])assert.ok(panel.includes(read(file)));
});
test('Все локальные ссылки и ресурсы HTML доступны внутри папки проекта',()=>{
  const root=path.resolve(__dirname,'..');
  for(const item of fs.readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.html')&&!x.startsWith('node_modules'))){
    for(const [,url] of read(item).matchAll(/(?:src|href)="([^"]+)"/g)){
      if(url.startsWith('https://'))continue;
      if(url.startsWith('data:image/png;base64,')){
        assert.ok(Buffer.from(url.slice(22),'base64').equals(fs.readFileSync(path.join(root,'docs/elizarenko-group.png'))));
        continue;
      }
      const link=path.resolve(root,path.dirname(item),url.split('#')[0]);
      assert.ok(link.startsWith(root+path.sep)&&fs.existsSync(link),item+' → '+url);
    }
  }
});

test('В ссылку входят только учебные месяц и период, итог остаётся в сообщении',()=>{
  const base='https://demo.example.org/rent/index.html';
  const d={nights:14,count:13,revenue:6930000,fees:1300000};
  assert.equal(S.link(base+'?owner=xxx#secret','bnovo','share',{month:8,year:true,...d}),base+'?via=share&month=9&scope=year#bnovo');
  assert.match(S.request('',d).replace(/\s/g,''),/14,выездов—13.*69300₽.*13000₽/);
  assert.ok(!S.request('',d).includes('99 000'));
});
test('Раздельно учитываются источник, способ перехода и ссылка',()=>{
  const t=require('../attribution.js');
  const meta=t.read('https://demo.example.org/?utm_source=chatgpt.com&via=card&fee=12345');
  const u=new URL(t.service('https://elizarenkogroup.ru/?name=secret',meta,'result'));
  assert.deepEqual(['utm_source','via','utm_content'].map(k=>u.searchParams.get(k)),['chatgpt.com','card','result']);
  assert.ok(!/secret|12345/.test(u.href));
  assert.deepEqual(t.read('https://demo.example.org/?utm_source=private&via=anything'),{source:'unknown',via:''});
});
