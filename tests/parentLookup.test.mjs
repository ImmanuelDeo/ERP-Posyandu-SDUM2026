import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lookupParentChild, parentIdentification, PARENT_LOOKUP_ERROR } from '../src/services/parentLookup.js';
const identity = { motherName: 'tes ibu 1', childName: 'tes data anak 1', birthDate: '2024-01-01' };
test('parent input rejects missing/invalid/overlong names and impossible DOB', () => {
 for(const value of [{motherName:''},{childName:null},{motherName:'a'.repeat(121)},{birthDate:'2024-02-30'},{birthDate:'2024-1-01'},{birthDate:'2999-01-01'},{birthDate:'1999-01-01'}]) assert.throws(()=>parentIdentification({...identity,...value}));
});
test('only lookup RPC; repeated calls refetch; minimize output', async () => {
 const calls=[];
 const client={async rpc(name,args){calls.push([name,args]);return {data:{id:'child-one',nama:identity.childName,namaOrtu:identity.motherName,tglLahir:identity.birthDate,gender:'L',nik:'private',telp:'private',alamat:'private',history:[{tgl:'2024-03-01',usia:2,bb:5,tb:55,lk:37,lila:12}]}};}};
 for(let i=0;i<2;i++) {
 const child=await lookupParentChild(client,identity);
 assert.equal(child.history.length,1); assert.equal(child.bb,5);
 for(const key of ['nik','telp','alamat']) assert.ok(!(key in child));
 }
 assert.equal(calls.length,2);
 assert.deepEqual(calls[0],['lookup_parent_child',{mother_name:identity.motherName,child_name:identity.childName,birth_date:identity.birthDate}]);
});
test('errors reveal no existing identities or internal errors', async () => {
 for(const client of [{async rpc(){return {error:{message:'private database error'}};}},{async rpc(){return {data:[]};}},{async rpc(){throw new Error('network detail');}}]) await assert.rejects(lookupParentChild(client,identity),{message:PARENT_LOOKUP_ERROR});
});
test('context isolates parent identity in memory; parent writes remain admin-gated', async () => {
 const context=await readFile(new URL('../src/context/CloudContext.jsx',import.meta.url),'utf8');
 assert.ok(context.includes("if (account?.role !== 'admin') throw"));
 assert.ok(context.includes('lookupParentChild(parentLookupClient, parentIdentity.current)'));
 assert.ok(context.includes('children: [child]'));
 assert.ok(context.includes('parentIdentity.current = null'));
 assert.ok(!context.includes('localStorage'));
 const ui=await readFile(new URL('../src/components/CloudLogin.jsx',import.meta.url),'utf8');
 const parent=ui.split("{role === 'parent' ? <>")[1].split('</> : <>')[0];
 for(const name of ['motherName','childName','birthDate']) assert.ok(parent.includes('name="'+name+'"'));
 assert.ok(!parent.includes('type="password"')); assert.ok(!parent.includes('name="username"'));
});
