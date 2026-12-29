const RTC_CONFIG = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

function safeName(value) {
  return String(value || "Player").replace(/[<>\\u0000-\\u001f]/g, "").trim().slice(0, 16) || "Player";
}

function waitForIceGathering(pc, timeoutMs = 15000) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise(resolve => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", check);
      resolve();
    };
    const check = () => {
      if (pc.iceGatheringState === "complete") finish();
    };
    const timer = setTimeout(finish, timeoutMs);
    pc.addEventListener("icegatheringstatechange", check);
  });
}

function parseSignal(raw, expectedType) {
  let data;
  try {
    data = JSON.parse(String(raw || ""));
  } catch {
    throw new Error("Код подключения повреждён: это не JSON.");
  }
  if (!data || data.version !== 1 || data.type !== expectedType || typeof data.sdp !== "string" || data.sdp.length > 200000) {
    throw new Error("Неверный код подключения или несовместимая версия.");
  }
  return data;
}

export class MultiplayerClient extends EventTarget {
  constructor() {
    super();
    this.pc = null;
    this.channel = null;
    this.id = globalThis.crypto?.randomUUID?.() || `p-${Math.random().toString(36).slice(2)}`;
    this.name = "Player";
    this.connected = false;
    this.joined = false;
    this.peers = new Map();
    this.lastSent = 0;
  }

  _reset() {
    this.disconnect();
    this.id = globalThis.crypto?.randomUUID?.() || `p-${Math.random().toString(36).slice(2)}`;
  }

  _createPeerConnection() {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    this.pc = pc;
    pc.addEventListener("connectionstatechange", () => {
      if (pc !== this.pc) return;
      if (pc.connectionState === "failed") {
        this.dispatchEvent(new CustomEvent("connection-error", { detail: { message: "P2P-соединение не удалось. Попробуйте другую сеть." } }));
      }
      if (pc.connectionState === "disconnected" || pc.connectionState === "closed") this._markDisconnected();
    });
    pc.addEventListener("datachannel", event => this._attachChannel(event.channel));
    return pc;
  }

  _attachChannel(channel) {
    this.channel = channel;
    channel.addEventListener("open", () => {
      if (channel !== this.channel) return;
      this.connected = true;
      this.joined = true;
      channel.send(JSON.stringify({ type: "hello", id: this.id, name: this.name }));
      this.dispatchEvent(new Event("connected"));
    });
    channel.addEventListener("message", event => {
      if (channel === this.channel) this._onMessage(event.data);
    });
    channel.addEventListener("close", () => {
      if (channel === this.channel) this._markDisconnected();
    });
    channel.addEventListener("error", () => {
      this.dispatchEvent(new CustomEvent("connection-error", { detail: { message: "Ошибка P2P-канала." } }));
    });
  }

  _onMessage(raw) {
    let message;
    try { message = JSON.parse(raw); } catch { return; }
    if (message.type === "hello" || message.type === "state") {
      if (typeof message.id !== "string" || message.id === this.id) return;
      const previous = this.peers.get(message.id) || {};
      this.peers.set(message.id, {
        ...previous,
        ...message,
        name: safeName(message.name || previous.name || "Player")
      });
      this.dispatchEvent(new Event("players-changed"));
    } else if (message.type === "ping") {
      this._send({ type: "pong" });
    }
  }

  _send(payload) {
    if (!this.channel || this.channel.readyState !== "open") return false;
    try {
      this.channel.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  _markDisconnected() {
    this.connected = false;
    this.joined = false;
    this.peers.clear();
    this.dispatchEvent(new Event("disconnected"));
    this.dispatchEvent(new Event("players-changed"));
  }

  async createOffer(name = "Player") {
    if (typeof RTCPeerConnection === "undefined") throw new Error("Этот браузер не поддерживает WebRTC.");
    this._reset();
    this.name = safeName(name);
    this.dispatchEvent(new Event("connecting"));
    const pc = this._createPeerConnection();
    const channel = pc.createDataChannel("platwfc-game", { ordered: true });
    this._attachChannel(channel);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitForIceGathering(pc);
    return JSON.stringify({ version: 1, type: "offer", sdp: pc.localDescription.sdp });
  }

  async acceptOffer(raw, name = "Player") {
    if (typeof RTCPeerConnection === "undefined") throw new Error("Этот браузер не поддерживает WebRTC.");
    const offer = parseSignal(raw, "offer");
    this._reset();
    this.name = safeName(name);
    this.dispatchEvent(new Event("connecting"));
    const pc = this._createPeerConnection();
    await pc.setRemoteDescription({ type: "offer", sdp: offer.sdp });
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitForIceGathering(pc);
    return JSON.stringify({ version: 1, type: "answer", sdp: pc.localDescription.sdp });
  }

  async acceptAnswer(raw) {
    const answer = parseSignal(raw, "answer");
    if (!this.pc || this.pc.signalingState !== "have-local-offer") {
      throw new Error("Сначала создай приглашение на этом устройстве.");
    }
    await this.pc.setRemoteDescription({ type: "answer", sdp: answer.sdp });
  }

  sendState(state) {
    const now = performance.now();
    if (!this.joined || now - this.lastSent < 50) return;
    this.lastSent = now;
    this._send({
      type: "state",
      id: this.id,
      name: this.name,
      x: state.x,
      y: state.y,
      z: state.z,
      facing: state.facing || 0,
      speed: state.speed || 0,
      grounded: state.grounded !== false,
      action: state.action || "idle"
    });
  }

  disconnect() {
    const channel = this.channel;
    const pc = this.pc;
    this.channel = null;
    this.pc = null;
    if (channel) {
      try { channel.close(); } catch {}
    }
    if (pc) {
      try { pc.close(); } catch {}
    }
    this._markDisconnected();
  }
}
