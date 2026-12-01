import { Skia, type SkPathBuilder } from 'react-native-skia';

// Solid 24-unit SVG Repo logo supplied by the user; each source path keeps its own origin.
const xboxPaths = [
  'm24 12c0-.001 0-.001 0-.002 0-3.618-1.606-6.861-4.144-9.054l-.015-.013c-1.91 1.023-3.548 2.261-4.967 3.713l-.004.004c.044.046.087.085.131.132 3.719 4.012 7.106 9.73 6.546 12.471 1.53-1.985 2.452-4.508 2.452-7.246 0-.002 0-.004 0-.006z',
  'm12.591 3.955c1.68-1.104 3.699-1.833 5.872-2.022l.048-.003c-1.837-1.21-4.09-1.929-6.511-1.929-2.171 0-4.207.579-5.962 1.591l.058-.031c.658.567 2.837.781 5.484 2.4.143.089.316.142.502.142.189 0 .365-.055.513-.149l-.004.002z',
  'm9.166 6.778c.046-.049.093-.09.138-.138-1.17-1.134-2.446-2.174-3.806-3.1l-.099-.064c-.302-.221-.681-.354-1.091-.354-.146 0-.288.017-.425.049l.013-.002c-2.398 2.198-3.896 5.344-3.896 8.84 0 2.909 1.037 5.576 2.762 7.651l-.016-.02c-1.031-2.547 2.477-8.672 6.419-12.862z',
  'm12.084 9.198c-3.962 3.503-9.477 8.73-8.632 11.218 2.174 2.213 5.198 3.584 8.542 3.584 3.493 0 6.637-1.496 8.826-3.883l.008-.009c.486-2.618-4.755-7.337-8.744-10.91z',
];

// The H face from the bundled Hyrkul launch artwork.
const hyrkulPath =
  'M435 178C451.3 176.6 526 178 526 178L484 294L547 294L589 178L661 178C661 178 659.3 186.8 658 191C655.3 199.9 586.5 378.5 579 400C575.4 410.1 571.4 425.2 569 431C567.9 433.7 566.9 436.7 565 439C562.3 442.3 558.8 445.1 555 447C552.9 448.1 550.4 448.7 548 449C543 449.7 491 449 491 449L536 323L473 322C473 322 437 422.8 432 432C429.6 436.3 423 444 423 444C423 444 415.2 448.2 411 449C402.1 450.8 341 449 341 449C341 449 344 444.6 346 443C347.7 441.6 350.3 441.4 352 440C355.7 437.1 358.7 433.1 361 429C365.9 420.4 444 205 444 205L442 197C442 197 438.9 193.3 437 192C432.9 189.3 412 182 412 182C412 182 427.3 178.7 435 178Z';

/** Build the selected logo mask only when the intro mounts. */
export function createLogoArtwork(width: number, height: number, logo: 'xbox' | 'hyrkul') {
  const shape =
    logo === 'hyrkul'
      ? {
          centerX: 510,
          centerY: 309,
          radius: 169,
          entryY: 309,
          coreRadius: 13,
          paths: [hyrkulPath],
        }
      : { centerX: 12, centerY: 12, radius: 12, entryY: 16.2, coreRadius: 2.16, paths: xboxPaths };
  const radius = Math.min(width, height) * 0.16;
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = radius / shape.radius;
  const builder = Skia.PathBuilder.Make();
  for (const segment of shape.paths) {
    const source = Skia.Path.MakeFromSVGString(segment);
    if (!source) throw new Error('Invalid appearance logo path.');
    builder.addPath(
      source,
      Skia.Matrix()
        .translate(-shape.centerX * scale, -shape.centerY * scale)
        .scale(scale),
    );
    source.dispose();
  }
  const solid = builder.build();
  builder.dispose();
  return {
    solid,
    centerX,
    centerY,
    zoom: {
      // The final viewport fits inside the logo's filled core.
      completionScale: ((Math.hypot(centerX, centerY) + 2) / (shape.coreRadius * scale)) * 1.08,
      entryY: (shape.entryY - shape.centerY) * scale,
    },
  };
}

function smooth(value: number) {
  'worklet';
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}

/** Flat Series X-style fade and hold, followed by a push through the actual SVG mask. */
export function getXboxFrame(
  progress: number,
  { completionScale, entryY }: ReturnType<typeof createLogoArtwork>['zoom'],
) {
  'worklet';
  const coverEnd = 0.07;
  const maskStart = 0.44;
  const arrival = smooth((progress - coverEnd) / 0.19);
  const zoomProgress = smooth((progress - maskStart) / (1 - maskStart));
  // Ease the relative zoom so large changes in scale do not bunch up at the end.
  const zoomScale = completionScale ** zoomProgress;
  const push = (zoomScale - 1) / (completionScale - 1);
  const scale = (0.86 + arrival * 0.14) * zoomScale;
  return {
    cover: smooth(progress / coverEnd),
    scale,
    solid: arrival,
    entryY: entryY * push,
    masked: progress >= maskStart,
  };
}

/** Cut through the monochrome stage with the selected logo silhouette. */
export function appendXboxEntrance(
  builder: SkPathBuilder,
  artwork: ReturnType<typeof createLogoArtwork>,
  progress: number,
) {
  'worklet';
  const frame = getXboxFrame(progress, artwork.zoom);
  // Turn the visible logo into the opening without growing a second logo inside it.
  if (!frame.masked) return;
  builder.addPath(
    artwork.solid,
    Skia.Matrix()
      .translate(artwork.centerX, artwork.centerY)
      .scale(frame.scale)
      .translate(0, -frame.entryY),
  );
}
