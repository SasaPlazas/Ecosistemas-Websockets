const express = require("express");
const http = require("http"); // porque http
const path = require("path");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(cors());


app.use("/cliente1", express.static(path.join(__dirname, "Cliente 1")));
app.use("/cliente2", express.static(path.join(__dirname, "Cliente 2")));
app.use("/resultados", express.static(path.join(__dirname, "Resultados")));


const ROOM_ID = "rps";
const players = new Map();

function computeWinner(choiceA, choiceB) {
  if (choiceA === choiceB) return 0; 
  const wins = {
    piedra: "tijera",
    papel: "piedra",
    tijera: "papel",
  };
  return wins[choiceA] === choiceB ? 1 : -1; 
}

io.on("connection", (socket) => {
  socket.join(ROOM_ID);

  socket.on("join_viewer", () => {
    io.to(ROOM_ID).emit("room_status", {
      players: Array.from(players.values()).map((p) => ({ name: p.name, choice: p.choice ? "elegida" : null })),
      total: players.size,
    });
  });

  socket.on("join_player", (name) => {
    if (!players.has(socket.id)) {
      players.set(socket.id, { name: name || `Jugador-${socket.id.slice(0, 4)}`, choice: null });
    }
    io.to(ROOM_ID).emit("room_status", {
      players: Array.from(players.values()).map((p) => ({ name: p.name, choice: p.choice ? "elegida" : null })),
      total: players.size,
    });
    if (players.size < 2) {
      socket.emit("waiting", "Esperando a otro jugador...");
    } else {
      io.to(ROOM_ID).emit("ready", "Ya pueden jugar. Elijan su jugada.");
    }
  });

  socket.on("choose", (choice) => {
    const valid = ["piedra", "papel", "tijera"];
    if (!valid.includes(choice)) return;
    const player = players.get(socket.id);
    if (!player) return;
    player.choice = choice;

    socket.emit("choice_ok", `Elegiste ${choice}. Espera al otro jugador.`);


    const chosen = Array.from(players.entries()).filter(([, p]) => p.choice);
    if (chosen.length >= 2) {

      const [[idA, a], [idB, b]] = chosen.slice(0, 2);
      const result = computeWinner(a.choice, b.choice);

      let message;
      if (result === 0) {
        message = `Empate: ${a.choice} vs ${b.choice}`;
      } else if (result === 1) {
        message = `${a.name} gana: ${a.choice} vence a ${b.choice}`;
      } else {
        message = `${b.name} gana: ${b.choice} vence a ${a.choice}`;
      }

      io.to(ROOM_ID).emit("round_result", {
        a: { name: a.name, choice: a.choice },
        b: { name: b.name, choice: b.choice },
        message,
      });

      if (players.has(idA)) players.get(idA).choice = null;
      if (players.has(idB)) players.get(idB).choice = null;

      io.to(ROOM_ID).emit("ready", "Nueva ronda: elijan su jugada.");
    }
  });

  socket.on("disconnect", () => {
    if (players.has(socket.id)) {
      players.delete(socket.id);
      io.to(ROOM_ID).emit("room_status", {
        players: Array.from(players.values()).map((p) => ({ name: p.name, choice: p.choice ? "elegida" : null })),
        total: players.size,
      });
      io.to(ROOM_ID).emit("waiting", "Un jugador se desconectó. Esperando a otro jugador...");
    }
  });
});

server.listen(5050, () => {
  console.log("Servidor escuchando en http://localhost:5050");
  console.log("Cliente 1: http://localhost:5050/cliente1");
  console.log("Cliente 2: http://localhost:5050/cliente2");
  console.log("Resultados: http://localhost:5050/resultados");
});
