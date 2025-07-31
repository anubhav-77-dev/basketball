
// Shared type definitions

export interface PoseProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onPosesUpdate?: (poses: any[]) => void;
  onBallPositionsUpdate?: (positions: any[]) => void;
  onFpsDetected?: (fps: number) => void;
  onTimeUpdate?: (e: Event) => void;
}

export interface TimestampedFeedback {
  timestamp: number; // The time in seconds in the video where the feedback applies.
  category: string; // The category of feedback, e.g., "Elbow Alignment", "Stance".
  feedback: string; // The specific, actionable advice for that moment.
}

export interface AnalysisResult {
  summary: string; // An overall summary of the player's strengths and main area for improvement.
  events: TimestampedFeedback[]; // An array of feedback events, sorted by timestamp.
}

// Extended feedback structure for basketball coaching
export interface CoachingFeedback {
  timestamp: number;
  category: string;
  feedback: string;
  confidence: number;
}

export interface CoachingAnalysis {
  summary: string;
  shotQualityScore: number; // 0-100 rating of the overall shot
  keyStrengths: string[];
  areasForImprovement: string[];
  detailedFeedback: CoachingFeedback[];
}

