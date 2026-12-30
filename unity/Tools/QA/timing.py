"""Measure local simulation and JSON serialization; no drawing or GPU/scene work."""
import sys, json, statistics, time, ctypes as ffi, math
from pathlib import Path
assets=Path(__file__).resolve().parents[2]/'Assets'
binary=assets/'Plugins'/('Windows/x86_64/CampusRules.dll' if sys.platform=='win32' else 'macOS/libCampusRules.dylib')
program=(assets/'Campus/Resources/Rules.txt').read_bytes()
def measure(path):
    lib=ffi.CDLL(str(Path(path).resolve()))
    P,B=ffi.c_void_p,ffi.c_char_p
    for n,args,rt in [('new',[],P),('init',[P,B],B),('step',[P,B],B),('drop',[P],None)]:
        f=getattr(lib,'campus_'+n);f.argtypes=args;f.restype=rt
    vm=lib.campus_new()
    def tick(**q):
        msg=json.dumps({'dt':1/60,'aspect':16/9,**q},separators=(',',':')).encode()
        start=time.perf_counter_ns()
        raw=lib.campus_step(vm,msg)
        delta=(time.perf_counter_ns()-start)/1e6
        if not raw or raw[:1]!=b'{': raise RuntimeError(raw and raw[:200])
        return delta
    def stats(seq):
        return [round(statistics.median(seq),3),round(sorted(seq)[int(.95*len(seq))],3)]
    alltimes=[];table={}
    try:
        start=time.perf_counter()
        err=lib.campus_init(vm,program)
        if err:raise RuntimeError(err)
        table['initMs']=round((time.perf_counter()-start)*1e3,2)
        for name in ('classroom','bus','dorm','toilet','computer','hotpot','playground','cleanup'):
            vals=[]
            for role in ('student','teacher'):
                tick(map=name,role=role,quick=True,boot=True,seed=73,character='boy')
                for i in range(135):
                    delta=tick(z=1,x=math.sin(i*.04),dx=2,dy=.15,primary=i in (30,51,89),secondary=i==75,
                        jump=i in (15,55),crouch=65<=i<=78,e=i==90,q=i==98)
                    if i>=35: vals.append(delta)
            table[name]=stats(vals);alltimes.extend(vals)
        table['total']=stats(alltimes);table['samples']=len(alltimes)
        print(Path(path).name,json.dumps(table,separators=(',',':')),flush=True)
    finally:lib.campus_drop(vm)
for f in (sys.argv[1:] or [binary]):measure(f)

