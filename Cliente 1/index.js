const socket = io();
socket.emit("join_player", "Jugador 1");


const logArea = document.getElementById("log");
function write(message) {
  logArea.textContent = logArea.textContent + "\n" + message;
}

document.querySelectorAll("button[data-move]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const move = btn.getAttribute("data-move");
    socket.emit("choose", move);
  });
});

socket.on("waiting", (msg) => write(msg));
socket.on("ready", function(message) {
  write(message);
});
socket.on("choice_ok", (msg) => write(msg));
socket.on("round_result", (data) => {
  write(`${data.message}`);
});

