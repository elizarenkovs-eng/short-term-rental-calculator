/* Денежные суммы внутри расчёта — целые копейки. */
const Rental = (() => {
  const cents = value => Math.round(value * 100);
  const fraction = (amount, rate) => Math.round(amount * Math.round(rate * 100) / 10000);
  const days = i => new Date(2026, i + 1, 0).getDate();

  function example(index) {
    const examples = [
      {price:4950, nights:20, stay:3.33, fee:1000, rent:62000},
      {price:3600, nights:24, stay:2, fee:700, rent:52000},
      {price:7600, nights:16, stay:4, fee:1500, rent:95000}
    ];
    const base = examples[index] || examples[0];
    const a = {mode:'gross', rate:20, platform:10, clean:1500, fixed:1000, other:300};
    const b = {mode:'net', rate:22, platform:10, clean:1200, fixed:1500, other:300};
    if (index === 1) Object.assign(b,{mode:'fixed', fixed:15500, clean:1100});
    if (index === 2) Object.assign(b,{mode:'costs', rate:24, clean:1800, fixed:0});
    const season = [.93,.88,.96,1.02,1.1,1.2,1.24,1.17,1.09,1.04,1,1.29];
    const offset = [-2,-4,-1,0,2,4,5,4,2,1,0,3];
    const months = season.map((factor,i)=>({
      price:Math.round(base.price*factor), nights:base.nights+offset[i], bookings:null
    }));
    if(index===0) months[10].bookings = [
      [4,3,4000,1000],[9,4,4500,1000],[12,2,5500,1000],
      [18,5,5000,1000],[23,3,6000,1000],[29,3,5000,1000]
    ];
    // Одинаковая база комиссии и разные расходы на уборку.
    if(index===3 || index===4) b.mode='gross';
    const stay=[2.5,2.22][index-3] ?? base.stay;
    return {months, a, b, stay, fee:base.fee, rent:base.rent,
      vacancy:1, longCost:2000, ownCost:1000, ownClean:1500, ownPlatform:10};
  }
  // Даты храним в сутках UTC. Интервал [заезд, выезд) допускает оборот в один день.
  function bookingsError(rows,i,months=[]) {
    const dayMs=86400000;
    const intervals=[];
    const date=d=>new Date(d*dayMs).toISOString().slice(0,10).split('-').reverse().join('.');
    const add=(list,index)=>list.forEach(([day,nights],j)=>{
      const end=Date.UTC(2026,index,day)/dayMs;
      intervals.push({start:end-nights,end,label:'выезд '+date(end)+' (строка '+(j+1)+')'});
    });
    let last=0;
    for(const [day,nights,price,fee] of rows) {
      if(![day,nights,price,fee].every(Number.isFinite) || !Number.isInteger(day) ||
         !Number.isInteger(nights) || day<1 || day>days(i) || nights<1 || nights>31 ||
         price<0 || fee<0) return 'Проверьте даты, ночи и суммы в таблице.';
      if(day<last) return 'Расположите строки по возрастанию дат выезда.';
      last=day;
    }
    add(rows,i);
    months.forEach((m,index)=>{
      if(index!==i && m.bookings) add(m.bookings,index);
    });
    intervals.sort((a,b)=>a.start-b.start);
    for(let j=1;j<intervals.length;j++) {
      const a=intervals[j-1],b=intervals[j];
      if(b.start>=a.end) continue;
      const end=Math.min(a.end,b.end)-1;
      const dates=date(b.start)+(end===b.start?'':' – '+date(end));
      return 'Дважды указаны ночи '+dates+'. Проверьте обе брони — '+a.label+' и '+b.label+'.';
    }
    return '';
  }
  function applyHistory(state,profile) {
    state.months.forEach((m,i)=>{
      if(profile) m.history=profile[i];
      else delete m.history;
    });
  }
  // Выезды = ночи / средний срок. Половину округляем вверх до деления,
  // чтобы при сроке 1,12 двоичное представление не заменило 12,5 на 12,499…
  function forecastCount(nights,stay,history) {
    if(!nights)return 0;
    const numerator=nights*(history?history.bookings:100);
    const denominator=history?history.nights:Math.round(stay*100);
    return Math.max(1,Math.floor((2*numerator+denominator)/(2*denominator)));
  }
  function demand(month,stay,fee) {
    if(month.bookings) {
      const nights=month.bookings.reduce((n,row)=>n+row[1],0);
      const revenue=month.bookings.reduce((sum,row)=>sum+row[1]*cents(row[2]),0);
      const fees=month.bookings.reduce((sum,row)=>sum+cents(row[3]),0);
      return {nights,revenue,fees,count:month.bookings.length};
    }
    const count=forecastCount(month.nights,stay,month.history);
    return {nights:month.nights,revenue:month.nights*cents(month.price),fees:count*cents(fee),count};
  }
  function payout(d,op) {
    const platform=fraction(d.revenue,op.platform);
    const cleaning=d.count*cents(op.clean);
    const fixed=cents(op.fixed), other=cents(op.other);
    let base=d.revenue;
    if(op.mode==='net') base-=platform;
    if(op.mode==='costs') base=Math.max(0,base-platform-cleaning);
    if(op.mode==='fixed') base=0;
    const commission=fraction(base,op.rate);
    const management=commission+fixed;
    const total=d.revenue+d.fees;
    const deductions=platform+cleaning+management+other;
    return {...d,total,platform,cleaning,base,commission,fixed,other,management,deductions,net:total-deductions};
  }
  function calculate(state,month) {
    const d=demand(month,state.stay,state.fee);
    const self={mode:'fixed',rate:0,platform:state.ownPlatform,clean:state.ownClean,fixed:0,other:state.ownCost};
    return {a:payout(d,state.a),b:payout(d,state.b),self:payout(d,self),
      long:cents(state.rent)*(12-state.vacancy)/12-cents(state.longCost)};
  }
  function annual(results) {
    const year={long:Math.round(results.reduce((sum,m)=>sum+m.long,0))};
    for(const key of ['a','b','self']) {
      year[key]={};
      for(const field of Object.keys(results[0][key]))
        year[key][field]=results.reduce((sum,m)=>sum+m[key][field],0);
    }
    return year;
  }
  // Дискретная проверка учитывает скачки числа уборок и округление комиссий.
  function thresholds(state,index,price) {
    const points=[];
    for(let n=0;n<=days(index);n++) {
      const res=calculate(state,{price,nights:n,history:state.months[index].history});
      points.push({n,diff:res.b.net-res.a.net,vsRent:Math.max(res.a.net,res.b.net)-res.long});
    }
    return points;
  }
  function intervals(points,condition) {
    const ranges=[];
    for(const item of points.filter(condition)) {
      const last=ranges.at(-1);
      if(last && item.n===last[1]+1) last[1]=item.n;
      else ranges.push([item.n,item.n]);
    }
    return ranges.map(([a,b])=>a===b?String(a):a+'–'+b).join(', ') || '—';
  }
  return {example,applyHistory,days,bookingsError,forecastCount,demand,payout,calculate,annual,thresholds,intervals};
})();
if(typeof module!=='undefined') module.exports=Rental;
