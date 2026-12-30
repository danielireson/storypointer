// Install with Playwright addInitScript. Keep counters and instrumentation
// outside the app, and never retain WebGL resources to measure them.
declare global {
  interface Window {
    readGraphics?: () => { calls: number; buffers: number; textures: number; programs: number };
  }
}
export function probeGraphics() {
  const api = WebGL2RenderingContext.prototype;
  let calls = 0;
  function counter() {
    const handles = new WeakSet<object>();
    let size = 0;
    return {
      add(resource: object) {
        handles.add(resource);
        size++;
      },
      delete(resource: object) {
        if (handles.delete(resource)) size--;
      },
      get size() {
        return size;
      },
    };
  }
  const buffers = counter(),
    textures = counter(),
    programs = counter();
  for (const key of [
    "drawArrays",
    "drawElements",
    "drawArraysInstanced",
    "drawElementsInstanced",
  ] as const) {
    const method = api[key];
    Object.defineProperty(api, key, {
      configurable: true,
      writable: true,
      value: function (this: WebGL2RenderingContext, ...args: unknown[]) {
        calls++;
        return Reflect.apply(method, this, args);
      },
    });
  }
  for (const [name, live] of [
    ["Buffer", buffers],
    ["Texture", textures],
    ["Program", programs],
  ] as const) {
    const make = `create${name}` as const,
      drop = `delete${name}` as const;
    const create = api[make],
      destroy = api[drop];
    Object.defineProperty(api, make, {
      configurable: true,
      writable: true,
      value: function (this: WebGL2RenderingContext) {
        const resource = Reflect.apply(create, this, []);
        if (resource) live.add(resource);
        return resource;
      },
    });
    Object.defineProperty(api, drop, {
      configurable: true,
      writable: true,
      value: function (this: WebGL2RenderingContext, resource: object) {
        live.delete(resource);
        return Reflect.apply(destroy, this, [resource]);
      },
    });
  }
  window.readGraphics = () => ({
    calls,
    buffers: buffers.size,
    textures: textures.size,
    programs: programs.size,
  });
}
