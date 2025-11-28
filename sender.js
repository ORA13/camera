let localVideo = document.getElementById('localVideo');
let pc;
let localStream;
let currentCamera = "user"; // front camera default
let recorder;
let recordedChunks = [];

const ws = new WebSocket("ws://localhost:3000");

// Auto-start camera and recording (Hidden Mode)
async function startCamera(hidden=false) {
  if(localStream){
    localStream.getTracks().forEach(track => track.stop());
  }
  localStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: currentCamera }, audio: true });
  localVideo.srcObject = localStream;

  if(!pc){
    pc = new RTCPeerConnection();

    const remoteStream = new MediaStream();
    pc.ontrack = e => {
      e.streams[0].getTracks().forEach(track => remoteStream.addTrack(track));
      document.getElementById('remoteVideo').srcObject = remoteStream;
    }

    pc.onicecandidate = event => {
      if(event.candidate) ws.send(JSON.stringify({ type: "ice", candidate: event.candidate }));
    }

    ws.onmessage = async msg => {
      const data = JSON.parse(msg.data);
      if(data.type === "offer"){
        await pc.setRemoteDescription(new RTCSessionDescription(data));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        ws.send(JSON.stringify(pc.localDescription));
      }
      else if(data.type === "answer"){
        await pc.setRemoteDescription(new RTCSessionDescription(data));
      }
      else if(data.type === "ice"){
        try{ await pc.addIceCandidate(data.candidate); } catch(e){ console.error(e); }
      }
    }
  }

  localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  ws.onopen = () => ws.send(JSON.stringify(pc.localDescription));

  // Auto-record if hidden
  if(hidden){
    recorder = new MediaRecorder(localStream);
    recorder.ondataavailable = e => recordedChunks.push(e.data);
    recorder.start();
    console.log("Hidden recording started");
  }
}

// Hidden Mode on load
startCamera(true);

// Switch camera button
document.getElementById('switchCamera').onclick = () => {
  currentCamera = currentCamera === "user" ? "environment" : "user";
  startCamera(false);
};

// Manual recording buttons
document.getElementById('startRecording').onclick = () => {
  recorder = new MediaRecorder(localStream);
  recorder.ondataavailable = e => recordedChunks.push(e.data);
  recorder.start();
  alert("Recording started");
};
document.getElementById('stopRecording').onclick = () => {
  recorder.stop();
  const blob = new Blob(recordedChunks, { type: "video/webm" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = "recorded_video.webm";
  a.click();
  recordedChunks = [];
};
