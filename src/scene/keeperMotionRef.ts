import * as THREE from 'three';

/**
 * Zero-rerender shared live transform ref for the autonomous 3D Storekeeper,
 * read at 60fps by CameraRig when 'follow_keeper' mode is active.
 */
export const keeperMotionRef = {
  position: new THREE.Vector3(1.45, 0.32, -0.85),
  rotationY: Math.PI / 2,
};
