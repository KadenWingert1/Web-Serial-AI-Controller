let port;
let reader;
let writer;
let serialBuffer = "";

const connectBtn = document.getElementById("connectBtn");
const disconnectBtn = document.getElementById("disconnectBtn");
const sendLocalBtn = document.getElementById("sendLocalBtn");
const sendSerialBtn = document.getElementById("sendSerialBtn");

const input = document.getElementById("messageInput");
const chatWindow = document.getElementById("chatWindow");
const statusLabel = document.getElementById("connectionStatus");
const feedbackBanner = document.getElementById("feedbackBanner");

const encoder = new TextEncoder();
const decoder = new TextDecoder();

updateConnectionButtons(false);

function updateConnectionButtons(isConnected) {
  connectBtn.disabled = isConnected;
  disconnectBtn.disabled = !isConnected;
  sendSerialBtn.disabled = !isConnected;

  if (isConnected) {
    connectBtn.className =
      "bg-slate-600 text-slate-400 px-5 py-2 rounded-lg font-semibold cursor-not-allowed";

    disconnectBtn.className =
      "bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg font-semibold";

    sendSerialBtn.className =
      "bg-emerald-600 hover:bg-emerald-700 px-6 rounded-lg";
  } else {
    connectBtn.className =
      "bg-green-600 hover:bg-green-700 px-5 py-2 rounded-lg font-semibold";

    disconnectBtn.className =
      "bg-slate-600 text-slate-400 px-5 py-2 rounded-lg font-semibold cursor-not-allowed";

    sendSerialBtn.className =
      "bg-slate-600 text-slate-400 px-6 rounded-lg cursor-not-allowed disabled:opacity-60";
  }
}

function setFeedback(message, type = "error") {
  if (!message) {
    feedbackBanner.textContent = "";
    feedbackBanner.className = "hidden mb-6 rounded-xl border px-4 py-3";
    return;
  }

  const styles =
    type === "success"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
      : "border-rose-500/40 bg-rose-500/10 text-rose-200";

  feedbackBanner.textContent = message;
  feedbackBanner.className = `mb-6 rounded-xl border px-4 py-3 ${styles}`;
}

function addMessage(sender, text) {
  const div = document.createElement("div");
  const label = document.createElement("strong");
  const body = document.createTextNode(` ${text}`);

  div.className =
    sender === "USER" ? "text-cyan-400 mb-2" : "text-green-400 mb-2";

  label.textContent = `${sender}:`;
  div.appendChild(label);
  div.appendChild(body);

  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function writeSerialLine(message) {
  if (!writer) {
    throw new Error("Connect a serial device first.");
  }

  return writer.write(encoder.encode(`${message}\n`));
}

function isInternetError(text) {
  return /(?:no internet|offline|wifi|network|connect).*?(?:error|failed|unable|not available)|(?:error|failed|unable|not available).*?(?:internet|wifi|network|online)/i.test(
    text,
  );
}

function handleSerialResponse(text) {
  const trimmed = text.trim();

  if (!trimmed) return;

  if (isInternetError(trimmed)) {
    setFeedback(
      "The serial Arduino reported that it cannot reach the internet. Use Localhost for this request or reconnect a device with network access.",
    );
    addMessage("SYSTEM", trimmed);
    return;
  }

  addMessage("DEVICE", trimmed);
}

async function connectSerial() {
  try {
    if (!("serial" in navigator)) {
      setFeedback("Web Serial API is not supported in this browser.");
      return;
    }

    port = await navigator.serial.requestPort();

    await port.open({
      baudRate: 115200,
    });

    writer = port.writable.getWriter();
    updateConnectionButtons(true);
    statusLabel.textContent = "Connected";
    statusLabel.className = "text-green-400";
    setFeedback("");

    addMessage("SYSTEM", "Connected to device.");

    startReading();
  } catch (err) {
    console.error(err);
    setFeedback("Connection failed. Please try selecting the serial device again.");
    addMessage("SYSTEM", "Connection failed.");
  }
}

async function disconnectSerial() {
  try {
    if (reader) {
      await reader.cancel();
    }

    if (writer) {
      writer.releaseLock();
    }

    if (port) {
      await port.close();
    }

    statusLabel.textContent = "Disconnected";
    statusLabel.className = "text-red-400";
    updateConnectionButtons(false);
    setFeedback("");

    port = null;
    reader = null;
    writer = null;
    serialBuffer = "";
    addMessage("SYSTEM", "Disconnected.");
  } catch (err) {
    console.error(err);
  }
}

async function sendToLocalhost() {
  const text = input.value.trim();

  if (!text) return;

  addMessage("USER", text);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Localhost request failed with status ${response.status}`);
    }

    const data = await response.json();

    addMessage("AI", data.reply);
    setFeedback("Message sent through Localhost.", "success");
  } catch (err) {
    console.error(err);
    setFeedback(
      "Localhost could not process the request. Make sure the server is running and the AI key is configured.",
    );
    addMessage("SYSTEM", "Request failed.");
  }

  input.value = "";
}

async function sendToSerial() {
  const text = input.value.trim();

  if (!text) return;

  if (!writer) {
    setFeedback("Connect a serial device before sending through Arduino.");
    addMessage("SYSTEM", "Serial send failed: no device connected.");
    return;
  }

  addMessage("USER", text);

  try {
    await writeSerialLine(text);
    setFeedback("Message sent through Serial Arduino.", "success");
  } catch (err) {
    console.error(err);
    setFeedback(
      "The selected serial device could not complete the request. If it cannot reach the internet, switch this message to Localhost.",
    );
    addMessage("SYSTEM", "Serial request failed.");
  }

  input.value = "";
}
async function startReading() {
  while (port.readable) {
    reader = port.readable.getReader();

    try {
      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        serialBuffer += decoder.decode(value, { stream: true }).replace(/\r/g, "\n");

        let newlineIndex = serialBuffer.indexOf("\n");
        while (newlineIndex !== -1) {
          const response = serialBuffer.slice(0, newlineIndex).trim();
          serialBuffer = serialBuffer.slice(newlineIndex + 1);

          handleSerialResponse(response);
          newlineIndex = serialBuffer.indexOf("\n");
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      const leftover = serialBuffer.trim();
      if (leftover) {
        handleSerialResponse(leftover);
        serialBuffer = "";
      }

      reader.releaseLock();
    }
  }
}

connectBtn.addEventListener("click", connectSerial);

disconnectBtn.addEventListener("click", disconnectSerial);

sendLocalBtn.addEventListener("click", sendToLocalhost);

sendSerialBtn.addEventListener("click", sendToSerial);

input.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    sendToLocalhost();
  }
});
