// Run the exact field worker in Node benchmarks. Browser delivery is async,
// so the harness yields between frames, outside the timed update interval.
import {Worker as Thread} from 'node:worker_threads'
export class Worker{
 constructor(url){
  this.thread=new Thread(`
   const {parentPort,workerData}=require('node:worker_threads')
   globalThis.postMessage=(result,transfer)=>parentPort.postMessage(result,transfer)
   globalThis.WorkerGlobalScope=Object
   import(workerData).then(()=>parentPort.on('message',data=>onmessage({data})))
  `,{eval:true,workerData:String(url)})
  this.thread.on('message',data=>this.onmessage?.({data}))
  this.thread.on('error',e=>this.onerror?.(e))
  this.thread.unref()
 }
 postMessage(data,buffers){this.thread.postMessage(data,buffers)}
 terminate(){return this.thread.terminate()}
}
