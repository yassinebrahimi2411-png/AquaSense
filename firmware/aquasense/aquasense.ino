// ESP32-C3. Libraries: ESP32 Arduino core, Adafruit AS7341. NOT yet compiled or hardware-tested.
#include <Wire.h>
#include <Adafruit_AS7341.h>
#include <BLEDevice.h>
#include <BLE2902.h>
#define SVC "7a1e0001-5c3b-4f0e-9a51-a9a5e5a50001"
#define CMD "7a1e0002-5c3b-4f0e-9a51-a9a5e5a50001"
#define RES "7a1e0003-5c3b-4f0e-9a51-a9a5e5a50001"
// Set only after checking your wiring. -1 keeps the RGB LED off.
const int LED_PINS[3] = {-1, -1, -1};

Adafruit_AS7341 sensor;
BLECharacteristic *res;
String pending;
volatile bool ready = false;
bool sensorOk = false;

class OnCommand : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic *c) override { if (!ready) { pending = c->getValue().c_str(); ready = true; } }
};
class OnLink : public BLEServerCallbacks {
  void onDisconnect(BLEServer *s) override { s->startAdvertising(); }
};
void reply(String s) {
  s += "\n";
  for (unsigned i = 0; i < s.length(); i += 20) {
    String part = s.substring(i, i + 20);
    res->setValue((uint8_t *)part.c_str(), part.length());
    res->notify();
    delay(10);
  }
}
void setup() {
  Wire.begin();  // board default I2C pins: verify
  sensorOk = sensor.begin();
  if (sensorOk) { sensor.setATIME(100); sensor.setASTEP(999); sensor.setGain(AS7341_GAIN_64X); }
  for (int p : LED_PINS) if (p >= 0) pinMode(p, OUTPUT);
  BLEDevice::init("AquaSense");
  BLEServer *server = BLEDevice::createServer();
  server->setCallbacks(new OnLink());
  BLEService *svc = server->createService(SVC);
  svc->createCharacteristic(CMD, BLECharacteristic::PROPERTY_WRITE)->setCallbacks(new OnCommand());
  res = svc->createCharacteristic(RES, BLECharacteristic::PROPERTY_NOTIFY);
  res->addDescriptor(new BLE2902());
  svc->start();
  BLEDevice::getAdvertising()->addServiceUUID(SVC);
  BLEDevice::startAdvertising();
}
void loop() {
  if (!ready) { delay(10); return; }
  int colon = pending.indexOf(':');
  String id = String(pending.substring(0, colon).toInt()), name = pending.substring(colon + 1);
  ready = false;
  if (name == "PING") reply("{\"id\":" + id + ",\"ok\":true}");
  else if (name == "READ_RAW") {
    uint16_t v[12];
    for (int p : LED_PINS) if (p >= 0) digitalWrite(p, HIGH);
    bool ok = sensorOk && sensor.readAllChannels(v);
    for (int p : LED_PINS) if (p >= 0) digitalWrite(p, LOW);
    if (!ok) { reply("{\"id\":" + id + ",\"ok\":false,\"error\":\"SENSOR_ERROR\"}"); return; }
    String out = "{\"id\":" + id + ",\"ok\":true,\"raw\":[";
    for (int i = 0; i < 12; i++) out += String(v[i]) + (i < 11 ? "," : "]}");
    reply(out);
  } else reply("{\"id\":" + id + ",\"ok\":false,\"error\":\"UNKNOWN_COMMAND\"}");
}
