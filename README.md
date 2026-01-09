# heatmap
heatmap for home assistant

Add the js files to /www/community/heatmap/
Then go to settings/dashboards and click on ... top right to add a resource
/local/community/heatmap/floorplan-heatmap-card.js
type: Javascript module

If these files get updated, clear the cache of the browser or try incognito

Dont ask me to much as this is just vibe coded with gemini :P

You can only add temp sensors via yaml
when you create a room, click on add room.
You can also delete a room by selecting it and going down to options to delete it.

just in case ... WARNING USE AT YOUR OWN RISK - highly experimental! :)

Example Yaml:
```
type: custom:floorplan-heatmap-card
entities:
  - entity: sensor.temperature1
    x: 30
    y: 30
  - entity: sensor.temperature2
    x: 50
    y: 50
floorplan:
  rooms:
    - id: room_1767952111920
      points:
        - x: 230
          "y": 60
        - x: 230
          "y": 320
        - x: 450
          "y": 320
        - x: 450
          "y": 60
  furniture:
    - id: f_1767952102967
      type: table
      x: 330
      "y": 200
      w: 80
      h: 80
      r: 0
    - id: f_1767952144523
      type: chair
      x: 330
      "y": 140
      w: 45
      h: 45
      r: 0
    - id: f_1767952145746
      type: chair
      x: 390
      "y": 200
      w: 45
      h: 45
      r: 0
    - id: f_1767952147024
      type: chair
      x: 328.1422154854393
      "y": 264.15474031957365
      w: 45
      h: 45
      r: 0
    - id: f_1767952148372
      type: chair
      x: 272.4237429053702
      "y": 200.12738475631758
      w: 45
      h: 45
      r: 0
    - id: f_1767952162528
      type: window
      x: 310
      "y": 60
      w: 100
      h: 10
      r: 0
    - id: f_1767952167491
      type: door
      x: 445.44426302242704
      "y": 113.61712082669885
      w: 60
      h: 5
      r: 270
    - id: f_1767952205418
      type: bookshelf
      x: 410
      "y": 300
      w: 100
      h: 30
      r: 0
temp_min: 15
temp_max: 30
aspect_ratio: 16 / 9
asset_scale: 0.6
```
