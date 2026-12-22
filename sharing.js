'use strict';
// В ссылках только заранее определённые примеры. Состояние формы сюда не передаётся.
const Sharing=(()=>{
  const ids=['six','studio','flat','eight','nine','bnovo'];
  function host(href){
    const u=new URL(href);
    if(u.protocol!=='https:' || u.username || u.password ||
       !u.hostname.includes('.') || /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname) ||
       /\.(localhost|local|internal|test)$/.test(u.hostname)) return '';
    return u.origin+u.pathname;
  }
  function link(href,id,source,view){
    const base=host(href);
    if(!base || ![...ids,'offer'].includes(id))return '';
    const via=['pdf','card','share','request'].includes(source)?'?via='+source:'';
    const period=view&&Number.isInteger(view.month)&&view.month>=0&&view.month<12
      ?(via?'&':'?')+'month='+(view.month+1)+(view.year?'&scope=year':''):'';
    return base+via+period+'#'+id;
  }
  function request(url,totals){
    const rub=n=>(n/100).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
    const data=totals?'Один месяц. Ночей — '+totals.nights+', выездов — '+totals.count+
      '. Проживание — '+rub(totals.revenue)+'. Сборы гостей за уборку за весь месяц в пользу собственника — '+rub(totals.fees)+
      '. В форме выберите «Данные из запроса» и внесите эти четыре итога.':'';

    return [
      'Здравствуйте! Сравниваю условия посуточного управления квартирой. Рассчитайте, пожалуйста, выплату собственнику до налогов за один месяц.',
      data||'Учебный пример — 20 занятых ночей, 99 000 ₽ за проживание. Прошу сравнить 8 и 9 выездов. Сбор гостя за уборку — 1 000 ₽ за выезд сверх проживания, поступает собственнику.',
      'Укажите ставку и базу комиссии, удержания площадки, стоимость уборки, фиксированные платежи и прочие расходы. Если ваши правила отличаются, поясните, что изменится.',
      url?'Форма ответа и расчёт Elizarenko Group — '+url:'Можно ответить текстом или заполнить форму Elizarenko Group, если она приложена к сообщению.'
    ].join('\n\n');
  }
  function offer(rental,op){
    return [8,9].map(count=>rental.payout({revenue:9900000,nights:20,fees:100000*count,count},op));
  }
  return {ids,host,link,request,offer};
})();
if(typeof module!=='undefined')module.exports=Sharing;
