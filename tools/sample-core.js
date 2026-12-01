/* Shared sample-generation core. Both the CLI fixture generator and the
 * in-browser sample downloader now call the same seeded engine implementation.
 * The legacy --lines fixture path in tools/gen-logs.js is preserved for the
 * byte-identical EXPECTED.md pin; --engine uses this shared generator. */
const A = require('../js/analyzer.js');

module.exports = {
  mulberry32: A.mulberry32,
  sampleTargetRecords: A.sampleTargetRecords,
  engineLines(lines, seed, onChunk, onDone, onError) {
    const mb = Math.max(0.01, (lines * 450) / (1024 * 1024));
    A.genSampleStream(mb, onChunk, onDone, onError, seed);
  },
};
