// Import Socket.IO client library
const io = require("socket.io-client");

// Connect to the server (replace with your server URL)
const socket = io("http://localhost:5000"); // Change the URL to your server's address

// Log when the connection is established
socket.on("connect", () => {
  console.log("Connected to the server");

  // Emit the "getTopNPlayers" event with the desired count
  const count = 2; // Number of top players to fetch
  socket.emit("getTopNPlayers", { count });
  console.log("Emitted getTopNPlayers event with count:", count);
});

// Listen for the "topNPlayers" event from the server
socket.on("topNPlayers", (data) => {
  console.log("Received topNPlayers from server:", data);
});

// Listen for errors
socket.on("error", (error) => {
  console.error("Error from server:", error);
});

// Handle disconnection
socket.on("disconnect", () => {
  console.log("Disconnected from the server");
});
