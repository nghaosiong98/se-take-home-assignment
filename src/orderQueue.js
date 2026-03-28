let _nextOrderId = 1;

export function resetOrderCounter() {
  _nextOrderId = 1;
}

export function createQueue() {
  const pending = [];
  const complete = [];

  function addOrder(type) {
    const order = { id: _nextOrderId++, type, status: 'pending' };

    if (type === 'vip') {
      // Insert after the last existing VIP, before all normals
      let insertIdx = 0;
      for (let i = 0; i < pending.length; i++) {
        if (pending[i].type === 'vip') insertIdx = i + 1;
      }
      pending.splice(insertIdx, 0, order);
    } else {
      pending.push(order);
    }

    return order;
  }

  function getNextOrder() {
    return pending.shift() ?? null;
  }

  // Re-insert an order back into the queue maintaining VIP/Normal priority
  // and original relative order (by ID) within each type.
  function returnOrder(order) {
    order.status = 'pending';

    let insertIdx = pending.length; // default: append

    for (let i = 0; i < pending.length; i++) {
      const curr = pending[i];
      // Same type and current item has a higher ID → insert before it
      if (curr.type === order.type && curr.id > order.id) {
        insertIdx = i;
        break;
      }
      // Returning a VIP but we've reached the normal section → insert here
      if (order.type === 'vip' && curr.type === 'normal') {
        insertIdx = i;
        break;
      }
    }

    pending.splice(insertIdx, 0, order);
  }

  function completeOrder(order) {
    order.status = 'complete';
    complete.push(order);
  }

  function getState() {
    return { pending: [...pending], complete: [...complete] };
  }

  return { addOrder, getNextOrder, returnOrder, completeOrder, getState };
}
