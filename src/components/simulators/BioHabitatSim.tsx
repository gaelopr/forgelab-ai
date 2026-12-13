/**
 * Bio Habitat Simulator for ForgeLab AI
 * Real-time 30-day biochemical simulation with live multi-line chart
 * and visual bioreactor tank state.
 */

import { useRef, useState, useEffect } from 'react'
import { DifferentialEquationConfig } from '../../types/mission'

export function BioHabitatSim({
  inputs,
  onSimulationStep,
  onSimulationComplete,
}: {
  inputs: {
    pH: number
    lightDuration: number
    nutrientConc: number
  }
  onSimulationStep: (state: any) => void
  onSimulationComplete: (state: any) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<number>(0)

  // Simulation state - controlled by user input
  const state = useRef({
    day: 1,
    pH: 7.0,
    dissolvedOxygen: 8.0,
    nutrientLevel: 5,
    algaeBiomass: 1,
    targetpH: 7.0,
    targetOxygen: 8.0,
    simulationRunning: true,
  })

  // Update inputs
  useEffect(() => {
    state.current.pH = inputs.pH
    state.current.nutrientLevel = inputs.nutrientConc
    // When user adjusts controls, reset day counter and restart simulation
    if (state.current.day > 1) {
      state.current.day = 1
      state.current.pH = inputs.pH
      state.current.nutrientLevel = inputs.nutrientConc
      state.current.dissolvedOxygen = 8.0
      state.current.algaeBiomass = 1
    }
  }, [inputs])

  // Simulation step - one day progression
  function simulateDay() {
    if (!state.current.simulationRunning || state.current.day >= 30) {
      onSimulationComplete({
        ...state.current,
        survivalDays: state.current.day,
        completed: state.current.day >= 30,
      })
      return
    }

    // Simple differential equation model for bioreactor
    const { pH, nutrientLevel, dissolvedOxygen, algaeBiomass, day } = state.current

    // pH change: affected by nutrient consumption and light
    const pHChange = (inputs.nutrientConc - 5) * 0.01 - (inputs.lightDuration - 16) * 0.005
    const newpH = Math.max(6, Math.min(9, pH + pHChange))

    // Dissolved oxygen: produced by photosynthesis, consumed by respiration
    const oxygenProduction = (inputs.lightDuration / 16) * inputs.nutrientConc * 0.1
    const oxygenConsumption = 0.02 * algaeBiomass
    const newOxygen = Math.max(0, dissolvedOxygen + oxygenProduction - oxygenConsumption)

    // Algae biomass growth: depends on light, nutrients, and current biomass
    const growthRate = (inputs.lightDuration / 24) * (inputs.nutrientConc / 10)
    const newBiomass = algaeBiomass * (1 + growthRate * 0.1)

    // Nutrient consumption: proportional to algae growth
    const newNutrientLevel = Math.max(0, nutrientLevel - growthRate * 0.5)

    // Update state
    state.current = {
      ...state.current,
      pH: newpH,
      dissolvedOxygen: newOxygen,
      nutrientLevel: newNutrientLevel,
      algaeBiomass: newBiomass,
      day: day + 1,
    }

    // Check failure conditions
    const pHTooHigh = newpH > 8.5
    const oxygenTooLow = newOxygen < 3.0
    const daySurvived = state.current.day

    // Provide step data
    const simState = {
      ...state.current,
      pHChange: pHChange.toFixed(3),
      oxygenChange: (oxygenProduction - oxygenConsumption).toFixed(2),
    }
    onSimulationStep(simState)

    // Continue if still running and no failure
    if (state.current.simulationRunning && !pHTooHigh && !oxygenTooLow) {
      frameRef.current = requestAnimationFrame(simulateDay)
    } else {
      // End simulation due to failure or completion
      const survival = state.current.day
      onSimulationComplete({
        ...state.current,
        survivalDays: survival,
        pHTooHigh,
        oxygenTooLow,
        completed: survival >= 30,
      })
    }
  }

  // Start simulation on user control change
  useEffect(() => {
    if (state.current.simulationRunning) {
      simulateDay()
    }
    return () => cancelAnimationFrame(frameRef.current)
  }, [inputs])

  // Canvas draw
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.fillStyle = '#0b0f19'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw bioreactor tank
    drawTank(ctx)

    // Draw algae level
    drawAlgae(ctx)

    // Draw pH indicator
    drawPHIndicator(ctx, state)

    // Draw oxygen indicator
    drawOxygenIndicator(ctx, state)

    // Draw day counter
    drawDayCounter(ctx, state)
  }, [state.current])

  // Chart data (simple in-memory chart points)
  const chartPoints = useRef({
    pH: [] as number[],
    oxygen: [] as number[],
    nutrients: [] as number[],
  })

  // Add chart point
  useEffect(() => {
    chartPoints.current.pH.push(state.current.pH)
    chartPoints.current.oxygen.push(state.current.dissolvedOxygen)
    chartPoints.current.nutrients.push(state.current.nutrientLevel)

    // Keep only last 30 points
    if (chartPoints.current.pH.length > 30) {
      chartPoints.current.pH.shift()
      chartPoints.current.oxygen.shift()
      chartPoints.current.nutrients.shift()
    }
  }, [state.current])

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        className="w-full h-[400px] rounded-2xl border [--border-color] animate-fade-in"
        width={600}
        height={450}
        aria-label="Bio-habitat simulator: adjust pH, light, and nutrients to maintain ecosystem balance"
        role="button"
        tabIndex={0}
      />
      <div className="absolute right-4 top-4 p-4 bg-[--card-bg] rounded-xl border [--border-color] max-w-xs">
        <h4 className="font-medium mb-3 text-[--text-color]">Bioreactor Controls</h4>
        <div className="space-y-4">
          <div>
            <label className="text-xs mb-1 block text-[--text-color]">
              pH
              <span className="ml-2 text-[--accent-fg]">{inputs.pH.toFixed(1)}</span>
            </label>
            <input
              type="range"
              min={6}
              max={9}
              step={0.1}
              value={inputs.pH}
              onChange={(e) => {
                onSimulationStep({
                  ...inputs,
                  pH: Number(e.target.value),
                } as any)
              }}
              className="w-full accent-[--accent-fg]"
            />
          </div>
          <div>
            <label className="text-xs mb-1 block text-[--text-color]">
              Light Hours
              <span className="ml-2 text-[--accent-fg]">{inputs.lightDuration} h</span>
            </label>
            <input
              type="range"
              min={6}
              max={24}
              step={1}
              value={inputs.lightDuration}
              onChange={(e) => {
                onSimulationStep({
                  ...inputs,
                  lightDuration: Number(e.target.value),
                } as any)
              }}
              className="w-full accent-[--accent-fg]"
            />
          </div>
          <div>
            <label className="text-xs mb-1 block text-[--text-color]">
              Nutrient Conc.
              <span className="ml-2 text-[--accent-fg]">{inputs.nutrientConc.toFixed(1)} mM</span>
            </label>
            <input
              type="range"
              min={0.1}
              max={20}
              step={0.5}
              value={inputs.nutrientConc}
              onChange={(e) => {
                onSimulationStep({
                  ...inputs,
                  nutrientConc: Number(e.target.value),
                } as any)
              }}
              className="w-full accent-[--accent-fg]"
            />
          </div>
        </div>
      </div>

      <div className="absolute left-4 bottom-4 p-4 bg-[--card-bg] rounded-xl border [--border-color] max-w-sm">
        <h4 className="font-medium mb-3 text-[--text-color]">Survival Progress</h4>
        <div className="space-y-3 text-xs">
          <div>
            <span className="font-medium text-[--text-color]">Day</span>
            <span className="ml-2 text-[--accent-fg]" id="day">{state.current.day}/30</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">pH</span>
            <span className="ml-2 text-[--accent-fg]" id="ph-status">
              {state.current.pH > 8.5 ? '⚠️ High' : state.current.pH < 6.5 ? '⚠️ Low' : '✅ Stable'}</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">O₂</span>
            <span className="ml-2 text-[--accent-fg]" id="oxygen-status">
              {state.current.dissolvedOxygen < 3.0 ? '⚠️ Low' : '✅ Adequate'}</span>
          </div>
          <div>
            <span className="font-medium text-[--text-color]">Survival</span>
            <span className="ml-2 text-[--accent-fg]" id="survival">{state.current.day >= 30 ? '30 days ✅' : `${state.current.day} days`}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function drawTank(ctx: CanvasRenderingContext2D) {
  // Draw bioreactor tank outline
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.rect(50, 50, 200, 300)
  ctx.stroke()

  // Draw tank top
  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.moveTo(50, 50)
  ctx.lineTo(250, 50)
  ctx.lineTo(250, 70)
  ctx.lineTo(50, 70)
  ctx.closePath()
  ctx.fill()
}

function drawAlgae(ctx: CanvasRenderingContext2D) {
  // Draw algae level based on biomass
  const biomass = Math.min(1, 0.8) // simplified
  const algaeHeight = 50 + biomass * 200

  ctx.fillStyle = '#F59e0b'
  ctx.beginPath()
  ctx.rect(50, 350 - algaeHeight, 200, algaeHeight)
  ctx.fill()
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1
  ctx.rect(50, 50, 200, 300)
  ctx.stroke()
}

function drawPHIndicator(ctx: CanvasRenderingContext2D, state: { current: { pH: number } }) {
  ctx.fillStyle = '#F59e0b'
  ctx.beginPath()
  ctx.arc(150, state.current.pH * 20 + 50, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1
  ctx.arc(150, state.current.pH * 20 + 50, 6, 0, Math.PI * 2)
  ctx.stroke()
}

function drawOxygenIndicator(ctx: CanvasRenderingContext2D, state: { current: { dissolvedOxygen: number } }) {
  ctx.fillStyle = '#10b981'
  ctx.beginPath()
  ctx.arc(250, state.current.dissolvedOxygen * 2 + 80, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1
  ctx.arc(250, state.current.dissolvedOxygen * 2 + 80, 6, 0, Math.PI * 2)
  ctx.stroke()
}

function drawDayCounter(ctx: CanvasRenderingContext2D, state: { current: { day: number } }) {
  ctx.fillStyle = '#1e293b'
  ctx.font = '12px Inter'
  ctx.textAlign = 'center'
  ctx.fillText(`Day ${state.current.day}`, 150, 440)
}