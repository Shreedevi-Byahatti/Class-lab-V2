import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as Blockly from 'blockly/core';
import { AppLabPanel } from '@/components/workspace/AppLabPanel';
import { useStore } from '@/store';
import '@/fonts-self-hosted.css';
import '@/index.css';

// Test controls load Blockly programs; execution and completion use the real app.
const projectId = 'harness2-offline-fixture';
useStore.getState().ensureProject(projectId);
useStore.setState(s => ({ projects: { ...s.projects,
  [projectId]: { ...s.projects[projectId], currentTaskId: 'probe' },
} }));

const move = () => ({ type: 'movement_right' });
const chain = (n: number): any => n === 1 ? move() : { ...move(), next: { block: chain(n - 1) } };
const repeat = (n: number, body: any = move()): any => ({ type: 'controls_repeat_ext',
  inputs: { TIMES: { shadow: { type: 'math_number', fields: { NUM: n } } }, DO: { block: body } },
});
const hat = (body: any) => ({ type: 'event_when_flag_clicked', x: 30, y: 30, next: { block: body } });
const decision = (reversed = false) => ({ type: 'controls_if', extraState: { hasElse: true },
  inputs: { IF0: { block: { type: 'sensor_cat_looking' } },
    DO0: { block: reversed ? move() : { type: 'tiny_wait' } },
    ELSE: { block: reversed ? { type: 'tiny_wait' } : move() } },
});
const programs: Record<string, any[]> = {
  intended: [hat(repeat(4))],
  equivalent: [hat(repeat(2, chain(2)))],
  unrolled: [hat(chain(4))],
  disconnected: [hat(chain(4)), { ...repeat(4), x: 30, y: 300 }],
  'zero-loop': [hat({ ...repeat(0), next: { block: chain(4) } })],
  short: [hat(repeat(3))],
  sequence: [hat(chain(4))],
  overshoot: [hat(chain(5))],
  conditional: [hat(repeat(12, decision()))],
  reversed: [hat(repeat(12, decision(true)))],
  'always-move': [hat(repeat(4))],
  'always-wait': [hat(repeat(8, { type: 'tiny_wait' }))],
};
const params = new URLSearchParams(location.search);
const config: Record<string, any> = {
  gridSize: { cols: 5, rows: 2 }, startPos: { x: 0, y: 1 }, targetPos: { x: 4, y: 1 },
  obstacles: [], runToEnd: true, crashOnWall: true,
  requireBlockType: ['controls_repeat_ext'], maxBlocks: params.has('tight') ? 3 : 8,
  forcingHint: 'Use a Repeat loop that moves the robot.',
};
if (params.has('sequence')) {
  delete config.requireBlockType;
  delete config.maxBlocks;
  // Two full columns block walking and the real two-cell rightward jump.
  if (params.has('blocked')) config.obstacles = [
    { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 3, y: 0 }, { x: 3, y: 1 },
  ];
}
if (params.has('conditional')) {
  config.runToEnd = false;
  config.requireBlockType = ['controls_if', 'sensor_cat_looking'];
  config.stealth = { guard: { x: 2, y: 0 }, pattern: params.has('alternate') ? [false, true, false] : [true, false] };
}
function Fixture() {
  const ws = useRef<Blockly.WorkspaceSvg | null>(null);
  const [loaded, setLoaded] = useState('none');
  const [events, setEvents] = useState<string[]>([]);
  const complete = useStore(s => s.projects[projectId]?.completedTaskIds.includes('probe'));
  return <main>
    <h1>Offline maze evaluation control</h1>
    <div>{Object.entries(programs).map(([name, blocks]) => <button key={name}
      style={{ margin: 8, padding: 8, border: '1px solid' }} onClick={() => {
        if (!ws.current) throw new Error('Workspace not ready');
        ws.current.clear();
        Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks } }, ws.current);
        setLoaded(name);
      }}>{name}</button>)}</div>
    <output data-testid="loaded">{loaded}</output>
    <output data-testid="completion">{complete ? 'complete' : 'incomplete'}</output>
    <pre data-testid="events">{events.join('\n')}</pre>
    <div style={{ height: 650 }}><AppLabPanel projectId={projectId} stageType="maze"
      stageConfig={config} toolboxName={params.has('conditional') ? 'robot-home-stealth' : 'robot-home-loops'} workspaceRefOut={ws}
      onConsole={e => setEvents(old => [...old, `${e.kind}: ${'text' in e ? e.text : '[non-text event]'}`])}
      onWin={() => setEvents(old => [...old, 'win-callback'])} /></div>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
