import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer } from "http";
import { Server } from "socket.io";
import { Chess } from "chess.js";
import path from "path";
import { positions } from "./src/data/positions";

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    path: "/api/socket.io",
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Room state
  const rooms = new Map<string, any>();

  io.on("connection", (socket) => {
    console.log("User connected to socket.io:", socket.id);

    socket.on("create-room", ({ username, matchCount }, callback) => {
      console.log("Create room requested by:", username);
      const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
      
      rooms.set(roomId, {
        id: roomId,
        players: [{ id: socket.id, name: username }],
        matchCount: matchCount || 3,
        currentMatch: 0,
        scores: { [socket.id]: 0 },
        gameState: null
      });

      socket.join(roomId);
      callback({ success: true, roomId });
    });

    socket.on("join-room", ({ roomId, username }, callback) => {
      const room = rooms.get(roomId);
      if (!room) {
        return callback({ success: false, message: "Room not found" });
      }
      if (room.players.length >= 2) {
        return callback({ success: false, message: "Room is full" });
      }

      room.players.push({ id: socket.id, name: username });
      room.scores[socket.id] = 0;
      socket.join(roomId);
      
      io.to(roomId).emit("room-updated", room);
      callback({ success: true, roomId, room });
    });

    socket.on("start-match", ({ roomId }) => {
      const room = rooms.get(roomId);
      if (!room || room.players.length < 2) return;

      room.currentMatch += 1;
      
      // Pick random position
      const positionIndex = Math.floor(Math.random() * positions.length);
      const position = positions[positionIndex];
      
      // We need the FEN for the position. The positions.ts has PGN.
      // Let's create a temp chess instance to get the FEN from PGN.
      const tempChess = new Chess();
      try {
        tempChess.loadPgn(position.pgn);
      } catch (e) {
        console.error("Error loading PGN on server", e);
      }
      const positionFen = tempChess.fen();

      // Alternate colors: player 0 is white on odd matches, black on even matches
      const isPlayer0White = room.currentMatch % 2 !== 0;
      
      room.gameState = {
        chess: new Chess(positionFen),
        whitePlayerId: isPlayer0White ? room.players[0].id : room.players[1].id,
        blackPlayerId: isPlayer0White ? room.players[1].id : room.players[0].id,
        positionIndex,
        fen: positionFen,
        isGameOver: false,
        winner: null
      };

      // Send state without the full chess object
      io.to(roomId).emit("match-started", {
        currentMatch: room.currentMatch,
        matchCount: room.matchCount,
        whitePlayerId: room.gameState.whitePlayerId,
        blackPlayerId: room.gameState.blackPlayerId,
        positionIndex,
        fen: positionFen
      });
    });

    socket.on("make-move", ({ roomId, move }) => {
      const room = rooms.get(roomId);
      if (!room || !room.gameState) return;

      const { chess, whitePlayerId, blackPlayerId } = room.gameState;
      
      // Verify it's the correct player's turn
      const isWhiteTurn = chess.turn() === 'w';
      const expectedPlayerId = isWhiteTurn ? whitePlayerId : blackPlayerId;
      
      if (socket.id !== expectedPlayerId) {
        return; // Not this player's turn
      }

      try {
        const result = chess.move(move);
        if (result) {
          room.gameState.fen = chess.fen();
          
          let isGameOver = false;
          let winnerId = null;
          let draw = false;

          if (chess.isCheckmate()) {
            isGameOver = true;
            winnerId = socket.id;
            room.scores[socket.id] += 1;
          } else if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
            isGameOver = true;
            draw = true;
            room.scores[room.players[0].id] += 0.5;
            room.scores[room.players[1].id] += 0.5;
          }

          room.gameState.isGameOver = isGameOver;

          io.to(roomId).emit("move-made", {
            move: result,
            fen: chess.fen(),
            isGameOver,
            winnerId,
            draw,
            scores: room.scores
          });
        }
      } catch (e) {
        // Invalid move
        console.error("Invalid move:", e);
      }
    });

    socket.on("leave-room", ({ roomId }) => {
      const room = rooms.get(roomId);
      if (room) {
        const playerIndex = room.players.findIndex((p: any) => p.id === socket.id);
        if (playerIndex !== -1) {
          room.players.splice(playerIndex, 1);
          socket.leave(roomId);
          io.to(roomId).emit("player-disconnected", { playerId: socket.id });
          if (room.players.length === 0) {
            rooms.delete(roomId);
          }
        }
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
      // Find and notify rooms
      for (const [roomId, room] of rooms.entries()) {
        const playerIndex = room.players.findIndex((p: any) => p.id === socket.id);
        if (playerIndex !== -1) {
          room.players.splice(playerIndex, 1);
          io.to(roomId).emit("player-disconnected", { playerId: socket.id });
          if (room.players.length === 0) {
            rooms.delete(roomId);
          }
        }
      }
    });
  });

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
