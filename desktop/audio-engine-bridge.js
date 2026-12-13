"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const MAX_LINE_BYTES = 1024 * 1024;
const REQUEST_TIMEOUT_MS = 5000;

function resolveAudioEnginePath({ app, isPackaged }) {
  const executable = process.platform === "win32" ? "DRIX-Audio-Engine.exe" : "DRIX-Audio-Engine";
  const root = isPackaged
    ? path.join(process.resourcesPath, "audio-engine")
    : path.join(__dirname, "native", "audio-engine", "bin");
  return path.join(root, executable);
}

function createAudioEngineBridge({ app, onStatus = () => {} }) {
  let child = null;
  let stdoutBuffer = "";
  let nextId = 1;
  const pending = new Map();
  let ready = false;

  function publish(status, detail) {
    onStatus({ status, detail: String(detail || "").slice(0, 500), at: new Date().toISOString() });
  }

  function settle(id, result) {
    const entry = pending.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    pending.delete(id);
    entry.resolve(result);
  }

  function handleMessage(message) {
    if (!message || typeof message !== "object") return;
    if (message.type === "ready") {
      ready = true;
      publish("ready", message.message || "Native audio engine ready.");
      return;
    }
    if (message.type === "status") {
      publish(String(message.status || "info"), message.message || "");
      return;
    }
    if (Number.isInteger(message.id)) settle(message.id, message);
  }

  function consumeStdout(chunk) {
    stdoutBuffer += chunk.toString("utf8");
    if (Buffer.byteLength(stdoutBuffer, "utf8") > MAX_LINE_BYTES) {
      publish("error", "Native audio engine sent an oversized protocol message.");
      void stop();
      return;
    }
    let newline;
    while ((newline = stdoutBuffer.indexOf("\n")) !== -1) {
      const line = stdoutBuffer.slice(0, newline).trim();
      stdoutBuffer = stdoutBuffer.slice(newline + 1);
      if (!line) continue;
      try { handleMessage(JSON.parse(line)); }
      catch { publish("error", "Native audio engine returned invalid JSON."); }
    }
  }

  async function start() {
    if (child && !child.killed) return { ok: ready, error: ready ? undefined : "Native audio engine is still starting." };
    const binary = resolveAudioEnginePath({ app, isPackaged: app.isPackaged });
    if (!fs.existsSync(binary)) {
      return {
        ok: false,
        unavailable: true,
        error: "Native audio engine is not installed in this package yet (the executable is not included in this milestone). The existing Web Audio console remains available."
      };
    }
    return await new Promise(resolve => {
      let settled = false;
      child = spawn(binary, ["--stdio"], { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
      stdoutBuffer = "";
      ready = false;
      const timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve({ ok: false, error: "Native audio engine did not complete its startup handshake." });
        void stop();
      }, 10000);
      child.stdout.on("data", consumeStdout);
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", data => publish("diagnostic", data.trim()));
      child.once("error", error => {
        clearTimeout(timeout);
        if (!settled) { settled = true; resolve({ ok: false, error: error.message }); }
        publish("error", error.message);
      });
      child.once("close", (code, signal) => {
        ready = false;
        child = null;
        for (const id of pending.keys()) settle(id, { ok: false, error: "Native audio engine exited." });
        publish("stopped", `Native audio engine exited (code ${code ?? "unknown"}${signal ? `, ${signal}` : ""}).`);
        if (!settled) {
          clearTimeout(timeout);
          settled = true;
          resolve({ ok: false, error: "Native audio engine exited before becoming ready." });
        }
      });
      const checkReady = () => {
        if (!settled && ready) {
          clearTimeout(timeout);
          settled = true;
          resolve({ ok: true });
        }
      };
      const priorStatus = onStatus;
      // The ready event is processed synchronously by consumeStdout.
      const poll = setInterval(() => {
        if (ready) { clearInterval(poll); checkReady(); }
        if (!child) clearInterval(poll);
      }, 20);
      void priorStatus;
    });
  }

  async function request(command, args = {}) {
    if (!ready || !child?.stdin?.writable) return { ok: false, error: "Native audio engine is not running." };
    const id = nextId++;
    return await new Promise(resolve => {
      const timer = setTimeout(() => {
        pending.delete(id);
        resolve({ ok: false, error: "Native audio engine request timed out." });
      }, REQUEST_TIMEOUT_MS);
      pending.set(id, { resolve, timer });
      try {
        child.stdin.write(JSON.stringify({ id, command, args }) + "\n");
      } catch (error) {
        clearTimeout(timer);
        pending.delete(id);
        resolve({ ok: false, error: error instanceof Error ? error.message : "Unable to send engine command." });
      }
    });
  }

  async function stop() {
    const current = child;
    if (!current) { ready = false; return { ok: true }; }
    ready = false;
    try { if (current.stdin.writable) current.stdin.write(JSON.stringify({ command: "shutdown", args: {} }) + "\n"); } catch {}
    const killTimer = setTimeout(() => { if (child === current) { try { current.kill("SIGTERM"); } catch {} } }, 1500);
    current.once("close", () => clearTimeout(killTimer));
    return { ok: true };
  }

  function getStatus() {
    return { running: !!child && !child.killed, ready };
  }

  return { start, request, stop, getStatus };
}

module.exports = { createAudioEngineBridge, resolveAudioEnginePath };
