const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadTsModule(tsFilePath) {
  const source = fs.readFileSync(tsFilePath, "utf8");
  const out = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2019,
      module: ts.ModuleKind.CommonJS,
      strict: true,
    },
    fileName: tsFilePath,
  });

  const module = { exports: {} };
  const sandbox = {
    module,
    exports: module.exports,
    require,
    __filename: tsFilePath,
    __dirname: path.dirname(tsFilePath),
    console,
    globalThis,
  };
  vm.runInNewContext(out.outputText, sandbox, { filename: tsFilePath });
  return module.exports;
}

function createMemoryStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(String(key), String(value));
    },
    removeItem(key) {
      map.delete(String(key));
    },
  };
}

const mod = loadTsModule(path.join(__dirname, "..", "lib", "persistence.ts"));

test("validatePersistedState: rejects invalid input", () => {
  assert.equal(mod.validatePersistedState(null), false);
  assert.equal(mod.validatePersistedState({}), false);
  assert.equal(mod.validatePersistedState({ version: 1 }), false);
});

test("save/load roundtrip", () => {
  const storage = createMemoryStorage();
  const state = {
    version: 1,
    updatedAt: Date.now(),
    activeId: "c1",
    conversations: [
      {
        id: "c1",
        title: "前端 · React",
        roleId: "java_backend",
        createdAt: 1,
        updatedAt: 2,
        messages: [{ id: "m1", role: "assistant", content: "hi", timestamp: 3 }],
      },
    ],
    askedMap: { c1: [] },
    courseMap: { c1: "前端" },
  };

  const saved = mod.savePersistedState(state, { storage, quotaBytes: 1024 * 1024, nearLimitRatio: 0.8 });
  assert.equal(saved.ok, true);

  const loaded = mod.loadPersistedState(storage);
  assert.ok(loaded);
  assert.equal(loaded.activeId, "c1");
  assert.equal(loaded.conversations[0].messages[0].content, "hi");
});

test("loadPersistedState: returns null for corrupt json", () => {
  const storage = createMemoryStorage();
  storage.setItem(mod.PERSIST_KEY, "{bad-json");
  const loaded = mod.loadPersistedState(storage);
  assert.equal(loaded, null);
});

test("nearLimit: flags when projected usage is high", () => {
  const storage = createMemoryStorage();
  const big = "x".repeat(9000);
  const state = {
    version: 1,
    updatedAt: Date.now(),
    activeId: "c1",
    conversations: [
      {
        id: "c1",
        title: big,
        roleId: "java_backend",
        createdAt: 1,
        updatedAt: 2,
        messages: [{ id: "m1", role: "assistant", content: big, timestamp: 3 }],
      },
    ],
    askedMap: { c1: [] },
    courseMap: { c1: "前端" },
  };
  const saved = mod.savePersistedState(state, { storage, quotaBytes: 20_000, nearLimitRatio: 0.8 });
  assert.equal(saved.ok, true);
  assert.equal(saved.nearLimit, true);
});

