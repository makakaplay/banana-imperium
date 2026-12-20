"""Optional transport-only smoke test. Never contacts a real player or public RPC."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
import shutil
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with TemporaryDirectory(prefix="bi-coop-") as tmp:
    work = Path(tmp)
    (work / "server").mkdir()
    shutil.copy(root / "server/coop.mjs", work / "server")
    dist = work / "dist"
    dist.mkdir()
    shutil.copy(root / "src/coop-net.js", dist)
    # A missing LAN meta marker must not silently send this test outside localhost.
    (dist / "coop-endpoint.js").write_text(
        "export const COOP_ENDPOINT=''; export const COOP_KEY='';", encoding="utf-8")
    (dist / "index.html").write_text(
        '<!doctype html><html><head><meta charset="utf-8"></head><body>'
        '<script type="module">import * as net from "./coop-net.js"; window.net=net;</script>'
        '</body></html>', encoding="utf-8")
    server = subprocess.Popen(["node", "server/coop.mjs", "--port", "0"], cwd=work,
                              stdout=subprocess.PIPE, text=True)
    try:
        server.stdout.readline()
        address = server.stdout.readline().strip().split()[-1]
        with sync_playwright() as pw:
            opts = {"headless": True}
            if os.environ.get("BANANA_CHROME"):
                opts["executable_path"] = os.environ["BANANA_CHROME"]
            browser = pw.chromium.launch(**opts)
            contexts = [browser.new_context() for _ in range(3)]
            pages = [ctx.new_page() for ctx in contexts]
            errors = []
            for page in pages:
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.set_default_timeout(6500)
                page.goto(address)
                page.wait_for_function("window.net !== undefined")
            a, b, c = pages
            code = a.evaluate("window.net.newRoomCode()")

            def connect(pg, role):
                return pg.evaluate("""async ([room,role])=>{
                  window.historyOfRoom=[];window.peer=null;
                  try {
                    window.conn = await window.net.connectCoop({
                      room,role,onState:p=>{window.peer=p},onStatus:s=>window.historyOfRoom.push(s)
                    });
                    return window.conn.role
                  } catch(e) {return e.code}
                }""", [code, role])

            assert connect(a, "host") == "host"
            assert connect(b, "guest") == "guest"
            assert connect(c, "guest") == "full"
            a.evaluate('window.conn.publish({x:10,y:15,z:-2,shared:{farm:3},profile:{name:"Апельсин",wear:"cape"}})')
            b.evaluate('window.conn.publish({x:15,y:1,z:25,mount:"cycle",profile:{name:"Киви"}})')
            a.wait_for_function('window.peer?.mount==="cycle"')
            b.wait_for_function('window.peer?.shared.farm===3')
            assert a.evaluate("window.peer.profile.name") == "Киви"
            assert b.evaluate("window.peer.profile.name") == "Апельсин"
            assert b.evaluate("window.peer.profile.wear") == "cape"
            print("PASS: three isolated contexts, two seats, profile & movement exchange")
            contexts[1].set_offline(True)
            b.wait_for_function('window.historyOfRoom.includes("reconnecting")')
            a.evaluate('window.conn.publish({x:20,z:-2,profile:{name:"Апельсин"}})')
            contexts[1].set_offline(False)
            b.wait_for_function("window.peer?.x===20")
            print("PASS: guest disconnected, retried and received the latest position")
            b.evaluate("window.conn.close()")
            a.wait_for_function("window.peer===null")
            assert connect(c, "guest") == "guest"
            c.evaluate('window.conn.publish({x:100,profile:{name:"Манго"}})')
            a.wait_for_function("window.peer?.x===100")
            a.evaluate("window.conn.close()")
            c.wait_for_function('window.conn.status==="error"')
            assert not errors, errors
            print("PASS: guest replacement, host closure, no uncaught browser errors")
            browser.close()
    finally:
        server.terminate()
        server.wait()
