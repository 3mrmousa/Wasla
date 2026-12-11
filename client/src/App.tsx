import { useState } from "react";
import CallRoom from "./components/CallRoom";
import Footer from "./components/Footer";
import Lobby from "./components/Lobby";
import Navbar from "./components/Navbar";

export default function App() {
  const [roomCode, setRoomCode] = useState<string | null>(null);

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar roomCode={roomCode} />

      <main className="flex flex-1 flex-col">
        {roomCode ? (
          <CallRoom code={roomCode} onLeave={() => setRoomCode(null)} />
        ) : (
          <Lobby onJoinRoom={setRoomCode} />
        )}
      </main>

      <Footer />
    </div>
  );
}
