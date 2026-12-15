#!/bin/sh
set -e
DB=:memory: PORT=4174 node server.cjs &
pid=$!
trap 'kill "$pid"' EXIT
sleep 1
node test.cjs
