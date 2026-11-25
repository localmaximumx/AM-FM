/**
 * Feature visibility flags for AM/FM Simulation Lab.
 * Keep hidden modules compiled and intact so they can be restored
 * with a single flag change.
 */
export const FEATURE_FLAGS = {
  showSidebar: false,
  showLearningGuide: false,
  showEngineeringAssessment: false,
} as const;
