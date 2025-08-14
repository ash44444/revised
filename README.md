---
# *Real-Time Leaderboard System*

This is a backend service for a game that tracks players' scores in real-time and maintains a leaderboard. It uses *WebSockets (Socket.io)* for real-time communication, *MongoDB* for data storage, and *Redis* for caching. The system supports player score updates, fetching top N players, filtering by region/game mode, and includes bonus features like TTL logic for daily resets and explicit index creation for optimization.
---

## _Features_

### _Core Features_

1. _Player Score Updates_:

   - Real-time updates to a player's score.
   - Broadcast updates to all connected clients.

2. _Fetching Top N Players_:

   - Retrieve the top N players based on their scores.

3. _Filtering by Region/Game Mode_:
   - Filter players by region or game mode.

### _Bonus Features_

1. _TTL Logic for Daily Resets_:

   - Automatically delete player records older than 1 day using MongoDB's TTL index.

2. _Indexes for Optimization_:

   - Explicit indexes on score, region, and gameMode for faster querying.

3. _Redis Caching_:
   - Cache the top N players in Redis to reduce database load and improve performance.

---

## _Technologies Used_

- _Node.js_: Backend runtime.
- _Socket.io_: Real-time WebSocket communication.
- _MongoDB_: NoSQL database for storing player data.
- _Redis_: In-memory caching for frequently accessed data.
- _Mongoose_: MongoDB object modeling for Node.js.

---

## _Setup Instructions_

### _1. Install Dependencies_

Run the following command to install the required dependencies:
bash
npm install express http socket.io mongoose redis

### _2. Start MongoDB_

Ensure MongoDB is running locally or configure the connection URL in the code:
javascript
mongoose.connect('process.env.MONGO_URI', {
useNewUrlParser: true,
useUnifiedTopology: true,
});

### _3. Start Redis_

const redisClient = redis.createClient({
socket: {
host: process.env.REDIS_HOST,
port: Number(process.env.REDIS_PORT),
},
password: process.env.REDIS_PASSWORD || undefined,
});

### _4. Run the Server_

Start the server by running:
node server.js
npm start

The server will run on http://localhost:5000.

---

## _Testing with Postman_

### _1. RESTful API Endpoints_

#### _POST /players_

- _Method_: POST
- _URL_: http://localhost:5000/players
- _Body_:
  json
  {
  "playerId": "player1",
  "name": "John Doe",
  "score": 100,
  "region": "US",
  "gameMode": "classic"
  }

- _Response_:
  json
  {
  "\_id": "615f3b4e1c9d440000a1b2c3",
  "playerId": "player1",
  "name": "John Doe",
  "score": 100,
  "region": "US",
  "gameMode": "classic",
  "lastUpdated": "2023-10-15T12:34:56.789Z",
  "\_\_v": 0
  }

#### _PUT /players/:playerId_

- _Method_: PUT
- _URL_: http://localhost:5000/players/player1
- _Body_:
  json
  {
  "score": 150
  }

- _Response_:
  json
  {
  "\_id": "615f3b4e1c9d440000a1b2c3",
  "playerId": "player1",
  "name": "John Doe",
  "score": 150,
  "region": "US",
  "gameMode": "classic",
  "lastUpdated": "2023-10-15T12:35:56.789Z",
  "\_\_v": 0
  }

#### _DELETE /players/:playerId_

- _Method_: DELETE
- _URL_: http://localhost:5000/players/player1
- _Response_: 204 No Content

---

### _2. WebSocket Events_

#### _Using Postman_

Postman supports WebSocket testing. Follow these steps:

1. Create a new WebSocket request in Postman.
2. Connect to the WebSocket server: ws://localhost:5000.
3. Send WebSocket events as described below.

#### _updateScore_

- _Event_: updateScore
- _Payload_:
  json
  {
  "playerId": "player1",
  "score": 200
  }

- _Response_:
  json
  {
  "playerId": "player1",
  "score": 200
  }

#### _getTopNPlayers_

- _Event_: getTopNPlayers
- _Payload_:
  json
  {
  "count": 5
  }

  - _Response_:
    json
    [
    {
    "_id": "615f3b4e1c9d440000a1b2c3",
    "playerId": "player1",
    "name": "John Doe",
    "score": 200,
    "region": "US",
    "gameMode": "classic",
    "lastUpdated": "2023-10-15T12:35:56.789Z",
    "__v": 0
    },
    ...
    ]

#### _filterByRegion_

- _Event_: filterByRegion
- _Payload_:
  json
  {
  "region": "US"
  }

- _Response_:
  json
  [
  {
  "_id": "615f3b4e1c9d440000a1b2c3",
  "playerId": "player1",
  "name": "John Doe",
  "score": 200,
  "region": "US",
  "gameMode": "classic",
  "lastUpdated": "2023-10-15T12:35:56.789Z",
  "__v": 0
  },
  ...
  ]

#### _filterByGameMode_

- _Event_: filterByGameMode
- _Payload_:
  json
  {
  "gameMode": "classic"
  }

- _Response_:
  json
  [
  {
  "_id": "615f3b4e1c9d440000a1b2c3",
  "playerId": "player1",
  "name": "John Doe",
  "score": 200,
  "region": "US",
  "gameMode": "classic",
  "lastUpdated": "2023-10-15T12:35:56.789Z",
  "__v": 0
  },
  ...
  ]

---

## _Evaluation_

### _Core Requirements_

1. _Player Score Updates_: Fully implemented.
2. _Fetching Top N Players_: Fully implemented.
3. _Filtering by Region/Game Mode_: Fully implemented.

### _Bonus Features_

1. _TTL Logic for Daily Resets_: Fully implemented.
2. _Indexes for Optimization_: Fully implemented.
3. _Redis Caching_: Fully implemented.

### _Performance Strategy_

- _Real-Time Data Processing_: WebSocket ensures low-latency updates.
- _NoSQL Optimization_: MongoDB indexes and Redis caching improve performance.
- _Code Architecture_: Modular and scalable design.

---
