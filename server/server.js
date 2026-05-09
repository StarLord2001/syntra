const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;
const wss = new WebSocket.Server({ port: PORT });

const rooms = new Map();

function join(room, ws) {
    if (!rooms.has(room)) rooms.set(room, new Set());
    rooms.get(room).add(ws);
    ws.room = room;
}

function leave(ws) {
    const room = ws.room;
    if (!room) return;

    const clients = rooms.get(room);
    if (!clients) return;

    clients.delete(ws);

    if (clients.size === 0) {
        rooms.delete(room);
    }
}

function broadcast(room, sender, data) {
    const clients = rooms.get(room);
    if (!clients) return;

    for (const client of clients) {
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
        } catch {
            return;
        }

        if (data.type === "join") {
            join(data.room, ws);
            console.log("Joined room:", data.room);
            return;
        }

        if (!ws.room) return;

        if (
            data.type === "offer" ||
            data.type === "answer" ||
            data.type === "ice"
        ) {
            broadcast(ws.room, ws, data);
        }
    });

    ws.on("close", () => {
        leave(ws);
    });
});

console.log("Signaling server running on port " + PORT);