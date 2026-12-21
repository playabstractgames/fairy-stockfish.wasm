EXE = stockfish.js
COMP = em++
CXX = em++
comp = clang
arch = wasm
bits = 64

# Build options
wasm_simd = yes
embedded_nnue = yes
minify_js = yes
assertion = no

# threads=no: a build without pthreads, so without SharedArrayBuffer. It runs
# in a plain Web Worker and needs no COOP/COEP headers. Searches run to
# completion inside "go" (see SINGLE_THREADED in thread.cpp).
threads = yes

VPATH := $(VPATH):emscripten
EM_CXXFLAGS +=
EM_LDFLAGS += \
	-s MODULARIZE=1 -s EXPORT_NAME="Stockfish" -s ENVIRONMENT=web,worker,node \
	-s STRICT=1 \
	-s ASYNCIFY=1 -s 'ASYNCIFY_IMPORTS=["emscripten_utils_getline_impl"]' \
	-s ALLOW_MEMORY_GROWTH=1 -s INITIAL_MEMORY=$$((1 << 27)) -s MAXIMUM_MEMORY=$$((1 << 31)) \
	-s FILESYSTEM=1 -s EXPORTED_RUNTIME_METHODS=["FS"] \
	-s ALLOW_UNIMPLEMENTED_SYSCALLS

ifeq ($(threads),yes)
	EM_LDFLAGS += --pre-js emscripten/preamble.js -s USE_PTHREADS=1 -s PROXY_TO_PTHREAD=1
else
	EM_CXXFLAGS += -DSINGLE_THREADED
	# getline is only ever called directly from UCI::loop, never through a
	# function pointer, so Asyncify need not instrument every indirect call
	# (which would slow the search down).
	EM_LDFLAGS += --pre-js emscripten/preamble-single.js -s ASYNCIFY_IGNORE_INDIRECT=1
	# The search now runs on the main stack, which Emscripten keeps at 64 KB by
	# default; native Stockfish gives each search thread 8 MB.
	EM_LDFLAGS += -s STACK_SIZE=8MB
	# STRICT=1 reads only the Module properties listed here; the preamble sets print.
	EM_LDFLAGS += -s 'INCOMING_MODULE_JS_API=["print","printErr","locateFile","wasmBinary","instantiateWasm"]'
endif

ifeq ($(minify_js),yes)
	EM_LDFLAGS += --closure 1
else
	EM_LDFLAGS += --closure 0 --minify 0
endif

ifeq ($(assertion),yes)
	EM_LDFLAGS += -s ASSERTIONS=1
else
	EM_LDFLAGS += -s ASSERTIONS=0
endif

ifeq ($(wasm_simd),yes)
	EM_CXXFLAGS += -DUSE_WASM_SIMD -msimd128
	SRCS += emscripten/wasm_simd.cpp
endif

ifeq ($(embedded_nnue),yes)
	SRCS += emscripten/embedded_nnue.cpp
else
	EM_CXXFLAGS += -DNNUE_EMBEDDING_OFF
endif

EM_COMMIT = $(shell git rev-parse --short HEAD)
EM_UPSTREAM = $(shell git rev-parse --short $$(git merge-base HEAD upstream/master))
EM_EMSCRIPTEN = $(shell emsdk list | grep INSTALLED | head -n 1 | awk '{ print $$1 }')

EXTRACXXFLAGS += \
	-DUSE_POPCNT $(EM_CXXFLAGS) \
	-DEM_COMMIT=$(EM_COMMIT) \
	-DEM_UPSTREAM=$(EM_UPSTREAM) \
	-DEM_EMSCRIPTEN=$(EM_EMSCRIPTEN)
EXTRALDFLAGS += $(EM_LDFLAGS)

EM_ARTIFACTS += \
	stockfish.js stockfish.wasm stockfish.worker.js \
	emscripten/embedded_nnue.cpp \
	emscripten/public/stockfish.js emscripten/public/stockfish.wasm emscripten/public/stockfish.worker.js \
	emscripten/public/AUTHORS emscripten/public/Copying.txt

ifeq ($(embedded_nnue),yes)
emscripten/embedded_nnue.cpp: net
	@echo "-- Generate embedded_nnue.cpp --"
	node emscripten/misc/embedded_nnue.js < $(nnuenet) > emscripten/embedded_nnue.cpp
endif

emscripten_copy_files:
	cp -f ../AUTHORS ../Copying.txt stockfish.js stockfish.wasm emscripten/public
ifeq ($(threads),no)
	cp -f emscripten/worker-single.js emscripten/public/stockfish-single-worker.js
endif
ifeq ($(threads),yes)
	cat stockfish.worker.js emscripten/worker-postamble.js > emscripten/public/stockfish.worker.js
endif

emscripten_build: build emscripten_copy_files

emscripten_clean: clean
	@rm -f $(EM_ARTIFACTS)
