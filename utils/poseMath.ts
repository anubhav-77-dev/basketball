// Type definitions for landmarks and poses
export type Landmark = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};

export type Pose = {
  keypoints: Landmark[];
  score?: number;
};

export type JointAngles = {
  rightElbow: number;
  leftElbow: number;
  rightShoulder: number;
  leftShoulder: number;
  rightHip: number;
  leftHip: number;
  rightKnee: number;
  leftKnee: number;
  rightAnkle: number;
  leftAnkle: number;
  rightWrist: number;
  leftWrist: number;
};

export type FrameData = {
  frameNumber: number;
  timestamp: number;
  pose: Pose;
  angles: JointAngles;
  ballPosition?: Landmark;
};

// MediaPipe Pose keypoint indices
export const KEYPOINT_DICT = {
  nose: 0,
  leftEye: 1,
  rightEye: 2,
  leftEar: 3,
  rightEar: 4,
  leftShoulder: 5,
  rightShoulder: 6,
  leftElbow: 7,
  rightElbow: 8,
  leftWrist: 9,
  rightWrist: 10,
  leftHip: 11,
  rightHip: 12,
  leftKnee: 13,
  rightKnee: 14,
  leftAnkle: 15,
  rightAnkle: 16
};

// 2D angle calculation
export function getAngle(a: Landmark, b: Landmark, c: Landmark): number {
  // Returns angle at point b in degrees
  const ab = {x: a.x - b.x, y: a.y - b.y};
  const cb = {x: c.x - b.x, y: c.y - b.y};
  const dot = ab.x * cb.x + ab.y * cb.y;
  const magAB = Math.sqrt(ab.x**2 + ab.y**2);
  const magCB = Math.sqrt(cb.x**2 + cb.y**2);
  
  // Ensure we don't divide by zero or pass invalid values to acos
  if (magAB === 0 || magCB === 0) return 0;
  
  const cosTheta = dot / (magAB * magCB);
  // Clamp cosTheta to the valid domain of acos
  const clampedCosTheta = Math.max(-1, Math.min(1, cosTheta));
  
  const angleRad = Math.acos(clampedCosTheta);
  return angleRad * (180 / Math.PI);
} 

// 3D angle calculation
export function getAngle3D(a: Landmark, b: Landmark, c: Landmark): number {
  // Returns angle at point b in 3D space in degrees
  if (a.z === undefined || b.z === undefined || c.z === undefined) {
    return getAngle(a, b, c); // Fall back to 2D if z coordinates are missing
  }
  
  const ab = {x: a.x - b.x, y: a.y - b.y, z: a.z - b.z};
  const cb = {x: c.x - b.x, y: c.y - b.y, z: c.z - b.z};
  const dot = ab.x * cb.x + ab.y * cb.y + ab.z * cb.z;
  const magAB = Math.sqrt(ab.x**2 + ab.y**2 + ab.z**2);
  const magCB = Math.sqrt(cb.x**2 + cb.y**2 + cb.z**2);
  
  // Ensure we don't divide by zero or pass invalid values to acos
  if (magAB === 0 || magCB === 0) return 0;
  
  const cosTheta = dot / (magAB * magCB);
  // Clamp cosTheta to the valid domain of acos
  const clampedCosTheta = Math.max(-1, Math.min(1, cosTheta));
  
  const angleRad = Math.acos(clampedCosTheta);
  return angleRad * (180 / Math.PI);
}

// Convert MediaPipe coordinates to Three.js coordinates
export function mediapipeToThreeJS(landmark: Landmark) {
  return {
    x: (landmark.x - 0.5) * 2,    // Convert [0,1] to [-1,1] 
    y: -(landmark.y - 0.5) * 2,   // Flip Y and convert [0,1] to [-1,1]
    z: (landmark.z || 0) * 2,     // Scale Z for better visibility
    visibility: landmark.visibility
  };
}

// Calculate all relevant joint angles for basketball analysis
export function calculateJointAngles(pose: Pose): JointAngles {
  const keypoints = pose.keypoints;
  
  // Helper function to safely get angle when keypoints might be missing
  const safeGetAngle = (a: number, b: number, c: number): number => {
    const pointA = keypoints[a];
    const pointB = keypoints[b];
    const pointC = keypoints[c];
    
    if (!pointA || !pointB || !pointC || 
        pointA.visibility && pointA.visibility < 0.5 || 
        pointB.visibility && pointB.visibility < 0.5 || 
        pointC.visibility && pointC.visibility < 0.5) {
      return 0; // Return 0 for missing or low confidence points
    }
    
    return getAngle3D(pointA, pointB, pointC);
  };
  
  const k = KEYPOINT_DICT;
  
  return {
    // Arms
    rightElbow: safeGetAngle(k.rightShoulder, k.rightElbow, k.rightWrist),
    leftElbow: safeGetAngle(k.leftShoulder, k.leftElbow, k.leftWrist),
    rightShoulder: safeGetAngle(k.rightElbow, k.rightShoulder, k.rightHip),
    leftShoulder: safeGetAngle(k.leftElbow, k.leftShoulder, k.leftHip),
    rightWrist: safeGetAngle(k.rightElbow, k.rightWrist, k.rightWrist), // Using same point as approximation
    leftWrist: safeGetAngle(k.leftElbow, k.leftWrist, k.leftWrist), // Using same point as approximation
    
    // Legs
    rightHip: safeGetAngle(k.rightShoulder, k.rightHip, k.rightKnee),
    leftHip: safeGetAngle(k.leftShoulder, k.leftHip, k.leftKnee),
    rightKnee: safeGetAngle(k.rightHip, k.rightKnee, k.rightAnkle),
    leftKnee: safeGetAngle(k.leftHip, k.leftKnee, k.leftAnkle),
    rightAnkle: safeGetAngle(k.rightKnee, k.rightAnkle, k.rightAnkle), // Using same point as approximation
    leftAnkle: safeGetAngle(k.leftKnee, k.leftAnkle, k.leftAnkle) // Using same point as approximation
  };
}

// Create a frame data object with all relevant information
export function createFrameData(frameNumber: number, timestamp: number, pose: Pose, ballPosition?: Landmark): FrameData {
  return {
    frameNumber,
    timestamp,
    pose,
    angles: calculateJointAngles(pose),
    ballPosition
  };
}