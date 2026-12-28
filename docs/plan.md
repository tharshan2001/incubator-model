# Low-cost chicken egg incubator plan

Dec 28, 2026 · @Tharshan

## Build a 60-egg automatic 12 V incubator

Build an ESP32-controlled incubator with a tilting tray, a small LCD and three buttons, with no app needed. After you load the eggs and press start, it controls heat, humidity and turning by itself. On day 18 you move the eggs down to the hatching floor. Parts should cost at least Rs 16,145, and the target selling price is Rs 22,000. Battery backup is sold as an extra. Part costs are estimates until you get shop quotes.

**Status:** design only. The two fans, heater control and sensor position come from a [computer simulation](simulation.md), not a real test. Build and test one unit before buying parts for more.

## Market check (28 Dec 2026)

There is no clear price gap. Local sellers already advertise automatic incubators at a similar or lower price per egg.

| Seller | Automatic model | Price (Rs) | Per egg (Rs) |
| --- | --- | --- | --- |
| This design (not built) | 60 eggs | 22,000 | 367 |
| [Faiha](https://ikman.lk/en/ad/incubator-egg-machine-for-sale-batticaloa) | 75 eggs | 25,000 | 333 |
| Faiha | 110 eggs | 29,500 | 268 |
| [SK Incubator](https://ikman.lk/en/ad/manual-automatic-incubator-for-sale-kegalle) | 35 eggs | from 13,000 | 371 |
| [Dialcom](https://dialcom.lk/product-category/incubators/) | 56 eggs | 32,900 | 588 |

- Manual 60-egg machines sell for about Rs 6,500–7,000. SK also sells a [Rs 4,800 kit](https://ikman.lk/en/ad/35-eggs-automatic-kit-incubator-for-sale-kegalle) that adds automatic turning to a manual machine.
- SK advertises a 1-year warranty that includes lightning damage.
- These are advertised claims. Hatch rates and sales numbers were not checked.
- Possible advantages to prove: measured hatch rate, safety cut-offs, useful alarms, and fast local repairs.

## Parts and unit cost

| Part | Cost (Rs) |
| --- | --- |
| Foam box with viewing window | 700 |
| 12 V PTC heater, about 40 W (estimate; colder hill areas may need more) | 1,500 |
| Two 90 mm 12 V fans, 0.2 A each (Duino.lk price, Rs 540 each) | 1,080 |
| 12 V 5 A enclosed power adapter (Duino.lk price; SLS mark not confirmed) | 1,890 |
| ESP32 development board, 30-pin (Duino.lk price) | 1,570 |
| AHT10 temperature and humidity sensor (Duino.lk price) | 470 |
| DS18B20 second temperature sensor (Duino.lk price) | 260 |
| 16×2 LCD with I2C adapter (microchip.lk price) | 560 |
| Three push buttons | 150 |
| 5 V ultrasonic mist module, for automatic humidity ([Tronic.lk price](https://tronic.lk/product/ultrasonic-mist-maker-microusb-fogger-atomizer-humidifi)) | 750 |
| Water bottle, wick and mist port (estimate) | 100 |
| Two logic-level MOSFET modules (heater, motor) and a relay (mist) (estimate) | 500 |
| 12 V to 5 V converter, at least 2 A (LM2596, Duino.lk price) | 480 |
| Buzzer | 100 |
| Turning motor, 12 V, 10 RPM geared, slowed by the ESP32 (Duino.lk price) | 990 |
| Egg tray and linkage | 1,000 |
| Two limit switches | 200 |
| 45 °C cut-off switch, fuse, wire, power switch | 600 |
| W1209 safety thermostat (Duino.lk price) | 590 |
| Wire mesh and water tray | 500 |
| Control case, 175 × 95 × 34 mm (Duino.lk price) | 790 |
| Power cord for the adapter (Duino.lk price) | 590 |
| Dot board (Duino.lk, highest price listed) | 440 |
| Two fan guards (Duino.lk, highest price listed) | 320 |
| 4.7 kΩ resistors for the DS18B20 (Duino.lk price) | 15 |
| **Total (battery not included)** | **16,145** |

Not priced yet: screws, connectors, glue and sealant, heater and fan bracket, heat shield, motor cover, and the extra cost of a fine 10 mm mesh.

Do not use the common IRF520 MOSFET module for the heater. The ESP32's 3.3 V signal cannot switch it fully on, so it can overheat. Use a module that works from 3.3 V and handles at least 10 A.

The clock module was removed to save about Rs 1,050 (shop price). The ESP32 saves the incubation time to its memory instead. The count pauses while the power is off, so lockdown comes later by the total length of the power cuts. With the battery kit the ESP32 keeps running, so the count does not pause until the battery is empty.

## How it works

The ESP32 runs everything itself, so no internet or phone is needed to keep the eggs safe.

- **Heat:** the ESP32 raises and lowers the heater power smoothly (PID control) to hold 37.5 °C, instead of switching it fully on and off. From day 12 to day 16 the target falls slowly to 37.3 °C, because growing chicks make their own heat. Two fans run all the time. They pull air over the heater, then blow it across the eggs.
- **Fan check:** the DS18B20 sits in the air leaving one fan. If it goes above 40 °C, the heater turns off, the buzzer sounds and the LCD shows "check fan". The heater comes back below 38.5 °C. The fan outlet is normally warmer than the eggs, so the two sensors should not match. If the outlet stays more than 1 °C colder than the main sensor for 5 minutes, one sensor is wrong: the heater goes off and the buzzer sounds. If only one fan stops, this check may not notice, so look at both fans every day.
- **Start:** load the eggs and hold the day button to start day 1. The ESP32 then runs the whole 21-day program.
- **Humidity:** the ESP32 switches the mist module, fed by a wick from a water bottle outside the box, to hold 50–55%. It moves to 65–75% by itself on day 18. If humidity does not rise while misting, the mist stops, the LCD shows "refill water" and the buzzer sounds. The ESP32 can add moisture but not remove it, so if humidity stays high, open the vents more. The floor water tray stays as a backup.
- **Turning:** [once an hour](https://pmc.ncbi.nlm.nih.gov/articles/PMC7598115), [45° each side](https://pmc.ncbi.nlm.nih.gov/articles/PMC8554260), up to day 18. A 35 mm crank and a push rod joined 50 mm from the pivot give this angle.
- **Lockdown:** on day 18 the motor levels the tray and stops, and the buzzer asks you to move the eggs. Lift the tray out and lay the eggs on the mesh floor. Do not hatch on the tray, because chicks could fall or get stuck. There is no switch at the level position, so the ESP32 runs the motor from an end switch for a time measured during testing.
- **After a power cut:** the ESP32 restarts by itself, reads the saved time, finds an end switch and carries on. After lockdown it leaves the tray where it is.
- **Display:** the LCD shows temperature, humidity, day and alarms. Three buttons set the day, turn the tray and silence the buzzer. A phone page can be added later. The controller also counts power cuts, but cannot tell how long each one lasted.
- **Alarms:** buzzer below 37.0 °C or above 38.0 °C, or if a turn does not finish in 30 seconds. The heater goes off above 38.3 °C or if the sensor fails.

## Wiring

| Device | ESP32 pin |
| --- | --- |
| AHT10 and LCD (I2C) | SDA 21, SCL 22 |
| DS18B20 (at the fan outlet) | GPIO 18 |
| Heater MOSFET (power control) | GPIO 26 |
| Motor MOSFET (speed control) | GPIO 27 |
| Mist relay | GPIO 23 |
| Buzzer | GPIO 25 |
| Limit switches | GPIO 32 and 33 |

Power runs from the adapter or battery through the fuse. With the heater on full, the total is about 4.3 A of the adapter's 5 A (estimate). A cold PTC heater can briefly draw more, so measure the current at a cold start. Both fans connect straight to 12 V so they run even if the ESP32 stops. The heater circuit passes through the 45 °C cut-off switch, mounted next to the heater, then the W1209 relay, then the MOSFET. The W1209 has its own probe and is set to heating mode at 38.5 °C, so it protects the eggs if the ESP32 or MOSFET fails. The three buttons go to GPIO 4, 13 and 14. The mist module runs from the 5 V converter through its relay. Check that it starts misting as soon as it gets power, because some modules wait for a button press. With the battery kit, power source is sensed on GPIO 34 through two resistors from the adapter line.

## Sizes from the 3D model

The model is in Projects/incubator-model on the Mac. Motor, fan, heater, LCD and case sizes are estimates.

- Box: 640 × 360 × 340 mm inside, with 30 mm foam walls.
- Egg tray: 508 × 306 mm, holding 60 eggs at 50 mm spacing.
- Air path at the fan end: metal shield, heater, two 90 mm fans side by side, then eggs. There is 54 mm between the wall and the fans for air to enter. The tray clears the fans by at least 12 mm when tilted. The heater is 28 mm from the foam and at least 50 mm from the eggs.
- Egg cups: 18 mm deep rings, with 16 mm air holes between them.
- Hatching floor: mesh with 10 mm openings, reaching to 3 mm from each wall.
- Motor: outside the box, with a 12 mm shaft hole to seal around a bush. It needs a cover.
- Water tray: 460 × 300 mm.
- Vents: four 10 mm holes above and four below the eggs on each long side.
- The mist module and water bottle are not in the 3D model yet.
- Linkage: 35 mm crank and 91 mm push rod, joined 50 mm below the pivot. The motor shaft sits 90 mm to the side of that joint, level with it when the tray is flat. Tilt is about 44° each way. The tray sits 25 mm towards the motor end.

Strict clearance checks passed at 13 tilt angles for 30, 60 and 88 eggs. This checks fit only, not heat, airflow or strength.

## Build and test steps

1. Line the box, cut the window and drill vent holes above and below egg height on both long sides.
2. Fix the metal shield to the wall, then mount the heater and both fans on a metal bracket, keeping the gaps above. Fit guards on the fans. Clip the DS18B20 in the air leaving one fan. Check the foam near the heater stays cool, also with the fans stopped. Check the 45 °C switch does not trip in normal use.
3. Fit the tray on a centre pivot, then the push rod and limit switches, with the motor outside. Make the tray easy to lift out. Check the 45° angle by hand. Load eggs evenly on both sides.
4. Wire the electronics, W1209 and cut-off switch as above. Check the W1209 cuts the heater, using a trusted thermometer.
5. Fit the mist port in the air stream after the fan, away from the heater, wiring and sensors, with no mist landing on the eggs.
6. Write the code: temperature control first, then turning, humidity, alarms, saved time, LCD and buttons.
7. Calibrate both sensors against a trusted thermometer, side by side at 37.5 °C, before fixing them in place. An error of 0.5 °C moves the whole box by about 0.5 °C.
8. Run for 48 hours with 60 dummy weights of about 60 g. Measure at both ends and the middle of the tray. Temperature should stay within 37.2–37.8 °C, with less than 0.5 °C between the ends. Then stop both fans and check that the "check fan" alarm sounds within about 5 minutes; change the 40 °C limit if it does not, or if it sounds in normal use. Stop one fan at a time too, and see how far the temperature shifts. Test both humidity settings, and measure how much water the bottle loses per day.
9. Run the day-18 lockdown, unplug the power during and after a turn, and let the bottle run dry. Check that it recovers or warns correctly each time.
10. If fitting the battery kit, unplug the adapter to test the changeover.
11. Do two test hatches and record the hatch rate of fertile eggs.

**Settings for chicken eggs**

- Temperature: [37.2–37.8 °C with a fan](https://extension.okstate.edu/fact-sheets/artificial-incubation).
- Humidity: start at about 50–55%, then 65–75% for the last 3 days. Published guides differ, from [43–44%](https://lancaster.unl.edu/sites/unl.edu.ianr.extension.lancaster/files/media/file/Incubation-Guidelines.pdf) to [60%](https://extension.okstate.edu/fact-sheets/artificial-incubation), so tune it from your test hatches.
- Eggs: large end up, held snug.
- Turning: every hour, stopping on day 18, when the eggs move to the mesh floor.
- Hatch: day 21.

**Still done by hand:** loading eggs and pressing start, moving eggs to the mesh floor on day 18, refilling the water bottle when warned, taking out chicks, and cleaning. Use clean water, and clean the bottle, wick and mist module between batches.

## Selling price and profit

At Rs 22,000 each unit leaves about Rs 3,355, before the small parts that are not priced yet.

| Per unit | Rs |
| --- | --- |
| Selling price | 22,000 |
| Parts | 16,145 |
| Assembly and testing labour | 1,500 |
| Warranty and delivery reserve | 1,000 |
| **Profit** | **3,355** |

Profit is sensitive to price and to the parts not priced yet:

| Selling price (Rs) | Profit at plan cost (Rs) | Profit if parts cost Rs 1,500 more (Rs) |
| --- | --- | --- |
| 18,000 | -645 | -2,145 |
| 22,000 | 3,355 | 1,855 |
| 26,000 | 7,355 | 5,855 |

Advertising and design time are not included. Replacing one failed unit costs about as much as the profit from five sales.

A batch of 5 needs about Rs 80,725 for parts. Do not buy it until the checks in the launch plan pass. A basic manual model with a W1209 thermostat instead of the electronics needs about Rs 9,400.

## Battery backup (extra charge)

Charge Rs 22,500 extra for a backup kit that should run the incubator for about 5.5 hours in Kandy in December and 9 hours in Colombo in April (simulated, with 60% of the battery used). Tell buyers the shorter time. A battery of about 14 Ah should last about 3 hours in Kandy and make a cheaper kit; get a price. Test the real run time first.

| Backup kit part | Cost (Rs) |
| --- | --- |
| 12 V 26 Ah sealed battery ([ikman listing](https://ikman.lk/en/ads/i/kandy/solar-generators/battery-banks)) | 14,000 |
| Automatic battery charger (estimate) | 3,500 |
| Low-voltage cut-off to protect the battery (estimate) | 500 |
| Leads and fuse (estimate) | 500 |
| Battery changeover relay and clips | 300 |
| **Total cost** | **18,800** |

The extra profit is about Rs 3,700. For longer cuts, a [42 Ah battery at Rs 22,500](https://ikman.lk/en/ads/i/kandy/solar-generators/battery-banks) should give about 9 hours in Kandy; charge Rs 32,000 for that kit.

## Launch plan and risks

**Plan (about 9 weeks to a decision)**

1. Week 1: ask 15–20 poultry keepers what they use, what fails and what they would pay. Get real quotes, including the parts not priced yet.
2. Week 2: build the box, heater and tray for one unit only.
3. Week 3: electronics, code and the 48-hour run.
4. Weeks 4–9: two 21-day test hatches, ideally beside a rival's machine.
5. Then decide. Build 5 units only if all of these are true:
   - It hatches as well as the rival machine.
   - The real parts cost is under about Rs 14,000. The current list is already about Rs 2,145 over this, so cut costs or change this limit and the selling price.
   - At least 5 buyers pay a deposit at Rs 22,000.
6. If it goes ahead, include a written warranty of at least 6 months and a printed guide in Sinhala and Tamil. If not, stop or keep it for your own use.

**Risks**

- **Competition:** rivals already sell similar machines, some with a longer warranty. A price cut to Rs 18,000 would lose money on every unit.
- **Rules:** 12 V adapters need the SLS mark. A Pettah shop was [fined Rs 100,000 in October 2026](https://www.newswire.lk/dc6k) over 98 unmarked ones. Electrical products also need a [minimum 6-month warranty](https://www.newswire.lk/brom). Confirm both with the Consumer Affairs Authority, and ask whether the finished incubator needs approval.
- **Battery demand:** the kit brings the total price to Rs 44,500, while Dialcom lists a 128-egg machine at Rs 52,900. Ask buyers before stocking batteries.
- **Cold areas:** do not sell in Nuwara Eliya or similar places yet. In the simulation the 40 W heater could not keep up there.
- **Power cuts:** offer the backup kit, use thick foam and keep the lid closed. Test the run time before you advertise it.
- **Electric shock and fire:** keep mains voltage inside an SLS-marked adapter only. Do not sell a version with mains bulbs wired inside the box.
- **Poor hatches:** buyers will blame the machine. Show your test hatch results and explain that infertile eggs do not hatch.
