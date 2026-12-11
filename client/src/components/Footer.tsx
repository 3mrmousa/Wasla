export default function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950/60">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6">
        <p>Wasla — Direct peer-to-peer video calls</p>
        <div className="flex items-center gap-4">
          <p>Rooms close automatically after your call ends</p>
          <a
            href="https://github.com/3mrmousa/Wasla"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 transition hover:text-indigo-400"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}

