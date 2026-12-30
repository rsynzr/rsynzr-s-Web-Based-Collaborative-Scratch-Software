// Voice chat straight between browsers. The server only passes the connection messages along.
import { toast } from './ui.js';

export function createVoice({ send, members, ownId, changed }) {
  const peers = new Map();
  const early = new Map(); // network details that arrive before the description they belong to
  let stream = null;
  let muted = false;

  function drop(id) {
    const peer = peers.get(id);
    if (!peer) return;
    peers.delete(id);
    early.delete(id);
    peer.connection.onconnectionstatechange = null;
    peer.connection.close();
    peer.audio.remove();
  }

  function connect(id, initiator) {
    if (!stream) return null;
    drop(id);
    const connection = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    const audio = document.createElement('audio');
    audio.autoplay = true;
    document.body.append(audio);
    const peer = { connection, audio };
    peers.set(id, peer);
    stream.getTracks().forEach((track) => connection.addTrack(track, stream));
    connection.ontrack = (event) => { [audio.srcObject] = event.streams; audio.play().catch(() => {}); };
    connection.onicecandidate = (event) => { if (event.candidate) send({ type: 'voice:signal', target: id, signal: { candidate: event.candidate } }); };
    connection.onconnectionstatechange = () => {
      if (!['failed', 'closed'].includes(connection.connectionState) || peers.get(id) !== peer) return;
      drop(id);
      setTimeout(update, 1000); // try again
    };
    if (initiator) {
      connection.createOffer().then((offer) => connection.setLocalDescription(offer))
        .then(() => send({ type: 'voice:signal', target: id, signal: { description: connection.localDescription } }))
        .catch((error) => { console.error('Could not start a voice connection:', error); drop(id); });
    }
    return peer;
  }

  function update() {
    if (!stream) return;
    const me = ownId();
    const talking = new Set([...members().values()].filter((member) => member.voice && member.id !== me).map((member) => member.id));
    // Someone who left voice and came back needs a new connection, so old ones are not kept.
    for (const id of [...peers.keys()]) if (!talking.has(id)) drop(id);
    for (const id of talking) if (!peers.has(id) && me.localeCompare(id) < 0) connect(id, true);
  }

  async function receive(id, signal) {
    if (!stream || !signal) return;
    try {
      if (signal.description) {
        const peer = signal.description.type === 'offer' ? connect(id, false) : peers.get(id);
        if (!peer) return;
        await peer.connection.setRemoteDescription(signal.description);
        for (const candidate of early.get(id) || []) await peer.connection.addIceCandidate(candidate);
        early.delete(id);
        if (signal.description.type === 'offer') {
          await peer.connection.setLocalDescription(await peer.connection.createAnswer());
          send({ type: 'voice:signal', target: id, signal: { description: peer.connection.localDescription } });
        }
      } else if (signal.candidate) {
        const peer = peers.get(id);
        if (peer?.connection.remoteDescription) await peer.connection.addIceCandidate(signal.candidate);
        else early.set(id, [...(early.get(id) || []), signal.candidate]);
      }
    } catch (error) {
      console.error('Voice connection failed:', error);
      drop(id);
    }
  }

  return {
    get active() { return Boolean(stream); },
    get muted() { return muted; },
    update,
    receive,
    async join() {
      if (stream) return;
      if (!navigator.mediaDevices?.getUserMedia) { toast('Voice needs an https address.', 'bad'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        muted = false;
        send({ type: 'voice:state', active: true });
        update();
      } catch (error) {
        toast(error.name === 'NotAllowedError' ? 'Allow the microphone in your browser to use voice.' : 'No microphone was found.', 'bad');
      }
      changed();
    },
    toggleMute() {
      muted = !muted;
      stream?.getAudioTracks().forEach((track) => { track.enabled = !muted; });
      changed();
    },
    leave() {
      if (!stream) return;
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
      for (const id of [...peers.keys()]) drop(id);
      send({ type: 'voice:state', active: false });
      changed();
    },
    /** After the connection to the server was lost and restored. */
    reconnected() { if (stream) { for (const id of [...peers.keys()]) drop(id); send({ type: 'voice:state', active: true }); } }
  };
}
