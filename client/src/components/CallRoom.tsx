import { useEffect, useRef, useState } from "react";
import { useWebRTC, type CallStatus } from "../hooks/useWebRTC";

interface CallRoomProps {
  code: string;
  onLeave: () => void;
}

const STATUS_META: Record<
  CallStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  connecting: {
    label: "Connecting...",
    dotClass: "bg-amber-400 animate-pulse",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  waiting: {
    label: "Waiting for peer",
    dotClass: "bg-amber-400 animate-pulse",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  connected: {
    label: "Connected",
    dotClass: "bg-emerald-400",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  disconnected: {
    label: "Reconnecting...",
    dotClass: "bg-amber-400 animate-pulse",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  ended: {
    label: "Call ended",
    dotClass: "bg-slate-400",
    badgeClass: "border-slate-700 bg-slate-800 text-slate-300",
  },
  error: {
    label: "Error",
    dotClass: "bg-red-400",
    badgeClass: "border-red-500/30 bg-red-500/10 text-red-300",
  },
};

export default function CallRoom({ code, onLeave }: CallRoomProps) {
  const {
    callStatus,
    error,
    cameraStream,
    screenStream,
    peerStream,
    isMicOn,
    isCameraOn,
    isScreenSharing,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
  } = useWebRTC(code);

  const [copied, setCopied] = useState(false);
  const selfVideoRef = useRef<HTMLVideoElement>(null);
  const peerVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (selfVideoRef.current) {
      selfVideoRef.current.srcObject = screenStream ?? cameraStream;
    }
  }, [cameraStream, screenStream]);

  useEffect(() => {
    if (peerVideoRef.current) {
      peerVideoRef.current.srcObject = peerStream;
    }
  }, [peerStream]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
    }
  };

  const statusMeta = STATUS_META[callStatus];
  const isCallOver = callStatus === "ended" || callStatus === "error";

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between gap-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Room Code
          </span>
          <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1 font-mono text-sm font-semibold tracking-wider text-white">
            {code}
          </span>
          <button
            type="button"
            onClick={handleCopyCode}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${statusMeta.badgeClass}`}
        >
          <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
          {statusMeta.label}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300"
        >
          {error}
        </div>
      )}

      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl shadow-black/40">
        <video
          ref={peerVideoRef}
          autoPlay
          playsInline
          className="h-full w-full object-cover"
        />

        {!peerStream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/90 px-4 text-center">
            <p className="text-base font-medium text-slate-200">
              {callStatus === "ended"
                ? "The other participant left the call."
                : callStatus === "error"
                  ? "Unable to establish call."
                  : "Waiting for the other person to join..."}
            </p>
            {callStatus === "waiting" && (
              <p className="text-xs text-slate-400">
                Share code{" "}
                <span className="font-mono font-semibold text-indigo-300">
                  {code}
                </span>{" "}
                to start the call.
              </p>
            )}
          </div>
        )}

        <div className="absolute right-3 bottom-3 aspect-video w-32 overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950 shadow-lg sm:right-4 sm:bottom-4 sm:w-48">
          <video
            ref={selfVideoRef}
            autoPlay
            muted
            playsInline
            className={`h-full w-full object-cover ${
              isScreenSharing ? "" : "scale-x-[-1]"
            }`}
          />

          {!isCameraOn && !isScreenSharing && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-xs text-slate-400">
              Camera off
            </div>
          )}

          <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1.5">
            <span className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
              You
            </span>
            {!isMicOn && (
              <span className="rounded bg-red-500/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                Muted
              </span>
            )}
            {isScreenSharing && (
              <span className="rounded bg-indigo-500/90 px-1.5 py-0.5 text-[10px] font-medium text-white">
                Sharing
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-center">
        <div className="inline-flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-2.5 shadow-xl">
          <button
            type="button"
            onClick={toggleMic}
            disabled={!cameraStream}
            aria-pressed={!isMicOn}
            className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
              isMicOn
                ? "border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
                : "border border-red-500/40 bg-red-500/20 text-red-200 hover:bg-red-500/30"
            }`}
          >
            {isMicOn ? "Mute" : "Unmute"}
          </button>

          <button
            type="button"
            onClick={toggleCamera}
            disabled={!cameraStream}
            aria-pressed={!isCameraOn}
            className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
              isCameraOn
                ? "border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
                : "border border-red-500/40 bg-red-500/20 text-red-200 hover:bg-red-500/30"
            }`}
          >
            {isCameraOn ? "Camera Off" : "Camera On"}
          </button>

          <button
            type="button"
            onClick={toggleScreenShare}
            disabled={!cameraStream}
            aria-pressed={isScreenSharing}
            className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
              isScreenSharing
                ? "border border-indigo-500/40 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30"
                : "border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
            }`}
          >
            {isScreenSharing ? "Stop Sharing" : "Share Screen"}
          </button>

          <button
            type="button"
            onClick={onLeave}
            className="cursor-pointer rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
          >
            {isCallOver ? "Back to Lobby" : "End Call"}
          </button>
        </div>
      </div>
    </section>
  );
}
