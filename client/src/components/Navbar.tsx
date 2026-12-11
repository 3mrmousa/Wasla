interface NavbarProps {
  roomCode?: string | null;
}

export default function Navbar({ roomCode }: NavbarProps) {
  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 font-bold text-white shadow-sm shadow-indigo-500/30">
            W
          </span>
          <span className="text-lg font-semibold tracking-tight text-white">
            Wasla
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          {roomCode ? (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-emerald-300">
              Room {roomCode}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              P2P · One-time rooms
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

