const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const vm = require("node:vm");

async function main() {
  const root = path.resolve(__dirname, "..");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "retell-sdk-package-"));
  try {
    const [packed] = JSON.parse(execFileSync("npm", [
      // Packs the dist `npm run check` just built instead of letting prepare rebuild it.
      "pack", "--json", "--ignore-scripts", "--pack-destination", temp,
    ], { cwd: root, encoding: "utf8" }));
    const pkg = require(path.join(root, "package.json"));
    const files = new Set(packed.files.map((file) => file.path));
    for (const field of ["main", "module", "unpkg", "types"]) {
      assert.ok(files.has(pkg[field]), `Package is missing ${field}: ${pkg[field]}`);
    }
    fs.writeFileSync(path.join(temp, "package.json"), JSON.stringify({ private: true }));
    execFileSync("npm", [
      "install", path.join(temp, packed.filename), "--ignore-scripts",
      "--no-audit", "--no-fund", "--package-lock=false",
    ], { cwd: temp, stdio: "inherit" });
    const installed = path.join(temp, "node_modules", pkg.name);
    assert.ok(!fs.existsSync(path.join(temp, "node_modules", "livekit-client")), "livekit-client was installed");
    for (const file of files) {
      if (!/^dist\/.*\.m?js$/.test(file)) continue;
      const code = fs.readFileSync(path.join(installed, file), "utf8");
      assert.ok(!code.includes("livekit-client"), `${file} references livekit-client`);
    }
    const cjs = require(installed);
    const exportedClasses = [
      "RetellClient", "RetellWebClient", "CallSession", "WebCallSession", "MonitorSession", "RetellApiError",
    ];
    const esmPath = path.join(installed, "dist", "package-check.mjs");
    fs.copyFileSync(path.join(installed, pkg.module), esmPath);
    const esm = await import(pathToFileURL(esmPath).href);
    const sandbox = {
      TextDecoder,
      TextEncoder,
      eventemitter3: require(path.join(temp, "node_modules", "eventemitter3")),
    };
    vm.runInNewContext(fs.readFileSync(path.join(installed, pkg.unpkg), "utf8"), sandbox, {
      filename: pkg.unpkg,
      displayErrors: false,
    });
    for (const [format, exports] of [
      ["CommonJS", cjs], ["ES module", esm], ["UMD", sandbox.retellClientJsSdk],
    ]) {
      for (const name of exportedClasses) {
        assert.equal(typeof exports?.[name], "function", `${format} is missing ${name}`);
      }
      let requests = 0;
      const client = new exports.RetellClient({
        key: "public_key_package_check",
        fetch: async (_url, init) => {
          requests++;
          assert.equal(
            new Headers(init.headers).get("X-Retell-Client-JS-SDK-Version"),
            pkg.version,
            `${format} sends the wrong SDK version`,
          );
          return new Response("{}", { status: 200 });
        },
      });
      await client.stopCall("call_package_check");
      assert.equal(requests, 1, `${format} did not use the configured fetch`);
    }
    await checkServerCreatedCall(sandbox);
    // The listen endpoint rejects calls with no live audio session.
    const requests = [];
    const monitor = new cjs.RetellClient({
      key: "public_key_package_check",
      fetch: async (url) => {
        requests.push(new URL(url).pathname);
        return Response.json({ message: "Call has no live audio session" }, { status: 404 });
      },
    }).monitorCall({ call_id: "call_package_check", transcript: false });
    await assert.rejects(monitor.listen(), { status: 404 });
    await assert.rejects(monitor.takeOver(), { status: 404 });
    assert.equal(monitor.status, "monitoring");
    assert.deepEqual(requests, [
      "/v2/listen-live-call/call_package_check", "/v2/listen-live-call/call_package_check",
    ]);
    fs.writeFileSync(path.join(temp, "consumer.ts"), `
import {
  RetellClient, MonitorSession, WebCallSession, RetellWebClient, RetellClientOptions, StartCallConfig,
} from "${pkg.name}";
const options: RetellClientOptions = { defaultTransport: "gateway" };
const config: StartCallConfig = { accessToken: "token", callId: "call_package_check", transport: "gateway" };
void new RetellWebClient(options).startCall(config);
const client = new RetellClient({ key: "public_key_package_check" });
const monitor: MonitorSession = client.monitorCall({ call_id: "call_package_check" });
const call: WebCallSession = client.createWebCall({ agent_id: "agent_package_check" });
void [monitor, call];
`);
    execFileSync(process.execPath, [
      require.resolve("typescript/bin/tsc"), "--noEmit", "--strict",
      "--target", "es2017", "--module", "commonjs", "--moduleResolution", "node",
      "--lib", "es2017,es2018.promise,dom,dom.iterable", "--skipLibCheck",
      path.join(temp, "consumer.ts"),
    ], { cwd: root, stdio: "inherit" });
    console.log(`Package smoke checks passed for ${pkg.name}@${pkg.version}`);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

async function checkServerCreatedCall(browser) {
  const requests = [];
  const activeMics = new Set();
  let control;
  Object.assign(browser, {
    AbortController, setTimeout, clearTimeout,
    navigator: {
      mediaDevices: {
        async getUserMedia() {
          const track = { stop: () => activeMics.delete(track) };
          activeMics.add(track);
          return { getTracks: () => [track] };
        },
      },
    },
    RTCPeerConnection: class {
      constructor({ iceServers }) {
        assert.equal(iceServers[0].urls, "stun:example.invalid");
      }
      addTrack() {}
      createDataChannel() {
        control = { close() {} };
        return control;
      }
      async createOffer() { return { type: "offer", sdp: "offer" }; }
      async setLocalDescription(offer) { this.localDescription = offer; }
      async setRemoteDescription() {}
      close() {}
    },
    fetch: async (url, init) => {
      requests.push([init.method, new URL(url).pathname]);
      assert.equal(init.headers.Authorization, "Bearer server-token");
      return Response.json({ session_id: "session", sdp: "answer" });
    },
  });
  const client = new browser.retellClientJsSdk.RetellWebClient();
  const events = [];
  for (const name of ["call_started", "call_ended", "update", "node_transition"]) {
    client.on(name, () => events.push(name));
  }
  const start = (callId) => client.startCall({
    transport: "gateway", callId, accessToken: "server-token",
    iceServers: [{ urls: "stun:example.invalid" }],
  });
  await start("server-call");
  assert.deepEqual(events, ["call_started"]);
  control.onmessage({ data: JSON.stringify({ event_type: "node_transition" }) });
  control.onmessage({ data: JSON.stringify({ type: "status", state: "replaced" }) });
  assert.deepEqual(events, ["call_started", "call_ended"]);
  await assert.rejects(client.startCall({
    accessToken: "old", callId: "old-call", transport: "livekit",
  }), /gateway/i);
  await assert.rejects(client.startCall({ accessToken: "old" }), /callId/i);
  assert.deepEqual(requests, [
    ["POST", "/webrtc-proxy/server-call/v1/webrtc/sessions"],
    ["DELETE", "/webrtc-proxy/server-call/v1/webrtc/sessions/session"],
  ]);

  requests.length = 0;
  await start("first");
  let listenerJoin;
  client.once("call_ended", () => {
    listenerJoin = start("from-listener");
  });
  await start("replacement");
  await listenerJoin;
  client.stopCall();
  assert.equal(activeMics.size, 0, "a reentrant start orphaned a microphone");
  assert.deepEqual(requests, [
    ["POST", "/webrtc-proxy/first/v1/webrtc/sessions"],
    ["DELETE", "/webrtc-proxy/first/v1/webrtc/sessions/session"],
    ["POST", "/webrtc-proxy/from-listener/v1/webrtc/sessions"],
    ["DELETE", "/webrtc-proxy/from-listener/v1/webrtc/sessions/session"],
  ]);

  await start("throwing-listener");
  const listenerError = new Error("call_ended listener failed");
  client.once("call_ended", () => {
    throw listenerError;
  });
  assert.throws(() => client.stopCall(), listenerError);
  assert.equal(activeMics.size, 0, "a throwing listener left the microphone active");
  assert.deepEqual(requests.at(-1), [
    "DELETE", "/webrtc-proxy/throwing-listener/v1/webrtc/sessions/session",
  ]);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
