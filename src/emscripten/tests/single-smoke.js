// Smoke test for the single-threaded build (threads=no): every variant below
// must answer "go movetime" and "go nodes" with a legal-looking bestmove, and
// "go nodes" must count nodes (a search that never counts would never stop).
//
// Usage: node tests/single-smoke.js public
const path = require("path");
const fs = require("fs");

const dir = path.resolve(process.argv[2] || "public");
const Stockfish = require(path.join(dir, "stockfish.js"));

const CASES = [
  ["xiangqi", "startpos", false],
  ["shogi", "startpos", false],
  ["minishogi", "startpos", false],
  ["makruk", "startpos", false],
  ["janggi", "startpos", false],
  [
    "chess",
    "fen bqnbrkrn/pppppppp/8/8/8/8/PPPPPPPP/BQNBRKRN w KQkq - 0 1",
    true,
  ],
  ["ataxx", "startpos", false],
  ["breakthrough", "startpos", false],
];

const TIMEOUT_MS = 20000;

function waitFor(sf, pred) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS);
    const listener = (line) => {
      if (pred(line)) {
        clearTimeout(timer);
        sf.removeMessageListener(listener);
        resolve(line);
      }
    };
    sf.addMessageListener(listener);
  });
}

async function main() {
  const sf = await Stockfish({
    locateFile: (f) => path.join(dir, f),
    wasmBinary: fs.readFileSync(path.join(dir, "stockfish.wasm")),
  });
  let last = "";
  sf.addMessageListener((line) => {
    if (line.startsWith("info depth")) last = line;
  });
  const send = (cmd) => sf.postMessage(cmd);

  send("uci");
  await waitFor(sf, (l) => l === "uciok");

  let failures = 0;
  for (const [variant, position, chess960] of CASES) {
    send(`setoption name UCI_Variant value ${variant}`);
    send(`setoption name UCI_Chess960 value ${chess960}`);
    send("ucinewgame");
    send(`position ${position}`);
    for (const go of ["go movetime 500", "go nodes 20000"]) {
      last = "";
      send(go);
      const bestmove = await waitFor(sf, (l) => l.startsWith("bestmove"));
      const nodes = Number((last.match(/ nodes (\d+)/) || [])[1] || 0);
      const nps = (last.match(/ nps (\d+)/) || [])[1];
      const ok = !/bestmove \(none\)/.test(bestmove) && nodes > 0;
      if (!ok) failures++;
      console.log(
        `${ok ? "ok  " : "FAIL"} ${variant.padEnd(13)} ${go.padEnd(17)} ` +
          `${bestmove.padEnd(28)} nodes ${nodes} nps ${nps}`
      );
    }
  }
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
