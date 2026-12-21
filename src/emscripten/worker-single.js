// Web Worker wrapper for the single-threaded build: load it with
// `new Worker('stockfish-single-worker.js')`, post UCI commands as strings and
// read one output line per message. stockfish.js must be its sibling.
//
// If the engine cannot start (stockfish.wasm missing, or a browser that cannot
// compile it), the error is rethrown outside the promise, so the page gets an
// `error` event on the Worker instead of a worker that silently never answers.
importScripts("stockfish.js");

const pending = [];
let engine = null;

self.onmessage = (e) => {
  if (engine) engine.postMessage(e.data);
  else pending.push(e.data);
};

Stockfish()
  .then((sf) => {
    engine = sf;
    sf.addMessageListener((line) => self.postMessage(line));
    for (const cmd of pending) sf.postMessage(cmd);
    pending.length = 0;
  })
  .catch((err) => {
    const reason = err && err.message ? err.message : String(err);
    setTimeout(() => {
      throw new Error(`Fairy-Stockfish failed to start: ${reason}`);
    });
  });
