import React, { useEffect, useState } from 'react';
import { Pose, FrameData, calculateJointAngles, createFrameData } from '../utils/poseMath';
import { analyzeBasketballShot, CoachingAnalysis } from '../services/basketballCoachService';

interface JointAngleAnalyzerProps {
  poses: Pose[];
  ballPositions: any[];  // Ball position data from YOLO detection
  videoFPS: number;
  apiKey: string;
  onAnalysisComplete: (analysis: CoachingAnalysis) => void;
  onFrameDataGenerated: (frameData: FrameData[]) => void;
}

const JointAngleAnalyzer: React.FC<JointAngleAnalyzerProps> = ({
  poses,
  ballPositions,
  videoFPS,
  apiKey,
  onAnalysisComplete,
  onFrameDataGenerated
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [frameData, setFrameData] = useState<FrameData[]>([]);
  
  // Process poses and ball positions to generate frame data
  useEffect(() => {
    if (!poses.length) return;
    
    setIsAnalyzing(true);
    setProgress(0);
    
    // Create a frame data object for each pose
    const newFrameData: FrameData[] = poses.map((pose, index) => {
      const frameNumber = index;
      const timestamp = index / videoFPS;
      const ballPosition = ballPositions[index]?.length > 0 ? ballPositions[index][0] : undefined;
      
      return createFrameData(frameNumber, timestamp, pose, ballPosition);
    });
    
    setFrameData(newFrameData);
    onFrameDataGenerated(newFrameData);
    setProgress(50); // Halfway done - frame data generated
    
    // Run LLM analysis if we have an API key
    if (apiKey) {
      analyzeBasketballShot(newFrameData, apiKey)
        .then(analysis => {
          onAnalysisComplete(analysis);
          setProgress(100);
          setIsAnalyzing(false);
        })
        .catch(error => {
          console.error("Error during basketball shot analysis:", error);
          setIsAnalyzing(false);
        });
    } else {
      setProgress(100);
      setIsAnalyzing(false);
    }
  }, [poses, ballPositions, videoFPS, apiKey, onAnalysisComplete, onFrameDataGenerated]);
  
  return (
    <div className="joint-angle-analyzer">
      {isAnalyzing && (
        <div className="analyzer-progress">
          <p>Analyzing shooting form...</p>
          <progress value={progress} max={100} />
          <p>{progress}% complete</p>
        </div>
      )}
    </div>
  );
};

export default JointAngleAnalyzer;
