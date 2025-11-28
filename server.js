const express = require("express");
const app = express();
const http = require("http");
const server = http.createServer(app);
const WebSocket = require("ws");

const wss = new WebSocket.Server({ server });

wss.on("connection", (ws) => {
  console.log("User connected");

  ws.on("message", (message) => {
    // Broadcast to all clients except sender
    wss.clients.forEach(client => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(message.toString());
      }
    });
  });

  ws.on("close", () => console.log("User disconnected"));
});

app.use(express.static("public"));

server.listen(3000, () => console.log("WebRTC Server running on port 3000"));
