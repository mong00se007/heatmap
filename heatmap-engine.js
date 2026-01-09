/**
 * Heatmap Engine (IDW - Inverse Distance Weighting)
 * Handles temperature interpolation and rendering to canvas.
 */

export class HeatmapEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.sensors = []; // { x, y, value }
        this.palette = this._generatePalette();
    }

    setSensors(sensors) {
        this.sensors = sensors;
    }

    setObstacles(obstacles) {
        this.obstacles = obstacles; // Array of { p1, p2 } segments
    }

    _generatePalette() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 1;
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 256, 0);

        // Cold to Hot palette
        gradient.addColorStop(0.0, 'rgba(0, 0, 255, 0.8)');   // < 18°C
        gradient.addColorStop(0.3, 'rgba(0, 255, 255, 0.6)'); // 20°C
        gradient.addColorStop(0.5, 'rgba(0, 255, 0, 0.5)');   // 22°C
        gradient.addColorStop(0.7, 'rgba(255, 255, 0, 0.6)'); // 24°C
        gradient.addColorStop(1.0, 'rgba(255, 0, 0, 0.8)');   // > 26°C

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 1);
        return ctx.getImageData(0, 0, 256, 1).data;
    }

    getColorForValue(value, min = 15, max = 30) {
        const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
        const index = Math.floor(normalized * 255) * 4;
        return `rgba(${this.palette[index]}, ${this.palette[index + 1]}, ${this.palette[index + 2]}, ${this.palette[index + 3] / 255})`;
    }

    /**
     * IDW Interpolation
     * value = sum(w_i * v_i) / sum(w_i)
     * w_i = 1 / d(p, p_i)^power
     */
    _calculateIDW(x, y, sensors, rooms, obstacles, power = 2.5) {
        if (!sensors || sensors.length === 0) return null;

        // Thermal Containment: Check if current point (x,y) is inside any "contained" appliance
        const containers = (obstacles || []).filter(o => ['fridge', 'freezer', 'shower', 'bathtub', 'oven', 'pool'].includes(o.type?.toLowerCase()));

        const container = containers.find(o => {
            const angle = -(o.r || 0) * Math.PI / 180;
            const dx = x - o.x;
            const dy = y - o.y;
            // Inverse rotation to check local bounds
            const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
            const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
            return Math.abs(localX) <= o.w / 2 && Math.abs(localY) <= o.h / 2;
        });

        let weightSum = 0;
        let valueSum = 0;

        for (const sensor of sensors) {
            // Logic for sensors inside/outside containers
            const sensorInContainer = containers.some(o => {
                const angle = -(o.r || 0) * Math.PI / 180;
                const dx = sensor.x - o.x;
                const dy = sensor.y - o.y;
                const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
                const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
                return Math.abs(localX) <= o.w / 2 && Math.abs(localY) <= o.h / 2;
            });

            // If we are in a container, only use sensors in THAT container.
            // If we are NOT in a container, ignore sensors inside containers.
            if (container) {
                const angle = -(container.r || 0) * Math.PI / 180;
                const dx = sensor.x - container.x;
                const dy = sensor.y - container.y;
                const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
                const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
                if (Math.abs(localX) > container.w / 2 || Math.abs(localY) > container.h / 2) continue;
            } else if (sensorInContainer) {
                continue;
            }

            // Line-of-sight check for walls
            if (this._hasObstacle(x, y, sensor.x, sensor.y, obstacles)) continue;

            const dx = x - sensor.x;
            const dy = y - sensor.y;
            const distSq = dx * dx + dy * dy;

            if (distSq === 0) return sensor.value;

            // Higher power (2.5) results in much steeper drop-offs (less bleeding)
            const weight = 1 / Math.pow(distSq, power / 2);
            weightSum += weight;
            valueSum += weight * sensor.value;
        }

        return weightSum > 0 ? valueSum / weightSum : null;
    }

    _hasObstacle(x1, y1, x2, y2, obstacles) {
        const obs = obstacles || this.obstacles;
        if (!obs) return false;
        for (const wall of obs) {
            // wall can be a room segment {p1, p2} or furniture door segment
            const p1 = wall.p1 || { x: wall.x - wall.w / 2, y: wall.y };
            const p2 = wall.p2 || { x: wall.x + wall.w / 2, y: wall.y };
            if (this._intersect(x1, y1, x2, y2, p1.x, p1.y, p2.x, p2.y)) {
                return true;
            }
        }
        return false;
    }

    _intersect(x1, y1, x2, y2, x3, y3, x4, y4) {
        const det = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
        if (det === 0) return false;

        const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / det;
        const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / det;

        return (ua >= 0 && ua <= 1) && (ub >= 0 && ub <= 1);
    }

    render(width, height, tempMin = 15, tempMax = 30) {
        this.ctx.clearRect(0, 0, width, height);

        const step = 20;
        const grid = this.lastGrid || [];
        const range = tempMax - tempMin || 1;

        grid.forEach(point => {
            const ratio = (point.value - tempMin) / range;
            const hue = (1 - Math.max(0, Math.min(1, ratio))) * 240;
            if (isNaN(hue)) return;

            this.ctx.fillStyle = `hsla(${hue}, 100%, 50%, 0.6)`;
            this.ctx.beginPath();
            this.ctx.arc(point.x, point.y, step * 1.5, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    update(hass, entities, floorplan, config = {}) {
        this.hass = hass;
        const sensors = [];
        (entities || []).forEach(ent => {
            const state = this.hass.states[ent.entity];
            if (state && !isNaN(parseFloat(state.state))) {
                sensors.push({
                    x: ent.x,
                    y: ent.y,
                    value: parseFloat(state.state)
                });
            }
        });

        const outdoorEnt = config.outdoor_sensor;
        let outdoorTemp = null;
        if (outdoorEnt && this.hass.states[outdoorEnt]) {
            outdoorTemp = parseFloat(this.hass.states[outdoorEnt].state);
        }

        const rooms = floorplan?.rooms || [];
        const obstacles = floorplan?.furniture || [];

        // Grid boundaries: 0-800, 0-450
        const grid = [];
        const step = 20;

        for (let y = 0; y <= 450; y += step) {
            for (let x = 0; x <= 800; x += step) {
                // Determine if point is indoors
                let isIndoors = false;
                if (rooms.length > 0) {
                    isIndoors = rooms.some(room => this._isPointInPoly({ x, y }, room.points));
                } else {
                    isIndoors = true; // Default to indoors if no rooms defined
                }

                if (!isIndoors && outdoorTemp !== null) {
                    grid.push({ x, y, value: outdoorTemp });
                    continue;
                }

                const val = this._calculateIDW(x, y, sensors, rooms, this.obstacles);
                if (val !== null) grid.push({ x, y, value: val });
                else if (!isIndoors && outdoorTemp !== null) grid.push({ x, y, value: outdoorTemp });
            }
        }
        this.lastGrid = grid;
        return grid;
    }

    _isPointInPoly(point, poly) {
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const xi = poly[i].x, yi = poly[i].y;
            const xj = poly[j].x, yj = poly[j].y;
            const intersect = ((yi > point.y) !== (yj > point.y)) &&
                (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }
}
