"""Serve both website editions locally. The December preview accepts synthetic test submissions."""
import json
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

class Preview(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Robots-Tag','noindex, nofollow')
        super().end_headers()

    def do_POST(self):
        if urlsplit(self.path).path not in {'/v2/__review/contact','/v2/__review/quiz'}:
            self.send_error(404)
            return
        host=self.headers.get('Host','')
        allowed={f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}'}
        if host not in allowed or self.headers.get('Origin') not in (None,'http://'+host):
            self.send_error(403)
            return
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=65536 or not isinstance(json.loads(self.rfile.read(size)),dict):
                raise ValueError()
        except (ValueError,UnicodeDecodeError):
            self.send_error(400)
            return
        body=b'{"ok":true}'
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]/'dist'
    port=int(sys.argv[1]) if len(sys.argv)>1 else 4173
    ThreadingHTTPServer(('127.0.0.1',port),partial(Preview,directory=str(root))).serve_forever()
