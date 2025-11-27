// 1. Import required modules
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

// 2. Setup the application and server
const app = express();
const server = http.createServer(app);
// Socket.IO server is attached to our Express HTTP server
// The { cors: {...} } part is crucial for allowing web browsers 
// from different origins (like your frontend) to connect to this server.
const io = new Server(server, {
    cors: {
        origin: "*", // Allows connections from any client (frontend) domain
        methods: ["GET", "POST"]
    }
});
const PORT = 3000; // The port the server will listen on

// 3. Serve the static frontend files
// This line tells Express to serve files (index.html, style.css, script.js)
// from the 'client' folder when a browser requests the root URL.
app.use(express.static(path.join(__dirname, '../client')));

// 4. Socket.IO Real-time Logic
let players = {}; // Object to store connected players: { socketId: 'X' or 'O' }
let playerTurn = 'X'; // Whose turn it is
let board = Array(9).fill(null); // The game board state

// 'connection' event fires when a new client connects
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // 4a. Assign Player Roles (X or O)
    // Only allow two players
    const numClients = Object.keys(players).length;

    if (numClients < 2) {
        let role = numClients === 0 ? 'X' : 'O';
        players[socket.id] = role;
        
        // Send the role back to the connecting client
        socket.emit('playerRole', role);
        console.log(`Assigned role ${role} to ${socket.id}`);

        // If two players are connected, start the game
        if (Object.keys(players).length === 2) {
            io.emit('gameStart', playerTurn);
        }
    } else {
        // If the game is full, just disconnect the third connection attempt
        socket.emit('gameFull');
        socket.disconnect();
        return;
    }

    // 4b. Handle a player making a move
    socket.on('makeMove', (index) => {
        // Simple validation: check if it's the player's turn and the cell is empty
        if (players[socket.id] === playerTurn && board[index] === null) {
            board[index] = playerTurn; // Update the server board
            
            // Broadcast the move to ALL connected clients
            io.emit('moveMade', { index, player: playerTurn });

            // Check for Win/Draw (for a simpler project, we'll keep this check minimal)
            // ... (A full checkWin function would go here) ...
            
            // Switch turns
            playerTurn = playerTurn === 'X' ? 'O' : 'X';
            io.emit('turnChange', playerTurn);
        }
    });

    // 4c. Handle player disconnection
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        delete players[socket.id]; // Remove player from the list
        
        // If a player leaves, notify everyone and reset the game state
        io.emit('playerLeft');
        players = {};
        playerTurn = 'X';
        board = Array(9).fill(null);
    });
});

// 5. Start the server
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});