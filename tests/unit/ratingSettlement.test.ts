// @vitest-environment node
import { describe,it,expect } from 'vitest';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { readdirSync,readFileSync } from 'node:fs';
import { settleRating } from '../../functions/_lib/ratings';
import { subjectHash, type D1Like } from '../../functions/_lib/auth';

function database() {
  const sqlite=new DatabaseSync(':memory:');
  for(const file of readdirSync('migrations').sort())sqlite.exec(readFileSync('migrations/'+file,'utf8'));
  for(const sub of ['a','b','c'])sqlite.prepare('INSERT INTO players(sub,username,created_at,updated_at) VALUES(?,?,0,0)').run(sub,sub);
  const db:D1Like={prepare:sql=>({bind:(...args:unknown[])=>{
    const st=sqlite.prepare(sql), values=args as SQLInputValue[];
    // SQLite's JS binding treats ?NNN as a named parameter, whereas D1's bind accepts the positional list.
    const numbered= /\?\d+/.test(sql);
    const params=numbered ? [Object.fromEntries(values.map((v,i)=>[String(i+1),v]))] : values;
    return {first:async<T,>()=>(st.get(...params as SQLInputValue[])??null) as T|null,all:async<T,>()=>({results:st.all(...params as SQLInputValue[]) as T[]}),run:async()=>st.run(...params as SQLInputValue[])};
  }})};
  return {sqlite,db};
}
describe('atomic rating settlement',()=>{
 it('updates both accounts exactly once even if settlement is retried concurrently',async()=>{
  const {sqlite,db}=database();
  try{
   const a=await Promise.all([settleRating(db,'one','a','b','rapid','1-0',10),settleRating(db,'one','a','b','rapid','1-0',10)]);
   expect(a[0]).toEqual(a[1]);
   expect(sqlite.prepare('SELECT games FROM ratings ORDER BY sub').all().map(r=>r.games)).toEqual([1,1]);
   await settleRating(db,'two','a','c','rapid','0-1',20);
   expect(sqlite.prepare('SELECT games FROM ratings ORDER BY sub').all().map(r=>r.games)).toEqual([2,1,1]);
   sqlite.prepare('INSERT INTO account_revocations VALUES(?,20,1)').run(await subjectHash('a'));
   expect(await settleRating(db,'three','a','b','rapid','1-0',30,10)).toBeNull();
   sqlite.prepare("DELETE FROM players WHERE sub='a'").run();
   expect(sqlite.prepare("SELECT COUNT(*) AS n FROM ratings WHERE sub='a'").get()?.n).toBe(0);
  }finally{sqlite.close();}
 });
});
