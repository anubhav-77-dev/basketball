
import { useState } from "react";
import PoseYoloOverlay from "./components/PoseYoloOverlay";
import Pose3DOverlay from "./components/Pose3DOverlay";

export default function App() {
  const [view, setView] = useState<"2d" | "3d">("2d");

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">Shot Doctor AI</h1>
        <p className="text-gray-600 mb-6">Basketball form analysis with real-time AI tracking</p>
        
        {/* View toggle */}
        <div className="flex justify-center gap-4 mb-6">
          <button 
            className={`px-6 py-3 rounded-lg transition-all ${
              view === "2d" 
                ? "bg-orange-500 text-white shadow-lg scale-105" 
                : "bg-gray-200 hover:bg-gray-300"
            }`}
            onClick={() => setView("2d")}
          >
            <span className="mr-2">📊</span> 2D Analysis
          </button>
          <button 
            className={`px-6 py-3 rounded-lg transition-all ${
              view === "3d" 
                ? "bg-orange-500 text-white shadow-lg scale-105" 
                : "bg-gray-200 hover:bg-gray-300"
            }`}
            onClick={() => setView("3d")}
          >
            <span className="mr-2">🏀</span> 3D Analysis
          </button>
        </div>
        
        {/* View description */}
        <div className="text-sm text-gray-600 mb-6">
          {view === "2d" ? (
            "2D view shows raw pose detection and ball tracking overlay"
          ) : (
            <span>
              3D view with enhanced visuals allows interactive analysis from any angle. 
              <strong className="text-orange-600 ml-1">New!</strong> 
              <span className="ml-1">Improved court, ball textures and trajectory visualization.</span>
            </span>
          )}
        </div>
      </header>
      
      {/* Main content */}
      <div className="transition-all duration-500 ease-in-out">
        {view === "2d" ? <PoseYoloOverlay /> : <Pose3DOverlay />}
      </div>
      
      {/* Feature highlights */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-bold mb-2">Real-time Tracking</h3>
          <p className="text-gray-600">
            Advanced pose estimation and ball detection with frame-by-frame analysis
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-bold mb-2">Shot Mechanics</h3>
          <p className="text-gray-600">
            Detailed analysis of elbow angle, release point, and shooting arc
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-bold mb-2">Form Feedback</h3>
          <p className="text-gray-600">
            Get actionable insights to improve your shooting technique
          </p>
        </div>
      </div>
    </div>
  );
}
