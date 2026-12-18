import asyncio
import json
import logging
import os
import subprocess
import sys
from typing import Any

from websockets.asyncio.server import serve

try:
    import serial
    SERIAL_AVAILABLE = True
except ImportError:
    serial = None
    SERIAL_AVAILABLE = False

try:
    from bless import (
        BlessServer,
        BlessGATTCharacteristic,
        GATTCharacteristicProperties,
        GATTAttributePermissions,
    )
    BLE_AVAILABLE = True
except ImportError as exc:
    BlessServer = None
    BlessGATTCharacteristic = Any
    GATTCharacteristicProperties = None
    GATTAttributePermissions = None
    BLE_AVAILABLE = False
    BLE_IMPORT_ERROR = exc

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("VisteonBLEServer")

# Exact BLE Device Name & UUIDs
DEVICE_NAME = "Visteon-Cluster"
CLUSTER_SERVICE_UUID = "12345678-1234-5678-1234-56789abcdef0"
NAVIGATION_CHAR_UUID = "12345678-1234-5678-1234-56789abcdef1"  # Phone -> Pi (Write / WriteWithoutResponse / Read)
TELEMETRY_CHAR_UUID = "12345678-1234-5678-1234-56789abcdef2"   # Pi -> Phone (Notify / Read)

# Shared state
WS_CLIENTS = set()
MAIN_LOOP = None

latest_navigation = {
    "active": False,
    "direction": "",
    "distanceMeters": 0,
    "roadName": "",
}

latest_telemetry = {
    "speedKmh": 48,
    "fuelPercent": 75,
    "batteryVoltage": 12.6,
}

ble_connected = False
connected_device_name = "Flutter App"


def build_cluster_payload():
    return {
        "navigation": latest_navigation,
        "telemetry": latest_telemetry,
        "system": {
            "bleConnected": ble_connected,
            "deviceName": connected_device_name if ble_connected else "Disconnected",
        },
    }


async def broadcast_to_browsers():
    if not WS_CLIENTS:
        return
    message = json.dumps(build_cluster_payload())
    for ws in list(WS_CLIENTS):
        try:
            await ws.send(message)
        except Exception:
            pass


async def ws_handler(websocket):
    WS_CLIENTS.add(websocket)
    logger.info("Browser dashboard connected")
    try:
        await websocket.send(json.dumps(build_cluster_payload()))
        async for message in websocket:
            # Allow browser/simulator to update telemetry (fuelPercent, batteryVoltage, speedKmh)
            try:
                data = json.loads(message)
                if "telemetry" in data:
                    latest_telemetry.update(data["telemetry"])
                elif any(k in data for k in ("fuelPercent", "batteryVoltage", "speedKmh")):
                    latest_telemetry.update(data)
            except Exception:
                pass
    finally:
        WS_CLIENTS.discard(websocket)
        logger.info("Browser dashboard disconnected")


def read_request(characteristic: BlessGATTCharacteristic, **kwargs) -> bytearray:
    global ble_connected
    ble_connected = True
    uuid = characteristic.uuid.lower()
    if uuid == NAVIGATION_CHAR_UUID.lower():
        return bytearray(json.dumps(latest_navigation).encode("utf-8"))
    if uuid == TELEMETRY_CHAR_UUID.lower():
        return bytearray(json.dumps(latest_telemetry).encode("utf-8"))
    return characteristic.value


def write_request(characteristic: BlessGATTCharacteristic, value: Any, **kwargs):
    global latest_navigation, ble_connected, connected_device_name
    uuid = characteristic.uuid.lower()
    if uuid == NAVIGATION_CHAR_UUID.lower():
        raw_text = bytes(value).decode("utf-8", errors="replace").strip()
        logger.info(f"Received Navigation data: {raw_text}")
        ble_connected = True
        try:
            if raw_text.startswith("{"):
                parsed = json.loads(raw_text)
                if isinstance(parsed.get("deviceName"), str) and parsed["deviceName"].strip():
                    connected_device_name = parsed["deviceName"].strip()
                latest_navigation.update(parsed)
            else:
                latest_navigation = {
                    "active": True,
                    "direction": raw_text.upper(),
                    "distanceMeters": 0,
                    "roadName": "",
                }
            characteristic.value = bytearray(json.dumps(latest_navigation).encode("utf-8"))
            if MAIN_LOOP is not None:
                asyncio.run_coroutine_threadsafe(broadcast_to_browsers(), MAIN_LOOP)
        except Exception as exc:
            logger.error(f"Failed to parse navigation payload: {exc}")


def get_connected_bluez_device():
    """Return the name of the first connected Bluetooth device via bluetoothctl on Linux."""
    if sys.platform != "linux":
        return None
    try:
        out = subprocess.check_output(
            ["bluetoothctl", "devices", "Connected"],
            text=True,
            timeout=1,
            stderr=subprocess.DEVNULL,
        ).strip()
        if not out:
            return False, None
        first_line = out.splitlines()[0]
        # Format: "Device AA:BB:CC:DD:EE:FF Device Name"
        parts = first_line.split(" ", 2)
        name = parts[2].strip() if len(parts) >= 3 and parts[2].strip() else "Connected"
        return True, name
    except Exception:
        return None


async def esp32_serial_reader():
    """Read fuel and battery JSON lines from ESP32 over USB Serial if connected."""
    if not SERIAL_AVAILABLE:
        logger.info("pyserial not installed; skipping ESP32 USB Serial reader.")
        return

    candidate_ports = [
        os.environ.get("SERIAL_PORT"),
        "/dev/ttyUSB0",
        "/dev/ttyACM0",
    ]
    ports = [p for p in candidate_ports if p]

    ser = None
    for port in ports:
        try:
            ser = serial.Serial(port, 115200, timeout=0.1)
            logger.info(f"Connected to ESP32 on {port}")
            break
        except Exception:
            continue

    if ser is None:
        logger.info("No ESP32 USB Serial device found; using default/WebSocket telemetry.")
        return

    try:
        while True:
            raw = await asyncio.to_thread(ser.readline)
            line = raw.decode("utf-8", errors="ignore").strip()
            if line.startswith("{") and line.endswith("}"):
                try:
                    data = json.loads(line)
                    if "fuel" in data:
                        latest_telemetry["fuelPercent"] = round(float(data["fuel"]), 1)
                    if "battery" in data:
                        latest_telemetry["batteryVoltage"] = round(float(data["battery"]), 2)
                    if "speed" in data:
                        latest_telemetry["speedKmh"] = round(float(data["speed"]))
                    await broadcast_to_browsers()
                except Exception as exc:
                    logger.warning(f"Invalid ESP32 JSON '{line}': {exc}")
            await asyncio.sleep(0.05)
    except asyncio.CancelledError:
        pass
    finally:
        ser.close()


async def run_ble_server():
    global MAIN_LOOP, ble_connected, connected_device_name
    MAIN_LOOP = asyncio.get_running_loop()

    server = None
    if BLE_AVAILABLE:
        server = BlessServer(name=DEVICE_NAME)
        server.read_request_func = read_request
        server.write_request_func = write_request

        await server.add_new_service(CLUSTER_SERVICE_UUID)

        # Navigation Characteristic: Phone writes navigation instructions to Pi
        await server.add_new_characteristic(
            CLUSTER_SERVICE_UUID,
            NAVIGATION_CHAR_UUID,
            (
                GATTCharacteristicProperties.read
                | GATTCharacteristicProperties.write
                | GATTCharacteristicProperties.write_without_response
            ),
            bytearray(json.dumps(latest_navigation).encode("utf-8")),
            GATTAttributePermissions.readable | GATTAttributePermissions.writeable,
        )

        # Telemetry Characteristic: Pi notifies Phone with battery/fuel values
        await server.add_new_characteristic(
            CLUSTER_SERVICE_UUID,
            TELEMETRY_CHAR_UUID,
            GATTCharacteristicProperties.read | GATTCharacteristicProperties.notify,
            bytearray(json.dumps(latest_telemetry).encode("utf-8")),
            GATTAttributePermissions.readable,
        )

        await server.start()
        logger.info(f"BLE GATT Server started as '{DEVICE_NAME}'")
        logger.info(f"Advertising Service UUID: {CLUSTER_SERVICE_UUID}")
        logger.info(f"  Navigation Char (Write/Read):  {NAVIGATION_CHAR_UUID}")
        logger.info(f"  Telemetry Char  (Notify/Read): {TELEMETRY_CHAR_UUID}")
    else:
        logger.warning(f"BLE backend unavailable ({BLE_IMPORT_ERROR}); running WebSocket bridge only.")

    async with serve(ws_handler, "localhost", 8765):
        logger.info("WebSocket bridge running on ws://localhost:8765")
        serial_task = asyncio.create_task(esp32_serial_reader())
        try:
            while True:
                bluez_status = await asyncio.to_thread(get_connected_bluez_device)
                if bluez_status is not None:
                    is_conn, bluez_name = bluez_status
                    ble_connected = is_conn
                    if is_conn and bluez_name:
                        connected_device_name = bluez_name

                if server is not None:
                    # Periodically push telemetry notifications to subscribed clients (e.g. Flutter app)
                    payload = json.dumps({
                        "fuelPercent": latest_telemetry["fuelPercent"],
                        "batteryVoltage": latest_telemetry["batteryVoltage"],
                        "speedKmh": latest_telemetry["speedKmh"],
                    }).encode("utf-8")

                    telemetry_char = server.get_characteristic(TELEMETRY_CHAR_UUID)
                    if telemetry_char is not None:
                        telemetry_char.value = bytearray(payload)
                        server.update_value(CLUSTER_SERVICE_UUID, TELEMETRY_CHAR_UUID)

                await broadcast_to_browsers()
                await asyncio.sleep(2)
        except asyncio.CancelledError:
            pass
        finally:
            serial_task.cancel()
            if server is not None:
                await server.stop()
                logger.info("BLE GATT Server stopped.")


if __name__ == "__main__":
    try:
        asyncio.run(run_ble_server())
    except KeyboardInterrupt:
        logger.info("Shutting down BLE server...")
