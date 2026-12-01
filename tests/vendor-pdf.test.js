const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

test('vendored browser PDF bundles load offline and register AutoTable 5', () => {
  const root = path.join(__dirname, '..', 'js', 'vendor');
  const sandbox = {
    console, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, TextEncoder, TextDecoder,
    atob: global.atob, btoa: global.btoa, navigator: { userAgent: 'node' },
    document: { createElement() { return {}; } },
  };
  sandbox.globalThis = sandbox; sandbox.window = sandbox; sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'jspdf.umd.min.js'), 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'jspdf-autotable.min.js'), 'utf8'), sandbox);
  assert.equal(typeof sandbox.jspdf.jsPDF, 'function');
  assert.equal(typeof sandbox.applyPlugin, 'function');
  sandbox.applyPlugin(sandbox.jspdf.jsPDF);
  const doc = new sandbox.jspdf.jsPDF();
  assert.equal(typeof doc.autoTable, 'function', 'CFOPDF/FullReport doc.autoTable() call sites work in the browser');
});
