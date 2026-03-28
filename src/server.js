import express from 'express';
import { createQueue } from './orderQueue.js';
import { createBotManager } from './botManager.js';

const queue = createQueue();
const manager = createBotManager();

function log(msg) {
  const time = new Date().toTimeString().slice(0, 8);
  console.log(`[${time}] ${msg}`);
}

const app = express();
app.use(express.json());

// Add a new order
app.post('/orders', (req, res) => {
  const { type } = req.body ?? {};
  if (type !== 'normal' && type !== 'vip') {
    return res.status(400).json({ error: 'type must be "normal" or "vip"' });
  }
  const order = queue.addOrder(type);
  manager.tryWakeIdleBots(queue, log);
  res.status(201).json(order);
});

// Add a cooking bot
app.post('/bots', (_req, res) => {
  const bot = manager.addBot(queue, log);
  res.status(201).json({ id: bot.id, status: bot.status });
});

// Remove the newest bot
app.delete('/bots', (_req, res) => {
  const removed = manager.removeBot(queue, log);
  if (!removed) {
    return res.status(404).json({ error: 'No bots to remove' });
  }
  res.json({ id: removed.id, destroyed: true });
});

// View current state
app.get('/state', (_req, res) => {
  const { pending, complete } = queue.getState();
  res.json({ pending, complete, bots: manager.getState() });
});

export default app;
