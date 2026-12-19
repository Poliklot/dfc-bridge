// Both the interactive example and the downloadable drafts use the same decisions.
export function supportPolicy(mode) {
  if (!['manual', 'auto'].includes(mode)) throw new Error('Unknown retry mode');
  const states = ['loading', 'available', 'unavailable', 'failed'];
  return {
    revision: mode === 'manual' ? 'support-1' : 'support-2',
    data: { displays: [{
      displayId: 'hero', purpose: 'Show support availability',
      source: { dataset: 'synthetic-support-hours', owner: 'synthetic-designer' },
      states,
    }] },
    interaction: { stateMachines: [{
      id: 'support-availability', scope: 'hero', initial: 'loading', states,
      transitions: [
        { id: 'online', from: 'failed', event: 'connection-restored', to: mode === 'auto' ? 'loading' : 'failed' },
        { id: 'retry', from: 'failed', event: 'manual-retry', to: 'loading' },
        { id: 'failure', from: 'loading', event: 'request-failed', to: 'failed' },
        { id: 'open', from: 'loading', event: 'support-open', to: 'available' },
        { id: 'closed', from: 'loading', event: 'support-closed', to: 'unavailable' },
      ],
    }] },
    motion: { sequences: [{
      sequenceId: 'support-loading', purpose: 'Indicate pending request',
      driver: { type: 'data', source: 'hero' }, scenes: [{ id: 'loading', content: 'hero' }],
      reducedMotion: 'Show static loading text', fallback: 'Show static loading text',
    }] },
  };
}
