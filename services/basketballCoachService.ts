import { FrameData } from '../utils/poseMath';
import fetch from 'node-fetch';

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

// The system prompt that establishes the role and expertise of the AI
const BASKETBALL_COACH_SYSTEM_PROMPT = `
You are a professional basketball coach with expertise in analyzing shooting form and providing actionable feedback. 
Focus on these key elements of shooting form:
1. Stance and Balance: Analyze the hip, knee, and ankle angles to evaluate the shooter's base.
2. Arm Alignment: Check elbow angles (should be around 90° at the set point) and shoulder positioning.
3. Release Point: Examine the timing of full elbow extension relative to the jump apex.
4. Follow-Through: Analyze wrist angle and arm extension after release.
5. Body Alignment: Evaluate the vertical alignment from feet through the shooting arm.

Be specific and technical, using precise basketball coaching terminology.
Make recommendations that are clear and actionable for the player to implement.
`;

// The user prompt with specific instructions about the output format
const BASKETBALL_COACH_USER_PROMPT = `
Analyze the provided joint angle data for a basketball shooting motion.
Return your analysis ONLY as a valid JSON object with this structure:

{
  "summary": "2-3 sentence overall assessment",
  "shotQualityScore": 75, // 0-100 rating
  "keyStrengths": [
    "Strength 1",
    "Strength 2"
  ],
  "areasForImprovement": [
    "Area 1",
    "Area 2"
  ],
  "detailedFeedback": [
    {
      "timestamp": 0.5, // seconds into the shot
      "category": "Elbow Alignment",
      "feedback": "Specific, actionable feedback",
      "confidence": 0.85 // 0.0-1.0
    }
  ]
}

Do not include any text before or after the JSON. Ensure the JSON is valid.
`;

/**
 * Analyzes basketball shooting form using frame-by-frame joint angle data
 * @param frameData Array of frame data with joint angles and pose information
 * @param apiKey Your LLM API key
 * @returns CoachingAnalysis with feedback on the shooting form
 */
export async function analyzeBasketballShot(
  frameData: FrameData[],
  apiKey: string
): Promise<CoachingAnalysis> {
  try {
    // Sample every 5th frame to reduce data size
    const sampledFrames = frameData.filter((_, index) => index % 5 === 0);
    
    // Extract just the angles and timestamps to reduce token usage
    const angleData = sampledFrames.map(frame => ({
      frameNumber: frame.frameNumber,
      timestamp: frame.timestamp,
      angles: frame.angles,
      hasBall: !!frame.ballPosition
    }));
    
    // Format the angle data for the prompt
    const formattedData = JSON.stringify(angleData, null, 2);
    
    // Full prompt with frame data
    const fullPrompt = `${BASKETBALL_COACH_USER_PROMPT}\n\nHere is the frame-by-frame joint angle data for analysis:\n${formattedData}`;
    
    // Use OpenAI API directly for more consistent handling
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          { 
            role: 'system', 
            content: BASKETBALL_COACH_SYSTEM_PROMPT 
          },
          { 
            role: 'user', 
            content: fullPrompt 
          }
        ],
        temperature: 0.3, // Lower temperature for more consistent responses
        response_format: { type: "json_object" }
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`API error: ${errorData.error?.message || 'Unknown error'}`);
    }
    
    const data = await response.json();
    const jsonResponse = data.choices[0].message.content.trim();
    
    // Parse the JSON response
    const analysis = JSON.parse(jsonResponse) as CoachingAnalysis;
    
    // Basic validation
    if (!analysis.summary || !analysis.detailedFeedback || !Array.isArray(analysis.detailedFeedback)) {
      throw new Error('Invalid response structure from AI coach');
    }
    
    return analysis;
  } catch (error: any) {
    console.error('Error analyzing basketball shot:', error);
    throw new Error(`Failed to analyze shot: ${error.message}`);
  }
}