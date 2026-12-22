import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detector} from './gesture.mjs';
import {decodeMetrics, MetricType} from '@smartspectra/node-sdk';
const M=decodeMetrics(Buffer.alloc(0)).constructor;
function feed(events,ms){
  const f=detector(ms);
  const bytes=M.encode({face:{blinking:events.map(([t,d=true,s=true])=>({timestamp:t*1000,detected:d,stable:s}))}}).finish();
  return decodeMetrics(bytes).face.blinking.map(f).filter(Boolean);
}
const pair=[[100],[170,false],[500]];
test('installed SDK decodes blink protobuf',()=>{assert.equal(MetricType.BLINKING,12);assert.deepEqual(feed(pair),['blink','turn'])});
test('no repeated turn on held signal',()=>assert.deepEqual(feed([[1],[300],[700]]),['blink']));
test('single blink times out',()=>assert.deepEqual(feed([[1],[2,false],[1100]]),['blink','blink']));
test('extended interval',()=>assert.deepEqual(feed([[1],[2,false],[1100]],1350),['blink','turn']));
test('duplicate timestamps and stale frames ignored',()=>assert.deepEqual(feed([...pair,...pair]),['blink','turn']));
test('cooldown after a pair',()=>assert.deepEqual(feed([...pair,[555,false],[777],[888,false],[999]]),['blink','turn']));
test('unreliable reading cancels pair',()=>assert.deepEqual(feed([[1],[2,false],[100,true,false],[130,false],[440]]),['blink','blink']));
test('noise below threshold',()=>assert.deepEqual(feed([[1],[2,false],[65]]),['blink']));
test('resume after cooldown',()=>assert.deepEqual(feed([...pair,[600,false],[2500],[2600,false],[3000]]),['blink','turn','blink','turn']));
