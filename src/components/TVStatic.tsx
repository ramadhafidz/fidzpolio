import styles from './TVStatic.module.css';

// Shift a single oversized grain texture in steps, like successive fields of TV snow.
function drawSnow(canvas: HTMLCanvasElement | null) {
  if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const gain = Math.random() < .08 ? .25 : .75 + Math.random() * .25;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const value = Math.random() ** 1.5 * 255 * gain;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

export function TVStatic() {
  return (
    <div className={styles.static} aria-hidden="true">
      <canvas ref={drawSnow} width="320" height="180" />
    </div>
  );
}
