import { createApp } from '../server/app.js';

const { app } = createApp({ apiOnly: true });

export default app;
