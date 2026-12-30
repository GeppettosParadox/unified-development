// Explicit opt-in, same-host paired experiment. Not a production benchmark;
// no warm-up discarded, alternating order, only fresh disposable fixtures.
import assert from 'node:assert/strict';
import {runNativeWorkload} from './windows-preflight-workload.mjs';
if(process.platform!=='win32')throw Error('Native Windows required.');
const samples=[];
for(let pair=1;pair<=4;pair++){
 const order=pair%2===1?['serial','batched']:['batched','serial'];
 const rows=order.map(runNativeWorkload);
 assert.equal(rows[0].fingerprint,rows[1].fingerprint);
 const serial=rows.find(r=>r.mode==='serial'),batched=rows.find(r=>r.mode==='batched');
 assert.ok(batched.checks<serial.checks);
 // Timings, counts and generated-content equality only; no path or file IDs.
 const publicMetrics=({fingerprint,...r})=>r;
 const record={pair,order,serial:publicMetrics(serial),batched:publicMetrics(batched)};
 samples.push(record);console.log('PAIR '+JSON.stringify(record));
}
const median=xs=>{const s=[...xs].sort((a,b)=>a-b);return (s[1]+s[2])/2;};
const summary={
 pairs:samples.length,serialCalls:samples[0].serial.calls,batchedCalls:samples[0].batched.calls,
 serialNativeMedianMs:median(samples.map(x=>x.serial.nativeMs)),batchedNativeMedianMs:median(samples.map(x=>x.batched.nativeMs)),
 serialWallMedianMs:median(samples.map(x=>x.serial.wallMs)),batchedWallMedianMs:median(samples.map(x=>x.batched.wallMs)),
 pairedNativeSavingsMedianMs:median(samples.map(x=>x.serial.nativeMs-x.batched.nativeMs)),
 pairedWallSavingsMedianMs:median(samples.map(x=>x.serial.wallMs-x.batched.wallMs))
};
console.log('SUMMARY '+JSON.stringify(summary));
