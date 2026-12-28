# Simulation findings

A computer model of the incubator in [plan.md](plan.md), run for full 21-day hatches in recorded Sri Lankan weather. Open [sim/index.html](../sim/index.html) in a browser to watch it. The 3D view needs internet; the charts do not.

This is an estimate, not a test of a real machine. It does not predict hatch rate.

## Main result

The old plan, with one fan, did not keep the air even enough: the fan end ran too hot and the motor end too cool. The current plan uses two fans and smoother heater control. That mostly fixes it in Colombo and Jaffna, helps in Kandy, and does not work in Nuwara Eliya. The guide used in the plan asks for 37.2–37.8 °C.

| Place | Design | Air in range | Average, fan end / motor end | Hottest egg |
|---|---|---|---|---|
| Colombo, April | Old plan | 45% | 38.2 / 37.3 °C | 41.2 °C |
| | Current plan | 91% | 37.6 / 37.3 °C | 40.9 °C |
| | Full upgrade | 90% | 37.6 / 37.4 °C | 39.7 °C |
| Jaffna, May | Old plan | 47% | 38.2 / 37.5 °C | 41.0 °C |
| | Current plan | 95% | 37.6 / 37.4 °C | 40.6 °C |
| | Full upgrade | 94% | 37.6 / 37.4 °C | 39.7 °C |
| Kandy, December | Old plan | 31% | 38.4 / 36.8 °C | 41.4 °C |
| | Current plan | 69% | 37.8 / 37.2 °C | 39.8 °C |
| | Full upgrade | 73% | 37.7 / 37.3 °C | 39.9 °C |
| Nuwara Eliya, January | Old plan | 10% | 37.2 / 34.6 °C | 41.7 °C |
| | Current plan | 15% | 36.8 / 35.9 °C | 39.9 °C |
| | Full upgrade | 60% | 37.9 / 37.1 °C | 39.9 °C |

"Air in range" is averaged over five zones along the box and the whole hatch, including warm-up and lid openings. Eggs near hatching are naturally warmer than the air.

- **Old plan:** one fan and an on/off heater.
- **Current plan:** two 90 mm fans, smoother heater control (PID) with the target easing to 37.3 °C near hatching, and the DS18B20 at the fan outlet. It costs about Rs 580 more than the old plan.
- **Full upgrade:** the current plan plus 50 mm foam, a double window and a small fresh-air fan. The extra parts are not priced. It uses about 23% less electricity than the old plan in Kandy, but the fresh-air fan makes high humidity harder to hold after day 18.

## Problems found, and what changed

1. **Uneven heat.** More airflow is the biggest single improvement. Smarter code alone does little in Kandy. Both are now in the plan.
2. **The 40 W heater is too weak for Nuwara Eliya** with 30 mm foam. The current plan does not solve this. Do not sell there without thicker foam and a real test.
3. **Stopped fans are dangerous.** Eggs beside the heater keep heating while the main sensor reads cold. The old plan only warned "too cold", which points to the wrong fault. Now the sensor at the fan outlet turns the heater off above 40 °C and warns "check fan" in about 3–4 minutes. The owner must still act: if the fans stay off for days, some eggs reach about 45 °C while others go cold. If only one of the two fans stops, the check may not notice. The 45 °C cut-off now sits beside the heater, but the simulation does not cover that position.
4. **The battery runs about 5.5 hours in Kandy, not 7.** In Colombo it lasts about 9 hours. The plan now says so. A 3-hour cut without a battery cools the coldest eggs to about 29 °C.
5. **Sensor accuracy matters.** An error of 0.5 °C moves the whole box by about 0.5 °C. Check every unit against a good thermometer.

Humidity, egg turning and water use worked in Colombo, Jaffna and Kandy. The W1209 limited a heater jammed on, but the box stayed too warm.

The 40 °C limit gave no false alarms in any of the four towns, even with half the expected airflow. Air leaving the fans reached about 39 °C at most in normal use, or 40 °C with half the airflow. That leaves little room, so confirm the limit on the prototype.

## How sure are these numbers?

Sizes, foam, heater power and control rules come from the plan. These are estimates: airflow, mist output, leaks at joints, heat made by the eggs, and the room being 1.5 °C warmer than outside.

Airflow matters most. The old plan is simulated with 30 m³/h through the heater, and the current plan with 90. In Kandy, air in range is:

| Real airflow | Old plan | Current plan |
|---|---|---|
| Half the estimate | 18% | 44% |
| As estimated | 31% | 69% |
| Double the estimate | 47% | 83% |

The current plan is better in each row, but the exact percentages will change. The model has five zones along the box and does not cover differences from top to bottom.

## Check it on the prototype

1. Put a thermometer at each end of the tray and one in the middle, at egg height. Run for 24 hours without eggs. Aim for less than 0.5 °C difference.
2. Stop both fans, then one at a time. Measure beside the heater and at the nearest egg position for 30 minutes.
3. Time the battery until it cuts off.
4. Hatch cheap eggs before selling any unit.

## Run it again

- `node sim/check.js` checks the physics against hand calculations.
- `node sim/run.js` runs all 54 cases and updates `sim/results.js`.

Weather: [Open-Meteo](https://open-meteo.com/) historical data, CC BY 4.0.
