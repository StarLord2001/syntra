const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;
const wss = new WebSocket.Server({ port: PORT });

// roomId -> Set(ws)
const rooms = new Map();

function joinRoom(roomId, ws) {
    if (!rooms.has(roomId)) {
        rooms.set(roomId, new Set());
    }

    rooms.get(roomId).add(ws);
    ws.room = roomId;
}

function leaveRoom(ws) {
    const roomId = ws.room;
    if (!roomId) return;

    const room = rooms.get(roomId);
    if (!room) return;

    room.delete(ws);

    if (room.size === 0) {
        rooms.delete(roomId);
    }
}

function broadcast(roomId, sender, data) {
    const room = rooms.get(roomId);
    if (!room) return;

    for (const client of room) {
        if (client !== sender && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    }
}

wss.on("connection", (ws) => {
    ws.room = null;

    ws.on("message", (msg) => {
        let data;

        try {
            data = JSON.parse(msg);
        } catch (e) {
            return;
        }

        switch (data.type) {
            case "join":
                if (!data.room) return;
                joinRoom(data.room, ws);
                console.log(`User joined room: ${data.room}`);
                break;

            case "offer":
            case "answer":
            case "ice":
                if (!ws.room) return;
                broadcast(ws.room, ws, data);
                break;

            default:
                break;
        }
    });

    ws.on("close", () => {
        leaveRoom(ws);
    });
});

console.log(`🚀 Signaling server running on port ${PORT}`);