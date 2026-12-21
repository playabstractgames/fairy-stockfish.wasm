## fairy-stockfish-nnue.wasm

[![npm version](https://badge.fury.io/js/fairy-stockfish-nnue.wasm.svg)](https://badge.fury.io/js/fairy-stockfish-nnue.wasm)
[![CI](https://github.com/ianfab/fairy-stockfish.wasm/actions/workflows/ci.yml/badge.svg)](https://github.com/ianfab/fairy-stockfish.wasm/actions/workflows/ci.yml)

WebAssembly port of [Fairy-Stockfish](https://github.com/ianfab/Fairy-Stockfish) with NNUE support, currently used by [pychess.org](https://www.pychess.org) for client-side analysis.

See [fairy-stockfish-nnue-wasm-demo](https://github.com/ianfab/fairy-stockfish-nnue-wasm-demo) for a demo.

For development, see [`src/emscripten/README.md`](src/emscripten/README.md).

## Single-threaded build (this fork)

This fork adds a build without pthreads: `make -C src build ARCH=wasm threads=no embedded_nnue=no`
(then `make -C src emscripten_copy_files ARCH=wasm threads=no embedded_nnue=no`). It needs no
`SharedArrayBuffer`, so the page that uses it needs no COOP/COEP headers (which block, for
example, ad iframes). It runs in a plain Web Worker:

```js
const engine = new Worker("stockfish-single-worker.js"); // stockfish.js + stockfish.wasm alongside
engine.onmessage = (e) => console.log(e.data); // one UCI output line per message
engine.postMessage("uci");
engine.postMessage("setoption name UCI_Variant value xiangqi");
engine.postMessage("position startpos");
engine.postMessage("go movetime 1000");
```

Limits: `Threads` is fixed at 1, and a search always runs until its own limit, so `stop`,
`ponderhit` and `go infinite` do not work: use `go movetime`, `go nodes` or `go depth`.
The [Single-threaded build](.github/workflows/single-threaded.yml) workflow builds and tests it;
run it by hand with a version to publish the files as a `single-v<version>` release.

Current default branch is `nnue`.

To release a new version:
* Make sure CI passes (update reference bench if required)
* Bump version number in `src/emscripten/public/package.json`
* Create and push a tag with the name corresponding to the version number
