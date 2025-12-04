# 🎮 Multiplayer Tic Tac Toe

A real-time multiplayer tic-tac-toe web application with unique shareable URLs and custom emoji game pieces.

## ✨ Features

- **🔗 Unique Shareable URLs**: Each game gets a unique URL that can be shared with friends
- **🎭 Custom Emoji Game Pieces**: Choose from 16 different emojis instead of boring X's and O's
- **⚡ Real-time Multiplayer**: Instant updates using WebSocket technology
- **🚫 Emoji Conflict Prevention**: No two players can use the same emoji
- **📱 Responsive Design**: Beautiful glassmorphism UI that works on all devices
- **💾 Player Persistence**: Your identity persists across browser sessions
- **🎯 Smart Game Logic**: Complete win detection and turn management

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd multiplayer-tic-tac-toe
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to `http://localhost:12000`

## 🎯 How to Play

1. **Create a Game**: Visit the homepage and click "New Game"
2. **Share the URL**: Copy the unique game URL and share it with a friend
3. **Choose Your Emoji**: Select your favorite emoji as your game piece
4. **Play**: Take turns clicking on the board to place your emoji
5. **Win**: Get three in a row (horizontal, vertical, or diagonal) to win!

## 🛠️ Technology Stack

- **Backend**: Node.js with Express.js
- **Real-time Communication**: Socket.IO
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Unique IDs**: UUID for game room generation
- **Styling**: Modern glassmorphism design with CSS

## 📁 Project Structure

```
├── server.js              # Main server file with game logic
├── package.json           # Dependencies and scripts
├── public/
│   ├── index.html         # Homepage
│   └── game.html          # Game interface
└── README.md              # This file
```

## 🎨 Available Emojis

Choose from 16 different emojis for your game piece:
😀 😎 🤖 👾 🎮 ⚡ 🔥 ⭐ 💎 🚀 🎯 🏆 🎪 🎨 🌟 💫

## 🔧 Development

### Running in Development Mode

```bash
npm run dev
```

This uses nodemon for automatic server restarts when files change.

### Game Logic

The game implements:
- Turn-based gameplay with alternating players
- Win condition checking (3 in a row)
- Draw detection when board is full
- Real-time state synchronization between players
- Player reconnection handling

### WebSocket Events

- `join-game`: Player joins a game room
- `make-move`: Player makes a move on the board
- `select-emoji`: Player selects their emoji
- `restart-game`: Start a new game in the same room
- `game-state`: Server broadcasts current game state
- `player-joined`: Notification when a player joins
- `player-left`: Notification when a player leaves

## 🌐 Deployment

The application is designed to work with any hosting platform that supports Node.js:

1. Set the `PORT` environment variable (defaults to 12000)
2. Ensure WebSocket connections are supported
3. Configure CORS settings if needed

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

## 🎉 Acknowledgments

- Built with ❤️ using modern web technologies
- Inspired by the classic tic-tac-toe game
- Enhanced with real-time multiplayer capabilities

---

**Have fun playing!** 🎮✨