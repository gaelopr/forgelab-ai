/** Main Page - Mission Control & Interdisciplinary Mastery Map
 * Forgelab AI Home Hub with language toggle, learning style selector,
 * and Judge Quick-Demo button.
 */

'use client'

import React from 'react'
import { missions } from '../data/missions'
import { MasteryGraph } from '../components/mastery/MasteryGraph'
import { AiMentorPanel } from '../components/mentor/AiMentorPanel'
import { AiMentorResponse, LearningStyle } from '../types/mission'

export default function HomePage() {
  // State
  const [language, setLanguage] = React.useState<'EN' | 'ES'>('EN')
  const [learningStyle, setLearningStyle] = React.useState<LearningStyle>({
    id: 'visual',
    labelEn: 'Visual',
    labelEs: 'Visual',
    preferences: ['vector diagrams', 'color-coded telemetry', 'trajectory graphs'],
  })
  const [showJudgeDemo, setShowJudgeDemo] = React.useState(false)
  const [selectedMission, setSelectedMission] = React.useState<string | null>(null)
  const [mentorResponse, setMentorResponse] = React.useState<any>(null)

  // Select learning style
  const selectLearningStyle = (style: LearningStyle) => {
    setLearningStyle(style)
  }

  // Load judge demo state - pulls presets from mission data
  const loadJudgeDemo = (missionId: string, preset: 'failing' | 'optimal') => {
    const mission = missions.find((m) => m.id === missionId)
    if (!mission) return

    const presetData = mission.judgePresets.find((p) => p.id === `${missionId}-${preset}`)?.simulationState

    if (!presetData) return

    setSelectedMission(missionId)

    // Send to mentor API with preset state
    fetch('/api/mentor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        missionId,
        inputs: presetData,
        learningStyle: learningStyle.id,
        attempt: 1,
      }),
    })
      .then((res) => res.json())
      .then((data) => setMentorResponse(data))
      .catch(() => setMentorResponse(null))
  }

  // Reset selection
  const resetSelection = () => {
    setSelectedMission(null)
    setMentorResponse(null)
  }

  // Toggle language
  const toggleLanguage = () => {
    setLanguage(language === 'EN' ? 'ES' : 'EN')
  }

  // Focus management
  const focusLanguageButton = (e: React.MouseEvent) => {
    const button = e.currentTarget as HTMLElement
    button.focus()
  }

  // Learning style options
  const learningStyleOptions = {
    visual: { id: 'visual', labelEn: 'Visual', labelEs: 'Visual', preferences: ['vector diagrams', 'color-coded telemetry', 'trajectory graphs'] },
    analytical: { id: 'analytical', labelEn: 'Analytical', labelEs: 'Analítico', preferences: ['proportional reasoning', 'formula derivation', 'step-by-step debugging'] },
    'hands-on': { id: 'hands-on', labelEn: 'Hands-On', labelEs: 'Práctico', preferences: ['direct slider adjustment', 'immediate feedback', 'physical analogies'] },
  } as const

  // Style ID type
  const styleId = learningStyle.id as keyof typeof learningStyleOptions

  // Get mastery nodes from missions
  function getMasteryNodes(): any[] {
    const allNodes: any[] = []
    missions.forEach((mission) => {
      mission.masteryNodes.forEach((node) => {
        allNodes.push({ ...node, missionId: mission.id })
      })
    })
    return allNodes
  }

  // Get bridges from missions data
  function getBridges(): any[] {
    return missions.flatMap((mission) =>
      mission.masteryNodes.flatMap((node) =>
        node.connectedBridgeIds.map((bridgeId) => ({
          id: bridgeId,
          sourceSubject: mission.brief.subject,
          targetSubject: mission.brief.subject === 'physics' ? 'computer_science'
            : mission.brief.subject === 'computer_science' ? 'physics'
            : mission.brief.subject === 'biology' ? 'chemistry'
            : mission.brief.subject,
          title: `${mission.brief.subject.toUpperCase()} + ${bridgeId.split('-')[1].toUpperCase()} = Interactive Simulation`,
          description: `Cross-disciplinary bridge from ${mission.brief.subject} to ${bridgeId.split('-')[1]}`,
          example: `Mission ${mission.id} integrates ${mission.brief.subject} with ${bridgeId.split('-')[1]}`,
        }))
      )
    )
  }

  return (
    <div className="min-h-screen bg-[--bg] text-[--text-color]">
      {/* Top Bar */}
      <header className="p-4 border-b [--border-color] flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold text-[--accent-fg]">ForgeLab AI</span>
          <button
            onClick={toggleLanguage}
            className="px-3 py-1 text-sm rounded hover:bg-[--hover-bg] transition-colors focus-visible:bg-[--focus-bg] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--primary]"
            aria-label={"Toggle language to " + (language === 'EN' ? 'Spanish' : 'English')}
            aria-keyshortcuts="ctrl+shift+l"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { toggleLanguage(); } }}
          >
            {language === 'EN' ? 'ES' : 'EN'}
          </button>
        </div>

        {/* Learning Style Selector */}
        <div className="flex gap-2">
          {['visual', 'analytical', 'hands-on'].map((styleId) => {
            const style = learningStyleOptions[styleId as keyof typeof learningStyleOptions]

            return (
              <button
                key={styleId}
                onClick={() => selectLearningStyle(style!)}
                className={`px-3 py-1 text-sm rounded ${learningStyle.id === styleId ? 'bg-[--primary] text-[--primary-fg]' : ''} hover:bg-[--hover-bg] transition-colors`}
                aria-label={"Learning style: " + style!.labelEn}
                aria-keyshortcuts="ctrl+shift-l"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { selectLearningStyle(style!); } }}
              >
                {style!.labelEn}
              </button>
            )
          })}
        </div>

        {/* Judge Quick-Demo Button */}
        <button
          onClick={() => setShowJudgeDemo(true)}
          className="px-4 py-2 text-sm font-medium bg-[--primary] text-[--primary-fg] rounded hover:bg-[--primary-hover] transition-colors focus-visible:bg-[--focus-bg] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--primary]"
          aria-label="Judge Demo Mode"
          aria-keyshortcuts="ctrl+shift+d"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { setShowJudgeDemo(true); } }}
          >
          Judge Demo
        </button>
      </header>

      {/* Hero / Mastery Graph */}
      <main className="max-w-7xl mx-auto p-6">
        <MasteryGraph
          nodes={getMasteryNodes()}
          bridges={getBridges()}
          onNodeClick={(id) => console.log('Node clicked:', id)}
        />

        {/* Active Telemetry Summary - simplified */}
        <div className="mt-6 p-4 bg-[--card-bg] rounded-2xl border [--border-color] animate-fade-in">
          <h4 className="font-medium mb-2 text-[--text-color]">
            Current Mission Progress
          </h4>
          <p className="text-sm text-[--text-color]">
            Select a mission from the grid below to begin your interactive sandbox.
          </p>
        </div>
      </main>

      {/* Mission Grid */}
      <section className="max-w-7xl mx-auto p-6">
        <h3 className="font-medium mb-6 text-[--text-color]">
          Available Missions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {missions.map((mission) => (
            <div
              key={mission.id}
              className={
                selectedMission === mission.id
                  ? 'border-[--primary] animate-bounce'
                  : 'hover:border-[--hover-bg] transition-colors cursor-pointer'
              }
              onClick={() => setSelectedMission(mission.id)}
            >
              <h4 className="font-medium text-[--text-color]">{mission.title}</h4>
              <p className="text-sm text-[--text-color] truncate line-clamp-2">
                {mission.brief.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Judge Demo Modal */}
      {showJudgeDemo && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur z-50 flex items-center justify-center p-6"
        >
          <div className="bg-[--card-bg] rounded-2xl p-8 max-w-md w-full border [--border-color]">
            <h3 className="font-medium mb-4 text-[--text-color]">
              Judge Demo Mode
            </h3>
            <p className="text-sm mb-6 text-[--text-color]">
              Select a mission and preset to test the AI mentor's diagnostic capabilities:
            </p>
            <div className="grid grid-cols-2 gap-4 mb-6">
              {['mission-01', 'mission-02', 'mission-03'].map((missionId) => (
                <div key={missionId}>
                  <button
                    onClick={() => loadJudgeDemo(missionId, 'failing')}
                    className="w-full text-left pb-2 border-b"
                  >
                    {missionId === 'mission-01'
                      ? 'Drone: Failing Attempt'
                      : missionId === 'mission-02'
                      ? 'Rover: Failing Attempt'
                      : 'Habitat: Failing Attempt'}
                  </button>
                  <button
                    onClick={() => loadJudgeDemo(missionId, 'optimal')}
                    className="w-full text-left pt-2"
                  >
                    {missionId === 'mission-01'
                      ? 'Drone: Optimal Solution'
                      : missionId === 'mission-02'
                      ? 'Rover: Optimal Solution'
                      : 'Habitat: Optimal Solution'}
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={resetSelection}
              className="mt-4 w-full px-4 py-2 text-sm font-medium bg-[--secondary] text-[--secondary-fg] rounded hover:bg-[--secondary-hover] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}