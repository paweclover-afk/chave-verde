const {test}=require('node:test'),assert=require('node:assert/strict');
test('aba da conta anterior não pode gravar na sessão de outra conta',async()=>{
 const {createHandler}=require('../lib/ritmo.cjs');
 const prior={url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SERVICE_ROLE_KEY};
 process.env.SUPABASE_URL='https://test.invalid';process.env.SUPABASE_SERVICE_ROLE_KEY='test';
 let queries=0;
 const db={auth:{getUser:async()=>({data:{user:{id:'new-account',email_confirmed_at:'2026-01-01'}}})},from(){queries++;throw Error('Não deve consultar nem alterar dados');}};
 const res={setHeader(){},status(n){this.code=n;return this;},json(body){this.body=body;return this;}};
 try{await createHandler(()=>db)({method:'POST',headers:{host:'chaveverde.com',origin:'https://chaveverde.com',cookie:'__Secure-ritmo-a=test','x-ritmo-user':'old-account'},query:{action:'save'},body:{}},res);assert.equal(res.code,409);assert.match(res.body.error,/conta mudou/);assert.equal(queries,0);}
 finally{if(prior.url===undefined)delete process.env.SUPABASE_URL;else process.env.SUPABASE_URL=prior.url;if(prior.key===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;else process.env.SUPABASE_SERVICE_ROLE_KEY=prior.key;}
});
