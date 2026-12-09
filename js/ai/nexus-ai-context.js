/**
 * NEXUS OS — Live Context Provider for NEXUS AI
 * Tracks the student's current module, practical, algorithm, inputs, and output
 * without storing or sending personal information.
 */

let currentContext = {
  route: 'landing',
  module: 'Overview',
  topic: 'General Operating Systems',
  practicalId: null,
  practicalTitle: null,
  algorithm: null,
  inputs: null,
  simulationState: null,
  output: null
};

export function setAIContext(partial) {
  currentContext = { ...currentContext, ...partial };
  window.dispatchEvent(new CustomEvent('nexus:ai-context-updated', { detail: currentContext }));
}

export function resetPracticalContext(route, moduleName) {
  currentContext = {
    route,
    module: moduleName,
    topic: moduleName,
    practicalId: null,
    practicalTitle: null,
    algorithm: null,
    inputs: null,
    simulationState: null,
    output: null
  };
  window.dispatchEvent(new CustomEvent('nexus:ai-context-updated', { detail: currentContext }));
}

export function getAIContext() {
  return { ...currentContext };
}

export function formatContextForPrompt() {
  const c = currentContext;
  if (!c.practicalTitle && !c.algorithm) {
    return `Current Location: ${c.module} (${c.route}).`;
  }
  const lines = [
    `Current Module: ${c.module}`,
    c.practicalTitle ? `Current Practical: ${c.practicalTitle}` : null,
    c.algorithm ? `Selected Algorithm: ${c.algorithm}` : null,
    c.inputs ? `Student Inputs: ${typeof c.inputs === 'string' ? c.inputs : JSON.stringify(c.inputs)}` : null,
    c.simulationState ? `Simulation State: ${c.simulationState}` : null,
    c.output ? `Calculated Output: ${typeof c.output === 'string' ? c.output : JSON.stringify(c.output)}` : null
  ].filter(Boolean);

  return lines.join('\n');
}
