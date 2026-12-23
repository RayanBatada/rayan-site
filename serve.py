# Local preview server that never lets the browser keep an old copy.
import http.server, functools, os
class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Pages, styles and scripts are always fresh; fonts and images are cached like a real
        # host would, so a reload does not flash the fallback font and shift the text.
        fresh = self.path.split("?")[0].endswith((".html", ".css", ".js", "/"))
        self.send_header("Cache-Control", "no-store" if fresh else "max-age=3600")
        super().end_headers()
handler = functools.partial(NoCache, directory=os.path.dirname(os.path.abspath(__file__)))
http.server.ThreadingHTTPServer(("127.0.0.1", 4321), handler).serve_forever()
