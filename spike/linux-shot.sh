#!/usr/bin/env bash
# Runs demo/ in NSH's Linux (GTK) development host on a virtual display and
# screenshots it once the window has drawn.
set -u
cd "$(dirname "$0")/../demo"
nsh run . --target linux > /tmp/limn-linux-run.log 2>&1 &
pid=$!
for i in $(seq 1 600); do grep -q "running\|started\|ready\|listening" /tmp/limn-linux-run.log && break; sleep 1; done
sleep 25
import -window root ../spike/shots/linux-gtk.png
kill $pid; pkill -f nsh-linux || true
