import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createQueue } from '../src/orderQueue.js';
import { createBotManager } from '../src/botManager.js';

const noop = () => {};

describe('createBotManager — addBot', () => {
  test('creates a bot in idle state when queue is empty', () => {
    const queue = createQueue();
    const manager = createBotManager();
    manager.addBot(queue, noop);
    const [bot] = manager.getState();
    assert.equal(bot.status, 'idle');
    assert.equal(bot.currentOrderId, null);
  });

  test('immediately starts processing a pending order', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager();
    queue.addOrder('normal');
    manager.addBot(queue, noop);
    const [bot] = manager.getState();
    assert.equal(bot.status, 'processing');
    assert.notEqual(bot.currentOrderId, null);
    assert.equal(queue.getState().pending.length, 0);
  });

  test('logs bot creation', () => {
    const queue = createQueue();
    const manager = createBotManager();
    const logs = [];
    manager.addBot(queue, msg => logs.push(msg));
    assert.ok(logs.some(l => l.includes('Bot #') && l.includes('created')));
  });
});

describe('createBotManager — removeBot', () => {
  test('removes the newest (last-added) bot', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager();
    manager.addBot(queue, noop); // Bot A (first)
    manager.addBot(queue, noop); // Bot B (newest)
    const firstBotId = manager.getState()[0].id;
    manager.removeBot(queue, noop);
    const remaining = manager.getState();
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].id, firstBotId); // Bot A remains
  });

  test('returns in-flight order back to the pending queue', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager();
    queue.addOrder('normal');
    manager.addBot(queue, noop); // picks the order
    assert.equal(queue.getState().pending.length, 0);
    manager.removeBot(queue, noop);
    assert.equal(queue.getState().pending.length, 1); // order returned
  });

  test('logs a warning when there are no bots', () => {
    const queue = createQueue();
    const manager = createBotManager();
    const logs = [];
    manager.removeBot(queue, msg => logs.push(msg));
    assert.ok(logs[0].includes('No bots to remove'));
  });

  test('idle bot removal does not affect the queue', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager();
    queue.addOrder('normal');
    manager.addBot(queue, noop); // Bot A picks the order
    manager.addBot(queue, noop); // Bot B — no orders left, stays idle
    manager.removeBot(queue, noop); // removes Bot B (newest, idle)
    // Queue still has 0 pending (Bot A is processing it)
    assert.equal(queue.getState().pending.length, 0);
    assert.equal(manager.getState().length, 1);
  });
});

describe('createBotManager — timer behaviour', () => {
  test('bot completes an order after the processing time', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager(10_000);
    queue.addOrder('normal');
    manager.addBot(queue, noop);
    assert.equal(queue.getState().complete.length, 0);
    t.mock.timers.tick(10_000);
    assert.equal(queue.getState().complete.length, 1);
  });

  test('bot picks up the next order after completing the current one', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager(10_000);
    queue.addOrder('normal');
    queue.addOrder('normal');
    manager.addBot(queue, noop); // picks first order

    t.mock.timers.tick(10_000); // complete first; bot picks second
    assert.equal(queue.getState().complete.length, 1);
    assert.equal(queue.getState().pending.length, 0); // second is now processing

    t.mock.timers.tick(10_000); // complete second
    assert.equal(queue.getState().complete.length, 2);
    assert.equal(manager.getState()[0].status, 'idle');
  });

  test('bot becomes idle when no more pending orders', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager(10_000);
    queue.addOrder('normal');
    manager.addBot(queue, noop);
    t.mock.timers.tick(10_000);
    assert.equal(manager.getState()[0].status, 'idle');
  });
});

describe('createBotManager — tryWakeIdleBots', () => {
  test('assigns a newly-added pending order to an idle bot', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager(10_000);
    manager.addBot(queue, noop); // no orders → idle
    assert.equal(manager.getState()[0].status, 'idle');
    queue.addOrder('normal');
    manager.tryWakeIdleBots(queue, noop);
    assert.equal(manager.getState()[0].status, 'processing');
  });

  test('does nothing when all bots are already processing', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const queue = createQueue();
    const manager = createBotManager(10_000);
    queue.addOrder('normal');
    manager.addBot(queue, noop); // picks the order
    queue.addOrder('normal'); // second order stays pending
    manager.tryWakeIdleBots(queue, noop); // bot is processing, no wakeup
    // second order still in pending (no idle bot to pick it up)
    assert.equal(queue.getState().pending.length, 1);
  });
});
