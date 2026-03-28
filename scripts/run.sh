#!/bin/bash
set -e

echo "Running simulation..."
node src/simulation.js > scripts/result.txt
echo "Simulation complete. Output written to scripts/result.txt"
