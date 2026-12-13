/** Mission definitions for ForgeLab AI - Bilingual (EN/ES)
 * Three fully playable missions + metadata for the 6-subject Mastery Graph
 */

import {
  Vector2,
  PhysicsTelemetry,
  SimulationState,
  MissionBrief,
  TargetMetrics,
  Constraint,
  MasteryNode,
  CrossDisciplinaryBridge,
  JudgePreset,
  Mission,
  AiMentorResponse,
  LearningStyle,
  SandboxConfig,
  ControlConfig,
  GridConfig,
  DifferentialEquationConfig,
} from '../types/mission'

// ============================================================
// Mission 01: Crosswind Drone Delivery
// ============================================================

const mission01Brief: MissionBrief = {
  id: 'mission-01',
  title: 'Crosswind Drone Delivery',
  description:
    'Adjust launch angle, thrust force, and battery mass to land a supply drone on a target platform under dynamic wind vectors.',
  subject: 'physics',
  disciplines: ['physics', 'mathematics'],
  targetMetrics: {
    landingError: 1.5,
    batteryRemaining: 0.15,
  } as TargetMetrics,
  constraints: [
    { id: 'thrust', description: 'Thrust force (Newtons)', max: 200, min: 10, type: 'numeric' },
    { id: 'angle', description: 'Launch angle (degrees)', max: 80, min: 10, type: 'numeric' },
    { id: 'mass', description: 'Battery mass (kg)', max: 3, min: 0.5, type: 'numeric' },
  ],
  learningObjectives: [
    'Projectile motion under gravity',
    'Effect of wind velocity on trajectory',
    'Energy-mass tradeoff in flight',
  ],
}

const mission01Controls: ControlConfig[] = [
  { id: 'thrust', type: 'slider', labelEn: 'Thrust (N)', labelEs: 'Empuje (N)', min: 10, max: 200, step: 5, value: 85 },
  { id: 'angle', type: 'slider', labelEn: 'Angle (°)', labelEs: 'Ángulo (°)', min: 10, max: 80, step: 1, value: 45 },
  { id: 'mass', type: 'slider', labelEn: 'Battery mass (kg)', labelEs: 'Masa batería (kg)', min: 0.5, max: 3, step: 0.1, value: 1.5 },
]

const mission01InitialConditions = {
  wind: { speed: 12, direction: 'left-to-right', gustFrequency: 0.3 },
  target: { position: { x: 100, y: 0 }, size: { width: 5, height: 5 } },
}

const mission01Sandbox: SandboxConfig = {
  type: 'physics-canvas',
  elementId: 'drone-simulator',
  controls: mission01Controls,
  initialConditions: mission01InitialConditions,
  onSuccess: (telemetry: PhysicsTelemetry) => telemetry.landingError! < 1.5 && telemetry.energy > 0.15,
  onFailure: (telemetry: PhysicsTelemetry) => telemetry.landingError! >= 1.5,
}

const mission01JudgePresets: JudgePreset[] = [
  {
    id: 'preset-failing',
    name: 'Failing Attempt',
    description: 'High thrust, shallow angle, excessive drift',
    simulationState: {
      thrust: 180,
      angle: 15,
      mass: 2.5,
      windSpeed: 12,
    },
    expectedDiagnosis: 'Excessive horizontal velocity from shallow launch angle',
    expectedNextStep: 'Reduce thrust and increase angle to gain vertical lift',
  },
  {
    id: 'preset-optimal',
    name: 'Optimal Solution',
    description: 'Balanced thrust and angle for precise landing',
    simulationState: {
      thrust: 85,
      angle: 45,
      mass: 1.5,
      windSpeed: 12,
    },
    expectedDiagnosis: 'Balanced forces produce clean landing within error margin',
    expectedNextStep: 'Small adjustments to fine-tune position',
  },
]

const mission01MasteryNodes: MasteryNode[] = [
  {
    id: 'node-01-kinematics',
    subject: 'physics',
    title: 'Projectile Kinematics',
    description: 'Motion under constant gravity with initial velocity vectors',
    prerequisiteIds: [],
    connectedBridgeIds: ['bridge-01-physics-cs'],
    masteryScore: 0,
    unlocked: false,
  },
  {
    id: 'node-01-wind-effects',
    subject: 'physics',
    title: 'Wind Effects on Trajectory',
    description: 'How lateral wind vectors alter projectile path',
    prerequisiteIds: ['node-01-kinematics'],
    connectedBridgeIds: [],
    masteryScore: 0,
    unlocked: false,
  },
]

// ============================================================
// Mission 02: Autonomous Rover Pathfinding
// ============================================================

const mission02Brief: MissionBrief = {
  id: 'mission-02',
  title: 'Autonomous Rover Pathfinding',
  description:
    'Write control logic to navigate a Mars rover around craters using distance sensor thresholds and battery constraints.',
  subject: 'computer_science',
  disciplines: ['computer_science', 'robotics'],
  targetMetrics: {
    successfulNavigations: 10,
    batteryRemaining: 0.25,
    craterAvoidanceRate: 1.0,
  } as TargetMetrics,
  constraints: [
    { id: 'sensorThreshold', description: 'Distance sensor threshold (meters)', max: 10, min: 0.5, type: 'numeric' },
    { id: 'codeComplexity', description: 'Code complexity (statements)', max: 50, min: 5, type: 'numeric' },
    { id: 'battery', description: 'Battery capacity units', max: 100, min: 10, type: 'numeric' },
  ],
  learningObjectives: [
    'Conditional logic for obstacle avoidance',
    'Sensor threshold tuning',
    'Battery-aware path planning',
  ],
}

const mission02Controls: ControlConfig[] = [
  { id: 'sensorThreshold', type: 'slider', labelEn: 'Sensor range (m)', labelEs: 'Rango sensor (m)', min: 0.5, max: 10, step: 0.5, value: 3 },
  { id: 'code', type: 'code-editor', labelEn: 'Control logic', labelEs: 'Lógica de control', language: 'javascript' },
]

const mission02Grid: GridConfig = {
  size: { width: 20, height: 15 },
  obstacles: ['crater-1', 'crater-2', 'crater-3'],
  start: { x: 1, y: 1 },
  target: { x: 18, y: 13 },
}

const mission02Sandbox: SandboxConfig = {
  type: 'grid-coding',
  elementId: 'rover-simulator',
  controls: mission02Controls,
  grid: mission02Grid,
  batteryConstraints: {
    maxMoves: 100,
    energyCostPerMove: 1,
    rechargeZones: [{ x: 5, y: 5 }],
  } as const,
  onSuccess: (state) => (state as { successfulNavigations: number; batteryRemaining: number }).successfulNavigations >= 10 && (state as { batteryRemaining: number }).batteryRemaining > 0.25,
  onFailure: (state) => (state as { batteryRemaining: number }).batteryRemaining <= 0.1,
}

const mission02JudgePresets: JudgePreset[] = [
  {
    id: 'preset-failing',
    name: 'Failing Attempt',
    description: 'Sensor threshold too low, rover hits craters',
    simulationState: {
      sensorThreshold: 0.5,
      code: 'if (distance > 5) { moveForward(); }',
    },
    expectedDiagnosis: 'Sensor threshold too close, cannot detect craters in time',
    expectedNextStep: 'Increase sensor threshold to at least 3 meters',
  },
  {
    id: 'preset-optimal',
    name: 'Optimal Solution',
    description: 'Balanced sensor threshold and path logic',
    simulationState: {
      sensorThreshold: 3,
      code: 'if (distance > 3) { moveForward(); } else { turnLeft(); moveForward(); }',
    },
    expectedDiagnosis: 'Sensor threshold allows safe navigation around all craters',
    expectedNextStep: 'Try reducing battery consumption per move',
  },
]

const mission02MasteryNodes: MasteryNode[] = [
  {
    id: 'node-02-sensors',
    subject: 'computer_science',
    title: 'Sensor-Based Decision Making',
    description: 'Using distance thresholds to trigger avoidance behavior',
    prerequisiteIds: [],
    connectedBridgeIds: ['bridge-02-cs-physics'],
    masteryScore: 0,
    unlocked: false,
  },
  {
    id: 'node-02-path-planning',
    subject: 'computer_science',
    title: 'Battery-Aware Path Planning',
    description: 'Optimizing moves to conserve energy over long missions',
    prerequisiteIds: ['node-02-sensors'],
    connectedBridgeIds: [],
    masteryScore: 0,
    unlocked: false,
  },
]

// ============================================================
// Mission 03: Closed-Loop Bio-Habitat
// ============================================================

const mission03Brief: MissionBrief = {
  id: 'mission-03',
  title: 'Closed-Loop Bio-Habitat',
  description:
    'Balance pH, dissolved oxygen, nutrient levels, and light cycles to keep an algae-based life-support bioreactor alive for 30 simulated days.',
  subject: 'biology',
  disciplines: ['biology', 'chemistry'],
  targetMetrics: {
    survivalDays: 30,
    pHStability: 0.2,
    oxygenThreshold: 5.0,
  } as TargetMetrics,
  constraints: [
    { id: 'pH', description: 'pH level', max: 9, min: 6, type: 'numeric' },
    { id: 'lightDuration', description: 'Light cycle hours per day', max: 24, min: 6, type: 'numeric' },
    { id: 'nutrientConcentration', description: 'Nutrient concentration (mM)', max: 20, min: 0.1, type: 'numeric' },
  ],
  learningObjectives: [
    'Homeostasis in closed ecological systems',
    'Relationship between photosynthesis and oxygen production',
    'pH buffering and nutrient cycling',
  ],
}

const mission03Controls: ControlConfig[] = [
  { id: 'pH', type: 'slider', labelEn: 'pH', labelEs: 'pH', min: 6, max: 9, step: 0.1, value: 7.0 },
  { id: 'lightDuration', type: 'slider', labelEn: 'Light hours', labelEs: 'Horas luz', min: 6, max: 24, step: 1, value: 16 },
  { id: 'nutrientConc', type: 'slider', labelEn: 'Nutrient conc (mM)', labelEs: 'Conc. nutrientes (mM)', min: 0.1, max: 20, step: 0.5, value: 5 },
]

const mission03InitialState = {
  pH: 7.0,
  dissolvedOxygen: 8.0,
  nutrientLevel: 5,
  algaeBiomass: 1,
  day: 1,
}

const mission03SimulationEngine: DifferentialEquationConfig = {
  type: 'reaction-diffusion',
  timeScale: 10,
}

const mission03Sandbox: SandboxConfig = {
  type: 'bio-simulator',
  elementId: 'bio-habitat-sim',
  controls: mission03Controls,
  initialState: mission03InitialState,
  simulationEngine: mission03SimulationEngine,
  onSuccess: (state) => (state as { survivalDays: number }).survivalDays >= 30,
  onFailure: (state) => (state as { day: number }).day >= 30 && (state as { survivalDays: number }).survivalDays < 30,
}

const mission03JudgePresets: JudgePreset[] = [
  {
    id: 'preset-failing',
    name: 'Failing Attempt',
    description: 'pH drifts basic, oxygen depletes',
    simulationState: {
      pH: 8.5,
      lightDuration: 6,
      nutrientConc: 0.5,
    },
    expectedDiagnosis: 'Low light and low nutrients cause oxygen depletion and pH rise',
    expectedNextStep: 'Increase light hours to 16 and nutrient concentration to 5 mM',
  },
  {
    id: 'preset-optimal',
    name: 'Optimal Solution',
    description: 'Balanced pH, oxygen, and nutrients for 30-day survival',
    simulationState: {
      pH: 7.0,
      lightDuration: 16,
      nutrientConc: 5,
    },
    expectedDiagnosis: 'Stable pH, adequate oxygen, nutrients support algal growth',
    expectedNextStep: 'Monitor day 30 boundary; small adjustments may extend further',
  },
]

const mission03MasteryNodes: MasteryNode[] = [
  {
    id: 'node-03-ecosystem',
    subject: 'biology',
    title: 'Ecosystem Homeostasis',
    description: 'Maintaining balance in closed biological systems',
    prerequisiteIds: [],
    connectedBridgeIds: ['bridge-03-bio-chem'],
    masteryScore: 0,
    unlocked: false,
  },
  {
    id: 'node-03-physiology',
    subject: 'biology',
    title: 'Photosynthesis & Oxygen Cycle',
    description: 'Light-driven oxygen production and pH regulation',
    prerequisiteIds: ['node-03-ecosystem'],
    connectedBridgeIds: [],
    masteryScore: 0,
    unlocked: false,
  },
]

// ============================================================
// Cross-disciplinary bridges
// ============================================================

const bridges: CrossDisciplinaryBridge[] = [
  {
    id: 'bridge-01-physics-cs',
    sourceSubject: 'physics',
    targetSubject: 'computer_science',
    title: 'Physics + CS = Autonomous Drone Navigation',
    description: 'Using physics simulations to inform drone control algorithms',
    example: 'Mission 01 physics parameters inform Mission 02 rover waypoint planning',
  },
  {
    id: 'bridge-02-cs-physics',
    sourceSubject: 'computer_science',
    targetSubject: 'physics',
    title: 'CS + Physics = Rover Kinematics Modeling',
    description: 'Code-driven simulation of rover movement using physics engines',
    example: 'Rover path planning code uses gravity and friction models',
  },
  {
    id: 'bridge-03-bio-chem',
    sourceSubject: 'biology',
    targetSubject: 'chemistry',
    title: 'Biology + Chemistry = Bioreactor Chemistry',
    description: 'Biological processes governed by chemical equilibrium in bioreactors',
    example: 'pH and nutrient levels in Mission 03 are governed by chemical buffering',
  },
]

// ============================================================
// Learning styles
// ============================================================

const learningStyles: LearningStyle[] = [
  {
    id: 'visual',
    labelEn: 'Visual',
    labelEs: 'Visual',
    preferences: ['vector diagrams', 'color-coded telemetry', 'trajectory graphs'],
  },
  {
    id: 'analytical',
    labelEn: 'Analytical',
    labelEs: 'Analítico',
    preferences: ['proportional reasoning', 'formula derivation', 'step-by-step debugging'],
  },
  {
    id: 'hands-on',
    labelEn: 'Hands-On',
    labelEs: 'Práctico',
    preferences: ['direct slider adjustment', 'immediate feedback', 'physical analogies'],
  },
]

// ============================================================
// Export all missions
// ============================================================

export const missions: Mission[] = [
  {
    id: 'mission-01',
    title: 'Crosswind Drone Delivery',
    brief: mission01Brief,
    sandbox: mission01Sandbox,
    judgePresets: mission01JudgePresets,
    masteryNodes: mission01MasteryNodes,
    isPlayable: true,
  },
  {
    id: 'mission-02',
    title: 'Autonomous Rover Pathfinding',
    brief: mission02Brief,
    sandbox: mission02Sandbox,
    judgePresets: mission02JudgePresets,
    masteryNodes: mission02MasteryNodes,
    isPlayable: true,
  },
  {
    id: 'mission-03',
    title: 'Closed-Loop Bio-Habitat',
    brief: mission03Brief,
    sandbox: mission03Sandbox,
    judgePresets: mission03JudgePresets,
    masteryNodes: mission03MasteryNodes,
    isPlayable: true,
  },
]