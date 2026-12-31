"""Temporary Mac-to-phone preview. Only the bundled HTML is served."""
import http.server
import ipaddress
from pathlib import Path
import re
import secrets
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parent


def bundle():
    html = (ROOT / "index.html").read_text()
    def inline(match):
        css, js = match.groups()
        tag = "style" if css else "script"
        return f"<{tag}>{(ROOT / (css or js)).read_text()}</{tag}>"
    return re.sub(r'<link rel="stylesheet" href="([\w-]+\.css)">|<script src="([\w-]+\.js)"></script>',
                  inline, html).encode()


def lan_address():
    ports = subprocess.check_output(["/usr/sbin/networksetup", "-listallhardwareports"], text=True)
    devices = re.findall(r"Hardware Port: ([^\n]+)\nDevice: (en\d+)", ports)
    for name, dev in sorted(devices, key=lambda d: d[0] != "Wi-Fi"):
        result = subprocess.run(["/usr/sbin/ipconfig", "getifaddr", dev], capture_output=True, text=True)
        if result.returncode == 0 and result.stdout.strip():
            address = ipaddress.IPv4Address(result.stdout.strip())
            if any(address in ipaddress.ip_network(net) for net in
                   ("192.168.0.0/16", "10.0.0.0/8", "172.16.0.0/12")):
                return str(address)
    raise SystemExit("Connect this Mac to a trusted private Wi-Fi network, then try again.")


def preview(address):
    content = bundle()
    route = "/" + secrets.token_urlsafe(20)

    class Lab(http.server.BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            if self.path != route:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(content)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Referrer-Policy", "no-referrer")
            self.end_headers()
            self.wfile.write(content)

    server = http.server.ThreadingHTTPServer((address, 0), Lab)
    return server, f"http://{address}:{server.server_port}{route}"


if __name__ == "__main__":
    server, url = preview(lan_address())
    with server, tempfile.TemporaryDirectory() as folder:
        print("Heat Cycle Lab • Connect your phone to the same trusted Wi-Fi.")
        print("Scan the QR code or open this temporary link on your phone:\n", url)
        print("Keep Terminal open. Press Control-C to stop. Expires in 30 minutes.", flush=True)
        try:
            png = str(Path(folder) / "Lab.png")
            subprocess.run(["/usr/bin/swift", str(ROOT / "phone_qr.swift"), url, png], check=True)
            subprocess.run(["/usr/bin/open", png], check=True)
        except (OSError, subprocess.CalledProcessError):
            print("QR code unavailable. Use the link above.")
        server.timeout = 1
        end = time.monotonic() + 1800
        try:
            while time.monotonic() < end:
                server.handle_request()
        except KeyboardInterrupt:
            pass
