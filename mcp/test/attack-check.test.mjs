import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compare } from '../../examples/attack-check/compare.mjs';

// Runs the example on the host. The integration test runs the same files in the sandbox.
function attack(change) {
  const root=mkdtempSync(join(tmpdir(),'podori-attack-check-'));
  try {
    cpSync('../examples/attack-check',root,{recursive:true});
    change?.(root);
    const result=spawnSync(process.execPath,['check.mjs'],{cwd:root,encoding:'utf8',timeout:30000});
    const run={state:'exited',exitCode:result.status,outputTail:result.stdout+result.stderr};
    return {run,...JSON.parse(result.stdout)};
  } finally {rmSync(root,{recursive:true,force:true});}
}
const app=source=>root=>writeFileSync(join(root,'app.mjs'),source);
const rules=source=>root=>writeFileSync(join(root,'rules.mjs'),source);
const fix=root=>cpSync(join(root,'rules.fixed.mjs'),join(root,'rules.mjs'));
const outcomes=({results})=>Object.values(results).map(item=>item.reason ?? item.result);

test('AC01: both attacks work before the fix, fail after it, and normal requests work in both runs', () => {
  const before=attack(), after=attack(fix);
  assert.deepEqual([before.run.exitCode,outcomes(before)],[10,['reproduced','reproduced']]);
  assert.deepEqual([after.run.exitCode,outcomes(after)],[0,['not-reproduced','not-reproduced']]);
  const statuses=(report,id)=>report.results[id].requests.map(request=>request.status);
  assert.deepEqual(statuses(before,'authorization'),[200,200,200,200,200]);
  assert.deepEqual(statuses(after,'authorization'),[200,200,403,200,200]);
  assert.deepEqual(statuses(before,'input-validation'),[200,200,200,200,200,200]);
  assert.deepEqual(statuses(after,'input-validation'),[200,200,400,200,200,200]);
  assert.deepEqual(compare(before.run,after.run),{fixed:true,items:{authorization:'fixed','input-validation':'fixed'}});
});

test('AC02: an app that does not start or stops early is unverified, not blocked', () => {
  const before=attack();
  const cases=[
    [app('throw new Error("no start");'),'app-not-started'],
    [app('setInterval(()=>{},1000);'),'app-not-started'],
    [app('import {createServer} from "node:http";let n=0;createServer((q,r)=>{if(n++)process.exit(0);r.end("{}");}).listen(process.env.PORT,"127.0.0.1");'),'request-failed'],
  ];
  for(const [change,reason] of cases) {
    const after=attack(change);
    assert.deepEqual([after.run.exitCode,outcomes(after)],[20,[reason,reason]]);
    assert.deepEqual(compare(before.run,after.run),{fixed:false,reason:'unverified-run'});
  }
});

test('AC03: a fix that refuses normal requests or fails with an error is unverified', () => {
  const denied=attack(rules('export const canRead=()=>false;export const validQuantity=()=>false;'));
  assert.deepEqual([denied.run.exitCode,outcomes(denied)],[20,['normal-request-failed','normal-request-failed']]);
  const failed=attack(rules('export const canRead=(note,user)=>{if(note.owner!==user)throw new Error();return true;};export const validQuantity=value=>{if(value<1)throw new Error();return true;};'));
  assert.deepEqual([failed.run.exitCode,outcomes(failed)],[20,['unexpected-response','unexpected-response']]);
});

test('AC04: the comparison confirms a fix only if the same attack worked before it', () => {
  const before=attack(), after=attack(fix);
  assert.deepEqual(compare(after.run,after.run).items,{authorization:'not-reproduced-before-fix','input-validation':'not-reproduced-before-fix'});
  assert.deepEqual(compare(before.run,before.run).items,{authorization:'still-reproduced','input-validation':'still-reproduced'});
  const half=attack(rules('export const canRead=(note,user)=>note.owner===user;export const validQuantity=()=>true;'));
  assert.deepEqual([half.run.exitCode,outcomes(half)],[10,['not-reproduced','reproduced']]);
  assert.deepEqual(compare(half.run,after.run),{fixed:false,items:{authorization:'not-reproduced-before-fix','input-validation':'fixed'}});
  const changed=attack(root=>{fix(root);appendFileSync(join(root,'check.mjs'),'\n// changed\n');});
  assert.equal(compare(before.run,changed.run).reason,'different-check');
  for(const run of [{...after.run,state:'timed_out'},{...after.run,exitCode:1},{...after.run,exitCode:10},{...after.run,outputTail:''}])
    assert.deepEqual(compare(before.run,run),{fixed:false,reason:'unverified-run'});
  for(const result of [compare(after.run,after.run),compare(before.run,before.run)])assert.equal(result.fixed,false);
});
