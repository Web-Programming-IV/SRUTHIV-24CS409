let ioInstance = null;

function setIO(io) {
  ioInstance = io;
}

function getIO() {
  return ioInstance;
}

function emitEvent(eventName, payload, room = null) {
  if (!ioInstance) return;
  if (room) {
    ioInstance.to(room).emit(eventName, payload);
  } else {
    ioInstance.emit(eventName, payload);
  }
}

module.exports = { setIO, getIO, emitEvent };
