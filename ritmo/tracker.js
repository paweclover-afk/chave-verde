(function(root){
  'use strict';
  const Spanish=typeof module==='object'&&module.exports?require('./spanish-course.js'):root.RitmoSpanishCourse;
  const Development=typeof module==='object'&&module.exports?require('./development-core.js'):root.RitmoDevelopmentCore;
  const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  function number(value,max,integer=false){
    if(value===''||value===null||value===undefined)return null;
    const n=Number(String(value).replace(',','.'));
    if(!Number.isFinite(n)||n<0||n>max||(integer&&!Number.isInteger(n)))throw Error('Confira os valores: use números positivos dentro do limite do campo.');
    return n;
  }
  function normalize(rows,timed=false){
    let any=false;
    const result=rows.map(row=>{
      const kg=number(row.kg,2000),reps=number(row.reps,timed?7200:1000,!timed);
      if(kg!==null&&reps===null)throw Error(timed?'Informe os segundos da série com carga.':'Informe as repetições da série com carga.');
      if(reps!==null&&reps<=0)throw Error('Repetições ou segundos devem ser maiores que zero.');
      if(reps!==null){any=true;return {kg,reps};}
      return {kg:null,reps:null};
    });
    if(!any)throw Error('Preencha ao menos uma série com repetições ou segundos realizados.');
    return result;
  }
  function summary(session){
    const completed=session.rows.filter(r=>r.reps!==null);
    const loaded=completed.filter(r=>r.kg!==null);
    return {sets:completed.length,max:loaded.length?Math.max(...loaded.map(r=>r.kg)):null,reps:completed.reduce((a,r)=>a+r.reps,0),volume:loaded.reduce((a,r)=>a+r.kg*r.reps,0)};
  }
  const context=s=>`${s.variant}|||${s.basis}`;
  function previous(sessions,exercise,date,variant,basis){return sessions.filter(s=>s.exercise===exercise&&s.date<date&&s.variant===variant&&s.basis===basis).sort((a,b)=>b.date.localeCompare(a.date))[0]||null;}
  function validateBackup(data,plan){
    if(!data||data.app!=='ritmo-leonarda'||data.version!==2||!Array.isArray(data.sessions)||!data.state||typeof data.state!=='object'||Array.isArray(data.state)||!data.legacy||typeof data.legacy!=='object')throw Error('Este arquivo não é um backup válido do Ritmo.');
    const exercises=new Map(plan.workouts.flatMap(w=>w.exercises.map(e=>[e.id,e]))),seen=new Set();
    const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d+'T12:00:00'))&&dateKey(new Date(d+'T12:00:00'))===d;
    const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
    const text=(v,n)=>typeof v==='string'&&v.length<=n;
    if(data.sessions.length>50000)throw Error('Backup muito grande.');
    for(const s of data.sessions){
      const e=exercises.get(s.exercise),id=s.date+'|'+s.exercise;
      if(!e||!validDate(s.date)||seen.has(id)||!text(s.variant,80)||!text(s.basis,80)||!text(s.notes,500)||!Array.isArray(s.rows)||s.rows.length!==e.sets.length)throw Error('Histórico inválido no backup.');
      normalize(s.rows,e.timed);seen.add(id);
    }
    const st=data.state;
    if(st.development!==undefined){if(!object(st.development))throw Error('Histórico de desenvolvimento inválido.');for(const [d,v] of Object.entries(st.development)){if(!validDate(d))throw Error('Data de estudo inválida.');Development.validate(v,d);}}
    if(st.learning!==undefined){if(!object(st.learning))throw Error('Histórico de espanhol inválido.');for(const [d,v] of Object.entries(st.learning)){if(!validDate(d))throw Error('Data de estudo inválida.');Spanish.validate(v,d);}}
    if(st.finance!==undefined)validateFinance(st.finance);
    if(st.daybyday!==undefined){
      if(!object(st.daybyday))throw Error('Histórico DayByDay inválido.');
      for(const [d,v] of Object.entries(st.daybyday)){if(!validDate(d)||v?.monthly!==undefined&&!d.endsWith('-01'))throw Error('Data DayByDay inválida.');validateDaybyday(v);}
    }
    if(!object(st.agenda)||!object(st.mobility)||!object(st.mealchoices)||!object(st.water)||!object(st.selections)||!text(st.trainingTime,5)||!/^\d{2}:\d{2}$/.test(st.trainingTime))throw Error('Agenda inválida no backup.');
    for(const [d,events] of Object.entries(st.agenda)){
      if(!validDate(d)||!Array.isArray(events)||events.length>500)throw Error('Agenda inválida.');
      for(const ev of events)if(!object(ev)||!text(ev.id,100)||!text(ev.name,160)||!text(ev.details,500)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(ev.time)||!['meal','workout','habit'].includes(ev.type))throw Error('Atividade inválida no backup.');
    }
    for(const [d,v] of Object.entries(st.water))if(!validDate(d)||!Number.isInteger(v)||v<0||v>1000)throw Error('Água inválida no backup.');
    for(const [d,v] of Object.entries(st.mobility))if(!validDate(d)||!Array.isArray(v)||v.some(x=>typeof x!=='boolean'))throw Error('Mobilidade inválida.');
    for(const [d,v] of Object.entries(st.mealchoices))if(!validDate(d)||!Array.isArray(v)||v.some(x=>!Number.isInteger(x)||x<0||x>7))throw Error('Refeição inválida.');
    for(const [d,v] of Object.entries(st.selections))if(!validDate(d)||!['off',...plan.workouts.map(w=>w.id)].includes(v))throw Error('Treino inválido.');
    if(data.legacy.days!==undefined&&!object(data.legacy.days))throw Error('Registros anteriores inválidos.');
    return data;
  }
  function validateDaybyday(v){
    if(v?.order!==undefined&&(!Array.isArray(v.order)||v.order.length>100||new Set(v.order).size!==v.order.length||v.order.some(id=>typeof id!=='string'||!id||id.length>100)))throw Error('Ordem das atividades inválida.');
    if(v?.celebrated!==undefined&&typeof v.celebrated!=='boolean')throw Error('Registro de comemoração inválido.');
    if(v?.skippedRoutines!==undefined&&(!Array.isArray(v.skippedRoutines)||v.skippedRoutines.length>100||v.skippedRoutines.some(id=>typeof id!=='string'||id.length>100)))throw Error('Exceções de rotina inválidas.');
    if(v?.routines!==undefined){
      if(!Array.isArray(v.routines)||v.routines.length>50)throw Error('Limite de 50 rotinas atingido.');
      for(const routine of v.routines)if(!routine||typeof routine.from!=='string'||!/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(routine.from)||!(['daily','0','1','2','3','4','5','6'].includes(routine.repeat)||(Array.isArray(routine.repeat)&&routine.repeat.length>0&&routine.repeat.length<=7&&new Set(routine.repeat).size===routine.repeat.length&&routine.repeat.every(day=>['0','1','2','3','4','5','6'].includes(day)))))throw Error('Repetição de rotina inválida.');
      validateDaybyday({items:v.routines});
    }
    if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['items','monthly','routines','skippedRoutines','celebrated','order'].includes(k)))throw Error('DayByDay inválido.');
    if(v.items!==undefined){
      if(!Array.isArray(v.items)||v.items.length>100)throw Error('Lista DayByDay inválida.');
    const ids=new Set();
      for(const x of v.items){
        if(!x||typeof x!=='object'||typeof x.id!=='string'||!x.id||x.id.length>100||ids.has(x.id)||typeof x.name!=='string'||!x.name.trim()||x.name.length>160||typeof x.details!=='string'||x.details.length>500||!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)||typeof x.done!=='boolean'||!['rest','health','study','work','self','english','pt','cook'].includes(x.category))throw Error('Atividade DayByDay inválida.');
        ids.add(x.id);
      }
    }
    if(v.monthly!==undefined&&(!Array.isArray(v.monthly)||v.monthly.length!==12||v.monthly.some(x=>typeof x!=='boolean')))throw Error('Checklist mensal inválido.');
    return v;
  }
  const financeDay='2000-01-01';
  const expenseCategories=['Supermercado','Lazer','Suplementos','Transporte','Moradia','Outros'];
  const financeCurrencies=['BRL','EUR','GBP'];
  const validFinanceDate=date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&dateKey(new Date(date+'T12:00:00'))===date;
  const validAmount=n=>Number.isSafeInteger(n)&&n>0&&n<=99999999999;
  const paidAmount=debt=>debt.payments.reduce((sum,p)=>sum+p.amount,0);
  function fridayOnOrAfter(day){
    const date=new Date(day+'T12:00:00');
    date.setDate(date.getDate()+(5-date.getDay()+7)%7);
    return dateKey(date);
  }
  function debtDue(debt, projectedPayment=0){
    const paid=paidAmount(debt)+projectedPayment,balance=debt.amount-paid;
    const schedulePaid=Math.max(0,paid-(debt.scheduleBase||0));
    if(balance<=0)return null;
    const completed=debt.frequency==='once'?0:Math.floor(schedulePaid/debt.installment);
    const date=new Date(debt.firstDue+'T12:00:00');
    if(debt.frequency==='week')date.setDate(date.getDate()+7*debt.interval*completed);
    if(debt.frequency==='month'){
      const originalDay=date.getDate();
      date.setDate(1);date.setMonth(date.getMonth()+debt.interval*completed);
      const lastDay=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
      date.setDate(Math.min(originalDay,lastDay));
    }
    const nominalDay=dateKey(date);
    return {day:fridayOnOrAfter(nominalDay),nominalDay,balance,due:debt.frequency==='once'?balance:Math.min(balance,debt.installment-schedulePaid%debt.installment)};
  }
  function cashSummary(ledger,from,to,currency){
    const rates=(ledger.income||[]).filter(entry=>entry.currency===currency).sort((a,b)=>b.from.localeCompare(a.from));
    const dates=[];
    const friday=new Date(fridayOnOrAfter(from)+'T12:00:00');
    let income=0;
    while(dateKey(friday)<=to){
      const day=dateKey(friday);
      const rate=rates.find(entry=>entry.from<=day);
      if(rate?.amount){income+=rate.amount;dates.push(day);}
      friday.setDate(friday.getDate()+7);
    }
    const within=date=>date>=from&&date<=to;
    const expenses=ledger.expenses.filter(entry=>entry.currency===currency&&within(entry.date)).reduce((sum,entry)=>sum+entry.amount,0);
    const payments=ledger.debts.filter(debt=>debt.currency===currency).flatMap(debt=>debt.payments).filter(payment=>within(payment.date)).reduce((sum,payment)=>sum+payment.amount,0);
    return {income,expenses,payments,balance:income-expenses-payments,dates};
  }
  function monthlyForecast(ledger,from,to,currency){
    const totals=cashSummary(ledger,from,to,currency);
    const fixed=(ledger.fixedBills||[]).filter(bill=>bill.currency===currency&&bill.from<=to&&(!bill.to||bill.to>=from)).reduce((sum,bill)=>sum+bill.amount,0);
    let outstanding=0;
    for(const debt of ledger.debts.filter(debt=>debt.currency===currency)){
      let projected=0,due=debtDue(debt);
      while(due&&due.day<=to){
        outstanding+=due.due;
        projected+=due.due;
        due=debtDue(debt,projected);
      }
    }
    return {...totals,fixed,outstanding,remaining:totals.balance-fixed-outstanding};
  }
  function validateFinance(ledger){
    if(ledger.dashboardCurrency!==undefined&&!['BRL','EUR'].includes(ledger.dashboardCurrency))throw Error('Moeda inválida.');
    if(ledger.dashboards!==undefined){
      if(!ledger.dashboards||typeof ledger.dashboards!=='object'||Array.isArray(ledger.dashboards)||Object.keys(ledger.dashboards).some(c=>!['BRL','EUR'].includes(c)))throw Error('Dashboard inválido.');
      const engine=typeof module==='object'&&module.exports?require('./personal-finance.js'):window.PersonalFinance;
      for(const model of Object.values(ledger.dashboards))engine.validate(model);
    }
    if(ledger.personal!==undefined){const personal=typeof module==='object'&&module.exports?require('./personal-finance.js'):window.PersonalFinance;personal.validate(ledger.personal);}
    const plan=typeof module==='object'&&module.exports?require('./finance-plan.js'):window.FinancePlan;
    plan.validate(ledger);
    const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
    const text=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max;
    if(!object(ledger)||!Array.isArray(ledger.debts)||!Array.isArray(ledger.expenses)||ledger.debts.length>100||ledger.expenses.length>800)throw Error('Registros financeiros inválidos ou acima do limite.');
    if(ledger.income!==undefined){
      if(!Array.isArray(ledger.income)||ledger.income.length>100)throw Error('Histórico de recebimentos inválido.');
      const rates=new Set();
      for(const entry of ledger.income){
        if(!object(entry)||!financeCurrencies.includes(entry.currency)||!validFinanceDate(entry.from)||fridayOnOrAfter(entry.from)!==entry.from||!(entry.amount===0||validAmount(entry.amount)))throw Error('Recebimento semanal inválido.');
        const key=entry.currency+'|'+entry.from;
        if(rates.has(key))throw Error('Recebimento semanal duplicado.');
        rates.add(key);
      }
    }
      if(ledger.fixedBills!==undefined){
      if(!Array.isArray(ledger.fixedBills)||ledger.fixedBills.length>100)throw Error('Limite de contas fixas excedido.');
      const billIds=new Set();
      for(const bill of ledger.fixedBills){
        if(!object(bill)||!text(bill.id,100)||billIds.has(bill.id)||!text(bill.name,160)||!financeCurrencies.includes(bill.currency)||!validAmount(bill.amount)||!validFinanceDate(bill.from)||bill.to!==undefined&&(!validFinanceDate(bill.to)||bill.to<bill.from))throw Error('Conta fixa inválida.');
        billIds.add(bill.id);
      }
    }
    const ids=new Set();
    function unique(v){if(!object(v)||!text(v.id,100)||ids.has(v.id))return false;ids.add(v.id);return true;}
    for(const d of ledger.debts){
      if(!unique(d)||!text(d.name,100)||!financeCurrencies.includes(d.currency)||!['debt','consortium'].includes(d.kind)||!validAmount(d.amount)||!validFinanceDate(d.firstDue)||!['once','week','month'].includes(d.frequency)||!Number.isInteger(d.interval)||d.interval<1||d.interval>52||!validAmount(d.installment)||d.installment>d.amount||!Array.isArray(d.payments)||d.payments.length>500)throw Error('Dívida ou consórcio inválido.');
      for(const p of d.payments)if(!unique(p)||!validAmount(p.amount)||!validFinanceDate(p.date))throw Error('Pagamento inválido.');
      if(d.scheduleBase!==undefined&&(!Number.isSafeInteger(d.scheduleBase)||d.scheduleBase<0||d.scheduleBase>paidAmount(d)))throw Error('Histórico do acordo inválido.');
      if(paidAmount(d)>d.amount)throw Error('Os pagamentos ultrapassam o saldo da dívida.');
    }
    for(const x of ledger.expenses)if(!unique(x)||!text(x.name,160)||!financeCurrencies.includes(x.currency)||!expenseCategories.includes(x.category)||!validAmount(x.amount)||!validFinanceDate(x.date))throw Error('Despesa inválida.');
    return ledger;
  }
  const api={dateKey,number,normalize,summary,context,previous,validateBackup,validateDaybyday,financeDay,expenseCategories,financeCurrencies,validateFinance,paidAmount,debtDue,fridayOnOrAfter,cashSummary,monthlyForecast};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Tracker=api;
})(typeof window!=='undefined'?window:globalThis);
