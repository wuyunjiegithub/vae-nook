import * as THREE from 'three';

/**
 * Shared real-time world motion ref for our free-roaming Gromit Corgi (格洛米).
 * Read at 60 FPS by CameraRig ('follow_gromit') without triggering React re-renders.
 */
export const gromitMotionRef = {
  position: new THREE.Vector3(2.12, 0.34, 0.92),
  rotationY: -0.78,
};
