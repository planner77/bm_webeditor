"""BM Solo #34. Default is offline static validation. --run uses a disposable Docker project."""
import argparse
import base64
import hashlib
import json
import os
import runpy
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import sys
import urllib.error
import urllib.request
import yaml

ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT / "solo"
COMPOSE = HERE / "compose.yaml"
AI_CASES = runpy.run_path(str(HERE / "tests/ai/compose.py"))
RUNTIME = {"server.mjs", "database.mjs", "store.mjs", "context.mjs", "ai.mjs", "budget.mjs", "tool-schema.mjs", "tools.mjs", "related.mjs", "profiles.mjs",
           "backup.mjs", "images.mjs", "extensions.mjs", "content.mjs", "schema.mjs", "protocol.mjs", "index.html", "style.css"}


def static_checks():
    spec = yaml.safe_load(COMPOSE.read_text())
    app = spec["services"]["solo"]
    assert app["user"] == "1000:1000" and app["read_only"]
    assert app["pull_policy"] == "never" and app["cap_drop"] == ["ALL"]
    assert app["ports"] == ["127.0.0.1:${PORT:-8310}:8310"]
    assert app["volumes"] == ["data:/data", "backups:/backups"]
    assert app["environment"]["DATA_DIR"] == "/data"
    assert app["environment"]["DB_DRIVER"] == "${DB_DRIVER-sqlite}"
    assert app["environment"]["SOLO_READ_ONLY"] == "${SOLO_READ_ONLY-0}"
    for name in AI_CASES["LLM_VARS"]:
        assert app["environment"][name] in (f"${{{name}-}}", f"${{{name}:-}}")
    assert "build" not in app and "env_file" not in app
    recipe = (HERE / "Dockerfile").read_text()
    assert recipe.count("@sha256:") == 2 and "/readyz" in recipe
    allow = (HERE / "Dockerfile.dockerignore").read_text().splitlines()
    assert allow[:4] == ["**", "!LICENSE", "!solo/", "solo/**"]
    files = RUNTIME | {"test.mjs", "build.mjs", "describe.mjs", "package.json", "package-lock.json", "app.jsx"}
    files |= {"editor/" + name for name in ("proposal-preview.jsx", "proposal.mjs", "evidence.jsx", "adapter.mjs", "commands.mjs", "assistant.jsx", "selection.mjs", "files.mjs", "labels.mjs", "screen.jsx", "start.mjs", "surface.jsx", "table.mjs")}
    assert "COPY solo/editor ./editor" in recipe
    files |= {"document/" + name for name in (
        "views/index.mjs", "views/json.mjs", "model/index.mjs", "model/structure.mjs", "schema/bm-v1.schema.json", "schema/bm-v2.schema.json",
        "markdown/index.mjs", "markdown/from-mdast.mjs", "markdown/to-mdast.mjs")}
    assert "COPY solo/document ./document" in recipe
    assert set(allow[4:]) == {"!solo/" + f for f in files}
    for name in files:
        assert (HERE / name).is_file()
    for name in RUNTIME:
        assert "/build/" + name in recipe
    print("PASS static Docker inputs and Compose assertions", flush=True)


def integration(existing_image, v12=False, windows=False):
    if not shutil.which('docker'):
        sys.exit('BLOCKED: Docker CLI unavailable. Run on the local Docker host.')
    project = "bm-check-" + secrets.token_hex(10)
    image = existing_image or "bm-solo:" + project
    original, restored, backups = [project + s for s in ("-data", "-restored", "-backups")]
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = str(sock.getsockname()[1])
    origin = "http://127.0.0.1:" + port
    # Ignore production interpolation, origin, model credentials and override files.
    env = {k: v for k, v in os.environ.items() if not k.startswith(("COMPOSE_", "SOLO_", "LLM_", "AI_"))}
    env.update(SOLO_IMAGE=image, SOLO_DATA_VOLUME=original, SOLO_BACKUP_VOLUME=backups,
               PUBLIC_ORIGIN=origin, OWNER_PASSWORD=secrets.token_urlsafe(), DB_DRIVER="sqlite", PORT=port)
    def compose(*args, capture=False, input=None, env_file=os.devnull, override=None, overlay_env=None):
        prefix = ["docker", "compose", "--env-file", str(env_file), "-p", project, "-f", str(COMPOSE)]
        if override is not None:
            prefix += ["-f", str(override)]
        return subprocess.run(prefix + list(args), env={**env, **(overlay_env or {})}, cwd=ROOT,
                              text=True, check=True, input=input,
                              stdout=subprocess.PIPE if capture else None,
                              stderr=subprocess.STDOUT if args[0] == "logs" else None).stdout

    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    cookie = ""

    def api(op, *, authenticated=True, **data):
        req = urllib.request.Request(origin + "/api", json.dumps(dict(op=op, **data)).encode(),
              {"Content-Type": "application/json", "Origin": origin, "Cookie": cookie if authenticated else ""})
        with opener.open(req, timeout=10) as res:
            return json.load(res), res.headers.get("Set-Cookie", "").split(";")[0]

    def fetch_asset(path):
        with opener.open(origin + path, timeout=10) as res:
            return res.read().decode()

    def expect_revoked(link, **version):
        try:
            api("read", key=link["key"], **version)
        except urllib.error.HTTPError as exc:
            assert exc.code == 404
        else:
            raise AssertionError("revoked share still accessible")

    containers = set()

    def start(**compose_options):
        nonlocal cookie
        compose("up", "-d", "--force-recreate", "--pull", "never", "--wait", "--wait-timeout", "90", **compose_options)
        cid = compose("ps", "-q", "solo", capture=True, **compose_options).strip()
        assert cid and cid not in containers
        containers.add(cid)
        # Limit inspect to non-sensitive runtime facts. Never collect Config.Env.
        fmt = "{{.Image}} {{.State.Health.Status}} {{.HostConfig.ReadonlyRootfs}} {{.RestartCount}}"
        facts = subprocess.check_output(["docker", "inspect", "-f", fmt, cid], text=True)
        assert facts.split() == [image_id, "healthy", "true", "0"]
        # The minimal runtime has no shell or coreutils.
        compose("exec", "-T", "solo", "node", "-e", """
            const assert = require('node:assert/strict')
            assert.equal(process.getuid(), 1000)
            assert.equal(process.getgid(), 1000)
            for (const dir of ['/data', '/backups']) {
              const {uid, gid, mode} = require('node:fs').statSync(dir)
              assert.deepEqual([uid, gid, mode & 0o777], [1000, 1000, 0o700])
            }
        """, **compose_options)
        _, cookie = api("login", password=env["OWNER_PASSWORD"])
        assert cookie

    compose("config", "--quiet")
    # An explicit empty or unsupported value must reach the same validation as the CLI.
    for invalid in ("", "postgresql"):
        env["DB_DRIVER"] = invalid
        spec = json.loads(compose("config", "--format", "json", capture=True))
        assert spec["services"]["solo"]["environment"]["DB_DRIVER"] == invalid
    env["DB_DRIVER"] = "sqlite"
    print("Temporary project:", project, flush=True)
    if not existing_image:
        subprocess.run(["docker", "build", "--platform", "linux/amd64", "-f", "solo/Dockerfile",
                        "-t", image, "."], cwd=ROOT, check=True)
    image_id = subprocess.check_output(["docker", "image", "inspect", "-f", "{{.Id}}", image],
                                       text=True).strip()
    print("Local image ID:", image_id, flush=True)
    # Compare with the exact bundle exercised by browser.py in the preceding verification.
    files = sorted(RUNTIME | {"dist/app.js", "dist/codec.mjs", "dist/ai-schema.mjs", "dist/licenses.txt", "LICENSE"})
    hashes = subprocess.check_output(["docker", "run", "--rm", "--read-only", "--network", "none",
                                      "--cap-drop", "ALL", image_id, "node", "-e", """
        const fs = require('node:fs')
        const files = fs.readdirSync('.', {recursive:true}).filter(f => fs.statSync(f).isFile()).sort()
        require('node:assert/strict').deepEqual(files, process.argv.slice(1))
        for (const file of process.argv.slice(1)) {
          const bytes = require('node:fs').readFileSync(file)
          console.log(require('node:crypto').hash('sha256', bytes))
        }
    """, *files], text=True)
    expected = []
    for name in files:
        path = (ROOT if name == "LICENSE" else HERE) / name
        expected.append(hashlib.sha256(path.read_bytes()).hexdigest())
    assert hashes.splitlines() == expected, "image differs from local runtime, run node verify.mjs first"
    print("PASS image and local runtime SHA256 match", len(files), flush=True)
    subprocess.run([sys.executable, "tests/integration/install.py", image], cwd=HERE, check=True)
    subprocess.run([sys.executable, "tests/integration/upgrade.py", image], cwd=HERE, check=True)
    subprocess.run(["docker", "run", "--rm", "--read-only", "--network", "none", "--cap-drop", "ALL",
                    "--tmpfs", "/data:uid=1000,gid=1000,mode=0700",
                    "--tmpfs", "/tiny:uid=1000,gid=1000,mode=0700,size=4096", image_id, "node", "--input-type=module", "-e", """
        import {site} from './server.mjs'
        import {copyDatabase} from './backup.mjs'
        import {readdirSync,statfsSync} from 'node:fs'
        import {once} from 'node:events'
        import assert from 'node:assert/strict'
        const origin='http://127.0.0.1:8310'
        const server=site({PUBLIC_ORIGIN:origin,OWNER_PASSWORD:crypto.randomUUID(),DATA_DIR:'/data'})
        server.listen(8310,'127.0.0.1')
        await once(server,'listening')
        assert.equal((await fetch(origin+'/readyz')).status,200)
        const space=statfsSync('/tiny')
        assert.equal(space.blocks*space.bsize,4096)
        await assert.rejects(copyDatabase('/data/solo.db','/tiny/backup'),{code:'ENOSPC'})
        assert.deepEqual(readdirSync('/tiny'),[])
        assert.equal((await fetch(origin+'/readyz')).status,200)
        server.close()
    """], check=True)
    print("PASS isolated runtime without network and full backup disk", flush=True)
    # Only remove uniquely named, test-owned resources after successful verification.
    subprocess.run([sys.executable, "tests/migration/images.py", image_id], cwd=HERE, check=True)
    start()
    doc, _ = api("create", title="fixture", tags="check", parent=None, body="saved")
    link, _ = api("share", id=doc["id"], rev=doc["rev"])
    latest, _ = api("save", **{**doc, "body": "second"})
    model = json.loads((HERE / "tests/model/adr.json").read_text())
    rich = dict(kind="rich", document=model)
    seed, _ = api("create", parent=None, title="conversion", tags="", body="# Example")
    save = dict(protocolVersion=2, requestId="convert", id=seed["id"], baseRev=1,
                parent=None, title="rich", tags="", content=rich, convert=True)
    saved, _ = api("save", **save)
    assert saved["rev"] == 2 and saved["content"] == rich
    r1 = json.loads((HERE / "tests/model/r1.json").read_text())
    sample, _ = api("create", protocolVersion=2, requestId="file", title=r1["title"], tags="",
                    content=r1["content"], assets=r1["assets"], parent=None)
    public, _ = api("share", protocolVersion=2, id=sample["id"], rev=1)
    ticket = dict(draftKey="doc_"+str(sample["id"]), session="docker", seq=1)
    api("draft", protocolVersion=2, ticket=ticket, baseRev=1,
        change=dict(title="draft", tags="", parent=None, content=rich))
    # Immutable local raster has to survive recreation AND disaster restore.
    pixel = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGMQc7P5DwACpgGYJJl/ugAAAABJRU5ErkJggg==")
    upload = urllib.request.Request(origin+"/images", pixel,
        {"Content-Type":"image/png", "Origin":origin, "Cookie":cookie})
    with opener.open(upload, timeout=10) as response:
        asset = json.load(response)
    blocks = [dict(type="image", id="fig", assetId=asset["id"], alt="pixel", caption="local")]
    picture, _ = api("create", protocolVersion=2, requestId="picture", title="picture", tags="", parent=None,
        content=dict(kind="rich", document=dict(format="bm.document", schemaVersion=1, blocks=blocks)), assets=[asset])

    def check_picture():
        assert api("get", protocolVersion=2, id=picture["id"])[0]["assets"] == [asset]
        request = urllib.request.Request(origin+"/images/"+asset["id"], headers={"Cookie":cookie})
        with opener.open(request, timeout=10) as response:
            assert response.read() == pixel
    start()
    check_picture()
    assert api("read", protocolVersion=2, key=public["key"])[0]["display"][2]["rows"][0]["cells"][0]["rowspan"] == 2
    assert api("drafts", protocolVersion=2)[0][0]["seq"] == 1
    assert api("save", **save)[0] == saved
    assert api("get", protocolVersion=2, id=seed["id"])[0]["content"] == rich
    restore = dict(protocolVersion=2, requestId="restore", id=seed["id"], baseRev=2, version=1)
    back, _ = api("restore", **restore)
    assert back["rev"] == 3 and back["content"] == {"kind":"markdown", "source":"# Example"}
    assert api("get", id=doc["id"])[0] == latest
    assert api("read", key=link["key"])[0]["body"] == "saved"
    print("PASS recreation, latest revision and shared snapshot", flush=True)
    def snapshot():
        return [
            api("get", id=doc["id"])[0],
            api("version", id=doc["id"], version=1)[0],
            api("history", id=doc["id"])[0],
            api("read", key=link["key"], authenticated=False)[0],
            api("get", protocolVersion=2, id=sample["id"])[0],
            api("read", protocolVersion=2, key=public["key"], authenticated=False)[0],
            api("drafts", protocolVersion=2)[0],
        ]

    AI_CASES["verify_ai_compose"](compose, start, api, fetch_asset, snapshot)
    compose("exec", "-T", "solo", "node", "backup.mjs", "backup", "/backups/test.db")
    compose("down")
    env["SOLO_DATA_VOLUME"] = restored
    compose("run", "--rm", "-T", "--no-deps", "solo", "node", "backup.mjs", "restore", "/backups/test.db")
    start()
    assert api("get", id=doc["id"])[0] == latest
    assert api("restore", **restore)[0] == back and api("save", **save)[0] == saved
    assert len(api("history", id=seed["id"])[0]) == 3
    assert len(api("history", id=doc["id"])[0]) == 2
    assert api("version", id=doc["id"], version=1)[0]["body"] == "saved"
    expect_revoked(link)
    assert api("get", protocolVersion=2, id=sample["id"])[0]["assets"] == r1["assets"]
    assert api("drafts", protocolVersion=2)[0][0]["change"]["title"] == "draft"
    expect_revoked(public, protocolVersion=2)
    new_link, _ = api("share", id=latest["id"], rev=latest["rev"])
    assert api("read", key=new_link["key"])[0]["body"] == "second"
    api("revoke", id=doc["id"])
    expect_revoked(new_link)
    updated, _ = api("save", **{**latest, "body": "after restore"})
    start()
    check_picture()
    assert api("get", id=doc["id"])[0] == updated
    expect_revoked(link)
    expect_revoked(new_link)
    print("PASS fresh volume restore, history, revoke, write and recreation", flush=True)
    compose("down")
    subprocess.run(["docker", "volume", "rm", original, restored, backups], check=True)
    if v12:
        scripts = ["v12.py", *(["windows.py"] if windows else []), "perf.py"]
        for script in scripts:
            subprocess.run([sys.executable, "tests/integration/"+script, image_id], cwd=HERE, check=True)
    print("PASS Docker smoke. Verified local image:", image)


if __name__ == "__main__":
    if not __debug__:
        sys.exit("Python assertions must be enabled")
    parser = argparse.ArgumentParser()
    parser.add_argument("--run", action="store_true")
    parser.add_argument("--image", help="test an already built or pulled local image without rebuilding")
    parser.add_argument("--v12", action="store_true", help="also rehearse both rollbacks and measure 3+30")
    parser.add_argument("--windows", action="store_true", help="use isolated Chrome and Edge profiles on Windows via WSL")
    args = parser.parse_args()
    if (args.windows and not args.v12) or (args.v12 and not args.run):
        parser.error("--windows requires --v12 and --v12 requires --run")
    if args.image and not args.run:
        parser.error("--image requires --run")
    static_checks()
    if args.run:
        integration(args.image, args.v12, args.windows)
