// Two channels as two directions in a plane, y upward. The first points up and the second to the right, and both are turned
// clockwise by t. Reading and writing along them is all the algebra of this page; nothing in the picture is drawn by hand.

export type V = [x: number, y: number];
export const lines = (t: number): [V, V] => [[Math.sin(t), Math.cos(t)], [Math.cos(t), -Math.sin(t)]];
/** What the two channels read off a value: R v. */
export const read = (v: V, t: number): V => { const [a, b] = lines(t); return [a[0] * v[0] + a[1] * v[1], b[0] * v[0] + b[1] * v[1]]; };
/** Two numbers put together again along the same two directions: Rᵀ c. */
export const write = (c: V, t: number): V => { const [a, b] = lines(t); return [a[0] * c[0] + b[0] * c[1], a[1] * c[0] + b[1] * c[1]]; };
/** Through the head: read, multiplied by the gates (1, 1 in a plain head), written: Rᵀ (g ⊙ R v). */
export const through = (v: V, t: number, g: V = [1, 1]): V => { const c = read(v, t); return write([c[0] * g[0], c[1] * g[1]], t); };
