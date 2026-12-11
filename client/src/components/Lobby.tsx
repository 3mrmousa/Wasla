import { useState, type FormEvent } from "react";
import { createRoom, getRoomByCode } from "../lib/api";

interface LobbyProps {
  onJoinRoom: (code: string) => void;
}

export default function Lobby({ onJoinRoom }: LobbyProps) {
  const [code, setCode] = useState("");
  const [loadingAction, setLoadingAction] = useState<"create" | "join" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const isBusy = loadingAction !== null;
  const isCodeReady = code.length === 9;

  const handleCreate = async () => {
    setError(null);
    setLoadingAction("create");
    try {
      const room = await createRoom();
      onJoinRoom(room.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!isCodeReady) {
      setError("Please enter a valid 9-digit room code.");
      return;
    }

    setError(null);
    setLoadingAction("join");
    try {
      await getRoomByCode(code);
      onJoinRoom(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join room");
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6">
      <div className="grid w-full items-center gap-10 md:grid-cols-2">
        <div className="space-y-5 text-center md:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            Instant Peer-to-Peer Video
          </span>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Private 1-on-1 calls without accounts or links.
          </h1>

          <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
            Create a temporary 9-digit room, share the code with one person, and
            talk directly. Once the call ends, the room closes permanently.
          </p>

          <div className="flex flex-wrap justify-center gap-2 pt-1 text-xs text-slate-300 md:justify-start">
            <span className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5">
              No sign-up
            </span>
            <span className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5">
              Direct WebRTC
            </span>
            <span className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5">
              One-time rooms
            </span>
          </div>
        </div>

        <div className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-black/40 sm:p-8">
          <button
            type="button"
            onClick={handleCreate}
            disabled={isBusy}
            className="w-full cursor-pointer rounded-xl bg-indigo-500 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400 active:scale-[0.99] disabled:opacity-60"
          >
            {loadingAction === "create"
              ? "Creating room..."
              : "Start New Call"}
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              or join with code
            </span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          <form onSubmit={handleJoin} className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="room-code" className="font-medium text-slate-300">
                9-digit room code
              </label>
              <span
                className={`font-mono ${
                  isCodeReady ? "text-emerald-400" : "text-slate-500"
                }`}
              >
                {code.length}/9
              </span>
            </div>

            <div className="relative">
              <input
                id="room-code"
                type="text"
                inputMode="numeric"
                maxLength={9}
                placeholder="123456789"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, ""));
                  if (error) setError(null);
                }}
                disabled={isBusy}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 pr-14 text-center font-mono text-lg tracking-[0.28em] text-white placeholder:tracking-[0.2em] placeholder:text-slate-600 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-60"
              />
              {code.length > 0 && !isBusy && (
                <button
                  type="button"
                  onClick={() => {
                    setCode("");
                    setError(null);
                  }}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-xs text-slate-400 hover:text-slate-200"
                >
                  Clear
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isBusy || !isCodeReady}
              className="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 disabled:opacity-50"
            >
              {loadingAction === "join" ? "Checking room..." : "Join Call"}
            </button>
          </form>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-center text-sm text-red-300"
            >
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
