(function(root){
 'use strict';
 function workoutForDate(plan,date){
  const day=new Date(date+'T12:00:00Z').getUTCDay();
  const weeks=plan.profile?.rotationStart?Math.floor((Date.parse(date+'T12:00:00Z')-Date.parse(plan.profile.rotationStart+'T12:00:00Z'))/604800000):0;
  const rotation=((weeks%2)+2)%2+1;
  return plan.workouts.find(w=>!w.archived&&w.day===day&&(!w.rotation||w.rotation===rotation));
 }
 function routineForDate(plan,date){
  if(!plan.personalDiet)return [];
  const items=plan.personalDiet.meals.filter(m=>/^\d{2}:\d{2}$/.test(m.time)).map((m,i)=>({id:'personal-meal-'+i,name:m.title,time:m.time,details:'Confira as porções e alternativas na aba Alimentação.',category:'health',done:false}));
  const workout=workoutForDate(plan,date);
  if(workout)items.push({id:'personal-training',name:workout.title,time:'07:00',details:'Registre as séries e cargas na aba Treino. '+workout.notes,category:'health',done:false});
  return items.sort((a,b)=>a.time.localeCompare(b.time));
 }
 const api={workoutForDate,routineForDate};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.RitmoPersonalPlan=api;
})(typeof window==='object'?window:globalThis);
