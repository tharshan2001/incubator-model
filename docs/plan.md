# Low-cost chicken egg incubator plan

Dec 28, 2026 · @Tharshan

## Build a 60-egg automatic 12 V incubator

Build an ESP32-controlled incubator with a tilting tray, a small LCD and three buttons, with no app needed. Parts should cost about Rs 14,470, and the target selling price is Rs 22,000. Battery backup is sold as an extra. Part costs are estimates until you get shop quotes.

Manual and small units are already cheap. [ikman listings](https://ikman.lk/en/ads/q/sri-lanka/incubator) show a 60-egg manual at Rs 6,500, a 35-egg automatic at Rs 13,000 and a 64-egg automatic at Rs 37,900. [Dialcom](https://dialcom.lk/product-category/incubators/) lists a 56-egg automatic at Rs 32,900. The gap is a mid-size automatic with battery backup for power cuts.

## Parts and unit cost

| Part | Cost (Rs) |
| --- | --- |
| Foam box with viewing window | 700 |
| 12 V PTC heater, about 70 W | 1,500 |
| 12 V fan | 500 |
| 12 V power adapter, 10 A | 2,500 |
| ESP32 development board | 1,800 |
| SHT31 temperature and humidity sensor | 1,200 |
| 16×2 I2C LCD | 900 |
| Three push buttons | 150 |
| Clock module (DS3231), keeps the day count and power-cut times | 400 |
| MOSFET module (heater) and relay (motor) | 400 |
| 12 V to 5 V converter | 300 |
| Buzzer | 100 |
| Turning motor, 12 V, 2.5–3 RPM | 500 |
| Egg tray and linkage | 1,000 |
| Two limit switches | 200 |
| 45 °C cut-off switch, fuse, wire, power switch | 600 |
| W1209 safety thermostat ([Nilambara price](https://nilambaraelectronics.com/?p=41514), out of stock when checked) | 920 |
| Battery changeover relay and clips | 300 |
| Wire mesh and water tray | 500 |
| **Total (battery not included)** | **14,470** |

## How it works

The ESP32 runs everything itself, so no internet or phone is needed to keep the eggs safe.

- **Heat:** switch the heater to hold 37.5 °C. The fan runs all the time.
- **Humidity:** a water tray, topped up by hand. The screen warns when the humidity reading is low. The water surface should cover at least half the floor.
- **Turning:** [once an hour](https://pmc.ncbi.nlm.nih.gov/articles/PMC7598115), [45° each side](https://pmc.ncbi.nlm.nih.gov/articles/PMC8554260), up to day 18. A 35 mm crank and a push rod joined 50 mm from the pivot give this angle.
- **Lockdown:** on day 18 the motor levels the tray and stops.
- **Display:** the LCD shows temperature, humidity, day and power source. Three buttons set the day, turn the tray and silence the buzzer. A phone page can be added later. The controller also logs the time of each power cut and when power returns.
- **Alarms:** buzzer below 37.0 °C or above 38.0 °C, or if a turn does not finish in 30 seconds. The heater goes off above 38.3 °C or if the sensor fails.

## Wiring

| Device | ESP32 pin |
| --- | --- |
| SHT31, LCD and clock (I2C) | SDA 21, SCL 22 |
| Heater MOSFET | GPIO 26 |
| Motor relay | GPIO 27 |
| Buzzer | GPIO 25 |
| Limit switches | GPIO 32 and 33 |

Power runs from the adapter or battery through the fuse. The heater circuit passes through the 45 °C cut-off switch, then the W1209 relay, then the MOSFET. The W1209 has its own probe and is set to heating mode at 38.5 °C, so it protects the eggs if the ESP32 or MOSFET fails. The three buttons go to GPIO 4, 13 and 14. Power source is sensed on GPIO 34 through two resistors from the adapter line.

## Sizes from the 3D model

The model is in Projects/incubator-model on the Mac. Motor, fan, heater, LCD and case sizes are estimates.

- Box: 640 × 360 × 340 mm inside, with 30 mm foam walls.
- Egg tray: 508 × 306 mm, holding 60 eggs at 50 mm spacing.
- Water tray: 460 × 300 mm.
- Vents: four 10 mm holes above and four below the eggs on each long side.
- Linkage: 35 mm crank and 91 mm push rod, joined 50 mm below the pivot. The motor shaft sits 90 mm to the side of that joint, level with it when the tray is flat. Tilt is about 44° each way.

## Build and test steps

1. Line the box, cut the window and drill vent holes above and below egg height on both long sides.
2. Mount the heater and fan on a metal bracket, clear of the foam.
3. Fit the tray on a centre pivot, then the motor, push rod and limit switches. Check the 45° angle by hand.
4. Wire the electronics, W1209 and cut-off switch as above. Check the W1209 cuts the heater, using a trusted thermometer.
5. Write the code: temperature control first, then turning, alarms, LCD and buttons.
6. Calibrate against a trusted thermometer at egg height.
7. Run for 48 hours with 60 dummy weights of about 60 g. Temperature should stay within 37.2–37.8 °C.
8. Unplug the adapter to test the battery changeover.
9. Do two test hatches and record the hatch rate of fertile eggs.

**Settings for chicken eggs**

- Temperature: [37.2–37.8 °C with a fan](https://extension.okstate.edu/fact-sheets/artificial-incubation).
- Humidity: start at about 50–55%, then 65–75% for the last 3 days. Published guides differ, from [43–44%](https://lancaster.unl.edu/sites/unl.edu.ianr.extension.lancaster/files/media/file/Incubation-Guidelines.pdf) to [60%](https://extension.okstate.edu/fact-sheets/artificial-incubation), so tune it from your test hatches.
- Eggs: large end up, held snug.
- Turning: every hour, stopping on day 18.
- Hatch: day 21.

## Selling price and profit

At Rs 22,000 each unit leaves about Rs 5,030.

| Per unit | Rs |
| --- | --- |
| Selling price | 22,000 |
| Parts | 14,470 |
| Assembly and testing labour | 1,500 |
| Warranty and delivery reserve | 1,000 |
| **Profit** | **5,030** |

A first batch of 5 needs about Rs 72,350 for parts. A basic manual model with a W1209 thermostat instead of the electronics needs about Rs 7,900.

## Battery backup (extra charge)

Charge Rs 22,500 extra for a backup kit that should run the incubator for about 4 hours (estimate).

| Backup kit part | Cost (Rs) |
| --- | --- |
| 12 V 26 Ah sealed battery ([ikman listing](https://ikman.lk/en/ads/i/kandy/solar-generators/battery-banks)) | 14,000 |
| Automatic battery charger (estimate) | 3,500 |
| Low-voltage cut-off to protect the battery (estimate) | 500 |
| Leads and fuse (estimate) | 500 |
| **Total cost** | **18,500** |

The extra profit is about Rs 4,000. For longer cuts, a [42 Ah battery at Rs 22,500](https://ikman.lk/en/ads/i/kandy/solar-generators/battery-banks) should give about 7 hours; charge Rs 32,000 for that kit.

## Launch plan and risks

**Plan (about 9 weeks)**

1. Week 1: get real quotes and update the parts table.
2. Week 2: build the box, heater and tray.
3. Week 3: electronics, code and the 48-hour run.
4. Weeks 4–9: two 21-day test hatches.
5. After that: build 5 units, with a 6-month warranty and a printed guide in Sinhala and Tamil.

**Risks**

- **Power cuts:** offer the backup kit, use thick foam and keep the lid closed. Test the run time before you advertise it.
- **Electric shock and fire:** keep mains voltage inside a certified adapter only. Do not sell a version with mains bulbs wired inside the box.
- **Poor hatches:** buyers will blame the machine. Show your test hatch results and explain that infertile eggs do not hatch.
