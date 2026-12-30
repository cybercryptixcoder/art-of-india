// Runs in the background, several at once. Each paints one strip of the picture and hands it over.
const paint = painter(WORLD);
onmessage = ({ data: job }) => {
  const t = performance.now(),
    c = new OffscreenCanvas(job.W, job.H),
    g = c.getContext('2d', { willReadFrequently: true, alpha: false }), // kept in ordinary memory: graphics memory can run out
    shapes = paint(g, job),
    bitmap = c.transferToImageBitmap();
  postMessage({ picture: job.picture, strip: job.strip, bitmap, shapes, ms: performance.now() - t }, [bitmap]);
};
postMessage({ ready: true });
