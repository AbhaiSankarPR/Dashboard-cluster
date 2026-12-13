#!/usr/bin/env bash
set -e

echo "=== Installing system packages ==="
sudo apt update
sudo apt install -y bluetooth bluez python3-venv python3-pip nodejs npm

echo "=== Enabling Bluetooth service ==="
sudo systemctl enable --now bluetooth

echo "=== Setting up Python virtual environment ==="
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

echo "=== Installing Node.js dependencies ==="
npm install

echo "=== Setup complete! ==="
echo "Run: source venv/bin/activate && npm run pi"
