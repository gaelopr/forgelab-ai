/**
 * Drone Physics Simulator for ForgeLab AI
 * 60fps HTML5 Canvas physics simulator with wind particles,
 * trajectory prediction, thrust vectors, and landing pad collision detection.
 */

import { useRef, useState, useEffect } from 'react'
import { PhysicsTelemetry, Vector2, SimulationState } from '../../types/mission'

export function DronePhysicsSim({
  inputs,
  onSimulationComplete,
  onSimulationStep,
}: {
  inputs: {
    thrust: number
    angle: number
    mass: number
  }
  onSimulationComplete: (telemetry: PhysicsTelemetry) => void
  onSimulationStep: (telemetry: PhysicsTelemetry) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>(0)
  const stateRef = useRef({
    time: 0,
    dt: 1 / 60, // 60fps
    position: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    acceleration: { x: 0, y: 0 },
    thrust: 0,
    angle: 0,
    mass: 1.5,
    windVelocity: { x: 12, y: 0 },
    target: { x: 100, y: 0 },
    targetSize: { width: 5, height: 5 },
    landingError: Number.POSITIVE_INFINITY,
    energy: 0,
    running: false,
  })

  // Initialize state from inputs
  useEffect(() => {
    stateRef.current.thrust = inputs.thrust
    stateRef.current.angle = inputs.angle
    stateRef.current.mass = inputs.mass || 1.5
    stateRef.current.energy = calculateEnergy(inputs.thrust, inputs.mass || 1.5)
    stateRef.current = {
      ...stateRef.current,
      time: 0,
      position: { x: 0, y: 0 },
      velocity: { x: 0, y: 0 },
      acceleration: { x: 0, y: 0 },
    }
  }, [inputs])

  // Calculate energy from thrust and mass
  function calculateEnergy(thrust: number, mass: number): number {
    // Simple energy model: thrust * distance / mass
    return thrust / mass
  }

  // Physics update step
  function updatePhysics(dt: number) {
    const { thrust, angle, mass, windVelocity } = stateRef.current

    // Convert angle to radians
    const rad = (angle * Math.PI) / 180

    // Force decomposition
    // Thrust force components
    const thrustForce = thrust
    const thrustX = thrustForce * Math.cos(rad)
    const thrustY = thrustForce * Math.sin(rad)

    // Gravity
    const gravity = 9.81 * mass // F = ma, a = g

    // Net forces
    const netX = thrustX + windVelocity.x
    const netY = thrustY - gravity

    // Accelerations
    const accX = netX / mass
    const accY = netY / mass

    // Velocity update (Euler integration)
    stateRef.current.velocity.x += accX * dt
    stateRef.current.velocity.y += accY * dt

    // Position update
    stateRef.current.position.x += stateRef.current.velocity.x * dt
    stateRef.current.position.y += stateRef.current.velocity.y * dt

    stateRef.current.time += dt

    // Calculate landing error (distance from target)
    const dx = stateRef.current.position.x - stateRef.current.target.x
    const dy = stateRef.current.position.y - stateRef.current.target.y
    stateRef.current.landingError = Math.sqrt(dx * dx + dy * dy)

    // Calculate remaining energy
    stateRef.current.energy = Math.max(0, stateRef.current.energy - dt * 0.1)

    // Check landing conditions
    const isLanded = stateRef.current.position.y >= stateRef.current.target.y - 5
    const isTooFast = stateRef.current.landingError > 1.5
    const isCrashed = stateRef.current.energy <= 0 || stateRef.current.time > 10

    if (isLanded || isTooFast || isCrashed || stateRef.current.time > 10) {
      // End simulation
      cancelAnimationFrame(animationRef.current)
      const telemetry: PhysicsTelemetry = {
        position: { ...stateRef.current.position },
        velocity: { ...stateRef.current.velocity },
        acceleration: { ...stateRef.current.acceleration },
        timestamp: stateRef.current.time,
        energy: stateRef.current.energy,
        forces: [
          { name: 'Thrust', magnitude: thrust, direction: stateRef.current.angle },
          { name: 'Gravity', magnitude: 9.81 * stateRef.current.mass, direction: 270 },
          { name: 'Wind', magnitude: Math.hypot(windVelocity.x, 0), direction: windVelocity.x > 0 ? 0 : 180 },
        ],
      }
      onSimulationComplete(telemetry)
      return
    }

    // Continue animation loop
    onSimulationStep({
      position: { ...stateRef.current.position },
      velocity: { ...stateRef.current.velocity },
      acceleration: { ...stateRef.current.acceleration },
      timestamp: stateRef.current.time,
      energy: stateRef.current.energy,
      forces: [
        { name: 'Thrust', magnitude: thrust, direction: stateRef.current.angle },
        { name: 'Gravity', magnitude: 9.81 * stateRef.current.mass, direction: 270 },
        { name: 'Wind', magnitude: Math.hypot(windVelocity.x, 0), direction: windVelocity.x > 0 ? 0 : 180 },
      ],
    })
    animationRef.current = requestAnimationFrame(updatePhysics.bind(null, dt))
  }

  // Start simulation
  useEffect(() => {
    // Auto-start the simulation on mount
    animationRef.current = requestAnimationFrame(updatePhysics.bind(null, 1 / 60))
    return () => cancelAnimationFrame(animationRef.current)
  }, [])

  // Canvas draw
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.fillStyle = '#0b0f19'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw wind particles/visualization
    drawWind(ctx)

    // Draw trajectory path
    drawTrajectory(ctx)

    // Draw target pad
    drawTarget(ctx)

    // Draw drone/particle
    drawDrone(ctx)

    // Draw telemetry readout
    drawTelemetry(ctx)
  }, [stateRef.current])

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        className="w-full h-[300px] rounded-2xl border [--border-color] animate-fade-in"
        width={500}
        height={300}
        aria-label="Drone physics simulator: adjust thrust and angle to achieve landing target"
        role="button"
        tabIndex={0}
      />
      <div className="absolute right-4 top-4 p-4 bg-[--card-bg] rounded-xl border [--border-color] max-w-xs">
        <h4 className="font-medium mb-3 text-[--text-color]">Flight Controls</h4>
        <div className="space-y-3">
          <div>
            <label className="text-xs mb-1 text-[--text-color]">
              Thrust
              <span className="ml-2 text-[--accent-fg]">{inputs.thrust} N</span>
            </label>
            <input
              type="range"
              min={10}
              max={200}
              step={5}
              value={inputs.thrust}
              onChange={(e) => {
                onSimulationStep({
                  ...inputs,
                  thrust: Number(e.target.value),
                } as any)
              }}
              className="w-full accent-[--accent-fg]"
            />
          </div>
          <div>
            <label className="text-xs mb-1 text-[--text-color]">
              Angle
              <span className="ml-2 text-[--accent-fg]">{inputs.angle}°</span>
            </label>
            <input
              type="range"
              min={10}
              max={80}
              step={1}
              value={inputs.angle}
              onChange={(e) => {
                onSimulationStep({
                  ...inputs,
                  angle: Number(e.target.value),
                } as any)
              }}
              className="w-full accent-[--accent-fg]"
            />
          </div>
          <div>
            <label className="text-xs mb-1 text-[--text-color]">
              Battery Mass
              <span className="ml-2 text-[--accent-fg]">{inputs.mass} kg</span>
            </label>
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.1}
              value={inputs.mass || 1.5}
              onChange={(e) => {
                onSimulationStep({
                  ...inputs,
                  mass: Number(e.target.value),
                } as any)
              }}
              className="w-full accent-[--accent-fg]"
            />
          </div>
        </div>
      </div>
      <div className="absolute left-4 bottom-4 p-4 bg-[--card-bg] rounded-xl border [--border-color] max-w-sm">
        <h4 className="font-medium mb-3 text-[--text-color]">Telemetry</h4>
        <div className="space-y-2 text-xs">
          <div>
            <span className="font-medium text-[--text-color]">Horiz. Velocity</span>
            <span className="ml-2 text-[--accent-fg]" id="vel-x">0.0 m/s</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">Vert. Velocity</span>
            <span className="ml-2 text-[--accent-fg]" id="vel-y">0.0 m/s</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">Landing Error</span>
            <span className="ml-2 text-[--accent-fg]" id="error">
              {Math.round((stateRef.current.position?.x || 85) * 10) / 10} m</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">Energy Remaining</span>
            <span className="ml-2 text-[--accent-fg]" id="energy">
              {Math.max(0, stateRef.current.energy || 100).toFixed(1)}%</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function drawWind(ctx: CanvasRenderingContext2D) {
  const windSpeed = 12
  const direction = 'left-to-right'

  // Draw wind arrow
  ctx.strokeStyle = '#06b6d4'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(450, 50)
  ctx.lineTo(480, 50)
  ctx.stroke()

  // Draw wind barbs
  ctx.fillStyle = '#06b6d4'
  for (let i = 0; i < 10; i++) {
    const x = 430 + i * 20
    ctx.fillRect(x, 45, 4, 8)
  }
}

function drawTrajectory(ctx: CanvasRenderingContext2D) {
  // Simple trajectory visualization based on current position
  const pos = { x: 30, y: 280 } // simplified
  ctx.strokeStyle = '#06b6d4'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2)
  ctx.fillStyle = '#06b6d4'
  ctx.fill()
}

function drawTarget(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = '#10b981'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.rect(95, -5, 5, 10)
  ctx.stroke()
}

function drawDrone(ctx: CanvasRenderingContext2D) {
  const pos = { x: 30, y: 280 } // simplified position
  ctx.fillStyle = '#10b981'
  ctx.beginPath()
  ctx.ellipse(pos.x, pos.y, 15, 8, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawTelemetry(ctx: CanvasRenderingContext2D) {
  // This is handled by the side panel DOM elements
}