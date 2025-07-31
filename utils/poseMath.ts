export function getAngle(a: {x: number, y: number}, b: {x: number, y: number}, c: {x: number, y: number}): number {
  // Returns angle at point b in degrees
  const ab = {x: a.x - b.x, y: a.y - b.y};
  const cb = {x: c.x - b.x, y: c.y - b.y};
  const dot = ab.x * cb.x + ab.y * cb.y;
  const magAB = Math.sqrt(ab.x**2 + ab.y**2);
  const magCB = Math.sqrt(cb.x**2 + cb.y**2);
  const angleRad = Math.acos(dot / (magAB * magCB));
  return angleRad * (180 / Math.PI);
} 

// 3D angle calculation
export function getAngle3D(a: {x: number, y: number, z: number}, b: {x: number, y: number, z: number}, c: {x: number, y: number, z: number}): number {
  // Returns angle at point b in 3D space in degrees
  const ab = {x: a.x - b.x, y: a.y - b.y, z: a.z - b.z};
  const cb = {x: c.x - b.x, y: c.y - b.y, z: c.z - b.z};
  const dot = ab.x * cb.x + ab.y * cb.y + ab.z * cb.z;
  const magAB = Math.sqrt(ab.x**2 + ab.y**2 + ab.z**2);
  const magCB = Math.sqrt(cb.x**2 + cb.y**2 + cb.z**2);
  const angleRad = Math.acos(dot / (magAB * magCB));
  return angleRad * (180 / Math.PI);
}

// Convert MediaPipe coordinates to Three.js coordinates
export function mediapipeToThreeJS(landmark: {x: number, y: number, z: number, visibility?: number}) {
  return {
    x: (landmark.x - 0.5) * 2,    // Convert [0,1] to [-1,1] 
    y: -(landmark.y - 0.5) * 2,   // Flip Y and convert [0,1] to [-1,1]
    z: landmark.z * 2,            // Scale Z for better visibility
    visibility: landmark.visibility
  };
}

// Improved 3D ball position estimation
export function estimateBallPosition3D(
  x1: number, y1: number, 
  x2: number, y2: number, 
  canvasWidth: number, 
  canvasHeight: number
): [number, number, number] {
  // Convert from pixel coordinates to Three.js world coordinates
  const worldX = (((x1 + x2) / 2) / canvasWidth - 0.5) * 2;
  const worldY = -((((y1 + y2) / 2) / canvasHeight - 0.5) * 2);
  
  // Estimate z-position based on ball size (larger balls are closer)
  const ballWidth = x2 - x1;
  const normalizedSize = ballWidth / canvasWidth;
  const maxDistance = 5;
  
  // Non-linear mapping: larger balls are closer to camera
  const distance = maxDistance * (1 - Math.pow(normalizedSize, 0.7));
  
  return [worldX, worldY, -distance];
}

// Calculate ball trajectory points
export function calculateTrajectoryPoints(
  ballPositions: Array<{
    position: [number, number, number], 
    timestamp: number
  }>
): Array<{position: [number, number, number], timestamp: number}> {
  if (ballPositions.length < 2) return ballPositions;
  
  // Smooth trajectory using moving average
  const smoothedPositions = [];
  const windowSize = 3;
  
  for (let i = 0; i < ballPositions.length; i++) {
    const window = [];
    
    // Collect window of positions
    for (let j = Math.max(0, i - Math.floor(windowSize / 2)); 
         j <= Math.min(ballPositions.length - 1, i + Math.floor(windowSize / 2)); 
         j++) {
      window.push(ballPositions[j]);
    }
    
    // Calculate average position
    const avgX = window.reduce((sum, p) => sum + p.position[0], 0) / window.length;
    const avgY = window.reduce((sum, p) => sum + p.position[1], 0) / window.length;
    const avgZ = window.reduce((sum, p) => sum + p.position[2], 0) / window.length;
    
    smoothedPositions.push({
      position: [avgX, avgY, avgZ] as [number, number, number],
      timestamp: ballPositions[i].timestamp
    });
  }
  
  return smoothedPositions;
}

// Calculate key shooting metrics from 3D data
export interface ShootingMetrics {
  releaseAngle: number | null;      // Angle of ball release (degrees)
  releaseSpeed: number | null;      // Speed at release (arbitrary units)
  releaseHeight: number | null;     // Height of ball at release (normalized)
  arcHeight: number | null;         // Maximum height of shot arc (normalized)
  elbowAngle: number | null;        // Shooting elbow angle at release (degrees)
  kneeAngle: number | null;         // Knee bend angle at release (degrees)
  formScore: number | null;         // Overall form score (0-100)
}

export function calculateShootingMetrics(
  ballTrajectory: Array<{position: [number, number, number], timestamp: number}>,
  poseData: any,
  releaseFrameIndex: number
): ShootingMetrics {
  const metrics: ShootingMetrics = {
    releaseAngle: null,
    releaseSpeed: null,
    releaseHeight: null,
    arcHeight: null,
    elbowAngle: null,
    kneeAngle: null,
    formScore: null
  };
  
  if (ballTrajectory.length < 3 || !poseData || releaseFrameIndex >= ballTrajectory.length) {
    return metrics;
  }
  
  try {
    // Release angle calculation (using 3 points after release)
    const p1 = ballTrajectory[releaseFrameIndex].position;
    const p2 = ballTrajectory[releaseFrameIndex + 1]?.position;
    const p3 = ballTrajectory[releaseFrameIndex + 2]?.position;
    
    if (p1 && p2 && p3) {
      const vec1 = {x: p2[0] - p1[0], y: p2[1] - p1[1], z: p2[2] - p1[2]};
      const vec2 = {x: 1, y: 0, z: 0}; // Horizontal reference
      
      // Angle in XY plane
      const dotProduct = vec1.x * vec2.x + vec1.y * vec2.y;
      const magVec1 = Math.sqrt(vec1.x**2 + vec1.y**2);
      const magVec2 = 1;
      
      const radians = Math.acos(dotProduct / (magVec1 * magVec2));
      metrics.releaseAngle = 90 - (radians * (180 / Math.PI));
    }
    
    // Release speed (distance between points / time)
    const releasePoint = ballTrajectory[releaseFrameIndex];
    const nextPoint = ballTrajectory[releaseFrameIndex + 1];
    
    if (releasePoint && nextPoint) {
      const distance = Math.sqrt(
        Math.pow(nextPoint.position[0] - releasePoint.position[0], 2) +
        Math.pow(nextPoint.position[1] - releasePoint.position[1], 2) +
        Math.pow(nextPoint.position[2] - releasePoint.position[2], 2)
      );
      
      const timeDiff = nextPoint.timestamp - releasePoint.timestamp;
      metrics.releaseSpeed = timeDiff > 0 ? distance / timeDiff : null;
    }
    
    // Release height (normalized)
    metrics.releaseHeight = ballTrajectory[releaseFrameIndex].position[1];
    
    // Arc height (maximum height in trajectory)
    metrics.arcHeight = Math.max(...ballTrajectory.map(p => p.position[1]));
    
    // Elbow angle at release
    if (poseData.poseLandmarks) {
      const landmarks = poseData.poseLandmarks;
      // Determine which arm is shooting (simplistic approach: use right arm)
      const shoulder = landmarks[12]; // Right shoulder
      const elbow = landmarks[14];    // Right elbow
      const wrist = landmarks[16];    // Right wrist
      
      if (shoulder && elbow && wrist && 
          shoulder.visibility > 0.5 && 
          elbow.visibility > 0.5 && 
          wrist.visibility > 0.5) {
        metrics.elbowAngle = getAngle3D(
          {x: shoulder.x, y: shoulder.y, z: shoulder.z},
          {x: elbow.x, y: elbow.y, z: elbow.z},
          {x: wrist.x, y: wrist.y, z: wrist.z}
        );
      }
      
      // Knee angle at release (right knee)
      const hip = landmarks[24];     // Right hip
      const knee = landmarks[26];    // Right knee
      const ankle = landmarks[28];   // Right ankle
      
      if (hip && knee && ankle && 
          hip.visibility > 0.5 && 
          knee.visibility > 0.5 && 
          ankle.visibility > 0.5) {
        metrics.kneeAngle = getAngle3D(
          {x: hip.x, y: hip.y, z: hip.z},
          {x: knee.x, y: knee.y, z: knee.z},
          {x: ankle.x, y: ankle.y, z: ankle.z}
        );
      }
    }
    
    // Calculate overall form score (simplified)
    let score = 0;
    let numFactors = 0;
    
    // Ideal release angle is around 45-52 degrees
    if (metrics.releaseAngle !== null) {
      const idealAngle = 48;
      const angleDiff = Math.abs(metrics.releaseAngle - idealAngle);
      const angleScore = Math.max(0, 100 - (angleDiff * 3));
      score += angleScore;
      numFactors++;
    }
    
    // Ideal elbow angle is around 90 degrees at release
    if (metrics.elbowAngle !== null) {
      const idealElbowAngle = 90;
      const elbowDiff = Math.abs(metrics.elbowAngle - idealElbowAngle);
      const elbowScore = Math.max(0, 100 - (elbowDiff * 2));
      score += elbowScore;
      numFactors++;
    }
    
    // Knee bend (should be flexed, around 120-140 degrees)
    if (metrics.kneeAngle !== null) {
      const idealKneeAngle = 130;
      const kneeDiff = Math.abs(metrics.kneeAngle - idealKneeAngle);
      const kneeScore = Math.max(0, 100 - (kneeDiff * 1.5));
      score += kneeScore;
      numFactors++;
    }
    
    metrics.formScore = numFactors > 0 ? Math.round(score / numFactors) : null;
    
  } catch (error) {
    console.error("Error calculating shooting metrics:", error);
  }
  
  return metrics;
}