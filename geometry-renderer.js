/**
 * Geometry Renderer
 * Handles drawing of rooms, walls, furniture, and assets.
 */

export class GeometryRenderer {
    constructor(ctx) {
        this.ctx = ctx;
        this._imageCache = new Map();
    }

    drawBackgroundImage(url, width, height) {
        if (!url) return;

        let img = this._imageCache.get(url);
        if (!img) {
            img = new Image();
            img.src = url;
            img.onload = () => {
                this._imageCache.set(url, img);
                // The parent will trigger a redraw on its own update loop
            };
            this._imageCache.set(url, 'loading');
        }

        if (img instanceof HTMLImageElement && img.complete) {
            this.ctx.save();
            this.ctx.globalAlpha = 0.5; // Slight transparency for easier editing
            this.ctx.drawImage(img, 0, 0, width, height);
            this.ctx.restore();
        }
    }

    drawRoom(points, options = {}) {
        if (points.length < 3) return;

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            this.ctx.lineTo(points[i].x, points[i].y);
        }
        this.ctx.closePath();

        // Room stroke (Walls)
        this.ctx.strokeStyle = options.wallColor || 'rgba(255, 255, 255, 0.8)';
        this.ctx.lineWidth = options.wallWidth || 4;
        this.ctx.lineJoin = 'round';
        this.ctx.stroke();

        // Subtle room fill to distinguish from background
        this.ctx.fillStyle = options.fillColor || 'rgba(255, 255, 255, 0.05)';
        this.ctx.fill();
        this.ctx.restore();
    }

    drawFurniture(type, x, y, w, h, options = {}) {
        const assetScale = options.assetScale || 1.0;
        const width = (w || (options.w || 50)) * assetScale;
        const height = (h || (options.h || 50)) * assetScale;
        const rotation = options.rotation || 0;
        const selected = options.selected || false;

        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(rotation * Math.PI / 180);

        if (selected) {
            this.ctx.save();
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = '#007aff';
            this.ctx.strokeStyle = '#007aff';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(-width / 2 - 5, -height / 2 - 5, width + 10, height + 10);
            this.ctx.restore();
        }

        switch (type.toUpperCase()) {
            case 'BED': this._drawBed(width, height, options); break;
            case 'SOFA': this._drawSofa(width, height, options); break;
            case 'TABLE': this._drawTable(width, height, options); break;
            case 'CHAIR': this._drawChair(width, height, options); break;
            case 'BENCH': this._drawBench(width, height, options); break;
            case 'DESK': this._drawDesk(width, height, options); break;
            case 'FRIDGE': this._drawFridge(width, height, options); break;
            case 'FREEZER': this._drawFreezer(width, height, options); break;
            case 'MICROWAVE': this._drawMicrowave(width, height, options); break;
            case 'DOOR': this._drawDoor(width, height, options); break;
            case 'WINDOW': this._drawWindow(width, height, options); break;
            case 'PLANT': this._drawPlant(width, height, options); break;
            case 'SHOWER': this._drawShower(width, height, options); break;
            case 'TOILET': this._drawToilet(width, height, options); break;
            case 'SINK': this._drawSink(width, height, options); break;
            case 'OVEN': this._drawOven(width, height, options); break;
            case 'DISHWASHER': this._drawDishwasher(width, height, options); break;
            case 'RANGEHOOD': this._drawRangehood(width, height, options); break;
            case 'HOT_WATER_CYLINDER': this._drawCylinder(width, height, options); break;
            case 'TV': this._drawTV(width, height, options); break;
            case 'SIM_RIG': this._drawSimRig(width, height, options); break;
            case 'PROJECTOR': this._drawProjector(width, height, options); break;
            case 'BOOKSHELF': this._drawBookshelf(width, height, options); break;
            case 'BEDSIDE_TABLE': this._drawBedside(width, height, options); break;
            case 'CLOTH_RACK': this._drawClothRack(width, height, options); break;
            case 'CAR': this._drawCar(width, height, options); break;
            case 'FIREPLACE': this._drawFireplace(width, height, options); break;
            case 'WASHING_MACHINE': this._drawLaundry(width, height, 'wash'); break;
            case 'DRYER': this._drawLaundry(width, height, 'dry'); break;
            case 'WARDROBE': this._drawStorage(width, height, 'wardrobe'); break;
            case 'CHEST_OF_DRAWERS': this._drawStorage(width, height, 'drawers'); break;
            case 'ARMCHAIR': this._drawArmchair(width, height, options); break;
            case 'PIANO': this._drawPiano(width, height, options); break;
            case 'SIDEBOARD': this._drawStorage(width, height, 'sideboard'); break;
            case 'COFFEE_TABLE': this._drawTable(width, height, { ...options, shape: 'round' }); break;
            case 'BATHTUB': this._drawBathtub(width, height, options); break;
            case 'BBQ': this._drawBBQ(width, height, options); break;
            case 'PATIO_TABLE': this._drawTable(width, height, { ...options, shape: 'round' }); break;
            case 'POOL': this._drawPool(width, height, options); break;
            case 'TREADMILL': this._drawGym(width, height, 'treadmill'); break;
            case 'WORKBENCH': this._drawWorkbench(width, height, options); break;
            case 'DINING_TABLE': this._drawTable(width, height, options); break;
            case 'CABINETS': this._drawStorage(width, height, 'cabinets'); break;
            case 'WORKTOP': this._drawWorktop(width, height, options); break;
            default:
                this.ctx.strokeStyle = 'white';
                this.ctx.strokeRect(-width / 2, -height / 2, width, height);
        }
        this.ctx.restore();
    }

    _drawChair(w, h, options = {}) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this._roundRect(-w / 2, -h / 2, w, h, 5);
        this.ctx.fill();
        this.ctx.stroke();
    }

    _drawDoor(w, h, options = {}) {
        const style = options.style || 'swing-right';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.lineWidth = 3;

        if (style === 'sliding') {
            // Horizontal line with arrow
            this.ctx.beginPath();
            this.ctx.moveTo(-w / 2, 0);
            this.ctx.lineTo(w / 2, 0);
            this.ctx.stroke();
            // Arrowheads
            this.ctx.beginPath();
            this.ctx.moveTo(-w / 2 + 10, -5); this.ctx.lineTo(-w / 2, 0); this.ctx.lineTo(-w / 2 + 10, 5);
            this.ctx.moveTo(w / 2 - 10, -5); this.ctx.lineTo(w / 2, 0); this.ctx.lineTo(w / 2 - 10, 5);
            this.ctx.stroke();
            return;
        }

        if (style === 'bifold') {
            this.ctx.beginPath();
            this.ctx.moveTo(-w / 2, h / 2);
            this.ctx.lineTo(-w / 4, -h / 2);
            this.ctx.lineTo(0, h / 2);
            this.ctx.stroke();
            return;
        }

        // Standard swing
        const isLeft = style === 'swing-left';
        if (isLeft) {
            // Leaf
            this.ctx.beginPath();
            this.ctx.moveTo(-w / 2, h / 2);
            this.ctx.lineTo(-w / 2, h / 2 - w);
            this.ctx.stroke();

            // Swing
            this.ctx.setLineDash([2, 4]);
            this.ctx.beginPath();
            this.ctx.arc(-w / 2, h / 2, w, -Math.PI / 2, 0);
            this.ctx.stroke();
        } else {
            // Leaf
            this.ctx.beginPath();
            this.ctx.moveTo(w / 2, h / 2);
            this.ctx.lineTo(w / 2, h / 2 - w);
            this.ctx.stroke();

            // Swing
            this.ctx.setLineDash([2, 4]);
            this.ctx.beginPath();
            this.ctx.arc(w / 2, h / 2, w, Math.PI, Math.PI * 1.5);
            this.ctx.stroke();
        }
        this.ctx.setLineDash([]);
    }

    _drawWindow(w, h) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        this.ctx.lineWidth = 3;

        // Solid wall-like box for window
        this.ctx.fillRect(-w / 2, -h / 2, w, h);
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);

        // Inner glass lines
        this.ctx.beginPath();
        this.ctx.moveTo(-w / 2 + 5, 0);
        this.ctx.lineTo(w / 2 - 5, 0);
        this.ctx.stroke();
    }

    _drawPlant(w, h) {
        this.ctx.fillStyle = 'rgba(100, 255, 100, 0.15)';
        this.ctx.strokeStyle = 'rgba(100, 255, 100, 0.3)';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();
        // Leaves
        for (let i = 0; i < 5; i++) {
            this.ctx.rotate(Math.PI * 2 / 5);
            this.ctx.beginPath();
            this.ctx.ellipse(w / 4, 0, w / 4, w / 12, 0, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    _drawBed(w, h, options = {}) {
        const variant = options.variant || 'queen';
        let width = w, height = h;
        if (variant === 'single') { width = w * 0.7; height = h * 0.9; }
        if (variant === 'king') { width = w * 1.2; height = h; }

        const pillowSize = variant === 'single' ? width * 0.6 : width * 0.35;

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.lineWidth = 2;

        this._roundRect(-width / 2, -height / 2, width, height, 8);
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        if (variant === 'single') {
            this._roundRect(-pillowSize / 2, -height / 2 + 10, pillowSize, height / 5, 4);
        } else {
            this._roundRect(-width / 2 + 10, -height / 2 + 10, pillowSize, height / 5, 4);
            this._roundRect(width / 2 - pillowSize - 10, -height / 2 + 10, pillowSize, height / 5, 4);
        }
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.beginPath();
        this.ctx.moveTo(-width / 2 + 5, -height / 2 + height / 3);
        this.ctx.lineTo(width / 2 - 5, -height / 2 + height / 3);
        this.ctx.stroke();
    }

    _drawSofa(w, h, options = {}) {
        const style = options.style || 'straight';
        const armWidth = 15;
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';

        if (style === 'L-shape') {
            // Main horizontal part
            this._roundRect(-w / 2, -h / 2, w, h / 2, 8);
            this.ctx.fill();
            this.ctx.stroke();
            // Vertical return
            this._roundRect(w / 2 - h, -h / 2, h, w / 1.5, 8);
            this.ctx.fill();
            this.ctx.stroke();
        } else {
            // Main body
            this._roundRect(-w / 2, -h / 2, w, h, 12);
            this.ctx.fill();
            this.ctx.stroke();

            // Armrests
            this._roundRect(-w / 2, -h / 2, armWidth, h, 5);
            this._roundRect(w / 2 - armWidth, -h / 2, armWidth, h, 5);
            this.ctx.stroke();

            // Backrest
            this._roundRect(-w / 2 + armWidth, -h / 2, w - armWidth * 2, h / 3, 5);
            this.ctx.stroke();

            // Cushions
            this.ctx.beginPath();
            this.ctx.moveTo(0, -h / 2 + h / 3);
            this.ctx.lineTo(0, h / 2);
            this.ctx.stroke();
        }
    }

    _drawTable(w, h, options = {}) {
        const shape = options.shape || 'square';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';

        if (shape === 'round') {
            this.ctx.beginPath();
            this.ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();
        } else {
            this._roundRect(-w / 2, -h / 2, w, h, 4);
            this.ctx.fill();
            this.ctx.stroke();
        }
    }

    _drawBench(w, h) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this._roundRect(-w / 2, -h / 2, w, h, 5);
        this.ctx.fill();
        this.ctx.stroke();
        // Slats
        for (let i = -w / 2 + 15; i < w / 2 - 10; i += 20) {
            this.ctx.strokeRect(i, -h / 2 + 5, 10, h - 10);
        }
    }

    _drawDesk(w, h, options = {}) {
        const variant = options.variant || 'medium';
        let width = w, height = h;
        if (variant === 'small') { width = w * 0.8; height = h * 0.8; }
        if (variant === 'large') { width = w * 1.5; height = h * 1.1; }

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this._roundRect(-width / 2, -height / 2, width, height, 4);
        this.ctx.fill();
        this.ctx.stroke();

        // Monitor
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.beginPath();
        this.ctx.moveTo(-width / 3, -height / 2 + 8);
        this.ctx.lineTo(width / 3, -height / 2 + 8);
        this.ctx.lineWidth = 4;
        this.ctx.stroke();

        if (variant === 'large') {
            // Second monitor for large desk
            this.ctx.beginPath();
            this.ctx.moveTo(-width / 3, -height / 2 + 15);
            this.ctx.lineTo(width / 3, -height / 2 + 15);
            this.ctx.stroke();
        }

        // Chair space (visual hint)
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(0, height / 2, width / 4, Math.PI, 0);
        this.ctx.stroke();
    }

    _drawFridge(w, h) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        this._roundRect(-w / 2, -h / 2, w, h, 4);
        this.ctx.fill();
        this.ctx.stroke();
        // Handle
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(w / 3, -h / 4);
        this.ctx.lineTo(w / 3, h / 4);
        this.ctx.stroke();
    }

    _drawMicrowave(w, h) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this._roundRect(-w / 2, -h / 2, w, h, 3);
        this.ctx.fill();
        this.ctx.stroke();
        // Window
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.fillRect(-w / 2 + 5, -h / 2 + 5, w * 0.6, h - 10);
        // Buttons area
        this.ctx.strokeRect(w / 6, -h / 2 + 5, w / 4, h - 10);
    }

    _drawFreezer(w, h) {
        this.ctx.fillStyle = 'rgba(200, 240, 255, 0.15)';
        this.ctx.strokeStyle = 'rgba(200, 240, 255, 0.5)';
        this._roundRect(-w / 2, -h / 2, w, h, 4);
        this.ctx.fill();
        this.ctx.stroke();

        // Snowflake-like icon detail
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            this.ctx.rotate(Math.PI / 4);
            this.ctx.moveTo(-w / 6, 0);
            this.ctx.lineTo(w / 6, 0);
        }
        this.ctx.stroke();

        // Handle
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(-w / 3, -h / 4);
        this.ctx.lineTo(-w / 3, h / 4);
        this.ctx.stroke();
    }

    _drawShower(w, h) {
        this.ctx.fillStyle = 'rgba(200, 230, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        this.ctx.fill();

        // Enclosure lines
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(-w / 2, -h / 2);
        this.ctx.lineTo(w / 2, h / 2);
        this.ctx.moveTo(w / 2, -h / 2);
        this.ctx.lineTo(-w / 2, h / 2);
        this.ctx.stroke();

        // Drain
        this.ctx.beginPath();
        this.ctx.arc(0, 0, w / 10, 0, Math.PI * 2);
        this.ctx.stroke();
    }

    _drawToilet(w, h) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        // Tank
        this.ctx.strokeRect(-w / 2, -h / 2, w, h / 3);
        // Bowl
        this.ctx.beginPath();
        this.ctx.ellipse(0, h / 6, w * 0.4, h * 0.3, 0, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.fill();
    }

    _drawSink(w, h) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        // Bowl
        this.ctx.beginPath();
        this.ctx.ellipse(0, 0, w * 0.4, h * 0.4, 0, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.fill();
        // Tap
        this.ctx.beginPath();
        this.ctx.arc(0, -h * 0.35, w / 12, 0, Math.PI * 2);
        this.ctx.stroke();
    }

    _drawOven(w, h) {
        this.ctx.fillStyle = 'rgba(100, 100, 100, 0.2)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Glass front
        this.ctx.fillStyle = 'rgba(50, 50, 50, 0.5)';
        this.ctx.fillRect(-w / 2 + 5, -h / 2 + 10, w - 10, h - 20);
        // Burners (4 circles)
        const br = w / 8;
        this.ctx.beginPath();
        this.ctx.arc(-w / 4, -h / 4, br, 0, Math.PI * 2);
        this.ctx.arc(w / 4, -h / 4, br, 0, Math.PI * 2);
        this.ctx.arc(-w / 4, h / 4, br, 0, Math.PI * 2);
        this.ctx.arc(w / 4, h / 4, br, 0, Math.PI * 2);
        this.ctx.stroke();
    }

    _drawDishwasher(w, h) {
        this.ctx.fillStyle = 'rgba(200, 200, 200, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Top panel
        this.ctx.strokeRect(-w / 2, -h / 2, w, h / 4);
        // Buttons
        for (let i = 0; i < 3; i++) {
            this.ctx.beginPath();
            this.ctx.arc(-w / 3 + i * w / 3, -h / 2 + h / 8, 2, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    _drawRangehood(w, h) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.beginPath();
        this.ctx.moveTo(-w / 2, h / 2);
        this.ctx.lineTo(-w / 4, -h / 2);
        this.ctx.lineTo(w / 4, -h / 2);
        this.ctx.lineTo(w / 2, h / 2);
        this.ctx.closePath();
        this.ctx.stroke();
        // Filters
        this.ctx.strokeRect(-w / 4, -h / 4, w / 2, h / 2);
    }

    _drawCylinder(w, h) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
        this.ctx.stroke();
        // Pipes
        this.ctx.beginPath();
        this.ctx.moveTo(-w / 4, -w / 6);
        this.ctx.lineTo(-w / 4, -w / 2);
        this.ctx.moveTo(w / 4, -w / 6);
        this.ctx.lineTo(w / 4, -w / 2);
        this.ctx.stroke();
    }

    _drawTV(w, h) {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.strokeStyle = 'gray';
        this.ctx.fillRect(-w / 2, -h / 2, w, h);
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Reflection
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.beginPath();
        this.ctx.moveTo(-w / 2, -h / 2);
        this.ctx.lineTo(w / 2, -h / 2);
        this.ctx.lineTo(-w / 2, h / 2);
        this.ctx.fill();
    }

    _drawBookshelf(w, h) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Vertical dividers (books)
        for (let i = -w / 2 + 10; i < w / 2; i += 8) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, -h / 2 + 5);
            this.ctx.lineTo(i, h / 2 - 5);
            this.ctx.stroke();
        }
    }

    _drawTable(w, h, options) {
        this.ctx.fillStyle = 'rgba(255, 215, 150, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        if (options.shape === 'round') {
            this.ctx.beginPath();
            this.ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();
        } else {
            this._roundRect(-w / 2, -h / 2, w, h, 5);
            this.ctx.fill();
            this.ctx.stroke();
        }
    }

    _drawArmchair(w, h) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        // Back
        this._roundRect(-w / 2, -h / 2, w, h / 3, 5);
        // Seat
        this._roundRect(-w / 2 + 5, -h / 6, w - 10, h * 0.6, 5);
        // Arms
        this._roundRect(-w / 2, -h / 6, 10, h * 0.6, 3);
        this._roundRect(w / 2 - 10, -h / 6, 10, h * 0.6, 3);
        this.ctx.fill();
        this.ctx.stroke();
    }

    _drawLaundry(w, h, type) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Circle window
        this.ctx.beginPath();
        this.ctx.arc(0, 0, w / 3, 0, Math.PI * 2);
        this.ctx.stroke();
        if (type === 'dry') {
            // Internal lines for dryer
            this.ctx.beginPath();
            this.ctx.moveTo(-w / 4, -w / 4);
            this.ctx.lineTo(w / 4, w / 4);
            this.ctx.stroke();
        }
    }

    _drawStorage(w, h, type) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        if (type === 'wardrobe') {
            // Hanging bar
            this.ctx.beginPath();
            this.ctx.moveTo(-w / 2 + 5, 0);
            this.ctx.lineTo(w / 2 - 5, 0);
            this.ctx.stroke();
        } else {
            // Handle lines for drawers/cabinets
            this.ctx.beginPath();
            this.ctx.moveTo(-w / 4, h / 2 - 5);
            this.ctx.lineTo(w / 4, h / 2 - 5);
            this.ctx.stroke();
        }
    }

    _drawPiano(w, h) {
        this.ctx.fillStyle = 'rgba(20, 20, 20, 0.9)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.fillRect(-w / 2, -h / 2, w, h);
        // Keys
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(-w / 2, h / 2 - 10, w, 10);
        for (let i = -w / 2; i < w / 2; i += 5) {
            this.ctx.strokeRect(i, h / 2 - 10, 5, 10);
        }
    }

    _drawBathtub(w, h) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this._roundRect(-w / 2, -h / 2, w, h, 20);
        this.ctx.stroke();
        // Inner oval
        this.ctx.beginPath();
        this.ctx.ellipse(0, 0, w * 0.4, h * 0.35, 0, 0, Math.PI * 2);
        this.ctx.stroke();
    }

    _drawBBQ(w, h) {
        this.ctx.fillStyle = 'rgba(50, 50, 50, 0.6)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this._roundRect(-w / 2, -h / 2, w, h, 5);
        this.ctx.fill();
        this.ctx.stroke();
        // Grill lines
        for (let i = -w / 2 + 10; i < w / 2; i += 10) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, -h / 2 + 5);
            this.ctx.lineTo(i, h / 2 - 5);
            this.ctx.stroke();
        }
    }

    _drawPool(w, h, options = {}) {
        this.ctx.fillStyle = 'rgba(0, 150, 255, 0.3)';
        this.ctx.strokeStyle = 'rgba(200, 240, 255, 0.6)';

        if (options.shape === 'kidney') {
            this.ctx.beginPath();
            // Kidney shape using cubic beziers
            this.ctx.moveTo(-w / 4, -h / 2);
            this.ctx.bezierCurveTo(w / 2, -h / 2, w / 2, h / 2, -w / 4, h / 2);
            this.ctx.bezierCurveTo(-w / 2, h / 2, -w / 2, -h / 2, -w / 4, -h / 2);
            this.ctx.fill();
            this.ctx.stroke();
        } else {
            this._roundRect(-w / 2, -h / 2, w, h, 10); // Less rounded as requested
            this.ctx.fill();
            this.ctx.stroke();
        }
    }

    /**
     * Returns a path for clipping/containment based on object type
     */
    getPathForType(type, w, h, options = {}) {
        this.ctx.beginPath();
        const t = (type || '').toUpperCase();

        if (t === 'POOL' && options.shape === 'kidney') {
            this.ctx.moveTo(-w / 4, -h / 2);
            this.ctx.bezierCurveTo(w / 2, -h / 2, w / 2, h / 2, -w / 4, h / 2);
            this.ctx.bezierCurveTo(-w / 2, h / 2, -w / 2, -h / 2, -w / 4, -h / 2);
        } else if ((t === 'TABLE' || t === 'PATIO_TABLE' || t === 'COFFEE_TABLE') && options.shape === 'round') {
            this.ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
        } else if (t === 'HOT_WATER_CYLINDER') {
            this.ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
        } else if (t === 'BATHTUB') {
            this.ctx.ellipse(0, 0, w * 0.4, h * 0.35, 0, 0, Math.PI * 2);
        } else if (t === 'FRIDGE' || t === 'FREEZER' || t === 'OVEN' || t === 'SHOWER') {
            this._roundRect(-w / 2, -h / 2, w, h, 5); // Match drawing
        } else {
            this.ctx.rect(-w / 2, -h / 2, w, h);
        }
        this.ctx.closePath();
        return this.ctx;
    }

    _drawGym(w, h, type) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        if (type === 'treadmill') {
            this.ctx.fillStyle = 'rgba(50, 50, 50, 0.3)';
            this.ctx.fillRect(-w / 2 + 5, -h / 2 + 10, w - 10, h - 20);
            // Console
            this.ctx.strokeRect(-w / 2, -h / 2, w, h / 5);
        }
    }

    _drawWorkbench(w, h) {
        this.ctx.fillStyle = 'rgba(150, 100, 50, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Vice
        this.ctx.strokeRect(-w / 2, -h / 4, 10, h / 2);
    }

    _drawWorktop(w, h) {
        this.ctx.fillStyle = 'rgba(200, 200, 200, 0.05)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Texture
        for (let i = 0; i < 20; i++) {
            const rx = Math.random() * w - w / 2;
            const ry = Math.random() * h - h / 2;
            this.ctx.strokeRect(rx, ry, 1, 1);
        }
    }

    _drawCar(w, h) {
        this.ctx.fillStyle = 'rgba(100, 150, 255, 0.1)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        // Body
        this._roundRect(-w / 2, -h / 2, w, h, 15);
        this.ctx.stroke();
        // Windshield
        this.ctx.strokeRect(-w / 2 + 5, -h / 4, w - 10, h / 2);
        // Wheels
        const ww = w / 4; const wh = h / 10;
        this.ctx.strokeRect(-w / 2 - 2, -h / 2 + 20, 2, wh * 2);
        this.ctx.strokeRect(w / 2, -h / 2 + 20, 2, wh * 2);
        this.ctx.strokeRect(-w / 2 - 2, h / 2 - 20 - wh * 2, 2, wh * 2);
        this.ctx.strokeRect(w / 2, h / 2 - 20 - wh * 2, 2, wh * 2);
    }

    _drawFireplace(w, h) {
        this.ctx.fillStyle = 'rgba(100, 50, 0, 0.2)';
        this.ctx.strokeStyle = 'rgba(255, 100, 0, 0.6)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Hearth
        this.ctx.fillStyle = 'rgba(255, 100, 0, 0.2)';
        this.ctx.beginPath();
        this.ctx.moveTo(-w / 3, h / 2);
        this.ctx.lineTo(0, -h / 2);
        this.ctx.lineTo(w / 3, h / 2);
        this.ctx.fill();
    }

    _drawSimRig(w, h) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        // Frame
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Seat
        this.ctx.fillStyle = 'rgba(50, 50, 50, 0.4)';
        this._roundRect(-w / 2 + 5, h / 4, w - 10, h / 4, 5);
        this.ctx.fill();
        this.ctx.stroke();
        // Steering wheel
        this.ctx.beginPath();
        this.ctx.arc(0, -h / 4, w / 4, 0, Math.PI * 2);
        this.ctx.stroke();
    }

    _drawProjector(w, h) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        // Lens
        this.ctx.beginPath();
        this.ctx.arc(w / 4, 0, w / 6, 0, Math.PI * 2);
        this.ctx.stroke();
    }

    _drawBedside(w, h) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.strokeRect(-w / 2, -h / 2, w, h);
        this.ctx.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
    }

    _drawClothRack(w, h) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.beginPath();
        this.ctx.moveTo(-w / 2, 0);
        this.ctx.lineTo(w / 2, 0);
        this.ctx.stroke();
        // Hangers
        for (let i = -w / 2 + 10; i < w / 2; i += 15) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, -10);
            this.ctx.lineTo(i, 10);
            this.ctx.stroke();
        }
    }

    _roundRect(x, y, w, h, r) {
        if (w < 2 * r) r = w / 2;
        if (h < 2 * r) r = h / 2;
        this.ctx.beginPath();
        this.ctx.moveTo(x + r, y);
        this.ctx.arcTo(x + w, y, x + w, y + h, r);
        this.ctx.arcTo(x + w, y + h, x, y + h, r);
        this.ctx.arcTo(x, y + h, x, y, r);
        this.ctx.arcTo(x, y, x + w, y, r);
        this.ctx.closePath();
    }
}
