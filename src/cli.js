/**
 * Interactive CLI for the McDonald's Order Controller.
 * Run: node src/cli.js
 *
 * Commands:
 *   order normal  — Add a normal order
 *   order vip     — Add a VIP order (priority)
 *   bot add       — Add a cooking bot
 *   bot remove    — Remove the newest bot
 *   status        — Show pending / complete / bots
 *   help          — List available commands
 *   exit          — Quit
 */

import readline from 'node:readline';
import { createQueue } from './orderQueue.js';
import { createBotManager } from './botManager.js';

const queue = createQueue();
const manager = createBotManager(); // 10s real processing time

function timestamp() {
  return new Date().toTimeString().slice(0, 8);
}

// Clears the current prompt line before printing so async bot logs don't
// interleave with partial user input, then re-displays the prompt.
function log(msg) {
  process.stdout.write('\r\x1b[K'); // move to start of line and clear it
  console.log(`[${timestamp()}] ${msg}`);
  rl.prompt(true);
}

function printStatus() {
  const { pending, complete } = queue.getState();
  const botList = manager.getState();
  console.log('');
  console.log('  Pending  :', pending.map(o => `${o.type.toUpperCase()}#${o.id}`).join(', ') || '(empty)');
  console.log('  Complete :', complete.map(o => `${o.type.toUpperCase()}#${o.id}`).join(', ') || '(empty)');
  console.log(
    '  Bots     :',
    botList
      .map(b => `Bot#${b.id}(${b.status}${b.currentOrderId != null ? ` → Order#${b.currentOrderId}` : ''})`)
      .join(', ') || '(none)',
  );
  console.log('');
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: '> ',
});

console.log("McDonald's Order Controller — Interactive CLI");
console.log('Type "help" for available commands.\n');
rl.prompt();

rl.on('line', line => {
  const cmd = line.trim().toLowerCase();

  switch (cmd) {
    case 'order normal': {
      const order = queue.addOrder('normal');
      log(`Normal Order #${order.id} added → PENDING`);
      manager.tryWakeIdleBots(queue, log);
      break;
    }
    case 'order vip': {
      const order = queue.addOrder('vip');
      log(`VIP Order #${order.id} added → PENDING (priority)`);
      manager.tryWakeIdleBots(queue, log);
      break;
    }
    case 'bot add':
      manager.addBot(queue, log);
      break;
    case 'bot remove':
      manager.removeBot(queue, log);
      break;
    case 'status':
      printStatus();
      rl.prompt();
      break;
    case 'help':
      console.log('\n  order normal  — Add a normal order');
      console.log('  order vip     — Add a VIP order (priority)');
      console.log('  bot add       — Add a cooking bot (+Bot)');
      console.log('  bot remove    — Remove the newest bot (-Bot)');
      console.log('  status        — Show current state');
      console.log('  exit          — Exit the program\n');
      rl.prompt();
      break;
    case 'exit':
      console.log('Goodbye!');
      process.exit(0);
      break;
    default:
      if (cmd) console.log(`Unknown command: "${cmd}". Type "help" for commands.`);
      rl.prompt();
  }
});

rl.on('close', () => process.exit(0));
