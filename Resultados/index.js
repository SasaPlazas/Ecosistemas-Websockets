const socket = io();
socket.emit("join_viewer");

const logArea = document.getElementById("log");
function write(message) {
  logArea.textContent = logArea.textContent + "\n" + message;
}

socket.on("round_result", (data) => {
  write(`Resultado: ${data.message}`);
});

socket.on("room_status", (state) => {
  write(`Jugadores conectados: ${state.total}`);
});
