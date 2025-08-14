const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const mongoose = require("mongoose");
const redis = require("redis");
const dotenv = require("dotenv");
const cors = require("cors");
dotenv.config();
const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(cors());

// MongoDB Connection
(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(" MongoDB connected");
  } catch (err) {
    console.error(" MongoDB connection error:", err.message);
    process.exit(1);
  }
})();

// Create Redis client
const redisClient = redis.createClient({
  socket: {
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6379,
  },
  password: process.env.REDIS_PASSWORD || undefined,
});

// Handle Redis client errors
redisClient.on("error", (err) => {
  console.error("Redis Client Error:", err);
  process.exit(1); // Exit the process if Redis connection fails
});

// Connect to Redis
const connectRedis = async () => {
  if (!redisClient.isOpen) {
    try {
      await redisClient.connect();
      console.log("Connected to Redis");
    } catch (err) {
      console.error("Failed to connect to Redis:", err);
      process.exit(1); // Exit the process if connection fails
    }
  }
};

// Test Redis connection
const testRedisConnection = async () => {
  try {
    await redisClient.set("testKey", "testValue");
    const value = await redisClient.get("testKey");
    console.log("Redis test successful. Retrieved value:", value);
  } catch (err) {
    console.error("Redis test failed:", err);
  }
};

// Ensure Redis client is connected before performing operations
const ensureRedisConnected = async (operation) => {
  if (!redisClient.isOpen) {
    await connectRedis();
  }
  return operation();
};

// Example usage
const getTopNPlayers = async () => {
  return ensureRedisConnected(async () => {
    const cachedData = await redisClient.get("topNPlayers");
    console.log("Redis callback executed. Cached data:", cachedData);
    return cachedData;
  });
};

// Connect to Redis and test connection
connectRedis().then(() => testRedisConnection());

// Define Player Schema
const playerSchema = new mongoose.Schema({
  playerId: { type: String, required: true, unique: true },
  name: String,
  score: { type: Number, default: 0 },
  region: String,
  gameMode: String,
  lastUpdated: { type: Date, default: Date.now, expires: "1d" }, // TTL index for daily resets
});

// Explicit Index Creation
playerSchema.index({ score: -1 }); // Index for sorting by score
playerSchema.index({ region: 1 }); // Index for filtering by region
playerSchema.index({ gameMode: 1 }); // Index for filtering by game mode

const Player = mongoose.model("Player", playerSchema);

// Middleware to parse JSON
app.use(express.json());

// RESTful API Endpoints
app.post("/players", async (req, res) => {
  try {
    const player = new Player(req.body);
    await player.save();
    res.status(201).json(player); // Return created player
  } catch (err) {
    console.error("Error creating player:", err.message);
    res.status(400).json({ message: err.message }); // 400 for validation errors
  }
});

app.put("/players/:playerId", async (req, res) => {
  try {
    const { playerId } = req.params;
    const player = await Player.findOneAndUpdate({ playerId }, req.body, {
      new: true,
      runValidators: true,
    });

    if (!player) {
      return res.status(404).json({ message: "Player not found" });
    }

    res.json(player);
  } catch (err) {
    console.error("Error updating player:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

app.delete("/players/:playerId", async (req, res) => {
  try {
    const { playerId } = req.params;
    const result = await Player.deleteOne({ playerId });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Player not found" });
    }

    res.status(200).json({ message: "Player deleted successfully" });
  } catch (err) {
    console.error("Error deleting player:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

//WebSocket Events
io.on("connection", (socket) => {
  console.log("New client connected");

  //Update Player Score
  socket.on("updateScore", async (data) => {
    const { playerId, score } = data;
    await Player.findOneAndUpdate(
      { playerId },
      { $set: { score, lastUpdated: new Date() } }
    );

    // Clear cached top N players after score update
    try {
      const result = await redisClient.del("topNPlayers");
      console.log("Deleted key topNPlayers. Count:", result);
    } catch (err) {
      console.error("Error deleting key:", err);
    }

    io.emit("scoreUpdated", { playerId, score });
  });

  // Fetch Top N Players

  socket.on("getTopNPlayers", async ({ count }) => {
    try {
      // ⿡ Validate count
      if (!count || typeof count !== "number" || count <= 0) {
        console.error("❌ Invalid count value:", count);
        return socket.emit("error", { message: "Invalid count value" });
      }

      console.log(`📩 Received getTopNPlayers request. Count: ${count}`);

      // ⿢ Redis key with count (so different N don't overwrite)
      const cacheKey = `topNPlayers:${count}`;

      // ⿣ Check Redis cache
      const cachedData = await redisClient.get(cacheKey);
      if (cachedData) {
        console.log(`Redis cache hit for key: ${cacheKey}`);
        return socket.emit("topNPlayers", JSON.parse(cachedData));
      }

      console.log(
        `⚠ Redis cache miss for key: ${cacheKey}. Fetching from MongoDB...`
      );

      // ⿤ Fetch from MongoDB
      const topPlayers = await Player.find()
        .sort({ score: -1 })
        .limit(count)
        .lean();

      if (!topPlayers || topPlayers.length === 0) {
        console.log("❌ No players found in MongoDB.");
        return socket.emit("error", { message: "No players found" });
      }

      console.log(`📊 MongoDB returned ${topPlayers.length} players`);

      // ⿥ Store in Redis with expiry 1 hour
      await redisClient.setEx(cacheKey, 3600, JSON.stringify(topPlayers));
      console.log(
        `💾 Cached ${topPlayers.length} players in Redis key: ${cacheKey}`
      );

      // ⿦ Send to client
      socket.emit("topNPlayers", topPlayers);
      console.log("📤 Sent top players to client");
    } catch (error) {
      console.error("🔥 Error in getTopNPlayers:", error);
      socket.emit("error", { message: "Server error while fetching players" });
    }
  });
  //Filter Players by region
  socket.on("filterByRegion", async (data) => {
    const { region } = data;
    console.log("Filtering players by region:", region);
    const filteredPlayers = await Player.find({ region }).sort({ score: -1 });

    // Log the fetched data
    console.log("Filtered Players by Region:", filteredPlayers);

    // Send the result to the client
    socket.emit("filterByRegion", filteredPlayers);
  });

  //Filter Players by Game Mode
  socket.on("filterByGameMode", async (data) => {
    const { gameMode } = data;
    const filteredPlayers = await Player.find({ gameMode }).sort({
      score: -1,
    });
    socket.emit("filterByGameMode", filteredPlayers);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected");
  });
});
// Start the server
const PORT = process.env.PORT || 8000;

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
