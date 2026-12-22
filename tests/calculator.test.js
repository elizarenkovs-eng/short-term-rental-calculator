const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../calculator.js');

function november(state) {
  return R.calculate(state,state.months[10]);
}

test('Пример из XLSX и ручная проверка обеих выплат',()=>{
  const state=R.example(0);
  const {a,b,self,long}=november(state);
  assert.deepEqual([a.nights,a.count,a.revenue,a.fees],[20,6,9900000,600000]);
  assert.equal(a.net,(105000-9900-19800-9000-1000-300)*100);
  assert.equal(b.net,(105000-9900-19602-7200-1500-300)*100);
  assert.equal(b.net-a.net,149800);
  assert.equal(self.net,8510000);
  assert.equal(Math.round(long),5483333);
  assert.deepEqual([a.management,b.management],[2080000,2110200]);
});
test('Одинаковые договоры дают одинаковый результат',()=>{
  const state=R.example(0);
  state.b={...state.a};
  const {a,b}=november(state);
  assert.deepEqual(a,b);
  const points=R.thresholds(state,10,4950);
  assert.equal(R.intervals(points,p=>p.diff===0),'0–30');
});
test('Меняется только база Б, затем уборка за счёт оператора',()=>{
  const state=R.example(0);
  state.b.mode='gross';
  assert.equal(november(state).b.net,6432000);
  state.b.mode='net';
  state.b.clean=0;
  assert.equal(november(state).b.net,7369800);
});
test('Пустой месяц сохраняет фиксированные платежи',()=>{
  const state=R.example(0);
  state.months[10].bookings=[];
  const {a,b}=november(state);
  assert.deepEqual([a.net,b.net,a.count],[-130000,-180000,0]);
  assert.equal(R.demand({price:2000,nights:0},2,900).count,0);
});
test('Студия и квартира, фиксированная плата и база после расходов',()=>{
  const studio=november(R.example(1)), flat=november(R.example(2));
  assert.deepEqual([studio.a.net,studio.b.net,studio.b.commission],[4958000,5716000,0]);
  assert.deepEqual([flat.a.net,flat.b.net,flat.b.base],[8382000,8340240,10224000]);
});
test('Итог года и долгосрочная аренда с простоем',()=>{
  const state=R.example(0);
  const y=R.annual(state.months.map(m=>R.calculate(state,m)));
  assert.deepEqual([y.a.net,y.b.net,y.long],[90583940,92568209,65800000]);
});
test('Прогноз и точка смены лидера',()=>{
  const points=R.thresholds(R.example(0),10,4950);
  assert.equal(R.intervals(points,p=>p.diff<0),'0–4');
  assert.equal(R.intervals(points,p=>p.diff>0),'5–30');
  assert.equal(R.intervals(points,p=>p.vsRent>0),'17–30');
});
test('Февраль, заезд на стыке месяцев и пересечение выездов',()=>{
  assert.equal(R.bookingsError([[2,4,3000,0],[4,2,5000,0]],1),'');
  assert.ok(R.bookingsError([[29,1,1,0]],1));
  assert.ok(R.bookingsError([[5,2,1,0],[6,2,1,0]],1));
  assert.ok(R.bookingsError([[5,NaN,1,0]],1));
});
test('Округление комиссии до копейки и неотрицательная база',()=>{
  const state=R.example(2);
  const d=R.demand({bookings:[[2,1,1.05,0]]});
  const result=R.payout(d,state.b);
  assert.equal(result.platform,11);
  assert.equal(result.commission,0);
});
const bnovo=require('../bnovo.js');
test('Сверка агрегатов за 2025 год и содержимого CSV',()=>{
  const csv=require('node:fs').readFileSync(require('node:path').join(__dirname,'../docs/bnovo-2025.csv'),'utf8').trim().split(/\r?\n/);
  assert.equal(csv.length,13);
  assert.equal(csv[0],'month,bookings,nights,single,q25,median,q75');
  const sum=(rows,key)=>rows.reduce((total,row)=>total+row[key],0);
  assert.equal(bnovo.months.length,12);
  for(const [i,row] of bnovo.months.entries()){
    assert.deepEqual(csv[i+1].split(',').map(Number),[i+1,...Object.values(row)]);
    assert.ok(row.bookings>=100 && row.single>=100 && row.bookings-row.single>=100);
  }
  for(const k of ['bookings','nights','single'])assert.equal(sum(bnovo.months,k),bnovo.annual[k]);
  for(const k of ['bookings','nights'])assert.equal(sum(bnovo.duration,k),bnovo.annual[k]);
  assert.equal(bnovo.annual.single,bnovo.duration[0].bookings);
  assert.equal(sum(bnovo.lead,'bookings')+bnovo.afterArrival,22697);
  assert.equal(sum(bnovo.lead,'nights'),47166);
  assert.equal((100*bnovo.annual.single/bnovo.annual.nights).toFixed(1),'30.7');
});
test('История меняет только прогноз, отключение возвращает исходные данные',()=>{
  const state=R.example(0),saved=structuredClone(state);
  R.applyHistory(state,bnovo.months);
  assert.deepEqual(november(state),november(saved));
  const y=R.annual(state.months.map(m=>R.calculate(state,m)));
  assert.deepEqual([y.a.count,y.a.net,y.b.net],[117,88583940,91768209]);
  R.applyHistory(state,null);
  assert.deepEqual(state,saved);
});
test('При 20 ночах в ноябре по Bnovo получается 11 выездов, пороги совпадают',()=>{
  const state=R.example(0);
  state.months[10].bookings=null;
  R.applyHistory(state,bnovo.months);
  const {a,b}=november(state);
  assert.deepEqual([a.count,a.net,b.net],[11,6250000,6549800]);
  assert.equal(R.thresholds(state,10,4950)[20].diff,b.net-a.net);
  assert.equal(R.calculate(state,{...state.months[1],nights:20}).a.count,8);
});
test('Исследования согласованы с таблицами по месяцам и группам',()=>{
  const text=file=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../docs',file),'utf8');
  const cells=line=>line.split('|').slice(2,-1).map(s=>Number(s.replace(/[\s%]/g,'').replace(',','.')));
  const rows=file=>text(file).split('\n').filter(line=>/^\| [^*].*\| [0-9]/.test(line)).map(cells);
  const pct=(n,total)=>Number((100*n/total).toFixed(1));
  const checkGroup=(data,recorded)=>{
    const total=k=>data.reduce((s,x)=>s+x[k],0);
    data.forEach((r,i)=>assert.deepEqual(recorded[i],[r.bookings,pct(r.bookings,total('bookings')),r.nights,pct(r.nights,total('nights'))]));
  };
  const study=rows('stays.md');
  checkGroup(bnovo.duration,study);
  checkGroup(bnovo.lead,rows('booking-window.md'));
  bnovo.months.forEach((r,i)=>assert.deepEqual(study[i+4],[r.bookings,r.nights,
    Number((r.nights/r.bookings).toFixed(2)),pct(r.single,r.bookings),Math.round(20*r.bookings/r.nights)]));
});

test('Все 93 031 сочетание ночей и ручного срока. Половина округляется вверх',()=>{
  for(let n=1;n<=31;n++)for(let d=100;d<=3100;d++){
    const quotient=Math.floor(n*100/d);
    const expected=Math.max(1,quotient+Number(n*100%d*2>=d));
    assert.equal(R.demand({nights:n,price:10},d/100,0).count,expected);
  }
  assert.equal(R.forecastCount(0,1.12),0);
  for(const [nights,stay] of [[14,1.12],[17,1.36],[28,2.24]])assert.equal(R.forecastCount(nights,stay),13);
  const state=R.example(3);
  state.stay=1.12;
  state.b.fixed=3300;
  state.months[10].nights=14;
  const {a,b}=november(state);
  assert.deepEqual([a.count,a.net,b.net],[13,4071000,4092400]);
  assert.equal(R.thresholds(state,10,4950)[14].diff,21400);
});
test('Историческое отношение применяется без округления на графике и в выплатах',()=>{
  const state=R.example(3);
  const profile=bnovo.months.slice();
  profile[10]={nights:112,bookings:100};
  state.months[10].nights=14;
  R.applyHistory(state,profile);
  assert.equal(november(state).a.count,13);
  assert.equal(R.thresholds(state,10,4950)[14].diff,november(state).b.net-november(state).a.net);
  R.applyHistory(state,bnovo.months);
  for(const [i,row] of bnovo.months.entries())for(let nights=0;nights<=R.days(i);nights++){
    const m={...state.months[i],nights};
    const actual=R.calculate(state,m);
    const exact=nights?Math.max(1,Math.round(nights*row.bookings/row.nights)):0;
    assert.equal(actual.a.count,exact);
    assert.equal(R.thresholds(state,i,m.price)[nights].diff,actual.b.net-actual.a.net);
  }
});
test('Пересечение октября и ноября в обоих порядках ввода, границы и замена своих строк',()=>{
  const months=R.example(3).months;
  const oct=[[31,4,5000,1000]],nov=[[1,5,5000,1000]];
  months[10].bookings=nov;
  assert.match(R.bookingsError(oct,9,months),/27.10.2026 – 30.10.2026.*31.10.2026.*01.11.2026/);
  months[9].bookings=oct;
  assert.match(R.bookingsError(nov,10,months),/27.10.2026 – 30.10.2026/);
  assert.equal(R.bookingsError([[1,1,1000,0]],10,months),'');
  months[10].bookings=null;
  months[10].savedBookings=nov;
  assert.equal(R.bookingsError(oct,9,months),'');
  assert.match(R.bookingsError(nov,10,months),/Дважды/);
  assert.equal(R.bookingsError([[1,15,1000,0],[20,17,1000,0]],10,[]),'');
  assert.equal(R.bookingsError([[1,15,1000,0]],0,[]),'');
  assert.ok(R.bookingsError([[1,32,1000,0]],0,[]));
});
test('Длинный заезд может пересечь два месяца, оборот в один день разрешён',()=>{
  const months=R.example(3).months;
  months[0].bookings=[[31,1,1,0]];
  assert.match(R.bookingsError([[1,31,1,0]],2,months),/30.01.2026/);
  assert.equal(R.bookingsError([[1,29,1,0]],2,months),'');
  assert.equal(R.bookingsError([[6,5,1,0],[8,2,1,0]],2,months),'');
  assert.ok(R.bookingsError([[8,2,1,0],[8,1,1,0]],2,months));
});
