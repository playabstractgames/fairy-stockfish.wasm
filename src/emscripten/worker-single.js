// Web Worker wrapper for the single-threaded build: load it with
// `new Worker('stockfish-single-worker.js')`, post UCI commands as strings and
// read one output line per message. stockfish.js must be its sibling.
importScripts("stockfish.js");

const pending = [];
let engine = null;

self.onmessage = (e) => {
  if (engine) engine.postMessage(e.data);
  else pending.push(e.data);
};

Stockfish().then((sf) => {
  engine = sf;
  sf.addMessageListener((line) => self.postMessage(line));
  for (const cmd of pending) sf.postMessage(cmd);
  pending.length = 0;
});
