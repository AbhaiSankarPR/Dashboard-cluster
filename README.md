# Visteon Digital Instrument Cluster

React + Vite instrument cluster dashboard with a Raspberry Pi BLE GATT server (`ble_server.py`) and local WebSocket bridge (`ws://localhost:8765`).

## BLE GATT Server Specification

- **Advertised Device Name:** `Visteon-Cluster`
- **Service UUID:** `12345678-1234-5678-1234-56789abcdef0`
- **Navigation Characteristic (Phone → Pi):** `12345678-1234-5678-1234-56789abcdef1` (`Read`, `Write`, `Write Without Response`)
  ```json
  {
    "active": true,
    "direction": "LEFT",
    "distanceMeters": 220,
    "roadName": "Technopark Road"
  }
  ```
- **Telemetry Characteristic (Pi → Phone):** `12345678-1234-5678-1234-56789abcdef2` (`Read`, `Notify`)
  ```json
  {
    "fuelPercent": 75,
    "batteryVoltage": 12.6,
    "speedKmh": 48
  }
  ```

## Raspberry Pi Setup

1. Install system packages:
   ```bash
   sudo apt update
   sudo apt install -y bluetooth bluez python3-venv python3-pip nodejs npm
   sudo systemctl enable --now bluetooth
   ```

2. Install Python and Node dependencies:
   ```bash
   cd visteon-cluster
   python3 -m venv venv
   source venv/bin/activate
   pip install bless websockets
   npm install
   ```

3. Run both the BLE GATT server and the dashboard:
   ```bash
   source venv/bin/activate
   npm run pi
   ```

## Local Development (Without BLE)

To test the dashboard UI locally with simulated scenarios:

```bash
python mock_cluster.py
```

In a second terminal:

```bash
npm run dev
```
