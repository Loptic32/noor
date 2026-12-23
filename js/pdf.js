// فتح ملفات PDF من تخزين الجهاز بدون ما ينقرا الملف كله
let lib = null; const base = new URL('../lib/pdfjs/', import.meta.url).href;
export async function openPdf(blob) {
  if (!lib) { lib = await import('../lib/pdfjs/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs'; }
  class Range extends lib.PDFDataRangeTransport { requestDataRange(a, b) { blob.slice(a, b).arrayBuffer().then(x => this.onDataRange(a, new Uint8Array(x))); } }
  return lib.getDocument({ range: new Range(blob.size, null), rangeChunkSize: 1 << 18, disableAutoFetch: true, disableStream: true, wasmUrl: base + 'wasm/', standardFontDataUrl: base + 'fonts/', isEvalSupported: false }).promise;
}
export async function draw(page, scale, max = 9e6) {
  const v1 = page.getViewport({ scale: 1 }), s = Math.min(scale, Math.sqrt(max / (v1.width * v1.height))), v = page.getViewport({ scale: s }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); const x = c.getContext('2d', { alpha: false, willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await page.render({ canvasContext: x, canvas: c, viewport: v }).promise; return { c, x, s };
}
