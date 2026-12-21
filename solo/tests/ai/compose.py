"""#51 Compose checks. All requests use the disposable project's loopback fixtures."""

from functools import partial
import json
from pathlib import Path
import secrets
import subprocess
from tempfile import TemporaryDirectory
import urllib.error

LLM_VARS = (
    "LLM_URL", "LLM_MODEL", "LLM_KEY", "LLM_ENABLED", "LLM_PROFILES", "LLM_DEFAULT_PROFILE",
    "LLM_PROVIDER", "LLM_TIMEOUT_MS", "LLM_MAX_OUTPUT_TOKENS", "LLM_TEMPERATURE", "LLM_STREAM",
    *(f"LLM_KEY_{slot}" for slot in range(1, 9)),
)
HTTP = "http://127.0.0.1:8311"
HTTPS = "https://127.0.0.1:8312"
CA_PATH = "/run/solo-test-ca.pem"

MOCK = r"""
const fs = require('node:fs')
const base = '/tmp/solo-ai-'
const tls = JSON.parse(fs.readFileSync(base + 'tls.json', 'utf8'))
for (const [target, port, transport, options] of [
  ['plain', 8311, require('node:http'), {}],
  ['tls', 8312, require('node:https'), tls]
]) {
  transport.createServer(options, async (req, res) => {
    if (req.url === '/ready' && req.method === 'GET') return res.end('ready')
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const payload = JSON.parse(Buffer.concat(chunks).toString())
    fs.appendFileSync(base + 'calls.jsonl', JSON.stringify({
      target, model: payload.model, auth: req.headers.authorization ?? null, path: req.url
    }) + '\n')
    if (JSON.stringify(payload.messages).includes('docker-redirect') && req.url !== '/redirected') {
      res.writeHead(307, {Location: 'http://127.0.0.1:8311/redirected'})
      return res.end()
    }
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({choices:[{message:{content:'docker-answer-' + target}}]}))
  }).listen(port, '127.0.0.1')
}
"""


def profiles_value(models):
    return json.dumps(models, ensure_ascii=False, separators=(",", ":"))


def public(model):
    return {key: model[key] for key in ("id", "label", "supportsTools", "supportsStream")}


def config_cases(plain, tls, legacy, mixed, keys):
    expanded = [plain, tls] + [
        dict(plain, id=f"extra-{slot}", label=f"Extra {slot}", keySlot=slot)
        for slot in range(3, 9)
    ]
    cases = [
        ("disabled", {}, None),
        ("explicit-empty", dict.fromkeys(LLM_VARS, ""), None),
        ("legacy-no-key", legacy, "legacy"),
        ("legacy-key", dict(legacy, LLM_KEY=keys["legacy"]), "legacy"),
        ("forced-off", dict(mixed, LLM_ENABLED="false"), None),
        ("two", mixed, "tls"),
        ("eight", dict(mixed, LLM_PROFILES=profiles_value(expanded),
                       **{f"LLM_KEY_{slot}": keys["plain"] for slot in range(3, 9)}), "tls"),
        ("nine", dict(mixed, LLM_PROFILES=profiles_value(expanded + [
            dict(plain, id="ninth", label="Ninth")
        ])), None),
        ("legacy-partial", {"LLM_MODEL": legacy["LLM_MODEL"]}, None),
        ("mixed", dict(mixed, **legacy), None),
        ("missing-default", dict(mixed, LLM_DEFAULT_PROFILE=""), None),
        ("unknown-default", dict(mixed, LLM_DEFAULT_PROFILE="unknown"), None),
        ("missing-key", dict(mixed, LLM_KEY_2=""), None),
        ("required-but-empty", {"LLM_ENABLED": "true"}, None),
        ("invalid-json", dict(mixed, LLM_PROFILES="["), None),
    ]
    for label, overrides in (
        ("slot-0", {"keySlot": 0}), ("slot-9", {"keySlot": 9}),
        ("slot-string", {"keySlot": "1"}), ("window-below-min", {"contextWindow": 2047}),
        ("window-above-max", {"contextWindow": 1048577}), ("unknown-field", {"apiKey": "fixture"}),
    ):
        cases.append((label, dict(mixed, LLM_PROFILES=profiles_value([dict(plain, **overrides), tls])), None))
    cases.extend([
        ("option-min", dict(mixed, LLM_TIMEOUT_MS="1000", LLM_TEMPERATURE="0",
                            LLM_MAX_OUTPUT_TOKENS="1"), "tls"),
        ("option-max", dict(mixed, LLM_TIMEOUT_MS="180000", LLM_TEMPERATURE="2",
                            LLM_MAX_OUTPUT_TOKENS="32768"), "tls"),
        ("timeout-below-min", dict(mixed, LLM_TIMEOUT_MS="999"), None),
        ("output-above-max", dict(mixed, LLM_MAX_OUTPUT_TOKENS="32769"), None),
        ("temp-above-max", dict(mixed, LLM_TEMPERATURE="2.001"), None),
    ])
    return cases


def write_env(path, settings):
    # Single quotes are literal in both Compose dotenv and Node --env-file.
    assert all("'" not in value and "\n" not in value for value in settings.values())
    source = "".join(f"{name}='{value}'\n" for name, value in settings.items())
    path.write_text(source, encoding="utf-8")
    return source


def check_parsing(work, compose, cases):
    path = work / "matrix.env"
    matrix = []
    for name, settings, default in cases:
        source = write_env(path, settings)
        spec = json.loads(compose("config", "--format", "json", env_file=path, capture=True))
        # Compose escapes dollars when serializing a reusable config file.
        resolved = {key: spec["services"]["solo"]["environment"][key].replace("$$", "$") for key in LLM_VARS}
        assert resolved == {key: settings.get(key, "") for key in LLM_VARS}, name
        matrix.append(dict(name=name, source=source, resolved=resolved, default=default))
    compose("exec", "-T", "solo", "node", "--input-type=module", "-e", """
        import assert from 'node:assert/strict'
        import {spawnSync} from 'node:child_process'
        import {readFileSync, writeFileSync} from 'node:fs'
        import {profiles} from './profiles.mjs'
        const path = '/tmp/solo-ai-matrix.env'
        for (const {name, source, resolved, default: expected} of JSON.parse(readFileSync(0, 'utf8'))) {
          writeFileSync(path, source, {mode:0o600})
          const test = spawnSync(process.execPath, ['--env-file=' + path, '--input-type=module', '-e', `
            import {profiles} from './profiles.mjs'
            const config = profiles(process.env)
            console.log(JSON.stringify({
              env: Object.fromEntries(process.argv.slice(1).map(k => [k, process.env[k] ?? ''])),
              id: config?.defaultProfileId ?? null
            }))
          `, ...Object.keys(resolved)], {env:{}, encoding:'utf8'})
          assert.equal(test.status, 0, name)
          const {env, id} = JSON.parse(test.stdout)
          assert.ok(JSON.stringify(env) === JSON.stringify(resolved), name + ' dotenv mismatch')
          assert.equal(id, expected, name + ' Node profile')
          assert.deepEqual(profiles(resolved), profiles(env), name + ' Compose profile')
        }
    """, input=json.dumps(matrix))
    print(f"PASS AI01-01 Compose and Node dotenv/config over {len(cases)} cases", flush=True)


def start_mock(compose, tls):
    compose("exec", "-T", "solo", "node", "-e", """
        const fs = require('node:fs')
        fs.writeFileSync('/tmp/solo-ai-tls.json', fs.readFileSync(0), {mode:0o600})
    """, input=json.dumps(tls))
    compose("exec", "-d", "solo", "node", "-e", MOCK)
    compose("exec", "-T", "solo", "node", "-e", """
        const net = require('node:net')
        const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
        const listening = port => new Promise(resolve => {
          const socket = net.connect(port, '127.0.0.1')
          socket.on('connect', () => {socket.destroy();resolve(true)})
          socket.on('error', () => resolve(false))
        })
        ;(async () => {
          for (let i=0; i<100; i++) {
            if ((await listening(8311)) && (await listening(8312))) return
            await wait(50)
          }
          throw Error('Docker LLM fixtures failed to listen')
        })()
    """)


def verify_ai_compose(compose, start, api, fetch_asset, snapshot):
    plain = dict(id="plain", label='일반 "fixture" $DOLLAR', url=HTTP + "/completions",
                 model="docker-plain-model", contextWindow=65536, supportsTools=False,
                 supportsStream=False, keySlot=1)
    tls = dict(id="tls", label="내부 CA", url=HTTPS + "/completions",
               model="docker-tls-model", contextWindow=65536, supportsTools=True,
               supportsStream=False, keySlot=2)
    keys = {key: f"docker-{key}-{secrets.token_hex(12)}" for key in ("plain", "tls", "legacy")}
    legacy = {"LLM_URL": plain["url"], "LLM_MODEL": "docker-legacy-model"}
    mixed = dict(LLM_ENABLED="true", LLM_PROFILES=profiles_value([plain, tls]),
                 LLM_DEFAULT_PROFILE="tls", LLM_KEY_1=keys["plain"], LLM_KEY_2=keys["tls"])
    markers = [HTTP, HTTPS, *keys.values()]
    payload = dict(protocolVersion=2, aiVersion=1, body="synthetic Markdown", prompt="summarize")

    def clean(value):
        serialized = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)
        assert all(marker not in serialized for marker in markers), "model connection detail leaked"

    def request(op, **data):
        result, _ = api(op, **data)
        clean(result)
        return result

    def denied(code, op, **data):
        try:
            request(op, **data)
        except urllib.error.HTTPError as exc:
            assert exc.code == code, f"{op}: expected HTTP {code}, got {exc.code}"
            with exc:
                body = json.load(exc)
            clean(body)
            assert "profiles" not in body and "defaultProfileId" not in body
        else:
            raise AssertionError(f"{op}: expected HTTP {code}")

    def status(models=None, default=None, model=None, read_only=False):
        ops = ("status",) if read_only else ("status", "workspace")
        for op in ops:
            result = request(op, protocolVersion=2)
            assert result["model"] == model, op
            if models:
                assert result["defaultProfileId"] == default, op
                listed = result["profiles"]
                assert len(listed) == len(models), op
                assert {item["id"]: item for item in listed} == {item["id"]: item for item in models}, op
            else:
                assert "profiles" not in result and "defaultProfileId" not in result, op
        original = request("status")
        assert "profiles" not in original and "defaultProfileId" not in original

    def captured(container, expected):
        output = container("exec", "-T", "solo", "node", "-e", """
            const fs = require('node:fs')
            const path = '/tmp/solo-ai-calls.jsonl'
            if (fs.existsSync(path)) process.stdout.write(fs.readFileSync(path))
        """, capture=True)
        records = [json.loads(line) for line in output.splitlines()]
        assert records == expected, "wrong model, endpoint, credential or request count"
        clean(container("logs", "--no-color", capture=True))

    def call(target, model, key):
        return dict(target=target, model=model, auth="Bearer " + key if key else None,
                    path="/completions")

    def answer(target, **data):
        assert request("assist", **data)["answer"] == "docker-answer-" + target

    status()
    denied(503, "assist", **payload)
    baseline = snapshot()
    with TemporaryDirectory(prefix="bm-ai-compose-") as dirname:
        work = Path(dirname)
        check_parsing(work, compose, config_cases(plain, tls, legacy, mixed, keys))
        cert, key = work / "synthetic-ca.pem", work / "synthetic-tls.key"
        subprocess.run([
            "openssl", "req", "-x509", "-newkey", "rsa:2048", "-sha256", "-nodes", "-days", "1",
            "-subj", "/CN=BM Solo Compose Test", "-addext", "subjectAltName=IP:127.0.0.1",
            "-addext", "basicConstraints=critical,CA:TRUE", "-keyout", str(key), "-out", str(cert),
        ], check=True, capture_output=True)
        tls_material = dict(cert=cert.read_text(), key=key.read_text())
        cert.chmod(0o444)
        override = work / "ca.yaml"
        override.write_text(json.dumps({"services": {"solo": {
            "environment": {"NODE_EXTRA_CA_CERTS": CA_PATH},
            "volumes": [{"type": "bind", "source": str(cert), "target": CA_PATH, "read_only": True,
                         "bind": {"create_host_path": False}}],
        }}}))
        dotenv = work / "case.env"

        def recreate(settings, ca=False, read_only=False):
            write_env(dotenv, settings)
            options = dict(env_file=dotenv, override=override if ca else None)
            if read_only:
                options["overlay_env"] = {"SOLO_READ_ONLY": "1"}
            start(**options)
            container = partial(compose, **options)
            start_mock(container, tls_material)
            return container

        legacy_meta = [dict(id="legacy", label=legacy["LLM_MODEL"], supportsTools=False,
                            supportsStream=False)]
        container = recreate(legacy)
        status(legacy_meta, "legacy", legacy["LLM_MODEL"])
        answer("plain", body=payload["body"], prompt=payload["prompt"])
        captured(container, [call("plain", legacy["LLM_MODEL"], None)])
        assert snapshot() == baseline

        container = recreate(mixed)
        status([public(plain), public(tls)], "tls", tls["label"])
        denied(502, "assist", **payload)
        captured(container, [])
        answer("plain", **payload, profileId="plain")
        captured(container, [call("plain", plain["model"], keys["plain"])])
        assert snapshot() == baseline

        container = recreate(mixed, ca=True)
        spec = json.loads(container("config", "--format", "json", capture=True))
        volumes = spec["services"]["solo"]["volumes"]
        assert any(v["target"] == CA_PATH and v["read_only"] and v["type"] == "bind" for v in volumes)
        container("exec", "-T", "solo", "node", "-e", r"""
            const assert = require('node:assert/strict')
            const fs = require('node:fs')
            const ca = process.env.NODE_EXTRA_CA_CERTS
            assert.equal(ca, '/run/solo-test-ca.pem')
            assert.ok(fs.readFileSync(ca, 'utf8').includes('BEGIN CERTIFICATE'))
            const mount = fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n')
              .map(line => line.split(' ')).find(parts => parts[4] === ca)
            assert.ok(mount?.[5].split(',').includes('ro'))
        """)
        status([public(plain), public(tls)], "tls", tls["label"])
        denied(401, "status", protocolVersion=2, authenticated=False)
        denied(401, "assist", **payload, authenticated=False)
        denied(422, "assist", **payload, profileId="unknown")
        denied(400, "assist", **payload, url=HTTPS)
        for path in ("/", "/app.js"):
            clean(fetch_asset(path))
        captured(container, [])
        answer("tls", **payload)
        captured(container, [call("tls", tls["model"], keys["tls"])])
        answer("plain", **payload, profileId="plain")
        denied(502, "assist", **dict(payload, prompt="docker-redirect"), profileId="tls")
        captured(container, [call("tls", tls["model"], keys["tls"]),
                             call("plain", plain["model"], keys["plain"]),
                             call("tls", tls["model"], keys["tls"])])
        assert snapshot() == baseline

        container = recreate(mixed, ca=True, read_only=True)
        status(read_only=True)
        denied(403, "workspace", protocolVersion=2)
        denied(403, "assist", **payload)
        captured(container, [])

        container = recreate(dict(mixed, **legacy))
        status()
        denied(503, "assist", **payload)
        assert snapshot() == baseline
        doc = request("create", title="invalid config still writes", tags="", parent=None, body="saved")
        captured(container, [])

        container = recreate(dict(legacy, LLM_KEY=keys["legacy"]))
        status(legacy_meta, "legacy", legacy["LLM_MODEL"])
        answer("plain", **payload)
        captured(container, [call("plain", legacy["LLM_MODEL"], keys["legacy"])])
        assert snapshot() == baseline
        assert request("get", id=doc["id"]) == doc
    print("PASS AI01-02, AI01-04 and I4 isolated Compose routing, CA and data continuity", flush=True)
