#!/bin/bash
set -e

echo "Running unit tests..."
node --test tests/orderQueue.test.js tests/botManager.test.js
echo "All tests passed."
