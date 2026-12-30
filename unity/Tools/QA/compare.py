"""Compare the same timed input through V8 and the actual native rules plug-in.
Usage on a Mac or a Windows workstation with Node and Python: python3 Tools/QA/compare.py
"""
import ctypes as ffi, json, struct, subprocess, sys, os, math
from pathlib import Path
here=Path(__file__).resolve().parent
assets=here.parents[1]/'Assets'
native=assets/'Plugins'/('Windows/x86_64/CampusRules.dll' if sys.platform=='win32' else 'macOS/libCampusRules.dylib')
lib=ffi.CDLL(str(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else native))
P=ffi.c_void_p
B=ffi.c_char_p
for n,args,rt in [('new',[],P),('init',[P,B],B),('step',[P,B],B),('drop',[P],None)]:
    f=getattr(lib,'campus_'+n)
    f.argtypes=args;f.restype=rt
context=lib.campus_new()
if not context: raise MemoryError
problem=lib.campus_init(context,(assets/'Campus/Resources/Rules.txt').read_bytes())
if problem: raise RuntimeError(problem.decode())
packets=samples=values=rounds=numeric=bitdrift=0
maximum=0.
def validate(expected,actual,name):
    global values,maximum,numeric,bitdrift
    if type(expected)==dict:
        for k,c in expected.items():validate(c,actual[k],k)
    elif type(expected)==list:
        if len(expected)!=len(actual):raise ValueError((packets,name,len(expected),len(actual)))
        for c,d in zip(expected,actual):validate(c,d,name)
    elif type(expected) in (int,float):
        values+=1;numeric+=1
        if type(actual) not in (int,float) or not math.isfinite(actual):raise ValueError((packets,name,expected,actual))
        error=abs(expected-actual)
        maximum=max(maximum,error)
        if error and struct.pack('f',expected)!=struct.pack('f',actual):
            bitdrift+=1
            if bitdrift<=8:print('Float32',packets,name,expected,actual,flush=True)
        if error>1.e-5:raise ValueError((packets,name,expected,actual))
    else:
        values+=1
        if type(expected)!=type(actual) or expected!=actual:raise ValueError((packets,name,expected,actual))
proc=subprocess.Popen([os.getenv('NODE','node'),str(here/'traces.mjs'),'--emit'],stdout=subprocess.PIPE)
try:
    for line in proc.stdout:
        q,ref=json.loads(line);packets+=1
        if q.get('boot'):rounds+=1
        reply=lib.campus_step(context,json.dumps(q,ensure_ascii=False,separators=(',',':')).encode())
        if not reply or reply.startswith(b'!'):raise RuntimeError(reply and reply[:160])
        if ref:
            samples+=1
            validate(ref,json.loads(reply),'root')
    if proc.wait()!=0 or rounds<26:raise ValueError('Input reference failed')
finally:
    if proc.poll() is None: proc.terminate();proc.wait()
    lib.campus_drop(context)
print(json.dumps(dict(packets=packets,rounds=rounds,samples=samples,values=values,numeric=numeric,maxAbsoluteError=maximum,float32Differences=bitdrift)))

