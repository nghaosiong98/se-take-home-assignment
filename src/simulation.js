/**
 * Scripted simulation demonstrating all order controller requirements.
 * Uses a 2-second processing time (instead of 10s) so the CI run completes quickly.
 * The interactive CLI (`src/cli.js`) uses the real 10-second processing time.
 */

import { createQueue } from './orderQueue.js';
import { createBotManager } from './botManager.js';

const PROCESSING_TIME_MS = 2000;

function timestamp() {
  return new Date().toTimeString().slice(0, 8);
}

function log(msg) {
  console.log(`[${timestamp()}] ${msg}`);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function printState(queue, manager) {
  const { pending, complete } = queue.getState();
  const botList = manager.getState();
  log(`  Pending  : [${pending.map(o => `${o.type.toUpperCase()}#${o.id}`).join(', ') || 'empty'}]`);
  log(`  Complete : [${complete.map(o => `${o.type.toUpperCase()}#${o.id}`).join(', ') || 'empty'}]`);
  log(`  Bots     : [${botList.map(b => `Bot#${b.id}(${b.status})`).join(', ') || 'none'}]`);
}

async function main() {
  const queue = createQueue();
  const manager = createBotManager(PROCESSING_TIME_MS);

  log("=== McDonald's Order Controller — Simulation ===");
  log('(processing time: 2s per order for this demo)');

  // ── Step 1: Add orders — demonstrate VIP priority ──────────────────────────
  log('--- Step 1: Adding orders (Normal → VIP → Normal) ---');

  const o1 = queue.addOrder('normal');
  log(`Normal Order #${o1.id} added → PENDING`);

  const o2 = queue.addOrder('vip');
  log(`VIP Order #${o2.id} added → PENDING (inserted before Normal Order #${o1.id})`);

  const o3 = queue.addOrder('normal');
  log(`Normal Order #${o3.id} added → PENDING`);

  log('Queue after adding orders:');
  printState(queue, manager);

  // ── Step 2: Add 2 bots — they immediately pick up front-of-queue orders ────
  log('--- Step 2: Adding 2 bots ---');
  manager.addBot(queue, log); // Bot#1 picks VIP#2 (front of queue)
  manager.addBot(queue, log); // Bot#2 picks Normal#1 (next in queue)

  log('State after bots start:');
  printState(queue, manager);

  // ── Step 3: Remove a bot mid-processing ────────────────────────────────────
  await sleep(1000); // t=1s — bots have been processing for 1s (not yet done)
  log('--- Step 3: Removing newest bot mid-processing ---');
  manager.removeBot(queue, log); // Bot#2 removed; Normal#1 returns to PENDING

  log('State after bot removal:');
  printState(queue, manager);

  // Bot#1 is still running: completes VIP#2 at t=2s, then Normal#1 at t=4s, then Normal#3 at t=6s.
  await sleep(7000); // t=8s — all first-batch orders done, Bot#1 is now idle

  // ── Step 4: Add a new VIP order and a new bot ──────────────────────────────
  log('--- Step 4: Adding VIP order — idle bot picks it up ---');
  const o4 = queue.addOrder('vip');
  log(`VIP Order #${o4.id} added → PENDING`);
  manager.tryWakeIdleBots(queue, log); // Bot#1 (idle) picks VIP#4

  manager.addBot(queue, log); // Bot#3 created; queue already empty → idle

  log('State after new order and bot:');
  printState(queue, manager);

  await sleep(3000); // t=11s — VIP#4 completes at t=10s

  // ── Final state ────────────────────────────────────────────────────────────
  log('=== Final State ===');
  printState(queue, manager);
  log('=== Simulation complete ===');
}

main().then(() => process.exit(0));
