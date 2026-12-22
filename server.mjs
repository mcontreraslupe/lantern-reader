import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {SmartSpectraSDK,CameraSelection,MetricType,decodeMetrics} from '@smartspectra/node-sdk';
import {detector} from './gesture.mjs';

const host='127.0.0.1:4391', origin='http://'+host;
const nonce=randomBytes(24).toString('hex');
const page=readFileSync(new URL('./index.html',import.meta.url),'utf8').replaceAll('NONCE',nonce);
let session, key=process.env.SMARTSPECTRA_API_KEY || '';
async function end(s,reason='Stopped') {
  if (!s || session!==s || s.closing) return;
  s.closing=true;
  clearTimeout(s.deadline);
  try { await s.sdk?.stopAsync(); } catch {}
  try { await s.sdk?.destroy(); } catch {}
  session=null;
  if (!s.stream.destroyed) s.stream.end('data: '+JSON.stringify({status:reason,done:true})+'\n\n');
}
function begin(stream,slow) {
  const s=session={stream};
  const emit=data=>{ if(!s.closing) stream.write('data: '+JSON.stringify(data)+'\n\n'); };
  stream.writeHead(200,{'Content-Type':'text/event-stream'});
  stream.on('close',()=>end(s));
  s.deadline=setTimeout(()=>end(s,'Time limit'),45000);
  emit({status:'Starting camera'});
  try {
    const sdk=s.sdk=new SmartSpectraSDK({apiKey:key,requestedMetrics:[MetricType.BLINKING],
      enableTelemetry:false,enableAccumulatedOutput:false});
    let gesture=detector(slow?1350:900), valid=true, previous=-1;
    sdk.on('validationStatus',code=>{
      if(previous===code)return;
      previous=code;
      valid=code===0;
      if (!valid) gesture=detector(slow?1350:900);
      emit({status:valid?'Ready':code===2?'One reader only':code===5?'Add light':'Center your face',valid});
      if(code===2) void end(s,'Multiple faces. Stopped');
    });
    sdk.on('metrics',buf=>{
      if(!valid || s.closing)return;
      try {
        for (const sample of decodeMetrics(buf).face?.blinking ?? []) {
          const action=gesture(sample);
          if(action) emit({action});
        }
      } catch { void end(s,'Signal decoding failed'); }
    });
    sdk.on('error',code=>void end(s,'SDK error '+Number(code)));
    sdk.useCamera(CameraSelection.default);
    sdk.start();
  } catch { void end(s,'Cannot start SDK'); }
}
createServer(async(req,res)=>{
  const fail=(status)=>{res.writeHead(status);res.end()};
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; connect-src 'self'; media-src blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`);
  if(req.headers.host!==host)return fail(403);
  if(req.method==='GET'&&req.url==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(page);
  }
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-lantern']!==nonce)return fail(403);
  if(req.url==='/status')return res.end(key?'ready':'key');
  if(req.url==='/stop'){await end(session);return res.end('stopped')}
  if(session)return fail(409);
  if(req.url==='/key'){
    let input='';
    try { for await(const chunk of req){input+=chunk;if(input.length>512)return fail(400);} }
    catch{return fail(400)}
    if(!/^[!-~]{12,512}$/.test(input))return fail(400);
    key=input;
    return res.end('ready');
  }
  if(key && (req.url==='/live'||req.url==='/slow') && req.headers['x-consent']==='yes')
    return begin(res,req.url==='/slow');
  fail(400);
}).listen(4391,'127.0.0.1',()=>console.log(origin));
process.on('SIGINT',async()=>{await end(session);process.exit()});
