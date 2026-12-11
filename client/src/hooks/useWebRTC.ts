import { useCallback, useEffect, useRef, useState } from "react";
import { socket } from "../lib/socket";

export type CallStatus =
  | "connecting"
  | "waiting"
  | "connected"
  | "disconnected"
  | "ended"
  | "error";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export const useWebRTC = (roomCode: string) => {
  const [callStatus, setCallStatus] = useState<CallStatus>("connecting");
  const [error, setError] = useState<string | null>(null);

  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [peerStream, setPeerStream] = useState<MediaStream | null>(null);

  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const iceCandidateQueueRef = useRef<RTCIceCandidateInit[]>([]);

  const findOutgoingVideoSender = () =>
    peerConnectionRef.current
      ?.getSenders()
      .find((sender) => sender.track?.kind === "video");

  const stopScreenSharing = useCallback(async () => {
    const activeScreen = screenStreamRef.current;
    if (!activeScreen) return;

    activeScreen.getTracks().forEach((track) => track.stop());
    screenStreamRef.current = null;
    setScreenStream(null);

    const cameraTrack = cameraStreamRef.current?.getVideoTracks()[0] ?? null;
    if (cameraTrack) {
      cameraTrack.enabled = true;
      setIsCameraOn(true);
    }

    const videoSender = findOutgoingVideoSender();
    if (videoSender) {
      await videoSender.replaceTrack(cameraTrack);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const flushQueuedIceCandidates = async (
      peerConnection: RTCPeerConnection,
    ) => {
      for (const candidate of iceCandidateQueueRef.current) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      }
      iceCandidateQueueRef.current = [];
    };

    const attachPeerConnectionEvents = (peerConnection: RTCPeerConnection) => {
      peerConnection.ontrack = (event) => {
        setPeerStream(event.streams[0] ?? null);
      };

      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("webrtc_ice_candidate", {
            code: roomCode,
            candidate: event.candidate,
          });
        }
      };

      peerConnection.onconnectionstatechange = () => {
        switch (peerConnection.connectionState) {
          case "connected":
            setCallStatus("connected");
            break;
          case "disconnected":
            setCallStatus("disconnected");
            break;
          case "failed":
            setCallStatus("error");
            setError("Connection failed");
            break;
          case "closed":
            setCallStatus("ended");
            break;
        }
      };
    };

    const attachSignalingEvents = (peerConnection: RTCPeerConnection) => {
      socket.on("room_joined", ({ peersCount }: { peersCount: number }) => {
        setCallStatus(peersCount === 1 ? "waiting" : "connecting");
      });

      socket.on("peer_joined", async () => {
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        socket.emit("webrtc_offer", { code: roomCode, offer });
      });

      socket.on("webrtc_offer", async ({ offer }) => {
        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(offer),
        );
        await flushQueuedIceCandidates(peerConnection);
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        socket.emit("webrtc_answer", { code: roomCode, answer });
      });

      socket.on("webrtc_answer", async ({ answer }) => {
        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(answer),
        );
        await flushQueuedIceCandidates(peerConnection);
      });

      socket.on("webrtc_ice_candidate", async ({ candidate }) => {
        if (peerConnection.remoteDescription) {
          await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          iceCandidateQueueRef.current.push(candidate);
        }
      });

      socket.on("peer_left", () => {
        setPeerStream(null);
        setCallStatus("ended");
      });

      socket.on("room_error", ({ message }: { message: string }) => {
        setError(message);
        setCallStatus("error");
      });
    };

    const startCall = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30, max: 60 },
          },
          audio: true,
        });

        if (isCancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        cameraStreamRef.current = stream;
        setCameraStream(stream);

        const peerConnection = new RTCPeerConnection(ICE_SERVERS);
        peerConnectionRef.current = peerConnection;

        stream
          .getTracks()
          .forEach((track) => peerConnection.addTrack(track, stream));

        attachPeerConnectionEvents(peerConnection);
        attachSignalingEvents(peerConnection);

        socket.connect();
        socket.emit("join_room", { code: roomCode });
      } catch (err) {
        if (!isCancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to access camera/mic",
          );
          setCallStatus("error");
        }
      }
    };

    const cleanupCall = () => {
      isCancelled = true;

      socket.off("room_joined");
      socket.off("peer_joined");
      socket.off("webrtc_offer");
      socket.off("webrtc_answer");
      socket.off("webrtc_ice_candidate");
      socket.off("peer_left");
      socket.off("room_error");
      socket.emit("leave_room");
      socket.disconnect();

      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
      peerConnectionRef.current?.close();
      peerConnectionRef.current = null;
      iceCandidateQueueRef.current = [];
    };

    void startCall();
    return cleanupCall;
  }, [roomCode]);

  const toggleMic = useCallback(() => {
    const audioTrack = cameraStreamRef.current?.getAudioTracks()[0];
    if (!audioTrack) return;
    audioTrack.enabled = !audioTrack.enabled;
    setIsMicOn(audioTrack.enabled);
  }, []);

  const toggleCamera = useCallback(async () => {
    if (screenStreamRef.current) {
      await stopScreenSharing();
      return;
    }

    const cameraTrack = cameraStreamRef.current?.getVideoTracks()[0];
    if (!cameraTrack) return;
    cameraTrack.enabled = !cameraTrack.enabled;
    setIsCameraOn(cameraTrack.enabled);
  }, [stopScreenSharing]);

  const toggleScreenShare = useCallback(async () => {
    if (screenStreamRef.current) {
      await stopScreenSharing();
      return;
    }

    const videoSender = findOutgoingVideoSender();
    if (!videoSender) return;

    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30, max: 60 },
        },
      });
      const screenTrack = screen.getVideoTracks()[0];
      screenTrack.contentHint = "detail";

      const cameraTrack = cameraStreamRef.current?.getVideoTracks()[0];
      if (cameraTrack) {
        cameraTrack.enabled = false;
        setIsCameraOn(false);
      }

      await videoSender.replaceTrack(screenTrack);
      screenStreamRef.current = screen;
      setScreenStream(screen);

      screenTrack.onended = () => {
        void stopScreenSharing();
      };
    } catch {}
  }, [stopScreenSharing]);

  return {
    callStatus,
    error,
    cameraStream,
    screenStream,
    peerStream,
    isMicOn,
    isCameraOn,
    isScreenSharing: screenStream !== null,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
  };
};
