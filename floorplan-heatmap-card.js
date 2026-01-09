import {
    LitElement,
    html,
    css,
} from "https://unpkg.com/lit@2?module";

import { HeatmapEngine } from './heatmap-engine.js';
import { GeometryRenderer } from './geometry-renderer.js';

/**
 * Floorplan Heatmap Card Editor
 * Standardized HA Visual Editor using native components.
 */
class FloorplanHeatmapCardEditor extends LitElement {
    static get properties() {
        return {
            hass: { type: Object },
            _config: { type: Object },
            _editMode: { type: String },
            _selectedId: { type: String },
            _tempRoom: { type: Array },
            _category: { type: String },
            _zoom: { type: Number },
            _offset: { type: Object }
        }
    }

    constructor() {
        super();
        this._editMode = 'MOVE';
        this._category = 'FURNITURE';
        this._zoom = 1;
        this._offset = { x: 0, y: 0 };
        this._tempRoom = null;
        this._selectedId = null;
        this._dragging = null;
        this._ctx = null;
        this._geometry = null;
    }

    setConfig(config) {
        this._config = config;
    }

    updated(changedProps) {
        if (!this._ctx && this.shadowRoot && this.shadowRoot.querySelector('#editorCanvas')) {
            this._setupEditorCanvas();
        }
    }

    _setupEditorCanvas() {
        const canvas = this.shadowRoot.querySelector('#editorCanvas');
        if (!canvas) return;
        this._ctx = canvas.getContext('2d');
        this._geometry = new GeometryRenderer(this._ctx);

        // Add wheel listener for zoom
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            const zoomSpeed = 0.001;
            const delta = -e.deltaY;
            const newZoom = Math.min(Math.max(0.2, this._zoom + delta * zoomSpeed), 5);

            // Adjust offset to zoom towards mouse
            const zoomRatio = newZoom / this._zoom;
            this._offset.x = mouseX - (mouseX - this._offset.x) * zoomRatio;
            this._offset.y = mouseY - (mouseY - this._offset.y) * zoomRatio;
            this._zoom = newZoom;
        }, { passive: false });

        this._renderLoop();
    }

    _getBackgroundImage(url) {
        if (!this._imgCache) this._imgCache = {};
        if (!this._imgCache[url]) {
            const img = new Image();
            img.src = url;
            img.onload = () => this._draw();
            this._imgCache[url] = img;
        }
        return this._imgCache[url];
    }

    _renderLoop() {
        if (!this._ctx) return;
        this._draw();
        requestAnimationFrame(() => this._renderLoop());
    }

    _draw() {
        if (!this._ctx || !this._config) return;
        const canvas = this._ctx.canvas;
        this._ctx.clearRect(0, 0, canvas.width, canvas.height);

        this._ctx.save();
        this._ctx.translate(this._offset.x, this._offset.y);
        this._ctx.scale(this._zoom, this._zoom);

        const floorplan = this._config.floorplan || { rooms: [], furniture: [] };

        // Background Image
        if (this._config.background_image) {
            const img = this._getBackgroundImage(this._config.background_image);
            if (img.complete) {
                this._ctx.globalAlpha = 0.5;
                this._ctx.drawImage(img, 0, 0, 800, 450);
                this._ctx.globalAlpha = 1.0;
            }
        }

        // Grid (Optional visual aid)
        this._drawGrid();

        // Rooms
        floorplan.rooms.forEach(room => {
            if (this._geometry) this._geometry.drawRoom(room.points);
            if (this._editMode === 'VERTEX') {
                room.points.forEach((p, idx) => {
                    const isSelected = this._dragging && this._dragging.type === 'vertex' && this._dragging.roomId === room.id && this._dragging.idx === idx;
                    this._ctx.fillStyle = isSelected ? '#007aff' : '#fff';
                    this._ctx.beginPath();
                    this._ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
                    this._ctx.fill();
                    this._ctx.stroke();
                });
            }
        });

        // Temp Room (Immediate feedback)
        if (this._tempRoom && this._geometry) {
            this._geometry.drawRoom(this._tempRoom, { fillColor: 'rgba(255,255,255,0.2)' });
            // Always draw points for current progress
            this._tempRoom.forEach(p => {
                this._ctx.fillStyle = '#ffaa00';
                this._ctx.beginPath();
                this._ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                this._ctx.fill();
            });

            // Rubber-band line from last point to mouse
            if (this._editMode === 'ROOM' && this._tempRoom.length > 0) {
                const last = this._tempRoom[this._tempRoom.length - 1];
                const mouse = this._lastMouse || last;
                this._ctx.setLineDash([5, 5]);
                this._ctx.strokeStyle = 'rgba(255,170,0,0.5)';
                this._ctx.beginPath();
                this._ctx.moveTo(last.x, last.y);
                this._ctx.lineTo(mouse.x, mouse.y);
                this._ctx.stroke();
                this._ctx.setLineDash([]);
            }
        }

        // Furniture
        floorplan.furniture.forEach(item => {
            if (this._geometry) {
                this._geometry.drawFurniture(item.type, item.x, item.y, item.w, item.h, {
                    rotation: item.r,
                    selected: this._selectedId === item.id,
                    variant: item.variant,
                    style: item.style,
                    shape: item.shape,
                    assetScale: this._config.asset_scale || 1.0
                });

                // Furniture Labels
                this._ctx.save();
                this._ctx.font = '10px Inter';
                this._ctx.textAlign = 'center';
                this._ctx.strokeStyle = 'white';
                this._ctx.lineWidth = 2;
                this._ctx.strokeText(item.type.toUpperCase(), item.x, item.y + item.h / 2 + 12);
                this._ctx.fillStyle = 'rgba(255,255,255,0.7)';
                this._ctx.fillText(item.type.toUpperCase(), item.x, item.y + item.h / 2 + 12);
                this._ctx.restore();
            }
        });

        // Sensors
        (this._config.entities || []).forEach(ent => {
            this._ctx.fillStyle = this._selectedId === ent.entity ? '#007aff' : '#fff';
            this._ctx.beginPath();
            this._ctx.arc(ent.x, ent.y, 8, 0, Math.PI * 2);
            this._ctx.fill();
            this._ctx.stroke();
            if (this.hass && this.hass.states[ent.entity]) {
                const val = this.hass.states[ent.entity].state;
                this._ctx.font = 'bold 12px Inter';
                this._ctx.textAlign = 'center';

                // Shadow/Halo for visibility
                this._ctx.strokeStyle = 'white';
                this._ctx.lineWidth = 3;
                this._ctx.strokeText(val, ent.x, ent.y + 20);

                this._ctx.fillStyle = '#000';
                this._ctx.fillText(val, ent.x, ent.y + 20);
            }
        });

        this._ctx.restore();

        // UI Overlay (Zoom/Pan info)
        this._ctx.fillStyle = 'rgba(0,0,0,0.5)';
        this._ctx.fillRect(10, 10, 160, 40);
        this._ctx.fillStyle = '#fff';
        this._ctx.font = '11px Inter';
        this._ctx.fillText(`Zoom: ${this._zoom.toFixed(2)}x`, 20, 25);
        this._ctx.fillText(`Pan: ${Math.round(this._offset.x)}, ${Math.round(this._offset.y)}`, 20, 38);
    }

    _drawGrid() {
        this._ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        this._ctx.lineWidth = 1;
        for (let x = 0; x < 800; x += 25) {
            this._ctx.beginPath(); this._ctx.moveTo(x, 0); this._ctx.lineTo(x, 450); this._ctx.stroke();
        }
        for (let y = 0; y < 450; y += 25) {
            this._ctx.beginPath(); this._ctx.moveTo(0, y); this._ctx.lineTo(800, y); this._ctx.stroke();
        }
    }

    render() {
        if (!this.hass || !this._config) return html`<div style="padding: 20px;">Loading Editor...</div>`;

        const assets = {
            'FURNITURE': ['BED', 'SOFA', 'TABLE', 'CHAIR', 'BENCH', 'DESK', 'ARMCHAIR', 'WASHING_MACHINE', 'DRYER', 'WARDROBE', 'CHEST_OF_DRAWERS', 'BEDSIDE_TABLE', 'CLOTH_RACK', 'BOOKSHELF', 'PIANO', 'SIDEBOARD', 'COFFEE_TABLE', 'WORKBENCH'],
            'APPLIANCES': ['FRIDGE', 'FREEZER', 'MICROWAVE', 'OVEN', 'DISHWASHER', 'RANGEHOOD', 'HOT_WATER_CYLINDER', 'PLANT'],
            'ARCHITECTURE': ['DOOR', 'WINDOW'],
            'BATHROOM': ['SHOWER', 'TOILET', 'SINK', 'BATHTUB'],
            'SPECIAL': ['TV', 'SIM_RIG', 'PROJECTOR', 'CAR', 'FIREPLACE', 'BBQ', 'PATIO_TABLE', 'POOL', 'TREADMILL']
        };

        return html`
            <div class="editor-container">
                <div class="section-title">Visual Floorplan Setup</div>
                <div class="canvas-wrapper">
                    <canvas id="editorCanvas"
                        @mousedown=${(e) => this._handleMouseDown(e)}
                        @mousemove=${(e) => this._handleMouseMove(e)}
                        @mouseup=${(e) => this._handleMouseUp(e)}
                        @contextmenu=${(e) => this._handleContextMenu(e)}
                        width="800" height="450"></canvas>
                </div>
                
                <div class="controls-row">
                    <ha-checkbox
                        .checked=${this._config.show_room_names !== false}
                        @change=${(e) => this._updateConfig('show_room_names', e.target.checked)}
                    ></ha-checkbox>
                    <label>Show Room Names</label>
                </div>

                <div class="toolbar">
                    <button class="${this._editMode === 'MOVE' ? 'active' : ''}" @click=${() => this._editMode = 'MOVE'}>
                        <ha-icon icon="mdi:cursor-default"></ha-icon> Select/Move
                    </button>
                    <button class="${this._editMode === 'ROOM' ? 'active' : ''}" @click=${() => this._editMode = 'ROOM'}>
                        <ha-icon icon="mdi:vector-square"></ha-icon> Draw Room
                    </button>
                    <button class="${this._editMode === 'VERTEX' ? 'active' : ''}" @click=${() => this._editMode = 'VERTEX'}>
                        <ha-icon icon="mdi:vector-point"></ha-icon> Edit Vertices
                    </button>
                    ${this._editMode === 'PLACE_SENSOR' ? html`
                        <div class="mode-indicator animate-pulse">
                            <ha-icon icon="mdi:map-marker-plus"></ha-icon> Click on map to place sensor
                        </div>
                    ` : ''}
                     <button @click=${() => this._finishRoom()} ?disabled=${!this._tempRoom}>Add Room</button>
                </div>

                <div class="category-tabs">
                    ${['FURNITURE', 'APPLIANCES', 'ARCHITECTURE', 'BATHROOM', 'SPECIAL'].map(cat => html`
                        <button class="${this._category === cat ? 'active' : ''}" 
                                @click=${() => this._category = cat}>${cat}</button>
                    `)}
                </div>

                <div class="asset-grid">
                    ${assets[this._category].map(type => html`
                        <button class="${this._editMode === type ? 'active' : ''}" @click=${() => this._editMode = type}>
                            + ${type.toLowerCase()}
                        </button>
                    `)}
                </div>

                <div class="section-title">Add Sensor</div>
                <div class="sensor-picker">
                    <ha-entity-picker
                        label="Select Entity to Place"
                        .hass=${this.hass}
                        .includeDomains=${['sensor', 'number', 'binary_sensor']}
                        @value-changed=${(e) => this._addSensor(e)}
                    ></ha-entity-picker>
                    <div class="section-subtitle">Manage Placed Sensors</div>
                    ${this._renderEntityList()}
                </div>
                ${this._selectedId ? this._renderObjectControls() : ''}
                <div class="section-title">Background & Environment</div>
            <div class="settings-grid">
                <ha-textfield label="Floorplan Image URL" .value=${this._config.background_image || ''} @change=${(e) => this._updateConfig('background_image', e.target.value)}></ha-textfield>
                <ha-entity-picker
                    label="Outdoor Temperature Sensor"
                    .hass=${this.hass}
                    .includeDomains=${['sensor', 'number']}
                    .value=${this._config.outdoor_sensor || ''}
                    @value-changed=${(e) => this._updateConfig('outdoor_sensor', e.detail.value)}
                ></ha-entity-picker>
            </div>

            <div class="section-title">General Settings</div>
                <div class="settings-grid">
                    <ha-textfield label="Card Height" .value=${this._config.height || ''} @change=${(e) => this._updateConfig('height', e.target.value)}></ha-textfield>
                    <ha-textfield label="Aspect Ratio" .value=${this._config.aspect_ratio || ''} @change=${(e) => this._updateConfig('aspect_ratio', e.target.value)}></ha-textfield>
                    <ha-textfield label="Min Temp" .value=${this._config.temp_min || 15} @change=${(e) => this._updateConfig('temp_min', e.target.value)}></ha-textfield>
                    <ha-textfield label="Max Temp" .value=${this._config.temp_max || 30} @change=${(e) => this._updateConfig('temp_max', e.target.value)}></ha-textfield>
                    <ha-textfield label="Asset Scale" type="number" step="0.1" .value=${this._config.asset_scale || 1.0} @change=${(e) => this._updateConfig('asset_scale', parseFloat(e.target.value))}></ha-textfield>
                </div>
                <button class="clear-btn" @click=${() => { if (confirm("Clear ALL floorplan data?")) { this._config = { ...this._config, floorplan: { rooms: [], furniture: [] }, entities: [] }; this._fireConfigChanged(); } }}>
                    Clear Floorplan
                </button>
            </div>
        `;
    }

    _getCoords(e) {
        const rect = e.target.getBoundingClientRect();
        // 1. Screen to normalized 800x450 space
        let x = (e.clientX - rect.left) * (800 / rect.width);
        let y = (e.clientY - rect.top) * (450 / rect.height);

        // 2. Account for internal transform (zoom/offset)
        // Zoom and offset are also in 800x450 space
        x = (x - this._offset.x) / this._zoom;
        y = (y - this._offset.y) / this._zoom;

        // 3. Grid Snapping
        if (this._editMode !== 'MOVE' || e.shiftKey) {
            x = Math.round(x / 10) * 10;
            y = Math.round(y / 10) * 10;
        }

        // 4. Angle Snapping for ROOM drawing (relative to last point)
        if (this._editMode === 'ROOM' && this._tempRoom && this._tempRoom.length > 0) {
            const last = this._tempRoom[this._tempRoom.length - 1];
            const dx = x - last.x;
            const dy = y - last.y;
            const angle = Math.atan2(dy, dx);
            const snappedAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
            const dist = Math.hypot(dx, dy);
            x = last.x + Math.cos(snappedAngle) * dist;
            y = last.y + Math.sin(snappedAngle) * dist;
        }

        return { x, y };
    }

    _handleContextMenu(e) {
        e.preventDefault();
        if (this._editMode === 'ROOM' && this._tempRoom && this._tempRoom.length > 0) {
            this._finishRoom();
        }
    }

    _handleMouseDown(e) {
        const { x, y } = this._getCoords(e);

        // Pan handling (Alt + Drag or Middle Click)
        if (e.altKey || e.button === 1) {
            this._dragging = { type: 'pan', startX: e.clientX, startY: e.clientY, curX: this._offset.x, curY: this._offset.y };
            return;
        }

        if (this._editMode === 'VERTEX') {
            (this._config.floorplan?.rooms || []).forEach(room => {
                room.points.forEach((p, idx) => {
                    if (Math.hypot(x - p.x, y - p.y) < 10) {
                        if (e.altKey) {
                            room.points.splice(idx, 1);
                            this._fireConfigChanged();
                        } else {
                            this._dragging = { type: 'vertex', roomId: room.id, idx };
                        }
                        return;
                    }
                });
            });
            return;
        }

        const furniture = (this._config.floorplan?.furniture || []).find(f => Math.hypot(x - f.x, y - f.y) < 25);
        if (furniture) {
            this._selectedId = furniture.id;
            this._dragging = { type: 'furniture', id: furniture.id };
            return;
        }

        const sensor = (this._config.entities || []).find(ent => Math.hypot(x - ent.x, y - ent.y) < 15);
        if (sensor) {
            this._selectedId = sensor.entity;
            this._dragging = { type: 'sensor', id: sensor.entity };
            return;
        }

        if (this._editMode === 'PLACE_SENSOR' && this._pendingSensor) {
            const currentEntities = [...(this._config.entities || [])];
            if (!currentEntities.find(e => e.entity === this._pendingSensor)) {
                currentEntities.push({ entity: this._pendingSensor, x, y });
                this._config = { ...this._config, entities: currentEntities };
                this._fireConfigChanged();
            }
            this._editMode = 'MOVE';
            this._pendingSensor = null;
            return;
        }

        if (this._editMode === 'MOVE') {
            const hitRoom = (this._config.floorplan?.rooms || []).find(room => this._isPointInPoly({ x, y }, room.points));
            if (hitRoom) {
                this._selectedId = hitRoom.id;
                return;
            }
        }

        if (this._editMode === 'ROOM') {
            if (!this._tempRoom) this._tempRoom = [];
            this._tempRoom.push({ x, y });
        } else if (this._editMode !== 'MOVE' && this._editMode !== 'VERTEX') { // If not MOVE or VERTEX, it's a furniture placement mode
            const currentFurniture = [...(this._config.floorplan?.furniture || [])];
            const size = this._getDefaultSize(this._editMode);
            const newItem = {
                id: 'f_' + Date.now(),
                type: this._editMode.toLowerCase(),
                variant: this._editMode === 'BED' ? 'queen' : (this._editMode === 'DESK' ? 'medium' : undefined),
                x, y, ...size, r: 0
            };
            currentFurniture.push(newItem);
            this._config = { ...this._config, floorplan: { ...(this._config.floorplan || {}), furniture: currentFurniture } };
            this._selectedId = newItem.id;
            this._fireConfigChanged();
        }
    }

    _isPointInPoly(point, poly) {
        if (!poly || poly.length < 3) return false;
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

    _handleMouseMove(e) {
        if (!this._dragging && this._editMode !== 'ROOM') return;

        const { x, y } = this._getCoords(e);
        this._lastMouse = { x, y };

        if (!this._dragging) return;

        if (this._dragging.type === 'pan') {
            this._offset.x = this._dragging.curX + (e.clientX - this._dragging.startX);
            this._offset.y = this._dragging.curY + (e.clientY - this._dragging.startY);
            return;
        }

        if (this._dragging.type === 'vertex') {
            const room = this._config.floorplan.rooms.find(r => r.id === this._dragging.roomId);
            if (room) {
                room.points[this._dragging.idx].x = x;
                room.points[this._dragging.idx].y = y;
            }
        } else if (this._dragging.type === 'furniture') {
            const item = this._config.floorplan.furniture.find(f => f.id === this._dragging.id);
            if (item) { item.x = x; item.y = y; }
        } else if (this._dragging.type === 'sensor') {
            const ent = this._config.entities.find(e => e.entity === this._dragging.id);
            if (ent) { ent.x = x; ent.y = y; }
        }
    }

    _handleMouseUp() {
        if (this._dragging) this._fireConfigChanged();
        this._dragging = null;
        this._lastMouse = null; // Clear last mouse position after mouse up
    }

    _finishRoom() {
        if (!this._tempRoom || this._tempRoom.length < 3) return;
        const floorplan = { ...this._config.floorplan };
        floorplan.rooms.push({ id: 'room_' + Date.now(), points: this._tempRoom });
        this._tempRoom = null;
        this._config = { ...this._config, floorplan };
        this._fireConfigChanged();
    }

    _addSensor(ev) {
        const entityId = ev.detail.value;
        if (!entityId) return;

        // Interactive placement: Set mode and pending sensor
        this._editMode = 'PLACE_SENSOR';
        this._pendingSensor = entityId;

        // Temporary visual feedback
        setTimeout(() => {
            const picker = this.shadowRoot.querySelector('ha-entity-picker');
            if (picker) picker.value = '';
        }, 100);
    }

    _renderEntityList() {
        const entities = this._config.entities || [];
        if (entities.length === 0) return html`<div style="padding: 10px; opacity: 0.5;">No sensors added.</div>`;

        return html`
            <div class="entity-list">
                ${entities.map(ent => html`
                    <div class="entity-item ${this._selectedId === ent.entity ? 'selected' : ''}" @click=${() => this._selectedId = ent.entity}>
                        <div class="entity-info">
                            <span class="entity-name">${ent.entity}</span>
                            <span class="entity-coords">(${ent.x}, ${ent.y})</span>
                        </div>
                        <ha-icon icon="mdi:close-circle" class="remove-icon" @click=${(e) => { e.stopPropagation(); this._removeSensor(ent.entity); }}></ha-icon>
                    </div>
                `)}
            </div>
        `;
    }

    _removeSensor(entityId) {
        const entities = (this._config.entities || []).filter(e => e.entity !== entityId);
        this._config = { ...this._config, entities };
        if (this._selectedId === entityId) this._selectedId = null;
        this._fireConfigChanged();
    }

    _renderObjectControls() {
        const item = (this._config.floorplan?.furniture || []).find(f => f.id === this._selectedId);
        const sensor = (this._config.entities || []).find(e => e.entity === this._selectedId);
        const room = (this._config.floorplan?.rooms || []).find(r => r.id === this._selectedId);
        if (!item && !sensor && !room) return html``;

        return html`
            <div class="controls-card">
                <div class="section-title">${room ? 'Room Settings' : (sensor ? 'Sensor Settings' : 'Object Properties')}</div>
                <div class="controls-row">
                    ${room ? html`
                        <div class="control-group">
                            <label>Room Name</label>
                            <ha-textfield .value=${room.name || ''} @input=${(e) => this._updateSelectedItem('name', e.target.value)}></ha-textfield>
                        </div>
                    ` : ''}
                    ${sensor ? html`
                        <div class="control-group">
                            <label>Entity ID</label>
                            <div style="font-size: 11px; opacity: 0.7;">${sensor.entity}</div>
                        </div>
                        <div class="control-group">
                            <label>X Position: ${sensor.x}px</label>
                            <input type="range" min="0" max="800" step="1" .value=${sensor.x} @input=${(e) => this._updateSelectedItem('x', parseInt(e.target.value))}>
                        </div>
                        <div class="control-group">
                            <label>Y Position: ${sensor.y}px</label>
                            <input type="range" min="0" max="450" step="1" .value=${sensor.y} @input=${(e) => this._updateSelectedItem('y', parseInt(e.target.value))}>
                        </div>
                    ` : ''}
                    ${item ? html`
                        <div class="control-group">
                            <label>Rotation: ${item.r || 0}°</label>
                            <input type="range" min="0" max="345" step="15" 
                                .value=${item.r || 0}
                                @input=${(e) => this._updateSelectedItem('r', e.target.value)}>
                        </div>
                        <div class="control-group">
                            <label>Width: ${item.w || 50}px</label>
                            <input type="range" min="10" max="400" step="1" 
                                .value=${item.w || 50}
                                @input=${(e) => this._updateSelectedItem('w', parseInt(e.target.value))}>
                        </div>
                        <div class="control-group">
                            <label>Height: ${item.h || 50}px</label>
                            <input type="range" min="10" max="400" step="1" 
                                .value=${item.h || 50}
                                @input=${(e) => this._updateSelectedItem('h', parseInt(e.target.value))}>
                        </div>
                        ${item.type === 'table' || item.type === 'pool' ? html`
                            <div class="control-group">
                                <label>Shape</label>
                                <select @change=${(e) => this._updateSelectedItem('shape', e.target.value)}>
                                    <option value="rectangular" ?selected=${item.shape === 'rectangular'}>Rectangular</option>
                                    ${item.type === 'table' ? html`<option value="round" ?selected=${item.shape === 'round'}>Round</option>` : ''}
                                    ${item.type === 'pool' ? html`<option value="kidney" ?selected=${item.shape === 'kidney'}>Kidney</option>` : ''}
                                </select>
                            </div>
                        ` : ''}
                        ${item.type === 'bed' || item.type === 'desk' ? html`
                            <div class="control-group">
                                <label>Size</label>
                                <select @change=${(e) => this._updateSelectedItem('variant', e.target.value)}>
                                    ${item.type === 'bed' ? html`
                                        <option value="single" ?selected=${item.variant === 'single'}>Single</option>
                                        <option value="queen" ?selected=${item.variant === 'queen'}>Queen</option>
                                        <option value="king" ?selected=${item.variant === 'king'}>King</option>
                                    ` : ''}
                                    ${item.type === 'desk' ? html`
                                        <option value="small" ?selected=${item.variant === 'small'}>Small</option>
                                        <option value="medium" ?selected=${item.variant === 'medium'}>Medium</option>
                                        <option value="large" ?selected=${item.variant === 'large'}>Large</option>
                                    ` : ''}
                                </select>
                            </div>
                        ` : ''}
                        ${item.type === 'sofa' ? html`
                            <div class="control-group">
                                <label>Style</label>
                                <select @change=${(e) => this._updateSelectedItem('style', e.target.value)}>
                                    <option value="straight" ?selected=${item.style === 'straight'}>Straight</option>
                                    <option value="L-shape" ?selected=${item.style === 'L-shape'}>L-Shape</option>
                                </select>
                            </div>
                        ` : ''}
                        ${item.type === 'door' ? html`
                            <div class="control-group">
                                <label>Door Style</label>
                                <select @change=${(e) => this._updateSelectedItem('style', e.target.value)}>
                                    <option value="swing-left" ?selected=${item.style === 'swing-left'}>Swing Left</option>
                                    <option value="swing-right" ?selected=${item.style === 'swing-right'}>Swing Right</option>
                                    <option value="sliding" ?selected=${item.style === 'sliding'}>Sliding</option>
                                    <option value="bifold" ?selected=${item.style === 'bifold'}>Bi-fold</option>
                                </select>
                            </div>
                            <ha-entity-picker
                                label="Door Sensor (Binary)"
                                .hass=${this.hass}
                                .includeDomains=${['binary_sensor']}
                                .value=${item.sensor || ''}
                                @value-changed=${(e) => this._updateSelectedItem('sensor', e.detail.value)}
                            ></ha-entity-picker>
                        ` : ''}
                    ` : ''}
                </div>
                <div class="controls-row" style="margin-top: 15px;">
                    <button class="delete-btn" @click=${this._deleteSelected}>
                        <ha-icon icon="mdi:trash-can"></ha-icon> Delete
                    </button>
                    ${item ? html`
                        <div style="display: flex; gap: 5px; width: 100%; margin-top: 10px;">
                            <button style="flex: 1;" @click=${() => this._moveAsset(-1)} title="Move Back">
                                <ha-icon icon="mdi:layer-minus"></ha-icon> Back
                            </button>
                            <button style="flex: 1;" @click=${() => this._moveAsset(1)} title="Move Front">
                                <ha-icon icon="mdi:layer-plus"></ha-icon> Front
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    _moveAsset(dir) {
        const floorplan = { ...this._config.floorplan };
        const furniture = [...(floorplan.furniture || [])];
        const idx = furniture.findIndex(f => f.id === this._selectedId);
        if (idx === -1) return;

        const newIdx = idx + dir;
        if (newIdx < 0 || newIdx >= furniture.length) return;

        const [item] = furniture.splice(idx, 1);
        furniture.splice(newIdx, 0, item);

        floorplan.furniture = furniture;
        this._config = { ...this._config, floorplan };
        this._fireConfigChanged();
    }

    _deleteSelected() {
        const config = { ...this._config };
        if (config.floorplan) {
            if (config.floorplan.furniture) config.floorplan.furniture = config.floorplan.furniture.filter(f => f.id !== this._selectedId);
            if (config.floorplan.rooms) config.floorplan.rooms = config.floorplan.rooms.filter(r => r.id !== this._selectedId);
        }
        config.entities = (config.entities || []).filter(e => e.entity !== this._selectedId);
        this._selectedId = null;
        this._config = config;
        this._fireConfigChanged();
    }

    _fireConfigChanged() {
        const event = new CustomEvent("config-changed", {
            detail: { config: this._config },
            bubbles: true,
            composed: true,
        });
        this.dispatchEvent(event);
    }

    _updateConfig(prop, value) {
        this._config = { ...this._config, [prop]: value };
        this._fireConfigChanged();
    }

    _updateSelectedItem(prop, value) {
        let config = { ...this._config };

        // Handle Furniture
        if (config.floorplan?.furniture) {
            const item = config.floorplan.furniture.find(f => f.id === this._selectedId);
            if (item) {
                item[prop] = (prop === 'r') ? parseFloat(value) : value;
                this._config = config;
                this._fireConfigChanged();
                return;
            }
        }

        // Handle Rooms
        if (config.floorplan?.rooms) {
            const room = config.floorplan.rooms.find(r => r.id === this._selectedId);
            if (room) {
                room[prop] = value;
                this._config = config;
                this._fireConfigChanged();
                return;
            }
        }

        // Handle Sensors
        if (config.entities) {
            const ent = config.entities.find(e => e.entity === this._selectedId);
            if (ent) {
                ent[prop] = value;
                this._config = config;
                this._fireConfigChanged();
                return;
            }
        }
    }

    _getCentroid(points) {
        let x = 0, y = 0;
        points.forEach(p => { x += p.x; y += p.y; });
        return { x: x / points.length, y: y / points.length };
    }

    _getDefaultSize(type) {
        const sizes = {
            'BED': { w: 140, h: 200 },
            'SOFA': { w: 160, h: 80 },
            'TABLE': { w: 80, h: 80 },
            'CHAIR': { w: 45, h: 45 },
            'BENCH': { w: 120, h: 40 },
            'DESK': { w: 120, h: 60 },
            'FRIDGE': { w: 60, h: 60 },
            'FREEZER': { w: 60, h: 60 },
            'MICROWAVE': { w: 50, h: 35 },
            'DOOR': { w: 60, h: 5 },
            'WINDOW': { w: 100, h: 10 },
            'SHOWER': { w: 90, h: 90 },
            'TOILET': { w: 40, h: 60 },
            'SINK': { w: 50, h: 40 },
            'PLANT': { w: 40, h: 40 },
            'OVEN': { w: 60, h: 60 },
            'DISHWASHER': { w: 60, h: 60 },
            'RANGEHOOD': { w: 60, h: 40 },
            'HOT_WATER_CYLINDER': { w: 50, h: 50 },
            'TV': { w: 120, h: 10 },
            'SIM_RIG': { w: 60, h: 140 },
            'PROJECTOR': { w: 30, h: 20 },
            'BOOKSHELF': { w: 100, h: 30 },
            'BEDSIDE_TABLE': { w: 40, h: 40 },
            'CLOTH_RACK': { w: 100, h: 50 },
            'CAR': { w: 180, h: 400 },
            'FIREPLACE': { w: 80, h: 40 },
            'WASHING_MACHINE': { w: 60, h: 60 },
            'DRYER': { w: 60, h: 60 },
            'WARDROBE': { w: 120, h: 60 },
            'CHEST_OF_DRAWERS': { w: 80, h: 45 },
            'ARMCHAIR': { w: 80, h: 80 },
            'PIANO': { w: 150, h: 60 },
            'SIDEBOARD': { w: 140, h: 45 },
            'COFFEE_TABLE': { w: 100, h: 60 },
            'BATHTUB': { w: 170, h: 80 },
            'BBQ': { w: 100, h: 60 },
            'PATIO_TABLE': { w: 120, h: 120 },
            'POOL': { w: 400, h: 250 },
            'TREADMILL': { w: 70, h: 160 },
            'WORKBENCH': { w: 150, h: 70 },
            'DINING_TABLE': { w: 180, h: 90 },
            'CABINETS': { w: 120, h: 60 },
            'WORKTOP': { w: 180, h: 60 }
        };
        return sizes[type] || { w: 50, h: 50 };
    }

    static get styles() {
        return css`
            .editor-container { padding: 15px; color: var(--primary-text-color); font-family: 'Inter', sans-serif; }
            .section-title { font-size: 14px; font-weight: 600; margin: 15px 0 10px; color: var(--secondary-text-color); text-transform: uppercase; letter-spacing: 0.5px; }
            .section-subtitle { font-size: 12px; font-weight: 500; margin: 10px 0 5px; color: var(--secondary-text-color); }
            .toolbar, .category-tabs, .asset-grid { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
            
            .category-tabs { border-bottom: 1px solid var(--divider-color); padding-bottom: 10px; margin-bottom: 15px; }
            .category-tabs button { background: none; border: none; padding: 6px 12px; font-weight: 600; font-size: 12px; }
            .category-tabs button.active { color: var(--primary-color); border-bottom: 2px solid var(--primary-color); border-radius: 0; }

            button { background: var(--secondary-background-color); border: 1px solid var(--divider-color); color: var(--primary-text-color); padding: 8px 12px; border-radius: 8px; cursor: pointer; transition: 0.2s; display: flex; align-items: center; gap: 6px; font-size: 13px; }
            button:hover { background: var(--primary-background-color); }
            button:disabled { opacity: 0.5; cursor: not-allowed; }
            button.active { background: var(--primary-color); color: white; border-color: var(--primary-color); }
            
            .canvas-wrapper { background: #0a0a0a; border-radius: 12px; border: 1px solid var(--divider-color); overflow: hidden; margin-bottom: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.4); }
            #editorCanvas { display: block; width: 100%; height: auto; cursor: crosshair; }
            
            .controls-card { background: var(--secondary-background-color); padding: 15px; border-radius: 12px; border: 1px solid var(--divider-color); margin-bottom: 20px; }
            .toolbar { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 20px; align-items: center; }
            .mode-indicator { background: var(--primary-color); color: white; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; display: flex; align-items: center; gap: 6px; box-shadow: 0 2px 8px rgba(var(--rgb-primary-color), 0.4); margin-left: 10px; }
            .animate-pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
            @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .7; } }
            .control-group { display: flex; flex-direction: column; gap: 6px; }
            
            ha-entity-picker, ha-textfield { width: 100%; --ha-textfield-fill-color: var(--secondary-background-color); margin-bottom: 15px; display: block; }
            .sensor-picker { background: var(--secondary-background-color); padding: 10px; border-radius: 8px; border: 1px dashed var(--divider-color); margin-bottom: 20px; }
            .entity-list { margin-top: 10px; max-height: 200px; overflow-y: auto; }
            .entity-item { display: flex; align-items: center; justify-content: space-between; padding: 8px; border-radius: 6px; margin-bottom: 5px; cursor: pointer; background: rgba(0,0,0,0.2); transition: 0.2s; border: 1px solid transparent; }
            .entity-item:hover { background: rgba(255,255,255,0.05); }
            .entity-item.selected { border-color: var(--primary-color); background: rgba(var(--rgb-primary-color), 0.1); }
            .entity-info { display: flex; flex-direction: column; gap: 2px; }
            .entity-name { font-size: 11px; font-weight: 500; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; }
            .entity-coords { font-size: 9px; color: var(--secondary-text-color); }
            .remove-icon { color: var(--error-color); cursor: pointer; padding: 4px; }
            
            .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; }
            
            input[type="range"] { width: 120px; }
            select { background: var(--secondary-background-color); color: var(--primary-text-color); border: 1px solid var(--divider-color); padding: 8px; border-radius: 8px; }
            
            .delete-btn { background: var(--error-color); color: white; border: none; margin-left: auto; }
            .clear-btn { background: none; border: 1px solid var(--error-color); color: var(--error-color); width: 100%; justify-content: center; margin-top: 10px; }
        `;
    }
}
customElements.define('floorplan-heatmap-card-editor', FloorplanHeatmapCardEditor);

/**
 * Floorplan Heatmap Card
 * Main card class.
 */
class FloorplanHeatmapCard extends LitElement {
    static getConfigElement() {
        return document.createElement("floorplan-heatmap-card-editor");
    }

    static getStubConfig() {
        return {
            entities: [],
            floorplan: { rooms: [], furniture: [] },
            temp_min: 15,
            temp_max: 30,
            aspect_ratio: '16 / 9'
        };
    }

    static get properties() {
        return {
            hass: { type: Object },
            config: { type: Object },
            _sensors: { type: Array },
            _floorplan: { type: Object }
        };
    }

    constructor() {
        super();
        this._sensors = [];
        this._heatmap = null;
        this._geometry = null;
        this._floorplan = { rooms: [], furniture: [] };
    }

    setConfig(config) {
        if (!config) throw new Error("Invalid configuration");
        this.config = config;
        this._floorplan = config.floorplan || { rooms: [], furniture: [] };
        if (this._heatmap) this._updateSensorsFromHass();
    }

    firstUpdated() {
        this._setupCanvases();
        window.addEventListener('resize', () => this._resizeCanvases());
        const container = this.renderRoot.querySelector('.container');
        if (container) {
            const ro = new ResizeObserver(() => this._resizeCanvases());
            ro.observe(container);
        }
        this._resizeCanvases();
    }

    _setupCanvases() {
        this._heatmapCanvas = this.renderRoot.querySelector('#heatmapCanvas');
        this._mainCanvas = this.renderRoot.querySelector('#floorplanCanvas');
        if (this._heatmapCanvas) {
            this._heatmapCanvas.width = 800;
            this._heatmapCanvas.height = 450;
            this._heatmap = new HeatmapEngine(this._heatmapCanvas);
        }
        if (this._mainCanvas) {
            this._mainCanvas.width = 800;
            this._mainCanvas.height = 450;
            this._ctx = this._mainCanvas.getContext('2d');
            this._geometry = new GeometryRenderer(this._ctx);
        }
        this._updateVisuals();
    }

    _resizeCanvases() {
        const container = this.renderRoot.querySelector('.container');
        if (!container) return;
        const rect = container.getBoundingClientRect();
        const width = rect.width || 800;
        const height = rect.height || (width * 9 / 16);

        // Heatmap buffer stays at 800x450 for the Engine
        if (this._heatmapCanvas) {
            this._heatmapCanvas.width = 800;
            this._heatmapCanvas.height = 450;
        }

        // Display canvas is responsive
        if (this._mainCanvas) {
            this._mainCanvas.width = width;
            this._mainCanvas.height = height;
        }

        this._updateVisuals();
    }

    updated(changedProps) {
        if (changedProps.has('hass')) this._updateSensorsFromHass();
    }

    _updateSensorsFromHass() {
        if (!this.hass || !this.config) return;
        const newSensors = [];
        if (this.config.entities) {
            this.config.entities.forEach(ent => {
                const state = this.hass.states[ent.entity];
                newSensors.push({
                    id: ent.entity,
                    entity: ent.entity,
                    x: ent.x,
                    y: ent.y,
                    value: (state && !isNaN(parseFloat(state.state))) ? parseFloat(state.state) : 22
                });
            });
        }

        if (JSON.stringify(newSensors) !== JSON.stringify(this._sensors)) {
            this._sensors = newSensors;
            this._updateVisuals();
        }
    }

    _updateVisuals() {
        if (!this._heatmap || !this.config) return;

        // Prepare obstacles for the heatmap engine
        const obstacles = [];
        (this.config.floorplan?.rooms || []).forEach(room => {
            for (let i = 0; i < room.points.length; i++) {
                obstacles.push({ p1: room.points[i], p2: room.points[(i + 1) % room.points.length] });
            }
        });
        (this.config.floorplan?.furniture || []).forEach(item => {
            // Only add door as obstacle if it's closed (sensor state is not 'on' OR no sensor assigned)
            const isClosed = (item.type === 'door' && (!item.sensor || this.hass.states[item.sensor]?.state !== 'on'));
            if (isClosed) {
                const angle = (item.r || 0) * Math.PI / 180;
                const halfW = (item.w || 50) / 2;
                obstacles.push({
                    p1: { x: item.x - Math.cos(angle) * halfW, y: item.y - Math.sin(angle) * halfW },
                    p2: { x: item.x + Math.cos(angle) * halfW, y: item.y + Math.sin(angle) * halfW }
                });
            }
        });

        this._heatmap.setSensors(this._sensors);
        this._heatmap.setObstacles(obstacles);

        // Pass hass correctly
        this._heatmap.update(this.hass, this.config.entities, this.config.floorplan, this.config);
        this._heatmap.render(800, 450, this.config.temp_min || 15, this.config.temp_max || 30);
        this._draw();
    }

    _getBackgroundImage(url) {
        if (!this._imgCache) this._imgCache = {};
        if (!this._imgCache[url]) {
            const img = new Image();
            img.src = url;
            img.onload = () => this._draw();
            this._imgCache[url] = img;
        }
        return this._imgCache[url];
    }

    _draw() {
        if (!this._ctx || !this.config || !this._heatmap) return;
        const canvas = this._ctx.canvas;
        this._ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Standardize coordinate system to 800x450 while drawing
        this._ctx.save();
        this._ctx.scale(canvas.width / 800, canvas.height / 450);

        // Background Image (Render only if the main Canvas is fully initialized)
        if (this.config.background_image) {
            const img = this._getBackgroundImage(this.config.background_image);
            if (img.complete) {
                this._ctx.drawImage(img, 0, 0, 800, 450);
            }
        }

        // Draw Heatmap from Engine with Clipping (to prevent leaking)
        const rooms = this.config.floorplan?.rooms || [];
        const containers = (this.config.floorplan?.furniture || []).filter(o => ['fridge', 'freezer', 'shower', 'bathtub', 'oven', 'pool'].includes(o.type?.toLowerCase()));

        if (this._heatmap && this._heatmapCanvas) {
            // 1. Draw Individual Rooms (Clipped)
            rooms.forEach(room => {
                this._ctx.save();
                this._ctx.beginPath();
                this._ctx.moveTo(room.points[0].x, room.points[0].y);
                for (let i = 1; i < room.points.length; i++) {
                    this._ctx.lineTo(room.points[i].x, room.points[i].y);
                }
                this._ctx.closePath();
                this._ctx.clip();

                this._ctx.filter = 'blur(40px)';
                this._ctx.globalAlpha = 0.8;
                this._ctx.drawImage(this._heatmapCanvas, 0, 0, 800, 450);
                this._ctx.restore();
            });

            // 2. Draw Appliances/Containers (Shape-Aware Clipping)
            containers.forEach(o => {
                this._ctx.save();
                this._ctx.translate(o.x, o.y);
                this._ctx.rotate((o.r || 0) * Math.PI / 180);

                // Use the precise silhouette for clipping
                this._geometry.getPathForType(o.type, o.w, o.h, {
                    shape: o.shape,
                    variant: o.variant,
                    style: o.style
                });
                this._ctx.clip();

                // Inverse transform to draw the heatmap correctly
                this._ctx.rotate(-(o.r || 0) * Math.PI / 180);
                this._ctx.translate(-o.x, -o.y);

                this._ctx.filter = 'blur(10px)';
                this._ctx.globalAlpha = 0.9;
                this._ctx.drawImage(this._heatmapCanvas, 0, 0, 800, 450);
                this._ctx.restore();
            });

            // 3. Draw Outdoor Heatmap (everything except rooms and containers)
            this._ctx.save();
            this._ctx.beginPath();
            this._ctx.rect(0, 0, 800, 450);
            rooms.forEach(room => {
                this._ctx.moveTo(room.points[0].x, room.points[0].y);
                for (let i = 1; i < room.points.length; i++) {
                    this._ctx.lineTo(room.points[i].x, room.points[i].y);
                }
                this._ctx.closePath();
            });
            containers.forEach(o => {
                this._ctx.rect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
            });
            // Use even-odd rule to clip everything EXCEPT these paths
            this._ctx.clip('evenodd');

            this._ctx.filter = 'blur(60px)'; // Softer outdoors
            this._ctx.globalAlpha = 0.6;
            this._ctx.drawImage(this._heatmapCanvas, 0, 0, 800, 450);
            this._ctx.restore();
        }

        const floorplan = this.config.floorplan || { rooms: [], furniture: [] };

        // Rooms
        floorplan.rooms.forEach(room => {
            this._geometry.drawRoom(room.points);

            // Draw Room Names
            if (this.config.show_room_names !== false && room.name) {
                const center = this._getCentroid(room.points);
                this._ctx.save();
                this._ctx.font = 'bold 12px Inter';
                this._ctx.textAlign = 'center';
                this._ctx.fillStyle = 'white';
                this._ctx.shadowBlur = 4;
                this._ctx.shadowColor = 'black';
                this._ctx.fillText(room.name, center.x, center.y);
                this._ctx.restore();
            }
        });

        // Furniture
        floorplan.furniture.forEach(item => {
            this._geometry.drawFurniture(item.type, item.x, item.y, item.w, item.h, {
                rotation: item.r,
                variant: item.variant,
                style: item.style,
                shape: item.shape,
                assetScale: this.config.asset_scale || 1.0
            });

            // No Labels in main card per user request
        });

        this._ctx.restore();
    }

    render() {
        const height = this.config?.height || 'auto';
        const aspectRatio = this.config?.aspect_ratio || '16 / 9';
        return html`
            <ha-card>
                <div class="container" style="height: ${height}; aspect-ratio: ${aspectRatio};">
                    <canvas id="heatmapCanvas"></canvas>
                    <canvas id="floorplanCanvas"></canvas>
                    <div class="ui-overlay"><div class="title">Floorplan Heatmap</div></div>
                </div>
            </ha-card>
        `;
    }

    static get styles() {
        return css`
            :host { display: block; border-radius: 12px; overflow: hidden; background: #111; min-height: 200px; }
            .container { width: 100%; aspect-ratio: 16/9; background: #111; position: relative; }
            canvas { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
            #heatmapCanvas { display: none; } /* Hide the buffer canvas, it's drawn onto floorplanCanvas */
            #floorplanCanvas { z-index: 5; }
            .ui-overlay { position: absolute; top: 0; left: 0; width: 100%; padding: 15px; display: flex; background: linear-gradient(to bottom, rgba(0,0,0,0.6), transparent); z-index: 10; pointer-events: none; }
            .title { color: white; font-weight: 600; font-family: 'Inter', sans-serif; text-shadow: 0 2px 4px rgba(0,0,0,0.5); font-size: 1.1rem; }
        `;
    }
}
customElements.define('floorplan-heatmap-card', FloorplanHeatmapCard);

window.customCards = window.customCards || [];
window.customCards.push({
    type: "floorplan-heatmap-card",
    name: "Floorplan Heatmap",
    preview: true,
    description: "A premium floorplan heatmap with physics.",
    documentationURL: "https://github.com/hacs/integration"
});
