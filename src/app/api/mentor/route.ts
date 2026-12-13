/** AI Mentor API Route for ForgeLab AI
 * Deterministic fallback rule-based analyzer (no external API dependencies)
 * AI Gemini @google/genai gemini-2.5-flash integration can be added later
 * with Structured Outputs (JSON Schema) when API key is available.
 */

import { NextResponse } from 'next/server'

/** Helper: generate adaptive hint in visual/analytical/hands-on format */
function adaptiveHintVisualAnalyticalHandsOn(
  visual: string,
  analytical: string,
  handsOn: string
) {
  return `Visual: ${visual}\n\nAnalytical: ${analytical}\n\nHands-on: ${handsOn}`
}

/** Deterministic fallback analyzer */
function analyzeTelemetry(
  missionId: string,
  inputs: Record<string, any>,
  attempt: number
) {
  const { physics, rover, biology } = inputs

  // Mission 01: Drone physics analysis
  if (missionId === 'mission-01') {
    const { thrust, angle, mass } = physics || {}

    // Missing inputs
    if (!thrust || !angle) {
      return {
        status: 'needs_adjustment',
        diagnosisTitle: 'Missing Inputs',
        socraticPrompt: 'Which parameters did you set for thrust and angle?',
        adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
          'Try setting thrust to 85N and angle to 45° as a starting point',
          'Use the projectile motion formula: v² = v₀² + 2ad. Adjust thrust to control vertical velocity',
          'Increase thrust and adjust angle to achieve liftoff'
        ),
        relevantConcept: {
          name: 'Projectile Motion',
          formulaOrRule: 'F = ma, where vertical component determines ascent',
          whyItApplies: 'Your inputs need sufficient vertical force to overcome gravity.'
        },
        nextStepSuggestion:
          'Visual: Reduce thrust and increase angle to gain vertical lift.\n\nAnalytical: Increase vertical component of thrust by 30%.\n\nHands-on: Reduce thrust to 70N and increase angle by 10°'
      }
    }

    // Overshot target - excessive horizontal velocity
    if ((physics?.velocity?.x || 0) > 15) {
      return {
        status: 'needs_adjustment',
        diagnosisTitle: 'Overshot Target',
        socraticPrompt: 'Your horizontal velocity seems too high for a precise landing.',
        adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
          'Draw the velocity vectors: horizontal motion is constant, vertical motion is affected by gravity',
          'Horizontal velocity remains constant (no air resistance). Reduce initial horizontal velocity',
          'Gently reduce thrust to lower horizontal velocity'
        ),
        relevantConcept: {
          name: 'Inertia & Horizontal Motion',
          formulaOrRule: 'vₓ = constant when no horizontal forces act',
          whyItApplies: 'Reducing thrust reduces horizontal acceleration.'
        },
        nextStepSuggestion:
          'Visual: Reduce thrust to lower horizontal velocity.\n\nAnalytical: Reduce thrust by 40% to halve horizontal velocity.\n\nHands-on: Set thrust to 50N for smoother approach'
      }
    }

    // Success case
    return {
      status: 'success',
      diagnosisTitle: 'On Target',
      socraticPrompt: 'Your trajectory looks good! Can you fine-tune for an even better landing?',
      adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
        'Small adjustments to angle by 1-2° can reduce landing error',
        'Reduce thrust by 5% and re-evaluate',
        'Nudge the thrust slider slightly downward'
      ),
      relevantConcept: {
        name: 'Trajectory Optimization',
        formulaOrRule: 'Range is maximized at 45° launch angle',
        whyItApplies: 'Your current setup is near optimal; fine-tuning will refine results.'
      },
      nextStepSuggestion:
        'Visual: Try reducing thrust by 5% for a softer landing.\n\nAnalytical: Reduce thrust by 5% and monitor landing error.\n\nHands-on: Nudge the thrust slider slightly downward'
    }
  }

  // Mission 02: Rover logic analysis
  if (missionId === 'mission-02') {
    const { sensorThreshold, code } = rover || {}

    // Missing sensor threshold
    if (!sensorThreshold) {
      return {
        status: 'needs_adjustment',
        diagnosisTitle: 'Missing Sensor Threshold',
        socraticPrompt: 'What distance threshold are you using for obstacle avoidance?',
        adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
          'Increase the sensor threshold value to detect craters earlier',
          'A threshold of 3 meters allows sufficient reaction time',
          'Increase the sensor range slider to at least 3m'
        ),
        relevantConcept: {
          name: 'Sensor-Based Decision Making',
          formulaOrRule: 'if (distance > threshold) { moveForward() }',
          whyItApplies: 'Threshold must be greater than crater radius plus safety margin.'
        },
        nextStepSuggestion:
          'Visual: Increase sensor threshold to 3m.\n\nAnalytical: Set threshold to 3.5m for optimal balance.\n\nHands-on: Move the sensor range slider to 3m'
      }
    }

    // Straight-line logic - needs turning
    if (code?.includes('moveForward') && !code.includes('turn')) {
      return {
        status: 'needs_adjustment',
        diagnosisTitle: 'Straight-Line Logic',
        socraticPrompt: 'Your code moves forward unconditionally. How will you turn around craters?',
        adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
          'Add turnLeft/turnRight commands before encountering obstacles',
          'Use: if (distance < threshold) { turnLeft(); moveForward() }',
          'Add a turnLeft command when a crater is detected'
        ),
        relevantConcept: {
          name: 'Conditional Navigation',
          formulaOrRule: 'if-else statements for obstacle avoidance',
          whyItApplies: 'Pure forward motion cannot navigate around obstacles.'
        },
        nextStepSuggestion:
          'Visual: Add turnLeft command after sensor trigger.\n\nAnalytical: Use: if (distance < threshold) { turnLeft(); moveForward() }\n\nHands-on: Add: if (distance < 3) { turnLeft(); moveForward() }'
      }
    }

    // Success case
    return {
      status: 'success',
      diagnosisTitle: 'Navigating Well',
      socraticPrompt: 'Your rover is avoiding obstacles successfully! Can you optimize the path for battery efficiency?',
      adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
        'Try adding turn commands only when sensors detect close obstacles',
        'Reduce moveForward calls when distance is already safe',
        'Only move forward when distance is above 5m'
      ),
      relevantConcept: {
        name: 'Battery-Aware Path Planning',
        formulaOrRule: 'Energy cost = moves × costPerMove',
        whyItApplies: 'Fewer moves conserve battery for longer missions.'
      },
      nextStepSuggestion:
        'Visual: Add conditional turns to reduce unnecessary moves.\n\nAnalytical: Count your moves; aim for under 60 to conserve battery.\n\nHands-on: Review your code and remove redundant forward moves'
    }
  }

  // Mission 03: Bio-habitat analysis
  if (missionId === 'mission-03') {
    const { pH, lightDuration, nutrientConc } = biology || {}

    // Missing parameters
    if (!pH || !lightDuration) {
      return {
        status: 'needs_adjustment',
        diagnosisTitle: 'Missing Parameters',
        socraticPrompt: 'Which parameters did you set for pH and light duration?',
        adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
          'Try pH 7.0 and 16 light hours as a starting point',
          'pH 7.0 is neutral; 16 hours supports robust photosynthesis',
          'Set pH to 7.0 and light duration to 16 hours'
        ),
        relevantConcept: {
          name: 'Ecosystem Homeostasis',
          formulaOrRule: 'pH near 7.0 + adequate light = stable ecosystem',
          whyItApplies: 'Your inputs are needed to establish balance.'
        },
        nextStepSuggestion:
          'Visual: Adjust pH and light hours toward the recommended values.\n\nAnalytical: Set pH to 7.0 and light to 16 hours for optimal growth.\n\nHands-on: Set pH knob to 7.0 and light to 16 hours'
      }
    }

    // pH too basic
    if (pH > 8.0) {
      return {
        status: 'needs_adjustment',
        diagnosisTitle: 'pH Too Basic',
        socraticPrompt: 'Your pH is above 8.0, which may stress the algae.',
        adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
          'pH rises when oxygen produces and CO2 depletes. Add more light to consume CO2',
          'Low light + low nutrients → pH rise. Increase light to 16h and nutrients to 5mM',
          'Increase nutrients and light to bring pH down'
        ),
        relevantConcept: {
          name: 'Photosynthesis & pH Regulation',
          formulaOrRule:
            'CO₂ + H₂O + light → O₂ + glucose (consumes CO₂, raises pH)',
          whyItApplies:
            'CO₂ depletion from photosynthesis raises pH in closed system.'
        },
        nextStepSuggestion:
          'Visual: Increase light to consume CO₂ and lower pH.\n\nAnalytical: Increase light to 16h and nutrients to 5mM to stabilize pH.\n\nHands-on: Set light to 16h and nutrients to 5mM'
      }
    }

    // Success case
    return {
      status: 'success',
      diagnosisTitle: 'Habitat Stable',
      socraticPrompt: 'Your bioreactor is balanced! Can you extend survival beyond 30 days?',
      adaptiveHint: adaptiveHintVisualAnalyticalHandsOn(
        'Small nutrient increases can support longer algal growth',
        'Increase nutrients by 0.5mM and monitor pH response',
        'Nudge nutrient concentration slightly upward'
      ),
      relevantConcept: {
        name: 'Long-Term Ecosystem Balance',
        formulaOrRule:
          'Steady-state requires input ≈ output over time',
        whyItApplies: 'Your current balance is sustainable; small tweaks can extend duration.'
      },
      nextStepSuggestion:
        'Visual: Try increasing nutrients by 0.5mM.\n\nAnalytical: Increase nutrients by 0.5mM and track pH for 5 more days.\n\nHands-on: Nudge nutrient slider upward slightly'
    }
  }

  // Default fallback when no mission matches
  return {
    status: 'needs_adjustment',
    diagnosisTitle: 'Analysis Unavailable',
    socraticPrompt:
      'I need more data about your simulation to provide specific feedback.',
    adaptiveHint:
      'Please complete a simulation run first, then I can analyze your results.',
    relevantConcept: {
      name: 'Simulation Telemetry',
      formulaOrRule: 'Collect inputs, run simulation, observe outputs',
      whyItApplies: 'Structured data enables targeted feedback.'
    },
    nextStepSuggestion: 'Run a simulation and I will analyze your results.'
  }
}

/** API handler */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      missionId,
      inputs,
      learningStyle,
      telemetry,
      attempt = 1
    } = body

    // Use fallback analyzer (deterministic, no external deps)
    const result = analyzeTelemetry(missionId, inputs, attempt)

    return NextResponse.json(result)
  } catch (error) {
    console.error('AI Mentor API error:', error)
    // Return minimal fallback on error
    const fallback = analyzeTelemetry('mission-01', { physics: { thrust: 85, angle: 45 } }, 1)
    return NextResponse.json(fallback, { status: 500 })
  }
}