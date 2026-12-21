## fairy-stockfish.wasm (single-threaded fork)

[![Single-threaded build](https://github.com/playabstractgames/fairy-stockfish.wasm/actions/workflows/single-threaded.yml/badge.svg?branch=single-threaded)](https://github.com/playabstractgames/fairy-stockfish.wasm/actions/workflows/single-threaded.yml)
[![CI](https://github.com/playabstractgames/fairy-stockfish.wasm/actions/workflows/ci.yml/badge.svg?branch=single-threaded)](https://github.com/playabstractgames/fairy-stockfish.wasm/actions/workflows/ci.yml)

WebAssembly port of [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish), used by
[playabstractgames.com](https://playabstractgames.com) as the computer opponent and analysis engine
for several of its board games. This fork of
[fairy-stockfish/fairy-stockfish.wasm](https://github.com/fairy-stockfish/fairy-stockfish.wasm) adds
a single-threaded build; the upstream threaded build is unchanged and still published to npm as
[`fairy-stockfish-nnue.wasm`](https://www.npmjs.com/package/fairy-stockfish-nnue.wasm).

### Use on playabstractgames.com

The engine runs entirely in the player's browser, in a Web Worker, and is driven over UCI. It plays:

- **Xiangqi** (Chinese chess)
- **Shogi** (Japanese chess)
- **Janggi** (Korean chess)
- **Makruk** (Thai chess)
- **Ataxx**
- **Breakthrough**

For these games it is used for:

- **Playing against the computer**, at ten levels, set through `Skill Level` and a time or node
  budget per move (`go movetime` / `go nodes`).
- **The evaluation bar**, a separate engine instance that scores the position on screen while the
  bar is switched on.
- **Game review**, which grades every move of a finished game. It searches a fixed number of nodes
  per position, so the same game always gets the same grades.

Why a single-threaded build: the threaded build needs `SharedArrayBuffer`, so every page that loads
it must be cross-origin isolated (`Cross-Origin-Opener-Policy` and
`Cross-Origin-Embedder-Policy` headers), which restricts what else those pages can load.

For development, see [`src/emscripten/README.md`](src/emscripten/README.md).

## Single-threaded build (this fork)

This fork adds a build without pthreads: `make -C src build ARCH=wasm threads=no embedded_nnue=no`
(then `make -C src emscripten_copy_files ARCH=wasm threads=no embedded_nnue=no`). It needs no
`SharedArrayBuffer`, so the page that uses it needs no COOP/COEP headers. It runs in a plain
Web Worker:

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

## Upstream threaded build

The default branch, `single-threaded`, holds this fork's work. The `nnue` branch is kept identical
to upstream, so it can be synced with GitHub's "Sync fork" and then merged into `single-threaded`.

To release a new version of the upstream npm package (upstream maintainers only):
* Make sure CI passes (update reference bench if required)
* Bump version number in `src/emscripten/public/package.json`
* Create and push a tag with the name corresponding to the version number

## License

Fairy-Stockfish is free software under the GNU General Public License v3; see
[`Copying.txt`](Copying.txt). The full source of every build, including this fork's changes, is in
this repository.
