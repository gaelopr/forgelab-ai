/**
 * Mission data models for ForgeLab AI
 * Defines the structure for missions, telemetry, mastery nodes, and AI mentor responses
 */

export interface Vector2 {
  x: number
  y: number
}

export interface PhysicsTelemetry {
  position: Vector2
  velocity: Vector2
  acceleration: Vector2
  timestamp: number
  energy: number
  forces: Array<{
    name: string
    magnitude: number
    direction: number
  }>
  landingError?: number
}

export interface SimulationState {
  id: string
  missionId: string
  attempt: number
  inputs: Record<string, any>
  startTime: number
  lastUpdate: number
}

export interface MissionBrief {
  id: string
  title: string
  description: string
  subject: string // STEM subject identifier
  disciplines: string[]
  targetMetrics: TargetMetrics
  constraints: Constraint[]
  learningObjectives: string[]
}

export interface TargetMetrics {
  landingError?: number
  batteryRemaining?: number
  timeToTarget?: number
  accuracy?: number
  purity?: number
  survivalDays?: number
}

export interface Constraint {
  id: string
  description: string
  max?: number
  min?: number
  type: 'numeric' | 'boolean' | 'code'
}

export interface MasteryNode {
  id: string
  subject: string
  title: string
  description: string
  prerequisiteIds: string[]
  connectedBridgeIds: string[]
  masteryScore: number // 0-100
  unlocked: boolean
}

export interface CrossDisciplinaryBridge {
  id: string
  sourceSubject: string
  targetSubject: string
  title: string
  description: string
  example: string
}

export interface JudgePreset {
  id: string
  name: string
  description: string
  simulationState: Record<string, any>
  expectedDiagnosis: string
  expectedNextStep: string
}

export interface Mission {
  id: string
  title: string
  brief: MissionBrief
  sandbox: SandboxConfig
  judgePresets: JudgePreset[]
  masteryNodes: MasteryNode[]
  isPlayable: boolean
}

export interface AiMentorResponse {
  status: 'success' | 'close' | 'needs_adjustment'
  diagnosisTitle: string
  socraticPrompt: string
  adaptiveHint: string
  relevantConcept: {
    name: string
    formulaOrRule: string
    whyItApplies: string
  }
  nextStepSuggestion: string
}

export interface LearningStyle {
  id: 'visual' | 'analytical' | 'hands-on'
  labelEn: string
  labelEs: string
  preferences: readonly string[]
}

export interface SandboxConfig {
  type: 'physics-canvas' | 'grid-coding' | 'bio-simulator'
  elementId: string
  controls: ControlConfig[]
  initialConditions?: Record<string, any>
  grid?: GridConfig
  simulationEngine?: DifferentialEquationConfig
  batteryConstraints?: {
    maxMoves: number
    energyCostPerMove: number
    rechargeZones: Array<{ x: number; y: number }>
  }
  initialState?: Record<string, any>
  onSuccess: (telemetry: any) => boolean
  onFailure: (telemetry: any) => boolean
}

export interface ControlConfig {
  id: string
  type: 'slider' | 'code-editor' | 'numeric-input'
  labelEn: string
  labelEs: string
  min?: number
  max?: number
  step?: number
  value?: number
  language?: 'javascript' | 'python'
}

export interface GridConfig {
  size: { width: number; height: number }
  obstacles: string[]
  start: { x: number; y: number }
  target: { x: number; y: number }
}

export interface DifferentialEquationConfig {
  type: 'population' | 'reaction-diffusion' | 'ph-balance'
  timeScale: number // real seconds per simulation day
}