'use strict';
const $=selector=>document.querySelector(selector);
const fullModes={gross:'От всей суммы проживания',net:'После комиссии площадки',costs:'После площадки и уборок',fixed:'Только фиксированная плата'};
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2});
const money=n=>fmt(n/100)+' ₽';
const opt=(values,selected)=>Object.entries(values).map(([v,name])=>`<option value="${v}" ${v===selected?'selected':''}>${name}</option>`).join('');
function number(key,value,unit,title,max=10000000,min=0,step=.01){
  return `<div class="control"><input required type="number" step="${step}" min="${min}" max="${max}" data-key="${key}" aria-label="${title}" value="${value}">${unit}</div>`;
}
function field(key,value,unit,title,...args){
  return `<label class="field">${title}${number(key,value,unit,title,...args)}</label>`;
}
async function copyField(field,status){
  try{
    await navigator.clipboard.writeText(field.value);
    status.textContent='Скопировано';
  }catch{
    field.focus();
    field.select();
    status.textContent='Текст выделен. Выберите «Копировать» или нажмите ⌘C / Ctrl+C.';
  }
}
function copyBox(value,caption,button,editable=false){
  const label=document.createElement('label');
  label.className='copyLabel';
  label.textContent=caption;
  const field=document.createElement('textarea');
  field.value=value;
  field.rows=editable?10:value.length>115?4:2;
  field.readOnly=!editable;
  field.spellcheck=false;
  label.append(field);
  const copy=document.createElement('button');
  copy.className='primary';
  copy.textContent=button;
  const status=document.createElement('span');
  status.setAttribute('role','status');
  copy.onclick=()=>copyField(field,status);
  const actions=document.createElement('div');
  actions.className='copyActions';
  actions.append(copy,status);
  return [label,actions];
}
function operatorPanel(initial=null){
  const op={mode:'gross',rate:20,platform:10,clean:1500,fixed:1000,other:300};
  const d=initial||{nights:'',count:'',revenue:0,fees:0};
  openPanel('Ответ управляющей компании',
    '<p>Сверьте исходные данные с запросом собственника. Введите свои условия вместо учебных. Сборы гостей полностью получает собственник. Комиссия площадки считается от проживания.</p>'+
    '<form id="offerForm"><label class="copyLabel">Исходные данные<select id="offerKind"><option value="demo">Учебные 8 и 9 выездов</option><option value="own">Данные из запроса</option></select></label>'+
    '<div id="offerInputs"><div class="pair">'+field('nights',d.nights,'','Ночей по выездам',61,0,1)+field('count',d.count,'','Выездов',31,0,1)+
    field('revenue',initial?d.revenue/100:'','₽','Проживание',610000000)+field('fees',initial?d.fees/100:'','₽','Сборы за весь месяц',310000000)+'</div></div>'+
    '<p id="demoBasis">20 ночей за 99 000 ₽. Сбор с гостя 1 000 ₽ за выезд.</p>'+
    '<h3>Условия оператора</h3><label class="copyLabel">База комиссии<select data-key="mode">'+opt(fullModes,'gross')+'</select></label>'+
    '<div class="pair">'+field('rate',op.rate,'%','Ставка УК',100)+field('platform',op.platform,'%','Площадка',100)+
    field('clean',op.clean,'₽','Уборка за выезд')+field('fixed',op.fixed,'₽','Фиксированная плата')+field('other',op.other,'₽','Прочие в месяц')+'</div></form>'+
    '<div id="answer"></div><label class="confirmBox"><input id="checkedTerms" type="checkbox">Я сверил исходные данные с запросом и подтверждаю условия своей компании</label><p>Если условия отличаются от модели, поясните это собственнику в сообщении.</p>');
  const form=$('#offerForm'), kind=$('#offerKind'),check=$('#checkedTerms');
  kind.value=initial?'own':'demo';
  form.onsubmit=e=>e.preventDefault();
  function update(){
    const area=$('#answer'),own=kind.value==='own',data={};
    check.checked=false;
    $('#offerInputs').hidden=!own;
    $('#demoBasis').hidden=own;
    form.querySelectorAll('#offerInputs input').forEach(el=>{el.disabled=!own;data[el.dataset.key]=el.valueAsNumber});
    form.querySelector('[data-key="rate"]').disabled=form.querySelector('select[data-key=mode]').value==='fixed';
    if(!form.checkValidity()){
      area.textContent='Заполните все поля и проверьте суммы и проценты. Ставки от 0 до 100%.';
      return;
    }
    for(const input of form.elements)if(Object.hasOwn(op,input.dataset.key))op[input.dataset.key]=input.disabled?0:input.tagName==='SELECT'?input.value:input.valueAsNumber;
    let msg;
    if(own){
      if(data.count>data.nights||(!data.count&&(data.nights||data.revenue||data.fees))||data.nights>31*data.count){
        area.textContent='Проверьте ночи, количество выездов и суммы за месяц.';return;
      }
      data.revenue=Math.round(data.revenue*100);data.fees=Math.round(data.fees*100);
      msg='По запросу за один месяц. Ночей — '+data.nights+', выездов — '+data.count+'. Проживание — '+money(data.revenue)+'. Сборы гостей за месяц — '+money(data.fees)+'.\nВыплата до налогов — '+money(Rental.payout(data,op).net)+'.\n';
    }else{
      const [eight,nine]=Sharing.offer(Rental,op);
      msg='Учебный пример. Выплата до налогов при 20 ночах и 99 000 ₽ за проживание.\n8 выездов — '+money(eight.net)+
       '. 9 выездов — '+money(nine.net)+'.\nСбор гостя — 1 000 ₽ за выезд в пользу собственника.\n';
    }
    msg+='Управление — '+fmt(op.rate)+'%. '+fullModes[op.mode]+'. Фиксированная плата — '+fmt(op.fixed)+
      ' ₽ в месяц. Площадка — '+fmt(op.platform)+'% от проживания. Уборка — '+fmt(op.clean)+' ₽ за выезд. Прочие — '+fmt(op.other)+' ₽ в месяц.';
    area.replaceChildren(...copyBox(msg,'Предпросмотр ответа','Копировать ответ'));
    area.querySelector('textarea').rows=6;
    const copy=area.querySelector('button');
    copy.disabled=true;
    check.onchange=()=>{copy.disabled=!check.checked};
  }
  form.oninput=update;
  update();
}
