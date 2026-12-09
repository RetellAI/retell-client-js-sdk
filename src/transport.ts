// Kept for callers compiled against the 3.x API.
export type TransportKind = "livekit" | "gateway";

export interface GatewayConfig {
  accessToken: string;
  callId: string;
  // The API's `participant_id`. Defaults to the identity create-web-call mints
  // for, so only live-listen has to pass one.
  identity?: string;
  // Where signaling goes; defaults to https://api.retellai.com.
  baseURL?: string;
  // Must be set when the connection is created; they cannot be added later.
  // Omit for the SDK's public-STUN default — which live-listen depends on, since
  // without a mic grant Chrome only offers unroutable .local candidates.
  iceServers?: RTCIceServer[];

  // Join receive-only, publishing nothing until takeOver().
  listener?: boolean;

  // --- Common audio options ---
  sampleRate?: number;
  captureDeviceId?: string; // audio capture (mic) device id
  playbackDeviceId?: string; // audio playback (speaker) sink id
  // Emit Float32Array analyser snapshots for visualization. These are not
  // contiguous PCM frames. Defaults to false.
  emitRawAudioSamples?: boolean;
}

export interface StartCallConfig extends Omit<GatewayConfig, "callId"> {
  // Optional in the original 3.x API. Joining a gateway call requires its ID.
  callId?: string;
  transport?: TransportKind;
  /** @deprecated LiveKit signaling URL. */
  url?: string;
}

export interface AnalyzerComponent {
  calculateVolume: () => number;
  analyser: AnalyserNode;
  cleanup: () => Promise<void>;
}

export interface TransportHandlers {
  onConnected: () => void; // signaling established
  onCallReady: (analyzer: AnalyzerComponent | null) => void; // remote audio arrived
  onDisconnected: () => void;
  onError: (message: string) => void;
}
