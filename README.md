# Hybrid Web-Serial AI Controller

A hybrid edge-cloud automation interface that allows users to interact with local hardware and cloud-based generative AI through a single browser dashboard.

The browser frontend can send messages either to a local Node server or to a connected serial Arduino, so the user chooses the route explicitly instead of relying on a text prefix.

---

## 🚀 Key Features

- **Dual Routing:** Lets the user choose between Localhost and Serial delivery for every message.
- **Intelligent String Routing:** Features an integrated parsing script on the microcontroller that filters text arrays to dynamically split local system interactions from cloud queries.
- **Compact Payload Management:** Utilizes memory-optimized JSON parsing arrays directly on the microchip to process structured API responses safely inside tiny microchip RAM allocations.

---

## 📐 System Architecture

The project splits workflows into two explicit button-driven pathways:

```text
                  +---> Localhost Button ----> POST to /api/chat on the local server

                  |
[ Web Interface ] +
  (via USB Link)  |
                  +---> Serial Button -------> Send over Web Serial to Arduino
```

### Component Breakdown

- **The Interface:** A clean HTML/JavaScript frontend styled with **Tailwind CSS**. It now includes separate buttons for Localhost and Serial delivery so the user chooses the route directly.
- **The Controller:** An internet-enabled Arduino can receive serial messages and forward them to its own network stack. If the board reports that it cannot reach the internet, the frontend shows an error banner and keeps the request from feeling silent.
- **The AI Core:** Localhost requests are handled by the Node server at `/api/chat`, which talks to the model and returns the response to the browser.

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, JavaScript (Web Serial API), Tailwind CSS
- **Hardware / Firmware:** Arduino IDE, C++, ESP32 / Internet-enabled Arduino microcontroller
- **Cloud Integration:** Google Gemini API (HTTPS)

---

## 💻 Getting Started

### Prerequisites

1.  An **ESP32** or compatible internet-enabled Arduino board.
2.  A modern web browser that supports the Web Serial API (e.g., Google Chrome, Microsoft Edge, or Opera).
3.  An active **Gemini API Key**.

### Installation & Setup

1.  **Clone the Repository:**

    ```bash
    git clone https://github.com
    cd hybrid-web-serial-ai-controller
    ```

2.  **Flash the Microcontroller:**
    - Open the firmware file in the Arduino IDE.
    - Configure your Wi-Fi credentials (`SSID` and `PASSWORD`) and your Gemini API key in the source code.
    - Upload the sketch to your ESP32 board.

3.  **Launch the Frontend:**
    - Open the `index.html` file directly in a compatible web browser.
    - Click **Connect**, select your microcontroller's USB COM port, and then choose either **Send via Localhost** or **Send via Serial** for each message.

---

## 📝 Usage Examples

- **Localhost Mode:** Type `How does a DC motor work?` and click **Send via Localhost** to route the message through the server.
- **Serial Mode:** Type `Read the current sensor value` and click **Send via Serial** to forward the message to the connected Arduino.
- **Internet Error Handling:** If the serial device reports that it cannot reach the internet, the UI shows a visible error banner instead of failing silently.
