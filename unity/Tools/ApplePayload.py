"""Embed a trusted, self-contained radio-free PeerJS client in the macOS plug-in.
No remote JS or user-provided URI is ever evaluated in this context.
"""
from pathlib import Path
import json,sys
here=Path(__file__).parent
browser=here/'Browser'
worker=(browser/'room-worker.js').read_text()
source=(browser/'peers.js').read_text()
key='new URL("room-worker.js",document.baseURI)'
if not source.count(key)==1:raise ValueError('Room worker entry has changed')
source=source.replace(key,'campusWorker')
error="""window.addEventListener('error',e=>webkit.messageHandlers.campus.postMessage('E'+String(e.message||'联机组件启动失败').slice(0,240)));\n"""
whole=error+"const campusWorker=URL.createObjectURL(new Blob(["+json.dumps(worker,ensure_ascii=False)+"],{type:'text/javascript'}));\n"+source+"\n;\n"+(here/'AppleRelay.js').read_text()
raw=whole.encode()
out=Path(sys.argv[1])
with out.open('w') as f:
    f.write('static const unsigned char trustedClient[]={\n')
    for i in range(0,len(raw),64):f.write(','.join(str(v) for v in raw[i:i+64])+',\n')
    f.write('0};\n')
