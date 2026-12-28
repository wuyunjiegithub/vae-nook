/** Shared real-time ref coordinating the front entrance door swing animation between CameraRig & BookstoreBuilding */
export const doorMotionRef = {
  /** Desired open ratio: 0 = closed, 1 = wide open inward (~85°) */
  targetOpen: 0,
  /** Current smoothly interpolated open ratio */
  currentOpen: 0,
};
