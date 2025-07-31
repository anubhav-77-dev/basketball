
import { useState, useRef, useEffect } from "react";
import PoseYoloOverlay from "./components/PoseYoloOverlay";
import Pose3DOverlay from "./components/Pose3DOverlay";
import JointAngleAnalyzer from "./components/JointAngleAnalyzer";
import BasketballCoachFeedback from "./components/BasketballCoachFeedback";
import { FrameData } from "./utils/poseMath";
import { CoachingAnalysis } from "./services/basketballCoachService";

export default function App() {
  // View mode: 2D or 3D
  const [view, setView] = useState<"2d" | "3d">("2d");
  
  // LLM API key (would typically come from environment variable or user input)
  const [apiKey, setApiKey] = useState<string>("");
  
  // Store analysis results
  const [frameData, setFrameData] = useState<FrameData[]>([]);
  const [coachingAnalysis, setCoachingAnalysis] = useState<CoachingAnalysis | null>(null);
  
  // Track current video time for synchronized feedback
  const [currentTime, setCurrentTime] = useState<number>(0);
  
  // Video element reference
  const videoRef = useRef<HTMLVideoElement | null>(null);
  
  // Poses and ball positions collected from child components
  const [poses, setPoses] = useState<any[]>([]);
  const [ballPositions, setBallPositions] = useState<any[]>([]);
  const [videoFPS, setVideoFPS] = useState<number>(30); // Default FPS
  
  // Handle video time updates
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };
  
  // Jump to a specific timestamp in the video
  const jumpToTimestamp = (timestamp: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = timestamp;
      videoRef.current.play().catch(err => console.error("Error playing video:", err));
    }
  };
  
  // Handle when frame data is generated
  const handleFrameDataGenerated = (data: FrameData[]) => {
    setFrameData(data);
    console.log(`Generated frame data for ${data.length} frames`);
  };
  
  // Handle when analysis is completed
  const handleAnalysisComplete = (analysis: CoachingAnalysis) => {
    setCoachingAnalysis(analysis);
    console.log("Basketball coaching analysis completed:", analysis);
  };
  
  // Handle API key change
  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setApiKey(e.target.value);
  };
  
  // Collect poses and ball positions from child components
  const handlePosesUpdate = (newPoses: any[]) => {
    setPoses(newPoses);
  };
  
  const handleBallPositionsUpdate = (newPositions: any[]) => {
    setBallPositions(newPositions);
  };

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "2rem" }}>
      <header style={{ textAlign: "center", marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "2rem", fontWeight: "bold", marginBottom: "0.5rem" }}>Shot Doctor AI</h1>
        <p style={{ color: "#9CA3AF", marginBottom: "1rem" }}>Basketball form analysis with real-time AI coaching</p>
        
        {/* API Key Input */}
        <div style={{ marginBottom: "1rem" }}>
          <input
            type="password"
            placeholder="Enter your Gemini API key"
            value={apiKey}
            onChange={handleApiKeyChange}
            style={{ 
              padding: "0.5rem 1rem", 
              border: "1px solid #4B5563", 
              borderRadius: "0.5rem",
              width: "100%",
              maxWidth: "400px",
              backgroundColor: "#1F2937",
              color: "white"
            }}
          />
        </div>
        
        {/* View toggle */}
        <div style={{ display: "flex", justifyContent: "center", gap: "1rem", marginBottom: "1.5rem" }}>
          <button 
            style={{ 
              padding: "0.5rem 1rem", 
              borderRadius: "0.5rem",
              backgroundColor: view === "2d" ? "#F97316" : "#374151",
              color: "white",
              border: "none",
              cursor: "pointer"
            }}
            onClick={() => setView("2d")}
          >
            2D View
          </button>
          <button 
            style={{ 
              padding: "0.5rem 1rem", 
              borderRadius: "0.5rem",
              backgroundColor: view === "3d" ? "#F97316" : "#374151",
              color: "white",
              border: "none",
              cursor: "pointer"
            }}
            onClick={() => setView("3d")}
          >
            3D View
          </button>
        </div>
      </header>
      
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        <div style={{ width: "100%" }}>
          {/* Video player with pose overlay */}
          <div style={{ borderRadius: "0.5rem", overflow: "hidden" }}>
            {view === "2d" ? (
              <PoseYoloOverlay
                videoRef={videoRef}
                onPosesUpdate={handlePosesUpdate}
                onBallPositionsUpdate={handleBallPositionsUpdate}
                onFpsDetected={setVideoFPS}
                onTimeUpdate={handleTimeUpdate}
              />
            ) : (
              <Pose3DOverlay
                videoRef={videoRef}
                onPosesUpdate={handlePosesUpdate}
                onBallPositionsUpdate={handleBallPositionsUpdate}
                onFpsDetected={setVideoFPS}
                onTimeUpdate={handleTimeUpdate}
              />
            )}
          </div>
          
          {/* Joint angle analyzer (hidden component) */}
          {poses.length > 0 && (
            <JointAngleAnalyzer
              poses={poses}
              ballPositions={ballPositions}
              videoFPS={videoFPS}
              apiKey={apiKey}
              onAnalysisComplete={handleAnalysisComplete}
              onFrameDataGenerated={handleFrameDataGenerated}
            />
          )}
        </div>
        
        {/* Coach feedback panel */}
        <div style={{ 
          width: "100%", 
          backgroundColor: "#1F2937", 
          padding: "1rem", 
          borderRadius: "0.5rem",
          color: "white" 
        }}>
          <BasketballCoachFeedback
            analysis={coachingAnalysis}
            currentTime={currentTime}
            onFeedbackClick={jumpToTimestamp}
          />
        </div>
      </div>
    </div>
  );
}
