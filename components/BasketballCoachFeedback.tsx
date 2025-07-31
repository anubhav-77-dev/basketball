import React, { useEffect, useState } from 'react';
import { CoachingAnalysis, CoachingFeedback } from '../services/basketballCoachService';

interface BasketballCoachFeedbackProps {
  analysis: CoachingAnalysis | null;
  currentTime: number; // Current video playback time in seconds
  onFeedbackClick: (timestamp: number) => void; // Jump to specific feedback point
}

const BasketballCoachFeedback: React.FC<BasketballCoachFeedbackProps> = ({
  analysis,
  currentTime,
  onFeedbackClick
}) => {
  const [activeFeedback, setActiveFeedback] = useState<CoachingFeedback | null>(null);
  
  // Find the active feedback based on current video time
  useEffect(() => {
    if (!analysis || !analysis.detailedFeedback || analysis.detailedFeedback.length === 0) {
      setActiveFeedback(null);
      return;
    }
    
    // Find the feedback point that's closest to the current time
    // but within a 2-second window
    const closestFeedback = analysis.detailedFeedback
      .filter(feedback => Math.abs(feedback.timestamp - currentTime) < 2)
      .sort((a, b) => 
        Math.abs(a.timestamp - currentTime) - Math.abs(b.timestamp - currentTime)
      )[0];
    
    setActiveFeedback(closestFeedback || null);
  }, [analysis, currentTime]);
  
  if (!analysis) {
    return <div className="coach-feedback-empty">Analysis not available yet</div>;
  }
  
  return (
    <div className="basketball-coach-feedback">
      <div className="feedback-header">
        <h2>Shot Doctor AI Analysis</h2>
        <div className="shot-quality">
          <span>Shot Quality:</span>
          <div className="quality-meter">
            <div 
              className="quality-fill" 
              style={{ width: `${analysis.shotQualityScore}%` }}
            />
          </div>
          <span className="quality-score">{analysis.shotQualityScore}/100</span>
        </div>
      </div>
      
      <div className="feedback-summary">
        <p>{analysis.summary}</p>
      </div>
      
      <div className="feedback-strengths-areas">
        <div className="strengths">
          <h3>Key Strengths</h3>
          <ul>
            {analysis.keyStrengths.map((strength, index) => (
              <li key={`strength-${index}`}>{strength}</li>
            ))}
          </ul>
        </div>
        
        <div className="areas-for-improvement">
          <h3>Areas for Improvement</h3>
          <ul>
            {analysis.areasForImprovement.map((area, index) => (
              <li key={`area-${index}`}>{area}</li>
            ))}
          </ul>
        </div>
      </div>
      
      <div className="detailed-feedback">
        <h3>Detailed Feedback</h3>
        <div className="feedback-timeline">
          {analysis.detailedFeedback.map((feedback, index) => (
            <div 
              key={`feedback-${index}`}
              className={`feedback-point ${activeFeedback === feedback ? 'active' : ''}`}
              style={{ left: `${(feedback.timestamp / 10) * 100}%` }}
              onClick={() => onFeedbackClick(feedback.timestamp)}
              title={`${feedback.category} at ${feedback.timestamp.toFixed(1)}s`}
            />
          ))}
          <div className="timeline-current" style={{ left: `${(currentTime / 10) * 100}%` }} />
        </div>
        
        <div className="feedback-items">
          {analysis.detailedFeedback.map((feedback, index) => (
            <div 
              key={`feedback-item-${index}`}
              className={`feedback-item ${activeFeedback === feedback ? 'active' : ''}`}
              onClick={() => onFeedbackClick(feedback.timestamp)}
            >
              <div className="feedback-time">{feedback.timestamp.toFixed(1)}s</div>
              <div className="feedback-category">{feedback.category}</div>
              <div className="feedback-text">{feedback.feedback}</div>
              <div className="feedback-confidence">
                Confidence: {Math.round(feedback.confidence * 100)}%
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BasketballCoachFeedback;
