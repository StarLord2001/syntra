import { useEffect, useRef } from "react";

export default function App() {
  const ws = useRef<WebSocket | null>(null);
  const peer = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const roomId = prompt("Enter room code:");

    ws.current = new WebSocket("ws://localhost:3000");

    ws.current.onopen = async () => {
      ws.current?.send(JSON.stringify({
        type: "join",
        room: roomId
      }));

      streamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      peer.current = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
      });

      streamRef.current.getTracks().forEach(track => {
        peer.current?.addTrack(track, streamRef.current!);
      });

      peer.current.onicecandidate = (event) => {
        if (event.candidate) {
          ws.current?.send(JSON.stringify({
            type: "ice",
            candidate: event.candidate
          }));
        }
      };

      peer.current.ontrack = (event) => {
        const audio = document.createElement("audio");
        audio.srcObject = event.streams[0];
        audio.autoplay = true;
        document.body.appendChild(audio);
      };

      const offer = await peer.current.createOffer();
      await peer.current.setLocalDescription(offer);

      ws.current.send(JSON.stringify({
        type: "offer",
        offer
      }));
    };

    ws.current.onmessage = async (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "offer") {
        await peer.current?.setRemoteDescription(data.offer);

        const answer = await peer.current!.createAnswer();
        await peer.current!.setLocalDescription(answer);

        ws.current?.send(JSON.stringify({
          type: "answer",
          answer
        }));
      }

      if (data.type === "answer") {
        await peer.current?.setRemoteDescription(data.answer);
      }

      if (data.type === "ice") {
        await peer.current?.addIceCandidate(data.candidate);
      }
    };
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>Syntra Voice Test</h1>
      <p>WebRTC P2P Voice Running</p>
    </div>
  );
}