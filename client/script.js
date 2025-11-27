// 1. Setup and Initialization
// Connect to the Socket.IO server running on the same host and port (3000)
// This is possible because we linked the client library in index.html
const socket = io('http://localhost:3000'); 

// DOM Elements
const board = document.getElementById('board');
const cells = document.querySelectorAll('.cell');
const statusDisplay = document.getElementById('status');
const messageDisplay = document.getElementById('message');

// Game variables
let myRole = null; // Stores 'X' or 'O' assigned by the server
let isMyTurn = false; 

// 2. Event Handlers (User Interaction)

// Add a click listener to all 9 cells
cells.forEach(cell => {
    cell.addEventListener('click', () => {
        const index = cell.getAttribute('data-index');
        
        // Only allow moves if it's the player's turn and the cell is empty
        if (isMyTurn && cell.textContent === '') {
            
            // 2a. Send the move to the server
            // The server will validate and broadcast this move to both players
            socket.emit('makeMove', index);
        }
    });
});


// Function to update a cell visually
function updateCell(index, player) {
    const cell = cells[index];
    cell.textContent = player;
    cell.classList.add(player); // Add class for styling (X or O)
}


// 3. Socket.IO Listeners (Handling Server Communication)

// 3a. Receiving Player Role
socket.on('playerRole', (role) => {
    myRole = role;
    statusDisplay.textContent = `Your Role: ${myRole}`;
});

// 3b. Game Full Message
socket.on('gameFull', () => {
    messageDisplay.textContent = 'Game is full. Please try again later.';
    statusDisplay.textContent = '';
});

// 3c. Game Start (when 2 players are connected)
socket.on('gameStart', (currentPlayer) => {
    messageDisplay.textContent = 'Game Started! Waiting for moves.';
    
    // Check if it's your turn to start
    isMyTurn = (myRole === currentPlayer);
    
    if (isMyTurn) {
        messageDisplay.textContent = `It is your turn (${myRole})!`;
    } else {
        messageDisplay.textContent = `It is Player ${currentPlayer}'s turn.`;
    }
});

// 3d. Move Made by EITHER player (received from server)
socket.on('moveMade', (data) => {
    updateCell(data.index, data.player);
});

// 3e. Turn Change (received from server after a move)
socket.on('turnChange', (nextPlayer) => {
    // Update local turn state
    isMyTurn = (myRole === nextPlayer); 

    // Update the message display for the users
    if (isMyTurn) {
        messageDisplay.textContent = `It is your turn (${myRole})! Click a cell.`;
    } else {
        messageDisplay.textContent = `It is Player ${nextPlayer}'s turn.`;
    }
});

// 3f. Player Left
socket.on('playerLeft', () => {
    messageDisplay.textContent = 'The other player disconnected. Game reset.';
    statusDisplay.textContent = 'Your Role: ?';
    
    // Reset the board visually
    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('X', 'O');
    });
    
    // Reset local variables
    myRole = null;
    isMyTurn = false;
});

// Note: For a complete game, you would need to add listeners for 'win' and 'draw' events 
// that your server.js would emit, but we'll focus on the connection and moves for now.