import { EventEmitter } from "eventemitter3";
import { GatewayTransport } from "../gateway-transport";
import { AnalyzerComponent, StartCallConfig, TransportKind } from "../transport";

/** @deprecated Use RetellClientConfig for browser-created calls. */
export interface RetellClientOptions {
  defaultTransport?: TransportKind;
}

/** @deprecated Use RetellClient for browser-created calls. This adapter joins server-created v3 calls. */
export class RetellWebClient extends EventEmitter {
  private transport?: GatewayTransport;
  private connected = false;
  private defaultTransport: TransportKind;
  private captureAudioFrame?: number;

  // Kept for 3.x callers. The gateway does not report speaking boundaries.
  public isAgentTalking = false;
  // Available between call_ready and stopCall when emitRawAudioSamples is on.
  public analyzerComponent!: AnalyzerComponent;

  constructor(options: RetellClientOptions = {}) {
    super();
    this.defaultTransport = options.defaultTransport ?? "gateway";
  }

  public async startCall(config: StartCallConfig): Promise<void> {
    if ((config.transport ?? this.defaultTransport) !== "gateway" || !config.callId) {
      const message =
        "startCall() requires the gateway transport and callId from /v3/create-web-call";
      this.emit("error", message);
      throw new Error(message);
    }
    if (this.transport) {
      this.stopCall();
      // A call_ended listener may have started a newer call synchronously.
      if (this.transport) return;
    }
    const transport = new GatewayTransport({ ...config, callId: config.callId });
    this.transport = transport;
    const current = () => this.transport === transport;
    try {
      await transport.connect({
        onConnected: () => {
          if (!current() || this.connected) return;
          this.connected = true;
          this.emit("call_started");
        },
        onCallReady: (analyzer) => {
          if (!current()) return;
          this.emit("call_ready");
          if (analyzer && current()) {
            this.analyzerComponent = analyzer;
            this.captureAudioFrame = window.requestAnimationFrame(() =>
              this.captureAudioSamples(),
            );
          }
        },
        onDisconnected: () => {
          if (current()) this.stopCall();
        },
        onError: (message) => {
          if (current()) this.emit("error", message);
        },
      });
    } catch (err) {
      // A cancelled join may have acquired a mic or session after stopCall().
      if (!current()) {
        transport.close();
        return;
      }
      this.emit("error", "Error starting call");
      console.error("Error starting call", err);
      if (current()) this.stopCall();
    }
  }

  public async startAudioPlayback(): Promise<void> {
    await this.transport?.resumeAudioPlayback();
  }

  public stopCall(): void {
    const wasConnected = this.connected;
    this.connected = false;
    const transport = this.transport;
    this.transport = undefined;
    transport?.close();
    this.isAgentTalking = false;
    (this as { analyzerComponent?: AnalyzerComponent }).analyzerComponent = undefined;
    if (this.captureAudioFrame !== undefined) {
      window.cancelAnimationFrame(this.captureAudioFrame);
      this.captureAudioFrame = undefined;
    }
    if (wasConnected) this.emit("call_ended");
  }

  public async takeOver(): Promise<void> {
    await this.transport?.takeOver();
  }

  public mute(): void {
    if (this.connected) this.transport?.setMicEnabled(false);
  }

  public unmute(): void {
    if (this.connected) this.transport?.setMicEnabled(true);
  }

  private captureAudioSamples(): void {
    if (!this.connected || !this.analyzerComponent) return;
    const data = new Float32Array(this.analyzerComponent.analyser.fftSize);
    this.analyzerComponent.analyser.getFloatTimeDomainData(data);
    this.emit("audio", data);
    if (this.connected) {
      this.captureAudioFrame = window.requestAnimationFrame(() => this.captureAudioSamples());
    }
  }
}
