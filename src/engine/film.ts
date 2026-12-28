// Pictures the lights can stand in: a film is a few grey frames of the same size, and a pane is a place where the lights
// show one of its frames, each light one point of it. The page about diffusion models is made of these.

/** Grey frames of `side` by `side` points, one after another. */
export interface Film { side: number; n: number; data: Uint8Array }
/** Where a picture stands (px, from the scene's corner), which frame it shows (between two of them too), how much of it is noise (0 to 1, as a share of its variance), and how strongly it shows. */
export interface Pane { x: number; y: number; w: number; h: number; frame: number; noise: number; a: number; /** The part of the picture that is this pane's, from left (0) to right (1): two panes can share one picture. */ part?: [number, number] }
/** As many panes as a scene can have. The first four belong to the formation "four", the other two to "two". */
export const PANES = 6;

/** Fetches a film: an image of frames one under another. */
export async function film(url: string): Promise<Film> {
  const image = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }), { width: side, height } = image;
  const el = document.createElement("canvas"); el.width = side; el.height = height;
  const c = el.getContext("2d", { willReadFrequently: true })!; c.drawImage(image, 0, 0); image.close();
  const rgba = c.getImageData(0, 0, side, height).data, data = new Uint8Array(side * height);
  for (let i = 0; i < data.length; i += 1) data[i] = rgba[i * 4];
  return { side, n: Math.round(height / side), data };
}
