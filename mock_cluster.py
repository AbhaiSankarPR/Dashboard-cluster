import asyncio
import json
from websockets.asyncio.server import serve

CLIENTS = set()
CURRENT_PAYLOAD = None

SCENARIOS = [
    {
        "name": "1. Active Navigation + Normal Telemetry",
        "payload": {
            "navigation": {
                "active": True,
                "direction": "LEFT",
                "distanceMeters": 220,
                "roadName": "Technopark Road",
            },
            "telemetry": {
                "speedKmh": 48,
                "fuelPercent": 75,
                "batteryVoltage": 12.6,
            },
            "system": {
                "bleConnected": True,
                "deviceName": "Pixel 8 Pro",
            },
        },
    },
    {
        "name": "2. Approaching Turn + Higher Speed",
        "payload": {
            "navigation": {
                "active": True,
                "direction": "RIGHT",
                "distanceMeters": 50,
                "roadName": "NH 66 Bypass",
            },
            "telemetry": {
                "speedKmh": 72,
                "fuelPercent": 42,
                "batteryVoltage": 13.8,
            },
            "system": {
                "bleConnected": True,
                "deviceName": "Pixel 8 Pro",
            },
        },
    },
    {
        "name": "3. Low Fuel Alert Triggered",
        "payload": {
            "navigation": {
                "active": True,
                "direction": "STRAIGHT",
                "distanceMeters": 600,
                "roadName": "Kazhakkoottam Junction",
            },
            "telemetry": {
                "speedKmh": 54,
                "fuelPercent": 12,
                "batteryVoltage": 12.4,
            },
            "system": {
                "bleConnected": True,
                "deviceName": "Pixel 8 Pro",
            },
        },
    },
    {
        "name": "4. No Direction Shared (Expanded Speed + Fuel View)",
        "payload": {
            "navigation": {
                "active": False,
                "direction": "",
                "distanceMeters": 0,
                "roadName": "",
            },
            "telemetry": {
                "speedKmh": 65,
                "fuelPercent": 60,
                "batteryVoltage": 12.7,
            },
            "system": {
                "bleConnected": True,
                "deviceName": "Pixel 8 Pro",
            },
        },
    },
    {
            "name": "4. No Direction Shared (Expanded Speed + Fuel View)",
            "payload": {
                "navigation": {
                    "active": False,
                    "direction": "",
                    "distanceMeters": 0,
                    "roadName": "",
                },
                "telemetry": {
                    "speedKmh": 32,
                    "fuelPercent": 60,
                    "batteryVoltage": 12.7,
                },
                "system": {
                    "bleConnected": True,
                    "deviceName": "Pixel 8 Pro",
                },
            },
        }
    ,
    {
        "name": "5. Bluetooth Disconnected + Low Battery Alert",
        "payload": {
            "navigation": {
                "active": True,
                "direction": "LEFT",
                "distanceMeters": 150,
                "roadName": "Technopark Road",
            },
            "telemetry": {
                "speedKmh": 30,
                "fuelPercent": 58,
                "batteryVoltage": 11.4,
            },
            "system": {
                "bleConnected": False,
                "deviceName": "Disconnected",
            },
        },
    },
    {
        "name": "6. Both Low Fuel + Low Voltage Alerts",
        "payload": {
            "navigation": {
                "active": False,
                "direction": "",
                "distanceMeters": 0,
                "roadName": "",
            },
            "telemetry": {
                "speedKmh": 22,
                "fuelPercent": 8,
                "batteryVoltage": 11.5,
            },
            "system": {
                "bleConnected": True,
                "deviceName": "Pixel 8 Pro",
            },
        },
    },
]


async def handler(websocket):
    CLIENTS.add(websocket)
    print("Dashboard connected")
    if CURRENT_PAYLOAD is not None:
        try:
            await websocket.send(json.dumps(CURRENT_PAYLOAD))
        except Exception:
            pass
    try:
        await websocket.wait_closed()
    finally:
        CLIENTS.discard(websocket)
        print("Dashboard disconnected")


async def broadcast_loop():
    global CURRENT_PAYLOAD
    index = 0
    while True:
        scenario = SCENARIOS[index % len(SCENARIOS)]
        CURRENT_PAYLOAD = scenario["payload"]
        print(f"Sending -> {scenario['name']}")
        message = json.dumps(CURRENT_PAYLOAD)
        for ws in list(CLIENTS):
            try:
                await ws.send(message)
            except Exception:
                pass
        index += 1
        await asyncio.sleep(2)


async def main():
    async with serve(handler, "localhost", 8765):
        print("Mock telemetry server running on ws://localhost:8765")
        await broadcast_loop()


if __name__ == "__main__":
    asyncio.run(main())