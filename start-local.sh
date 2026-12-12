#!/bin/bash
# Start VectorCraft locally and print the addresses to open on a Mac, iPhone or iPad.
cd "$(dirname "$0")" || exit 1
exec python3 serve.py "${1:-8770}"
