// Only the current level and required cast are queued. Transfer goes on
// while Unity consumes the previous atlas. The compressed representation
// stays in the browser until a particular reader asks to inflate it.
(() => {
  "use strict";
  const jobs=new Map(), queue=[];
  const cap=288*1024*1024;
  const abort=job=>{
    if(job.timer)clearTimeout(job.timer);
    job.controller?.abort();
    job.cancelled=true;
    job.bytes=null;
  };
  const activeLimit = (navigator.deviceMemory||4)<=2?2:4;
  let active=0;
  const stats={requested:0,expanded:0,errors:0,received:0,peak:0};
  async function decode(job){
    if(!job.wanted||job.pending||job.ready||job.failed||job.cancelled||!job.bytes)return;
    job.pending=true;
    try{
      let bytes=job.bytes;
      if(bytes[0]===31&&bytes[1]===139&&typeof DecompressionStream==="function"){
        const expected=new DataView(bytes.buffer).getUint32(bytes.byteLength-4,true);
        if(expected>cap||expected<8)throw Error("Resource size");
        // Stream straight into one output buffer. In particular, do not
        // materialise an extra uncompressed computer room in the WASM heap.
        const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
        const result=new Uint8Array(expected);
        let offset=0;
        try{
          for(;;){
            const {done,value}=await reader.read();
            if(job.cancelled||done)break;
            if(offset+value.length>expected)throw Error("Asset overflow");
            result.set(value,offset);offset+=value.length;
          }
        }finally{if(offset!==expected)await reader.cancel().catch(()=>{});}
        if(job.cancelled)return;
        if(offset!==expected)throw Error("Truncated asset");
        bytes=result;
        stats.expanded++;
      }
      job.bytes=bytes;job.ready=true;
    }catch{
      // Unity retains its own gzip reader if the browser has none.
      job.ready=!!job.bytes;job.failed=!job.ready;
    }finally{job.pending=false;}
  }
  async function download(job){
    active++;stats.requested++;stats.peak=Math.max(stats.peak,active);
    job.controller=new AbortController();
    job.timer=setTimeout(()=>job.controller.abort(),60000);
    try{
      const response=await fetch(job.url,{signal:job.controller.signal,credentials:"same-origin"});
      if(!response.ok||Number(response.headers.get("Content-Length"))>cap)throw Error("Fetch rejected");
      const bytes=new Uint8Array(await response.arrayBuffer());
      if(job.cancelled)return;
      if(bytes.length<8||bytes.length>cap)throw Error("Unexpected payload length");
      stats.received+=bytes.byteLength;job.bytes=bytes;
      decode(job);
    }catch{
      if(!job.cancelled){job.failed=true;stats.errors++;}
    }finally{clearTimeout(job.timer);active--;pump();}
  }
  function pump(){
    while(active<activeLimit&&queue.length){
      const job=queue.shift();
      if(!job.cancelled)download(job);
    }
  }
  function request(url){
    let job=jobs.get(url);
    if(!job){
      job={url};jobs.set(url,job);queue.push(job);pump();
    }
    return job;
  }
  globalThis.CampusStreams={
    stats,
    prime(url){request(url);},
    size(url){
      const j=request(url);
      if(j.failed){jobs.delete(url);return -1;}
      if(j.ready)return j.bytes.length;
      if(!j.wanted){
        j.wanted=true;
        const i=queue.indexOf(j);
        if(i>0){queue.splice(i,1);queue.unshift(j);}
        decode(j);
      }
      return 0;
    },
    take(url,target,pointer,n){
      const j=jobs.get(url);
      if(!j?.ready||j.bytes.length!==n)return 0;
      target.set(j.bytes,pointer);j.bytes=null;jobs.delete(url);return n;
    },
    done(){
      for(const job of jobs.values())abort(job);
      jobs.clear();queue.length=0;
    }
  };
})();

