import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4800);
const { app } = createApp();

app.listen(PORT, () => {
  console.log(`Personal Budgeting berjalan di http://localhost:${PORT}`);
});
