import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createQueue } from '../src/orderQueue.js';

describe('createQueue — addOrder', () => {
  test('normal orders append in arrival order', () => {
    const queue = createQueue();
    const o1 = queue.addOrder('normal');
    const o2 = queue.addOrder('normal');
    const { pending } = queue.getState();
    assert.equal(pending.length, 2);
    assert.equal(pending[0].id, o1.id);
    assert.equal(pending[1].id, o2.id);
  });

  test('VIP order is inserted before all normal orders', () => {
    const queue = createQueue();
    const o1 = queue.addOrder('normal');
    const o2 = queue.addOrder('vip');
    const { pending } = queue.getState();
    assert.equal(pending[0].id, o2.id); // VIP first
    assert.equal(pending[1].id, o1.id);
  });

  test('second VIP queues behind first VIP, before normals', () => {
    const queue = createQueue();
    const o1 = queue.addOrder('normal');
    const o2 = queue.addOrder('vip');
    const o3 = queue.addOrder('vip');
    const { pending } = queue.getState();
    assert.equal(pending[0].id, o2.id); // first VIP
    assert.equal(pending[1].id, o3.id); // second VIP (behind first)
    assert.equal(pending[2].id, o1.id); // normal at end
  });

  test('order IDs are unique and increasing', () => {
    const queue = createQueue();
    const o1 = queue.addOrder('normal');
    const o2 = queue.addOrder('vip');
    assert.ok(o2.id > o1.id);
  });

  test('new order starts with status "pending"', () => {
    const queue = createQueue();
    const order = queue.addOrder('normal');
    assert.equal(order.status, 'pending');
  });
});

describe('createQueue — getNextOrder', () => {
  test('returns the front order and removes it from pending', () => {
    const queue = createQueue();
    const o1 = queue.addOrder('normal');
    const got = queue.getNextOrder();
    assert.equal(got.id, o1.id);
    assert.equal(queue.getState().pending.length, 0);
  });

  test('returns null when queue is empty', () => {
    const queue = createQueue();
    assert.equal(queue.getNextOrder(), null);
  });

  test('VIP order is returned before normal order', () => {
    const queue = createQueue();
    queue.addOrder('normal');
    const vip = queue.addOrder('vip');
    const got = queue.getNextOrder();
    assert.equal(got.id, vip.id);
  });
});

describe('createQueue — returnOrder', () => {
  test('returned VIP order goes back before normal orders', () => {
    const queue = createQueue();
    const vip = queue.addOrder('vip');
    const normal = queue.addOrder('normal');
    const picked = queue.getNextOrder(); // picks the VIP
    queue.returnOrder(picked);
    const { pending } = queue.getState();
    assert.equal(pending[0].id, vip.id);
    assert.equal(pending[1].id, normal.id);
  });

  test('returned normal order is restored before later normals', () => {
    const queue = createQueue();
    const o1 = queue.addOrder('normal');
    const o2 = queue.addOrder('normal');
    const picked = queue.getNextOrder(); // picks o1
    queue.returnOrder(picked);
    const { pending } = queue.getState();
    assert.equal(pending[0].id, o1.id);
    assert.equal(pending[1].id, o2.id);
  });

  test('returned order status is reset to "pending"', () => {
    const queue = createQueue();
    const order = queue.addOrder('normal');
    queue.getNextOrder();
    queue.returnOrder(order);
    assert.equal(order.status, 'pending');
  });
});

describe('createQueue — completeOrder', () => {
  test('moves order to complete list and sets status', () => {
    const queue = createQueue();
    const order = queue.addOrder('normal');
    queue.getNextOrder();
    queue.completeOrder(order);
    const { complete, pending } = queue.getState();
    assert.equal(complete.length, 1);
    assert.equal(complete[0].id, order.id);
    assert.equal(order.status, 'complete');
    assert.equal(pending.length, 0);
  });
});
