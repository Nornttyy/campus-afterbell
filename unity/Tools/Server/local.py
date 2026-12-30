"""Loopback-only Web build launcher for machines with Python 3 but no Node."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import os, webbrowser, re, sys, mimetypes
ROOT=Path(os.environ.get("CAMPUS_WEB_ROOT",Path(__file__).resolve().parents[1]/"Web")).resolve()
MIME={".wasm":"application/wasm",".js":"text/javascript; charset=utf-8",".html":"text/html; charset=utf-8",".mp4":"video/mp4"}
class Game(BaseHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def log_message(self,*args): pass
    def do_HEAD(self): self.serve(False)
    def do_GET(self): self.serve(True)
    def serve(self,body):
        if not re.fullmatch(r"(localhost|127\.0\.0\.1)(:\d+)?",self.headers.get("Host","")):
            return self.send_error(403)
        try:
            rel=unquote(urlsplit(self.path).path).lstrip("/") or "index.html"
            if re.search(r'[\0-\x1f:\\]',rel) or any(p.startswith('.') for p in rel.split('/')):
                return self.send_error(403)
            path=(ROOT/rel).resolve()
            if ROOT not in path.parents or not path.is_file(): return self.send_error(404)
            info=path.stat()
        except (ValueError,OSError,RuntimeError):
            return self.send_error(400)
        size=info.st_size
        etag='"%x-%x"'%(size,info.st_mtime_ns)
        if self.headers.get("If-None-Match")==etag:
            self.send_response(304);self.send_header('ETag',etag);self.end_headers();return
        start,end=0,size-1
        rng=self.headers.get("Range")
        if rng:
            m=re.fullmatch(r'bytes=(\d{0,15})-(\d{0,15})',rng)
            if m:
                a,b=m.groups()
                if a:
                    start=int(a)
                    if b: end=min(end,int(b))
                else: start=max(0,size-int(b or '0'))
            if not m or start>end:
                self.send_response(416)
                self.send_header("Content-Range","bytes */%d"%size)
                self.send_header("Content-Length","0");self.end_headers();return
        n=end-start+1
        self.send_response(206 if rng else 200)
        if rng: self.send_header("Content-Range","bytes %d-%d/%d"%(start,end,size))
        self.send_header("Accept-Ranges","bytes")
        self.send_header("Content-Type",MIME.get(path.suffix,mimetypes.guess_type(str(path))[0] or "application/octet-stream"))
        self.send_header("Content-Length",str(n))
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Cache-Control","no-cache")
        self.send_header("ETag",etag)
        self.end_headers()
        if not body: return
        try:
            with path.open("rb") as f:
                f.seek(start)
                while n:
                    buf=f.read(min(n,128*1024))
                    if not buf: break
                    self.wfile.write(buf);n-=len(buf)
        except (ConnectionError,TimeoutError): pass
if __name__=="__main__":
    if not (ROOT/"Build/Web.wasm").is_file(): sys.exit("找不到浏览器版的 Web 文件夹，请先完整解压。")
    try: server=ThreadingHTTPServer(("127.0.0.1",int(os.environ.get("PORT",8931))),Game)
    except OSError: server=ThreadingHTTPServer(("127.0.0.1",0),Game)
    with server:
        addr="http://127.0.0.1:%d/"%server.server_port
        print("Campus Afterbell  "+addr,flush=True)
        if "--open" in sys.argv: webbrowser.open(addr)
        try: server.serve_forever()
        except KeyboardInterrupt: pass

