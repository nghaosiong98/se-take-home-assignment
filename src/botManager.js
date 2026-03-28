let _nextBotId = 1;

const DEFAULT_PROCESSING_TIME_MS = 10_000; // 10s

export function resetBotCounter() {
  _nextBotId = 1;
}

// processingTimeMs is configurable so tests and simulation can use a shorter delay.
export function createBotManager(processingTimeMs = DEFAULT_PROCESSING_TIME_MS) {
  const bots = [];

  function addBot(queue, log) {
    const bot = { id: _nextBotId++, status: 'idle', currentOrder: null, timer: null };
    bots.push(bot);
    log(`Bot #${bot.id} created`);
    _processNext(bot, queue, log);
    return bot;
  }

  function removeBot(queue, log) {
    if (bots.length === 0) {
      log('No bots to remove');
      return null;
    }

    const bot = bots.pop(); // always remove the newest (last added)

    if (bot.timer) {
      clearTimeout(bot.timer);
      bot.timer = null;
    }

    if (bot.currentOrder) {
      const order = bot.currentOrder;
      bot.currentOrder = null;
      queue.returnOrder(order);
      log(`Bot #${bot.id} destroyed — Order #${order.id} returned to PENDING`);
      // Wake any remaining idle bots that can now pick up the returned order
      tryWakeIdleBots(queue, log);
    } else {
      log(`Bot #${bot.id} destroyed`);
    }

    return bot;
  }

  function tryWakeIdleBots(queue, log) {
    for (const bot of bots) {
      if (bot.status === 'idle') {
        _processNext(bot, queue, log);
      }
    }
  }

  function _processNext(bot, queue, log) {
    const order = queue.getNextOrder();
    if (!order) {
      bot.status = 'idle';
      return;
    }

    bot.status = 'processing';
    bot.currentOrder = order;
    log(`Bot #${bot.id} picked up ${_label(order)} — PROCESSING`);

    bot.timer = setTimeout(() => {
      queue.completeOrder(order);
      bot.currentOrder = null;
      bot.timer = null;
      log(`Bot #${bot.id} completed ${_label(order)} — COMPLETE`);
      _processNext(bot, queue, log);
    }, processingTimeMs);
  }

  function getState() {
    return bots.map(b => ({
      id: b.id,
      status: b.status,
      currentOrderId: b.currentOrder?.id ?? null,
    }));
  }

  return { addBot, removeBot, tryWakeIdleBots, getState };
}

function _label(order) {
  return `${order.type.toUpperCase()} Order #${order.id}`;
}
