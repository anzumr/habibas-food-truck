/** Shape of the food on the plate, shared by the 3D model and the 2D sauce drawing. */
export const mound = (x, z) => 0.05 + 0.3 * Math.exp(-(((x - 0.05) / 0.42) ** 2) - (z / 0.4) ** 2);
export const foodHeight = (x, z) => 0.15 + mound(x + 0.14, z) * 1.02 + (x > 0.1 ? 0.02 : 0);
