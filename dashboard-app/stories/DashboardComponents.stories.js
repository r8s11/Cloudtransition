import components from 'virtual:dashboard-components';
import '../static/tokens.css';
import '../static/style.css';

export default {
  title: 'Dashboard/Shared Components',
  parameters: { layout: 'centered' },
};

// Visual states only. The dashboard binds task writes through app.js.
export const TaskCheckboxOpen = { render: () => components.taskOpen };
export const TaskCheckboxDone = { render: () => components.taskDone };
export const HudReadout = { render: () => components.readout };
export const MetricRows = { render: () => components.metrics };
