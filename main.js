// Try same-origin first, then fallback to localhost:3001 if needed
let socket;
try {
  socket = io({ transports: ["websocket", "polling"], timeout: 5000 });
} catch (e) {
  socket = io("http://localhost:3001", { transports: ["websocket", "polling"], timeout: 5000 });
}

const messagesEl = document.getElementById("messages");
const formEl = document.getElementById("form");
const inputEl = document.getElementById("input");
const popSound = document.getElementById("pop-sound");

let audioCtx;
function playPop() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const duration = 0.08;
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(520, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, audioCtx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    oscillator.connect(gain).connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
  } catch (e) {
    if (popSound && popSound.play) {
      popSound.currentTime = 0;
      popSound.play().catch(() => {});
    }
  }
}

function createBubble({ role, content, isTyping = false }) {
  const wrapper = document.createElement("div");
  wrapper.className = `bubble ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "🧑‍💻" : "🤖";

  const msg = document.createElement("div");
  msg.className = "msg";

  if (isTyping) {
    const typing = document.createElement("span");
    typing.className = "typing";
    typing.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
    msg.appendChild(typing);
  } else {
    msg.textContent = content;
  }

  const name = document.createElement("div");
  name.className = "name";
  name.textContent = role === "user" ? "You" : "Assistant";

  const time = document.createElement("div");
  time.className = "time";
  const now = new Date();
  time.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const stack = document.createElement("div");
  stack.appendChild(name);
  stack.appendChild(msg);
  stack.appendChild(time);

  wrapper.appendChild(avatar);
  wrapper.appendChild(stack);
  return wrapper;
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

let typingEl = null;

function showTyping() {
  if (typingEl) return;
  typingEl = createBubble({ role: "bot", isTyping: true });
  messagesEl.appendChild(typingEl);
  scrollToBottom();
}

function hideTyping() {
  if (!typingEl) return;
  messagesEl.removeChild(typingEl);
  typingEl = null;
}

formEl.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;

  // Add user bubble
  messagesEl.appendChild(createBubble({ role: "user", content: text }));
  scrollToBottom();

  // Play pop sound
  playPop();

  // Clear and focus input
  inputEl.value = "";
  inputEl.focus();

  // Show typing indicator
  showTyping();

  // Send to backend
  socket.emit("ai-message", text);
});

socket.on("connect", () => {
  // Optionally show a welcome message
  messagesEl.appendChild(createBubble({ role: "bot", content: "Hi! I am your AI assistant. How can I help today?" }));
  scrollToBottom();
});

socket.on("ai-response", (text) => {
  hideTyping();
  messagesEl.appendChild(createBubble({ role: "bot", content: text }));
  scrollToBottom();
  playPop();
});

socket.on("disconnect", () => {
  // Show a subtle system message
  messagesEl.appendChild(createBubble({ role: "bot", content: "Connection lost. Trying to reconnect..." }));
  scrollToBottom();
});

// If initial connection fails, attempt explicit fallback to localhost:3001
setTimeout(() => {
  if (!socket.connected) {
    try {
      socket.io.uri = "http://localhost:3001";
      socket.io.opts.path = "/socket.io";
      socket.connect();
    } catch (e) {}
  }
}, 1200);

