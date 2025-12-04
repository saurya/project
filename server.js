const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Store game rooms
const gameRooms = new Map();

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Create new game endpoint
app.get('/new-game', (req, res) => {
  const gameId = uuidv4();
  const creatorId = uuidv4(); // Generate unique ID for the game creator
  const gameRoom = {
    id: gameId,
    creatorId: creatorId,
    players: [],
    board: Array(9).fill(null),
    currentPlayer: 'X',
    gameStatus: 'waiting', // waiting, playing, finished
    winner: null
  };
  
  gameRooms.set(gameId, gameRoom);
  res.redirect(`/game/${gameId}?creator=${creatorId}`);
});

// Game page endpoint
app.get('/game/:gameId', (req, res) => {
  const gameId = req.params.gameId;
  if (!gameRooms.has(gameId)) {
    return res.status(404).send('Game not found');
  }
  res.sendFile(path.join(__dirname, 'public', 'game.html'));
});

// Home page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join game room
  socket.on('join-game', (data) => {
    const { gameId, playerId } = data;
    const gameRoom = gameRooms.get(gameId);
    if (!gameRoom) {
      socket.emit('error', 'Game not found');
      return;
    }

    // Check if this player is reconnecting (has a stored playerId)
    let existingPlayer = null;
    if (playerId) {
      existingPlayer = gameRoom.players.find(p => p.playerId === playerId);
    }

    if (existingPlayer) {
      // Reconnecting player - update their socket ID
      existingPlayer.socketId = socket.id;
      socket.join(gameId);
      socket.emit('game-state', gameRoom);
      socket.emit('player-reconnected', { symbol: existingPlayer.symbol });
      return;
    }

    // Check if player is already in the game by socket ID
    const existingSocketPlayer = gameRoom.players.find(p => p.socketId === socket.id);
    if (existingSocketPlayer) {
      socket.join(gameId);
      socket.emit('game-state', gameRoom);
      return;
    }

    // Add new player if room has space
    if (gameRoom.players.length < 2) {
      const playerSymbol = gameRoom.players.length === 0 ? 'X' : 'O';
      const newPlayerId = playerId || uuidv4();
      const isCreator = gameRoom.creatorId === playerId;
      
      const player = {
        socketId: socket.id,
        playerId: newPlayerId,
        symbol: playerSymbol,
        emoji: null, // Will be set when player chooses emoji
        isCreator: isCreator
      };
      
      gameRoom.players.push(player);
      socket.join(gameId);
      
      // Start game if we have 2 players
      if (gameRoom.players.length === 2) {
        gameRoom.gameStatus = 'playing';
      }
      
      // Send updated game state to all players in the room
      io.to(gameId).emit('game-state', gameRoom);
      io.to(gameId).emit('player-joined', {
        playerSymbol,
        playersCount: gameRoom.players.length,
        playerId: newPlayerId
      });
    } else {
      socket.emit('error', 'Game room is full');
    }
  });

  // Handle game moves
  socket.on('make-move', (data) => {
    const { gameId, position } = data;
    const gameRoom = gameRooms.get(gameId);
    
    if (!gameRoom) {
      socket.emit('error', 'Game not found');
      return;
    }

    // Find the player making the move
    const player = gameRoom.players.find(p => p.socketId === socket.id);
    if (!player) {
      socket.emit('error', 'You are not in this game');
      return;
    }

    // Validate move
    if (gameRoom.gameStatus !== 'playing') {
      socket.emit('error', 'Game is not active');
      return;
    }

    if (player.symbol !== gameRoom.currentPlayer) {
      socket.emit('error', 'Not your turn');
      return;
    }

    if (gameRoom.board[position] !== null) {
      socket.emit('error', 'Position already taken');
      return;
    }

    // Make the move
    gameRoom.board[position] = player.symbol;
    
    // Check for winner
    const winner = checkWinner(gameRoom.board);
    if (winner) {
      gameRoom.winner = winner;
      gameRoom.gameStatus = 'finished';
    } else if (gameRoom.board.every(cell => cell !== null)) {
      // Check for tie
      gameRoom.gameStatus = 'finished';
      gameRoom.winner = 'tie';
    } else {
      // Switch turns
      gameRoom.currentPlayer = gameRoom.currentPlayer === 'X' ? 'O' : 'X';
    }

    // Send updated game state to all players
    io.to(gameId).emit('game-state', gameRoom);
  });

  // Handle emoji selection
  socket.on('select-emoji', (data) => {
    const { gameId, emoji } = data;
    const gameRoom = gameRooms.get(gameId);
    if (!gameRoom) {
      socket.emit('error', 'Game not found');
      return;
    }

    // Check if emoji is already taken by another player
    const emojiTaken = gameRoom.players.some(p => p.emoji === emoji);
    if (emojiTaken) {
      socket.emit('error', 'This emoji is already taken by another player. Please choose a different one.');
      return;
    }

    // Find the player and update their emoji
    const player = gameRoom.players.find(p => p.socketId === socket.id);
    if (player) {
      player.emoji = emoji;
      
      // Send updated game state to all players
      io.to(gameId).emit('game-state', gameRoom);
      io.to(gameId).emit('emoji-selected', {
        playerId: player.playerId,
        symbol: player.symbol,
        emoji: emoji
      });
    }
  });

  // Handle restart game
  socket.on('restart-game', (gameId) => {
    const gameRoom = gameRooms.get(gameId);
    if (!gameRoom) {
      socket.emit('error', 'Game not found');
      return;
    }

    // Only allow restart if player is in the game
    const player = gameRoom.players.find(p => p.socketId === socket.id);
    if (!player) {
      socket.emit('error', 'You are not in this game');
      return;
    }

    // Reset game state
    gameRoom.board = Array(9).fill(null);
    gameRoom.currentPlayer = 'X';
    gameRoom.gameStatus = gameRoom.players.length === 2 ? 'playing' : 'waiting';
    gameRoom.winner = null;

    io.to(gameId).emit('game-state', gameRoom);
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    // Mark player as disconnected but don't remove them immediately
    for (const [gameId, gameRoom] of gameRooms.entries()) {
      const player = gameRoom.players.find(p => p.socketId === socket.id);
      if (player) {
        player.socketId = null; // Mark as disconnected
        player.disconnectedAt = Date.now();
        
        // Notify other players about disconnection
        socket.to(gameId).emit('player-disconnected', { 
          symbol: player.symbol,
          isTemporary: true 
        });
        
        // Clean up disconnected players after 10 minutes
        setTimeout(() => {
          const currentGameRoom = gameRooms.get(gameId);
          if (currentGameRoom) {
            const stillDisconnected = currentGameRoom.players.find(p => 
              p.playerId === player.playerId && p.socketId === null
            );
            
            if (stillDisconnected) {
              // Remove permanently disconnected player
              const playerIndex = currentGameRoom.players.findIndex(p => p.playerId === player.playerId);
              if (playerIndex !== -1) {
                currentGameRoom.players.splice(playerIndex, 1);
                
                if (currentGameRoom.players.length === 0) {
                  gameRooms.delete(gameId);
                } else {
                  currentGameRoom.gameStatus = 'waiting';
                  io.to(gameId).emit('game-state', currentGameRoom);
                  io.to(gameId).emit('player-left');
                }
              }
            }
          }
        }, 600000); // 10 minutes
        break;
      }
    }
  });
});

// Check winner function
function checkWinner(board) {
  const winPatterns = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6] // diagonals
  ];

  for (const pattern of winPatterns) {
    const [a, b, c] = pattern;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

const PORT = process.env.PORT || 12000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});