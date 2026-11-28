import { Vector3 } from '../models/types';

export const dot = (a: Vector3, b: Vector3): number => a.x * b.x + a.y * b.y + a.z * b.z;

export const cross = (a: Vector3, b: Vector3): Vector3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

export const norm = (a: Vector3): number => Math.sqrt(dot(a, a));

export const scale = (a: Vector3, k: number): Vector3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });

export const add = (a: Vector3, b: Vector3): Vector3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });

export const normalize = (a: Vector3): Vector3 => {
  const n = norm(a);
  return n === 0 ? { x: 0, y: 0, z: 0 } : scale(a, 1 / n);
};

/** Angle between two vectors in radians (0..PI). atan2 is more accurate than acos near 0 and PI. */
export const angleBetween = (a: Vector3, b: Vector3): number => Math.atan2(norm(cross(a, b)), dot(a, b));

export const RAD_TO_DEG = 180 / Math.PI;
