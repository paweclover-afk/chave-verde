const {test}=require('node:test'),assert=require('node:assert/strict');
const {workoutForDate,routineForDate}=require('../ritmo/personal-plan.js');
test('rotações alternam por semana sem alterar o plano de outra conta',()=>{
 const plan={profile:{rotationStart:'2026-11-30'},workouts:[{id:'a',day:1,rotation:1},{id:'b',day:1,rotation:2}]};
 assert.equal(workoutForDate(plan,'2026-11-30').id,'a');
 assert.equal(workoutForDate(plan,'2026-12-07').id,'b');
 assert.equal(workoutForDate(plan,'2026-12-14').id,'a');
 assert.equal(workoutForDate(plan,'2026-12-03'),undefined);
 assert.equal(workoutForDate({workouts:[{id:'original',day:1}]},'2026-12-07').id,'original');
});
test('cinco refeições entram uma vez na rotina e treino somente no dia programado',()=>{
 const plan={personalDiet:{meals:['07:00','12:00','10:30','17:00','21:00'].map((time,i)=>({time,title:'Refeição '+i}))},workouts:[{id:'a',day:3,title:'Pernas',notes:''}]};
 const items=routineForDate(plan,'2026-12-02');
 assert.equal(items.length,6);assert.equal(items.filter(x=>x.time==='10:30').length,1);
 assert.equal(items.find(x=>x.id==='personal-training').time,'07:00');
 assert.equal(routineForDate(plan,'2026-12-03').length,5);
 assert.ok(items.every(x=>x.done===false));assert.equal(new Set(items.map(x=>x.id)).size,6);
});
