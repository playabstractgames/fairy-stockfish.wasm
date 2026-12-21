//
// Single-threaded build (threads=no): the same API as preamble.js, without
// pthreads. Commands go into a queue that UCI::loop awaits through Asyncify;
// "go" runs the whole search before the next command is read.
//

class Queue {
  constructor() {
    this.getter = null;
    this.list = [];
  }
  async get() {
    if (this.list.length > 0) {
      return this.list.shift();
    }
    return await new Promise((resolve) => (this.getter = resolve));
  }
  put(x) {
    if (this.getter) {
      const getter = this.getter;
      this.getter = null;
      getter(x);
      return;
    }
    this.list.push(x);
  }
}

Module["queue"] = new Queue();

Module["postMessage"] = (data) => {
  Module["queue"].put(data);
};

const listeners = [];

Module["addMessageListener"] = (listener) => {
  listeners.push(listener);
};

Module["removeMessageListener"] = (listener) => {
  const i = listeners.indexOf(listener);
  if (i >= 0) {
    listeners.splice(i, 1);
  }
};

Module["print"] = Module["printErr"] = (data) => {
  if (listeners.length === 0) {
    console.log(data);
    return;
  }
  for (let listener of listeners) {
    listener(data);
  }
};

Module["terminate"] = () => {};
