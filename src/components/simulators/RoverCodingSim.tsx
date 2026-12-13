/**
 * Rover Coding Simulator for ForgeLab AI
 * Interactive grid simulator + safe code/logic editor where students
 * program obstacle avoidance and battery optimization for a Mars rover.
 */

import { useRef, useState, useEffect } from 'react'

export function RoverCodingSim({
  initialInputs,
  onSimulationStep,
  onSimulationComplete,
}: {
  initialInputs: {
    sensorThreshold: number
    code: string
  }
  onSimulationStep: (state: any) => void
  onSimulationComplete: (state: any) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>(0)

  // State for inputs
  const [inputs, setInputs] = useState({
    sensorThreshold: initialInputs.sensorThreshold,
    code: initialInputs.code,
  })

  // Simulation state
  const simulationState = useRef({
    grid: {
      width: 20,
      height: 15,
      obstacles: ['crater-1', 'crater-2', 'crater-3'],
      start: { x: 1, y: 1 },
      target: { x: 18, y: 13 },
      rover: { x: 1, y: 1, direction: 'E' },
    },
    successfulNavigations: 0,
    batteryRemaining: 100,
    moveCount: 0,
    gameOver: false,
    finished: false,
    reachedTargetThisRun: false,
  })

  // Update inputs state from props
  useEffect(() => {
    simulationState.current.grid.rover.x = 1
    simulationState.current.grid.rover.y = 1
    simulationState.current.successfulNavigations = 0
    simulationState.current.batteryRemaining = 100
    simulationState.current.moveCount = 0
    simulationState.current.gameOver = false
    simulationState.current.finished = false
  }, [initialInputs.sensorThreshold, initialInputs.code])

  // Simulation step - one move iteration
  function takeMove() {
    if (simulationState.current.finished || simulationState.current.gameOver) return

    const { code, sensorThreshold } = inputs
    const { grid, successfulNavigations, batteryRemaining, moveCount } = simulationState.current
    const { rover, obstacles } = grid

    // Simple code execution: parse basic commands
    const distance = Math.random() * 15 // simulated sensor reading

    // Execute logic based on code patterns
    let shouldMove = false
    let shouldTurn = false

    if (code.includes('distance >')) {
      const thresholdMatch = code.match(/distance > (\d+)/)
      if (thresholdMatch) {
        const threshold = parseInt(thresholdMatch[1])
        shouldMove = distance > threshold
      }
    }

    if (code.includes('turn')) {
      shouldTurn = true
    }

    // Update rover position
    if (shouldMove && !simulationState.current.gameOver) {
      // Move forward based on direction
      const directionVectors: Record<string, { dx: number; dy: number }> = {
        N: { dx: 0, dy: -1 },
        S: { dx: 0, dy: 1 },
        E: { dx: 1, dy: 0 },
        W: { dx: -1, dy: 0 },
      }
      const vector = directionVectors[rover.direction]
      rover.x += vector.dx
      rover.y += vector.dy
      simulationState.current.moveCount++

      // Check if reached target - only count once per successful navigation
      if (rover.x === grid.target.x && rover.y === grid.target.y) {
        // Only increment if this is a new navigation (not the same one)
        if (!simulationState.current.reachedTargetThisRun) {
          simulationState.current.successfulNavigations++
          simulationState.current.reachedTargetThisRun = true
        }
        // Reset to start for next navigation
        rover.x = grid.start.x
        rover.y = grid.start.y
        simulationState.current.reachedTargetThisRun = false
      } else {
        simulationState.current.reachedTargetThisRun = false
      }
    }

    if (shouldTurn) {
      // Turn right
      const directions: string[] = ['N', 'E', 'S', 'W']
      const currentIdx = directions.indexOf(rover.direction)
      const newIdx = (currentIdx + 1) % directions.length
      rover.direction = directions[newIdx]
    }

    // Battery drain
    simulationState.current.batteryRemaining = Math.max(0, batteryRemaining - 1)

    // Check game over conditions
    if (simulationState.current.batteryRemaining <= 0) {
      simulationState.current.gameOver = true
      simulationState.current.finished = true
    }

    if (simulationState.current.moveCount >= 100) {
      simulationState.current.finished = true
    }

    // Check win condition: 10 successful navigations
    if (successfulNavigations >= 10) {
      simulationState.current.finished = true
    }

    // Provide state to UI
    const state = {
      ...simulationState.current,
      sensorReading: Math.random() * 15,
    }
    onSimulationStep(state)

    // Continue if not finished
    if (!simulationState.current.finished) {
      animationRef.current = requestAnimationFrame(takeMove)
    } else {
      onSimulationComplete(simulationState.current)
    }
  }

  // Start simulation
  useEffect(() => {
    takeMove()
    return () => cancelAnimationFrame(animationRef.current)
  }, [])

  return (
    <div className="relative">
      {/* Canvas grid */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="w-full h-[350px] rounded-2xl border [--border-color] animate-fade-in"
          width={600}
          height={450}
          aria-label="Rover coding simulator: use code editor to program obstacle avoidance, tab to navigate grid"
          role="button"
          tabIndex={0}
        />
        {/* Simple grid visualization */}
        <div className="absolute inset-0 grid grid-cols-20 gap-2 bg-[--panel-bg]/50 overlay-[--primary]/10 opacity-50" style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 15 }, (_, row) => {
            return (
              <div key={row} className="row-span-2"/>
            )
          })}
          {Array.from({ length: 20 }, (_, col) => {
            return (
              <div key={col} className="col-span-1"/>
            )
          })}
        </div>
      </div>

      {/* Control panel */}
      <div className="absolute right-4 top-4 p-4 bg-[--card-bg] rounded-xl border [--border-color] max-w-sm">
        <h4 className="font-medium mb-3 text-[--text-color]">Sensor Threshold</h4>
        <div className="space-y-4">
          <div>
            <label className="text-xs mb-1 block text-[--text-color]">
              Range (meters)
              <span className="ml-2 text-[--accent-fg]">{inputs.sensorThreshold} m</span>
            </label>
            <input
              type="range"
              min={0.5}
              max={10}
              step={0.5}
              value={inputs.sensorThreshold}
              onChange={(e) => setInputs({ ...inputs, sensorThreshold: Number(e.target.value) })}
              className="w-full accent-[--accent-fg]"
            />
          </div>

          <h5 className="text-xs font-medium mb-2 text-[--text-color]">Control Logic</h5>
          <textarea
            value={inputs.code}
            onChange={(e) => setInputs({ ...inputs, code: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 bg-[--panel-bg] rounded-border border [--border-color] text-xs text-[--text-color] focus:outline-none focus:ring-2 focus:ring-[--primary] resize-none"
            placeholder="e.g., if (distance > 3) { moveForward(); } else { turnLeft(); moveForward(); }"
          ></textarea>
        </div>
      </div>

      {/* Telemetry panel */}
      <div className="absolute left-4 bottom-4 p-4 bg-[--card-bg] rounded-xl border [--border-color] max-w-sm">
        <h4 className="font-medium mb-3 text-[--text-color]">Rover Telemetry</h4>
        <div className="space-y-3 text-xs">
          <div>
            <span className="font-medium text-[--text-color]">Battery</span>
            <span className="ml-2 text-[--accent-fg]" id="battery">{simulationState.current.batteryRemaining}%</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">Navigations</span>
            <span className="ml-2 text-[--accent-fg]" id="navigations">{simulationState.current.successfulNavigations}/10</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">Sensor Reading</span>
            <span className="ml-2 text-[--accent-fg]" id="sensor">0–15 m</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">Moves</span>
            <span className="ml-2 text-[--accent-fg]" id="moves">{simulationState.current.moveCount}</span>
          </div>
        </div>
      </div>
    </div>
  )
}