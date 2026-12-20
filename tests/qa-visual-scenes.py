"""Independent, local-only checks on two VITE_QA=1 game builds.

Usage: python3 tests/qa-visual-scenes.py qa/baseline qa/candidate qa/scenes
Optional: --only legacy,coast,climate,waterfall,settings,models,panels. No production hooks.
The legacy test uses game commands/physics and skips the walks; the companion
independent.py tests full walking routes. This is not a GPU benchmark.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import argparse, io, json, mimetypes, os, threading, traceback, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("baseline", type=Path)
parser.add_argument("candidate", type=Path)
parser.add_argument("out", type=Path)
parser.add_argument("--only", default="legacy,coast,climate,waterfall,settings,models,panels")
parser.add_argument("--chromium", default=os.environ.get("BANANA_CHROME", "/tmp/chromium"))
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
roots = {"old": args.baseline.resolve(), "new": args.candidate.resolve()}


class Files(BaseHTTPRequestHandler):
    """Mount both builds on a single, fresh loopback origin for save migration."""
    def log_message(self, *unused):
        pass

    def do_GET(self):
        path = urllib.parse.urlsplit(self.path).path
        if path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        mount, _, suffix = path.lstrip("/").partition("/")
        if mount not in roots:
            self.send_error(404)
            return
        root = roots[mount]
        file = (root / (suffix or "index.html")).resolve()
        if root not in file.parents or not file.is_file():
            self.send_error(404)
            return
        data = file.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(file.name)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), Files)
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = "http://127.0.0.1:" + str(srv.server_port)
report = {"checks": [], "errors": [], "warnings": [], "frames": {}, "builds": {
    k: (r / "index.html").read_text() for k, r in roots.items()
}}


def check(name, passed, details=None):
    report["checks"].append([name, bool(passed), details])
    print("PASS" if passed else "FAIL", name, details if details is not None else "", flush=True)


def console(message):
    if message.type in ("error", "warning"):
        key = "errors" if message.type == "error" else "warnings"
        if message.text not in report[key]:
            report[key].append(message.text)
            print(key, message.text[:180], flush=True)


def page(ctx, mount="new", mode="survey", preset="low", resolution=.65):
    p = ctx.new_page()
    p.set_default_timeout(45000)
    p.on("pageerror", lambda err: report["errors"].append(str(err)))
    p.on("console", console)
    p.on("response", lambda r: report["errors"].append([r.status, r.url]) if r.status >= 400 else None)
    prefs = dict(quality=preset, resolution=resolution, adaptive=False, dayTime=.31, weather="clear")
    p.add_init_script("if (!localStorage.getItem('banana-imperium/settings')) " +
                      "localStorage.setItem('banana-imperium/settings', JSON.stringify(" + json.dumps(prefs) + "));")
    p.goto(f"{url}/{mount}/?mode={mode}&test=1", wait_until="domcontentloaded")
    p.wait_for_function("window.__banana?.stats().frames>2 && !document.querySelector('.hud').hidden", timeout=120000)
    return p


def frames(p, count=3):
    p.evaluate("""n=>new Promise(resolve=>{
      function next(){if(--n<=0)resolve();else requestAnimationFrame(next);}
      requestAnimationFrame(next);
    })""", count)


def info(p):
    return p.evaluate("""()=>{
      const b=__banana,r=b.renderer,g=r.getContext(),sun=b.scene.children.find(x=>x.isDirectionalLight);
      return {weather:b.boat.weather,daylight:b.boat.daylight,depth:b.scene.fog.density,
        quality:b.perf.limits.quality,far:b.camera.far,
        shadows:r.shadowMap.enabled,shadowSize:sun?.shadow?.mapSize.x,pixelRatio:r.getPixelRatio(),
        ...b.stats(),...r.info.memory,programs:r.info.programs?.length,gl:g.getError(),lost:g.isContextLost()};
    }""")


def capture(p, name):
    data = p.screenshot(path=str(args.out / (name + ".png")), timeout=120000)
    img = Image.open(io.BytesIO(data)).convert("L")
    stats = ImageStat.Stat(img)
    row = report["frames"][name] = dict(info(p), luma=round(stats.mean[0], 2), deviation=round(stats.stddev[0], 2))
    check(name + " visible, no GL errors",
          row["gl"] == 0 and not row["lost"] and row["drawCalls"] > 0 and 4 < row["luma"] < 250 and row["deviation"] > 4,
          [row["luma"], row["deviation"], row["drawCalls"], row["gl"]])
    return img


def view(p, pos, cam, look, fov=55):
    """Move using test-only warp. Advance live NPC/culling updates before fixing the camera."""
    p.evaluate("""async ([x,z])=>{
      const b=__banana;
      b.close();b.pause(false);
      if(x>110)await b.world.ensure('rome');
      if(x< -120)await b.world.ensure('jungle');
      b.warp(x,z);
      document.querySelector('.hud').style.visibility='hidden';
      document.querySelector('.toast').style.visibility='hidden';
    }""", pos)
    frames(p, 4)
    p.evaluate("""([cam,look,fov])=>{
      const b=__banana;b.pause(true);
      b.camera.position.set(...cam);b.camera.lookAt(...look);
      b.camera.fov=fov;b.camera.updateProjectionMatrix();
    }""", [cam, look, fov])
    frames(p)


def legacy(ctx):
    """Save a genuine 1.0 cargo in open water, complete delivery in 2.0."""
    old = page(ctx, "old", "normal")
    before = old.evaluate("""()=>{
      const b=__banana;
      const fruit=b.world.interactions.filter(x=>x.type==='banana').sort((a,b)=>a.id.localeCompare(b.id));
      for (const n of fruit.slice(0,5)){b.warp(n.x,n.z);b.interact();}
      const dock=b.world.interactions.find(x=>x.type==='dockJ');
      b.warp(dock.x,dock.z);b.interact();
      return {fruit:fruit.length,bag:b.ec.count('bag')};
    }""")
    check("legacy: 37 plants and 30 bananas collected through interactions", before == {"fruit": 37, "bag": 30}, before)
    old.get_by_role("button", name="Сложить всё в трюм", exact=True).click()
    old.get_by_role("button", name="Взойти на борт", exact=True).click()
    old.wait_for_function("__banana.isAboard()")
    old.evaluate("()=>{__banana.testSail(10);__banana.testSail(7,0,0)}")
    old.wait_for_function("Math.abs(__banana.boat.speed)<.04 && __banana.controller.position.x>-105")
    snap = """()=>{
      const b=__banana,e=b.ec.state,t=b.boat;
      b.pause(true);b.save();
      const entry=JSON.parse(localStorage.getItem('banana-imperium/normal'));
      return {schema:entry.version,boat:b.isAboard(),vessel:t.vessel,yaw:t.yaw,x:t.x,z:t.z,
        bags:e.containers,rank:e.rank,flags:b.flags,harvests:e.harvests,money:e.money,
        cargo:b.ec.count('cargo'),farm:e.farm};
    }"""
    saved = old.evaluate(snap)
    check("legacy: 1.0 cargo saved on a stationary vessel at sea",
          saved["schema"] == 1 and saved["boat"] and saved["cargo"] == 30 and -105 < saved["x"] < 90, saved["x"])
    old.close()
    p = page(ctx, "new", "normal")
    loaded = p.evaluate(snap)
    near = abs(loaded["x"] - saved["x"]) < .2 and abs(loaded["z"] - saved["z"]) < .2
    unequal = [k for k in saved if k not in ("x", "z") and saved[k] != loaded[k]]
    report["legacy"] = {"saved": saved, "loaded": loaded}
    check("legacy: vessel, cargo, position, flags, cooldowns, farm and denarii restored", near and not unequal, unequal)
    p.evaluate("()=>{__banana.pause(false);__banana.testSail(26);__banana.testSail(6,0,0)}")
    p.wait_for_function("__banana.boat.x>125 && Math.abs(__banana.boat.speed)<5.5 && __banana.world.interactions.some(o=>o.type==='dockR')")
    p.keyboard.press("e")
    p.wait_for_function("!__banana.isAboard() && __banana.controller.position.x>145")
    check("legacy: 2.0 docks at Rome with the inherited cargo", p.evaluate("__banana.ec.count('cargo')===30 && !!__banana.flags.land"))
    p.keyboard.press("e")
    p.get_by_role("button", name="Переложить в сумку", exact=True).click()
    p.wait_for_function("__banana.ec.count('bag')===30 && !__banana.ec.count('cargo')")
    p.evaluate("""()=>{
      const b=__banana;b.close();const n=b.world.interactions.find(x=>x.id==='r-market');
      b.warp(n.x,n.z);b.interact();
    }""")
    quoted = p.evaluate("__banana.ec.quote('market','ordinary').total")
    p.get_by_role("button", name="Продать партию").first.click()
    p.wait_for_function("__banana.ec.state.stats.sold===30")
    money = p.evaluate("__banana.ec.state.money")
    check("legacy: selling inherited cargo credits the quote exactly", quoted == money > 0 and p.evaluate("!__banana.ec.count('bag')"), money)
    p.evaluate("__banana.save()")
    p.close()
    p = page(ctx, "new", "normal")
    check("legacy: new save reopens after trade at the correct market",
          p.evaluate("x=>__banana.ec.state.money===x && !__banana.ec.count('bag') && __banana.controller.position.x>220", money))
    p.close()


def coast(ctx):
    for mount in ("old", "new"):
        p = page(ctx, mount, preset="medium", resolution=.8)
        view(p, [-43, -82], [-65, 12, -52], [-43, 4, -82], 55)
        img = capture(p, "temple-" + mount)
        # A sky seam across many consecutive rows gives a larger contrast than
        # wisps of cloud. Log the diagnostic rather than scoring the artwork.
        w, h = img.size
        pixels = img.load()
        lines = [(sum(abs(pixels[x+3, y] - pixels[x-3, y]) for y in range(h//6))/(h//6), x)
                 for x in range(3, w-3)]
        report["frames"]["temple-" + mount]["skyMaxContrast6px"] = max(lines)
        p.close()


def adjust(p, name, value):
    if isinstance(value, str):
        el = p.get_by_label(name)
        el.select_option(value)
    else:
        el = p.get_by_role("slider", name=name, exact=True)
        el.evaluate("""(e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));}""", str(value))


def set_climate(p, weather, clock):
    p.evaluate("__banana.open('settings')")
    p.get_by_role("heading", name="Настройки", exact=True).wait_for()
    adjust(p, "Погода", weather)
    adjust(p, "Время суток", clock)
    p.evaluate("""()=>{
      const b=__banana;window.qaPose=b.camera.clone();b.close();
    }""")
    p.wait_for_function("w=>__banana.boat.weather===w", arg=weather)
    # Let waves, sky and weather move with game time before repeating the frame.
    p.wait_for_function("start=>__banana.ec.state.time>=start+1.25", arg=p.evaluate("__banana.ec.state.time"), timeout=120000)
    p.evaluate("""()=>{
      const b=__banana;b.pause(true);
      b.camera.position.copy(qaPose.position);
      b.camera.quaternion.copy(qaPose.quaternion);
      b.camera.fov=qaPose.fov;b.camera.updateProjectionMatrix();delete window.qaPose;
    }""")
    frames(p)


def climate(ctx):
    p = page(ctx, resolution=.8)
    view(p, [-43, -82], [-65, 12, -52], [-43, 4, -82])
    for weather, clock in (("clear", .31), ("wind", .44), ("cloudy", .55),
                           ("fog", .44), ("rain", .41), ("storm", .51)):
        set_climate(p, weather, clock)
        capture(p, "isle-" + weather)
    f = report["frames"]
    check("fog shortens visibility", f["isle-fog"]["depth"] > 1.5 * f["isle-clear"]["depth"])
    check("storm visibly darker than clear weather", f["isle-storm"]["luma"] < f["isle-clear"]["luma"])
    set_climate(p, "clear", .43)
    view(p, [290, 7], [279, 5, 4], [288, 7, -16])
    capture(p, "forum-day")
    set_climate(p, "clear", .84)
    capture(p, "forum-night")
    check("night retains detail and differs from day", 8 < f["forum-night"]["luma"] < f["forum-day"]["luma"] - 20)
    set_climate(p, "clear", .33)
    view(p, [-420, 32], [-424.8, 4.5, 33.15], [-417, 4.15, 32])
    capture(p, "village")
    p.close()


def waterfall(ctx):
    """The waterfall overlooks high ground, below which an absolute ocean-level shot is invalid."""
    p = page(ctx, resolution=.8)
    heights = p.evaluate("""()=>{
      const b=__banana;
      return [b.world.height(-440,-105),b.world.height(-430,-99)];
    }""")
    player, floor = heights
    view(p, [-440, -105], [-430, max(player+2, floor+1.2), -99], [-453, player+15, -105.5], 52)
    margin = p.evaluate("""()=>{
      const b=__banana,c=b.camera.position;
      return c.y-b.world.height(c.x,c.z);
    }""")
    check("waterfall camera clears the sampled terrain", margin >= 1.19, margin)
    capture(p, "falls")
    p.close()


def settings(ctx):
    """Change real settings on the same live scene; observe, don't replace, the renderer."""
    p = page(ctx, resolution=.8)
    p.evaluate("""()=>{
      const b=__banana,r=b.renderer,render=r.render.bind(r);
      window.qaPasses={};
      r.render=(scene,camera)=>{
        if(scene===b.scene)window.qaPasses={target:!!r.getRenderTarget()};
        else if(scene.children.length===1 && scene.children[0].material?.uniforms?.uFinish){
          const m=scene.children[0].material;
          window.qaPasses.post=m.uniforms.uFinish.value;
          window.qaPasses.fxaa=m.fragmentShader.includes('ApplyFXAA(');
        }
        return render(scene,camera);
      };
      document.querySelector('.hud').style.visibility='hidden';
    }""")
    samples = report["presets"] = {}
    read = """()=>{
      const b=__banana,r=b.renderer,d={...window.qaPasses,limits:b.perf.limits};
      b.scene.traverse(o=>{
        if(!o.material)return;
        const u=o.material.uniforms||r.properties.get(o.material).uniforms;
        if(!u)return;
        if(u.uWaterDetail){d.water=u.uWaterDetail.value;d.reflect=u.uReflect.value;}
        if(u.rvDetail)d.texture=u.rvDetail.value;
      });return d;
    }"""
    for q in ["low", "medium", "high", "ultra", "low"]:
        p.evaluate("__banana.open('settings')")
        p.get_by_role("heading", name="Настройки", exact=True).wait_for()
        adjust(p, "Качество графики", q)
        p.wait_for_function("q=>__banana.perf.limits.quality===q", arg=q)
        p.evaluate("()=>{__banana.close();__banana.pause(true)}")
        frames(p)
        key = q if q not in samples else "return-" + q
        capture(p, "live-" + key)
        snap = report["frames"]["live-" + key]
        data = samples[key] = p.evaluate(read)
        on = q in ("high", "ultra")
        check(key + ": actual preset and post pass",
              snap["quality"] == q and snap["shadows"] == (q != "low") and
              data["target"] == on and bool(data.get("fxaa")) == on and bool(data.get("post")) == on, data)
    check("four increasing actual camera ranges",
          all(report["frames"]["live-" + x]["far"] < report["frames"]["live-" + y]["far"]
              for x, y in (("low", "medium"), ("medium", "high"), ("high", "ultra"))))
    check("four distinct water detail and reflection uniforms",
          all(len({samples[q][k] for q in ("low", "medium", "high", "ultra")}) == 4 for k in ("water", "reflect")))
    p.evaluate("__banana.open('settings')")
    p.get_by_role("heading", name="Настройки", exact=True).wait_for()
    extra = [("Сглаживание", "fxaa"), ("Постобработка", "natural"), ("Разрешение рендера", .75),
             ("Тени", "medium"), ("Детализация объектов", .8), ("Текстуры", .65),
             ("Детали воды", .8), ("Отражения", .4), ("Растительность", .6),
             ("Плотность жителей", .5), ("Осадки и частицы", .2), ("Дальность прорисовки", 410)]
    for key, value in extra:
        adjust(p, key, value)
    applied = p.evaluate("JSON.parse(localStorage.getItem('banana-imperium/settings'))")
    p.evaluate("()=>{__banana.close();__banana.pause(true)}")
    frames(p, 4)
    data = report["custom"] = dict(p.evaluate(read), **info(p))
    limits = data["limits"]
    check("explicit FXAA, grade and directional shadow enable from low",
          data.get("fxaa") and data.get("post", 0) > 0 and data["shadows"] and data["shadowSize"] == 1024)
    check("custom render scale, draw distance and density controls reached live components",
          data["pixelRatio"] == .75 and data["far"] == applied["drawDistance"] and
          all(limits[k] == applied[k] for k in ("vegetation", "npcDensity", "particles")))
    check("water, reflection and terrain texture controls reached shaders",
          data["water"] == .8 and data["reflect"] == .4 and data.get("texture") == .65, data)
    check("object LOD preference saved", applied.get("detail") == .8)
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function("window.__banana?.stats().frames>2", timeout=120000)
    after = info(p)
    check("custom settings retained after reload",
          after["quality"] == "low" and after["pixelRatio"] == .75 and after["shadows"]
          and after["far"] == data["far"] and after["gl"] == 0 and
          p.evaluate("JSON.parse(localStorage.getItem('banana-imperium/settings'))") == applied)
    # The midpoint is 155 m from Rome's reference coast. It lies between
    # low and high terrain LOD thresholds even with the hysteresis margin.
    view(p, [0, 0], [0, 6, 0], [150, 6, 0])
    p.evaluate("__banana.open('settings')")
    p.get_by_role("heading", name="Настройки", exact=True).wait_for()
    tiers = []
    for value in (0, 1, 0):
        adjust(p, "Детализация объектов", value)
        frames(p)
        tiers.append(p.evaluate("""()=>{
          const b=__banana.scene;
          return ['terrain-rome-distant','terrain-rome'].map(n=>!!b.getObjectByName(n)?.visible);
        }"""))
    check("object LOD swaps actual Roman terrain in both directions",
          tiers==[[True,False],[False,True],[True,False]],tiers)
    p.close()


def models(ctx):
    """Sample the loaded rig and exercise vessel changes in a survey profile."""
    p = page(ctx, resolution=.8)
    rig = report["rig"] = p.evaluate("""()=>{
      const b=__banana,a=b.avatar,rig=a.group,bones=[],skins=[];
      b.pause(true);
      rig.traverse(o=>{if(o.isBone)bones.push(o);if(o.isSkinnedMesh)skins.push(o);});
      const lids=rig.getObjectByName('MarinusLids'),head=rig.getObjectByName('Head');
      const basket=rig.getObjectByName('BananaBasket');
      let finite=true,blink=0,carry=false,points=0,weightsOK=true;
      for (const mesh of skins){
        const w=mesh.geometry.attributes.skinWeight;
        for(let i=0;i<w.count;i+=19){
          const sum=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);
          if(!(Math.abs(sum-1)<.01))weightsOK=false;
          points++;
        }
      }
      const poses=new Set();
      function tick(state){
        a.update(1/30,state);rig.updateMatrixWorld(true);
        for(const bone of bones)if(!bone.matrixWorld.elements.every(Number.isFinite))finite=false;
        blink=Math.max(blink,lids?.morphTargetInfluences?.[0]??0);
        if(basket?.visible)carry=true;
        poses.add(head.quaternion.toArray().map(x=>x.toFixed(5)).join('/'));
      }
      for(let i=0;i<195;i++)tick({});
      for(const state of [{speed:1.4},{speed:4.4},{speed:8.3,sprint:true},
            {speed:3.2,swimming:true},{speed:2.5,climbing:true,verticalSpeed:-1.6},
            {airborne:true},{speed:0},{speed:2.4,carrying:true},{mode:'boat'}]){
        for(let i=0;i<24;i++)tick(state);
      }
      for(const action of ['board','happy','harvest','interact','lift']){
        a.act(action);
        for(let i=0;i<24;i++)tick({});
      }
      return {bones:bones.length,skin:skins.length,points,weightsOK,blink,poses:poses.size,finite,carry};
    }""")
    check("loaded rig: 24 bones, normalized sampled skin weights and animated head",
          rig["bones"] == 24 and rig["points"] > 100 and rig["weightsOK"] and
          rig["poses"] > 20 and rig["finite"], rig)
    check("eyelid morph and basket activate during pose samples", rig["blink"] > .5 and rig["carry"])
    p.evaluate("""()=>{
      const b=__banana;b.warp(-169,0);b.pause(true);
      document.querySelector('.hud').style.visibility='hidden';
      document.querySelector('.toast').style.visibility='hidden';
    }""")
    for ship in ("raft", "fishing", "trade", "sail", "large"):
        p.evaluate("""id=>{
          const b=__banana; if(!b.ec.selectShip(id).ok)throw Error('Survey boat unavailable: '+id);
        }""", ship)
        p.wait_for_function("id=>__banana.scene.getObjectByName('Active ship').userData.id===id", arg=ship)
        hull = p.evaluate("""()=>{
          const b=__banana,ship=b.scene.getObjectByName('Active ship');
          const h=ship.userData,n=h.length,x=b.boat.x,z=b.boat.z;
          b.camera.position.set(x+n*.52,n*.57,z+n*1.14);
          b.camera.lookAt(x,n*.30,z);
          b.camera.fov=52;b.camera.updateProjectionMatrix();
          return {id:h.id,capacity:h.capacity,cargo:b.ec.capacity('cargo'),length:n,
            parts:ship.children.length,finite:ship.matrixWorld.elements.every(Number.isFinite)};
        }""")
        frames(p)
        check("survey boat: " + ship, hull["capacity"] == hull["cargo"] and hull["parts"] > 0 and
              hull["id"] == ship and hull["finite"], hull)
        capture(p, "boat-" + ship)
    p.close()


def map_gestures(ctx, p):
    """Touch pinch, drag and reset on an unobstructed part of the actual SVG."""
    svg = p.locator("svg.map")
    svg.scroll_into_view_if_needed()
    frames(p, 2)
    cdp = ctx.new_cdp_session(p)

    def state():
        return list(map(float, svg.get_attribute("viewBox").split()))

    def touches(phase, points):
        cdp.send("Input.dispatchTouchEvent", {"type": phase, "touchPoints": [
            {"x": x, "y": y, "id": i + 1} for i, (x, y) in enumerate(points)
        ]})

    def anchor(radius):
        return svg.evaluate("""(svg,d)=>{
          const r=svg.getBoundingClientRect();
          for(const y of [.24,.76,.14,.86,.61,.41])for(const x of [.5,.48,.52,.45,.55]){
            const a=r.left+r.width*x,b=r.top+r.height*y;
            if([-d,0,d].every(dx=>{
              const node=document.elementFromPoint(a+dx,b);
              return node?.closest('svg.map')===svg && !node.closest('[role=button]');
            }))return [a,b];
          }
          throw Error('Map obscured');
        }""", radius)

    original = state()
    x, y = anchor(60)
    touches("touchStart", [(x - 60, y), (x + 60, y)])
    for radius in (78, 99, 120):
        touches("touchMove", [(x - radius, y), (x + radius, y)])
    touches("touchEnd", [])
    frames(p, 2)
    zoomed = state()
    check("touch pinch halves atlas extent without page zoom",
          abs(zoomed[2] / original[2] - .5) < .02 and p.evaluate("visualViewport.scale===1"), zoomed)
    x, y = anchor(0)
    touches("touchStart", [(x, y)])
    for dx in (25, 50, 75):
        touches("touchMove", [(x + dx, y)])
    touches("touchEnd", [])
    frames(p, 2)
    moved = state()
    check("one finger pans atlas after pinch", moved[0] < zoomed[0] - 25 and
          abs(moved[2] - zoomed[2]) < 1, moved)
    p.get_by_role("button", name="Вся карта", exact=True).tap()
    check("atlas reset restores original extent", state() == original, state())
    cdp.detach()


def panels(ctx):
    sizes = ((320, 568), (568, 320), (768, 1024))
    cover = ctx.new_page()
    cover.on("console", console)
    cover.on("pageerror", lambda err: report["errors"].append(str(err)))
    cover.goto(url + "/new/", wait_until="networkidle")
    for width, height in sizes:
        cover.set_viewport_size({"width": width, "height": height})
        frames(cover, 2)
        layout = cover.evaluate("""()=>{
          const menu=document.querySelector('.menu'),buttons=Array.from(menu.querySelectorAll('button'));
          return {overflow:menu.scrollWidth-menu.clientWidth,buttons:buttons.length,
            small:buttons.filter(b=>b.getBoundingClientRect().height<40).map(b=>b.innerText),
            version:menu.innerText.includes('Visual Renaissance')||menu.innerText.includes('VISUAL RENAISSANCE')};
        }""")
        check(f"{width}×{height} cover: six menu actions and no horizontal overflow",
              layout["overflow"] <= 1 and layout["buttons"] == 6 and not layout["small"] and layout["version"], layout)
        cover.screenshot(path=str(args.out / f"menu-{width}.png"))
    cover.close()
    p = page(ctx, resolution=.55)
    for width, height in sizes:
        p.set_viewport_size({"width": width, "height": height})
        p.wait_for_function("Math.abs(__banana.camera.aspect-innerWidth/innerHeight)<.001")
        for panel in ("settings", "map", "merchant", "journal", "dock", "farm", "warehouse"):
            p.evaluate("""id=>__banana.open(id,id==='merchant'?{merchant:'market'}:
                         id==='dock'?{harbor:'jungle'}:{})""", panel)
            p.get_by_role("dialog").wait_for()
            p.locator(".sheet-body").wait_for()
            frames(p, 2)
            result = p.evaluate("""()=>{
                const body=document.querySelector('.sheet-body'),dialog=document.querySelector('.sheet'),
                      close=document.querySelector('[aria-label="Закрыть"]');
                const r=dialog.getBoundingClientRect(),a=close.getBoundingClientRect();
                const clipped=Array.from(body.querySelectorAll('input,button,select')).filter(el=>{
                  const box=el.getBoundingClientRect(),par=body.getBoundingClientRect();
                  return box.width>0 && (box.left<par.left-1 || box.right>par.right+1);
                }).map(n=>n.getAttribute('aria-label')||n.innerText);
                return {overflow:body.scrollWidth-body.clientWidth,
                  outside:r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5,
                  button:close.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)),
                  title:dialog.querySelector('h2')?.innerText,clipped};
            }""")
            ok = result["overflow"] <= 1 and not result["outside"] and result["button"] and not result["clipped"]
            check(f"{width}×{height} {panel}: width, bounds, close hit target",
                  ok and result["title"] != "Нет доступа", None if ok else result)
            if not ok or (panel in ("map", "merchant", "settings") and width <= 568):
                p.screenshot(path=str(args.out / f"{panel}-{width}.png"))
            if width == 768 and panel == "map":
                map_gestures(ctx, p)
            p.get_by_role("button", name="Закрыть", exact=True).tap()
            p.get_by_role("dialog").wait_for(state="hidden")
    check("resized menus return control to the game", p.evaluate("!__banana.controller.paused"))
    p.close()


def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=args.chromium, headless=True,
            args=["--no-sandbox", "--ignore-gpu-blocklist", "--use-gl=angle",
                  "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        report["chromium"] = browser.version
        for test in args.only.split(","):
            size = (960, 560) if test == "coast" else (640, 400)
            ctx = browser.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=1,
                                      is_mobile=test == "panels", has_touch=test == "panels")
            try:
                print("----", test, flush=True)
                globals()[test](ctx)
            except Exception:
                check(test + " completed", False, traceback.format_exc())
                if ctx.pages:
                    try:
                        ctx.pages[-1].screenshot(path=str(args.out / ("error-" + test + ".png")))
                    except Exception:
                        pass
            finally:
                ctx.close()
        browser.close()
    srv.shutdown()
    check("no browser, asset or shader errors", not report["errors"], report["errors"])
    (args.out / "qa-scenes.json").write_text(json.dumps(report, indent=2, ensure_ascii=False))
    count = sum(row[1] for row in report["checks"])
    print(count, "/", len(report["checks"]))
    if count != len(report["checks"]):
        raise SystemExit(1)


if __name__ == "__main__":
    run()
