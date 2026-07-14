/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { VoxelData } from '../types';
import { COLORS, CONFIG } from './voxelConstants';

// Helper to prevent overlapping voxels
function setBlock(map: Map<string, VoxelData>, x: number, y: number, z: number, color: number, part?: string) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    const key = `${rx},${ry},${rz}`;
    map.set(key, { x: rx, y: ry, z: rz, color, part });
}

function generateSphere(map: Map<string, VoxelData>, cx: number, cy: number, cz: number, r: number, col: number, sy = 1, part?: string) {
    const r2 = r * r;
    const xMin = Math.floor(cx - r);
    const xMax = Math.ceil(cx + r);
    const yMin = Math.floor(cy - r * sy);
    const yMax = Math.ceil(cy + r * sy);
    const zMin = Math.floor(cz - r);
    const zMax = Math.ceil(cz + r);

    for (let x = xMin; x <= xMax; x++) {
        for (let y = yMin; y <= yMax; y++) {
            for (let z = zMin; z <= zMax; z++) {
                const dx = x - cx;
                const dy = (y - cy) / sy;
                const dz = z - cz;
                if (dx * dx + dy * dy + dz * dz <= r2) {
                    setBlock(map, x, y, z, col, part);
                }
            }
        }
    }
}

function generateBox(map: Map<string, VoxelData>, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, col: number) {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    const minZ = Math.min(z1, z2);
    const maxZ = Math.max(z1, z2);

    for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
            for (let z = minZ; z <= maxZ; z++) {
                setBlock(map, x, y, z, col);
            }
        }
    }
}

function generateCylinder(map: Map<string, VoxelData>, cx: number, cy: number, cz: number, r: number, h: number, col: number, axis: 'x' | 'y' | 'z' = 'y') {
    const halfH = h / 2;
    const r2 = r * r;

    if (axis === 'y') {
        const yMin = Math.floor(cy - halfH);
        const yMax = Math.ceil(cy + halfH);
        const xMin = Math.floor(cx - r);
        const xMax = Math.ceil(cx + r);
        const zMin = Math.floor(cz - r);
        const zMax = Math.ceil(cz + r);

        for (let y = yMin; y <= yMax; y++) {
            for (let x = xMin; x <= xMax; x++) {
                for (let z = zMin; z <= zMax; z++) {
                    const dx = x - cx;
                    const dz = z - cz;
                    if (dx * dx + dz * dz <= r2) {
                        setBlock(map, x, y, z, col);
                    }
                }
            }
        }
    } else if (axis === 'z') {
        const zMin = Math.floor(cz - halfH);
        const zMax = Math.ceil(cz + halfH);
        const xMin = Math.floor(cx - r);
        const xMax = Math.ceil(cx + r);
        const yMin = Math.floor(cy - r);
        const yMax = Math.ceil(cy + r);

        for (let z = zMin; z <= zMax; z++) {
            for (let x = xMin; x <= xMax; x++) {
                for (let y = yMin; y <= yMax; y++) {
                    const dx = x - cx;
                    const dy = y - cy;
                    if (dx * dx + dy * dy <= r2) {
                        setBlock(map, x, y, z, col);
                    }
                }
            }
        }
    } else if (axis === 'x') {
        const xMin = Math.floor(cx - halfH);
        const xMax = Math.ceil(cx + halfH);
        const yMin = Math.floor(cy - r);
        const yMax = Math.ceil(cy + r);
        const zMin = Math.floor(cz - r);
        const zMax = Math.ceil(cz + r);

        for (let x = xMin; x <= xMax; x++) {
            for (let y = yMin; y <= yMax; y++) {
                for (let z = zMin; z <= zMax; z++) {
                    const dy = y - cy;
                    const dz = z - cz;
                    if (dy * dy + dz * dz <= r2) {
                        setBlock(map, x, y, z, col);
                    }
                }
            }
        }
    }
}

export const Generators = {
    Eagle: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        // Branch
        for (let x = -8; x < 8; x++) {
            const y = Math.sin(x * 0.2) * 1.5;
            const z = Math.cos(x * 0.1) * 1.5;
            generateSphere(map, x, y, z, 1.8, COLORS.WOOD);
            if (Math.random() > 0.7) generateSphere(map, x, y + 2, z + (Math.random() - 0.5) * 3, 1.5, COLORS.GREEN);
        }
        // Body
        const EX = 0, EY = 2, EZ = 2;
        generateSphere(map, EX, EY + 6, EZ, 4.5, COLORS.DARK, 1.4);
        // Chest
        for (let x = EX - 2; x <= EX + 2; x++) for (let y = EY + 4; y <= EY + 9; y++) setBlock(map, x, y, EZ + 3, COLORS.LIGHT);
        // Wings (Rough approximation)
        for (let x of [-4, -3, 3, 4]) for (let y = EY + 4; y <= EY + 10; y++) for (let z = EZ - 2; z <= EZ + 3; z++) setBlock(map, x, y, z, COLORS.DARK);
        // Tail
        for (let x = EX - 2; x <= EX + 2; x++) for (let y = EY; y <= EY + 4; y++) for (let z = EZ - 5; z <= EZ - 3; z++) setBlock(map, x, y, z, COLORS.WHITE);
        // Head
        const HY = EY + 12, HZ = EZ + 1;
        generateSphere(map, EX, HY, HZ, 2.8, COLORS.WHITE);
        generateSphere(map, EX, HY - 2, HZ, 2.5, COLORS.WHITE);
        // Talons
        [[-2, 0], [-2, 1], [2, 0], [2, 1]].forEach(o => setBlock(map, EX + o[0], EY + o[1], EZ, COLORS.TALON));
        // Beak
        [[0, 1], [0, 2], [1, 1], [-1, 1]].forEach(o => setBlock(map, EX + o[0], HY, HZ + 2 + o[1], COLORS.GOLD));
        setBlock(map, EX, HY - 1, HZ + 3, COLORS.GOLD);
        // Eyes
        [[-1.5, COLORS.BLACK], [1.5, COLORS.BLACK]].forEach(o => setBlock(map, EX + o[0], HY + 0.5, HZ + 1.5, o[1]));
        [[-1.5, COLORS.WHITE], [1.5, COLORS.WHITE]].forEach(o => setBlock(map, EX + o[0], HY + 1.5, HZ + 1.5, o[1]));

        return Array.from(map.values());
    },

    Cat: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const CY = CONFIG.FLOOR_Y + 1; const CX = 0, CZ = 0;
        // Paws
        generateSphere(map, CX - 3, CY + 2, CZ, 2.2, COLORS.DARK, 1.2);
        generateSphere(map, CX + 3, CY + 2, CZ, 2.2, COLORS.DARK, 1.2);
        // Body
        for (let y = 0; y < 7; y++) {
            const r = 3.5 - (y * 0.2);
            generateSphere(map, CX, CY + 2 + y, CZ, r, COLORS.DARK);
            generateSphere(map, CX, CY + 2 + y, CZ + 2, r * 0.6, COLORS.WHITE);
        }
        // Legs
        for (let y = 0; y < 5; y++) {
            setBlock(map, CX - 1.5, CY + y, CZ + 3, COLORS.WHITE); setBlock(map, CX + 1.5, CY + y, CZ + 3, COLORS.WHITE);
            setBlock(map, CX - 1.5, CY + y, CZ + 2, COLORS.WHITE); setBlock(map, CX + 1.5, CY + y, CZ + 2, COLORS.WHITE);
        }
        // Head
        const CHY = CY + 9;
        generateSphere(map, CX, CHY, CZ, 3.2, COLORS.LIGHT, 0.8);
        // Ears
        [[-2, 1], [2, 1]].forEach(side => {
            setBlock(map, CX + side[0], CHY + 3, CZ, COLORS.DARK); setBlock(map, CX + side[0] * 0.8, CHY + 3, CZ + 1, COLORS.WHITE);
            setBlock(map, CX + side[0], CHY + 4, CZ, COLORS.DARK);
        });
        // Tail
        for (let i = 0; i < 12; i++) {
            const a = i * 0.3, tx = Math.cos(a) * 4.5, tz = Math.sin(a) * 4.5;
            if (tz > -2) { setBlock(map, CX + tx, CY, CZ + tz, COLORS.DARK); setBlock(map, CX + tx, CY + 1, CZ + tz, COLORS.DARK); }
        }
        // Face
        setBlock(map, CX - 1, CHY + 0.5, CZ + 2.5, COLORS.GOLD); setBlock(map, CX + 1, CHY + 0.5, CZ + 2.5, COLORS.GOLD);
        setBlock(map, CX - 1, CHY + 0.5, CZ + 3, COLORS.BLACK); setBlock(map, CX + 1, CHY + 0.5, CZ + 3, COLORS.BLACK);
        setBlock(map, CX, CHY, CZ + 3, COLORS.TALON);
        return Array.from(map.values());
    },

    Rabbit: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const LOG_Y = CONFIG.FLOOR_Y + 2.5;
        const RX = 0, RZ = 0;
        // Log
        for (let x = -6; x <= 6; x++) {
            const radius = 2.8 + Math.sin(x * 0.5) * 0.2;
            generateSphere(map, x, LOG_Y, 0, radius, COLORS.DARK);
            if (x === -6 || x === 6) generateSphere(map, x, LOG_Y, 0, radius - 0.5, COLORS.WOOD);
            if (Math.random() > 0.8) setBlock(map, x, LOG_Y + radius, (Math.random() - 0.5) * 2, COLORS.GREEN);
        }
        // Body
        const BY = LOG_Y + 2.5;
        generateSphere(map, RX - 1.5, BY + 1.5, RZ - 1.5, 1.8, COLORS.WHITE);
        generateSphere(map, RX + 1.5, BY + 1.5, RZ - 1.5, 1.8, COLORS.WHITE);
        generateSphere(map, RX, BY + 2, RZ, 2.2, COLORS.WHITE, 0.8);
        generateSphere(map, RX, BY + 2.5, RZ + 1.5, 1.5, COLORS.WHITE);
        setBlock(map, RX - 1.2, BY, RZ + 2.2, COLORS.LIGHT); setBlock(map, RX + 1.2, BY, RZ + 2.2, COLORS.LIGHT);
        setBlock(map, RX - 2.2, BY, RZ - 0.5, COLORS.WHITE); setBlock(map, RX + 2.2, BY, RZ - 0.5, COLORS.WHITE);
        generateSphere(map, RX, BY + 1.5, RZ - 2.5, 1.0, COLORS.WHITE);
        // Head
        const HY = BY + 4.5; const HZ = RZ + 1;
        generateSphere(map, RX, HY, HZ, 1.7, COLORS.WHITE);
        generateSphere(map, RX - 1.1, HY - 0.5, HZ + 0.5, 1.0, COLORS.WHITE);
        generateSphere(map, RX + 1.1, HY - 0.5, HZ + 0.5, 1.0, COLORS.WHITE);
        // Ears
        for (let y = 0; y < 5; y++) {
            const curve = y * 0.2;
            setBlock(map, RX - 0.8, HY + 1.5 + y, HZ - curve, COLORS.WHITE); setBlock(map, RX - 1.2, HY + 1.5 + y, HZ - curve, COLORS.WHITE);
            setBlock(map, RX - 1.0, HY + 1.5 + y, HZ - curve + 0.5, COLORS.LIGHT);
            setBlock(map, RX + 0.8, HY + 1.5 + y, HZ - curve, COLORS.WHITE); setBlock(map, RX + 1.2, HY + 1.5 + y, HZ - curve, COLORS.WHITE);
            setBlock(map, RX + 1.0, HY + 1.5 + y, HZ - curve + 0.5, COLORS.LIGHT);
        }
        setBlock(map, RX - 0.8, HY + 0.2, HZ + 1.5, COLORS.BLACK); setBlock(map, RX + 0.8, HY + 0.2, HZ + 1.5, COLORS.BLACK);
        setBlock(map, RX, HY - 0.5, HZ + 1.8, COLORS.TALON);
        return Array.from(map.values());
    },

    Twins: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        function buildMiniEagle(offsetX: number, offsetZ: number, mirror: boolean) {
            // Branch
            for (let x = -5; x < 5; x++) {
                const y = Math.sin(x * 0.4) * 0.5;
                generateSphere(map, offsetX + x, y, offsetZ, 1.2, COLORS.WOOD);
                if (Math.random() > 0.8) generateSphere(map, offsetX + x, y + 1, offsetZ, 1, COLORS.GREEN);
            }
            const EX = offsetX, EY = 1.5, EZ = offsetZ;
            generateSphere(map, EX, EY + 4, EZ, 3.0, COLORS.DARK, 1.4);
            for (let x = EX - 1; x <= EX + 1; x++) for (let y = EY + 2; y <= EY + 6; y++) setBlock(map, x, y, EZ + 2, COLORS.LIGHT);
            for (let x = EX - 1; x <= EX + 1; x++) for (let y = EY + 2; y <= EY + 3; y++) setBlock(map, x, y, EZ - 3, COLORS.WHITE);
            for (let y = EY + 2; y <= EY + 6; y++) for (let z = EZ - 1; z <= EZ + 2; z++) { setBlock(map, EX - 3, y, z, COLORS.DARK); setBlock(map, EX + 3, y, z, COLORS.DARK); }
            const HY = EY + 8, HZ = EZ + 1;
            generateSphere(map, EX, HY, HZ, 2.0, COLORS.WHITE);
            setBlock(map, EX, HY, HZ + 2, COLORS.GOLD); setBlock(map, EX, HY - 0.5, HZ + 2, COLORS.GOLD);
            setBlock(map, EX - 1, HY + 0.5, HZ + 1, COLORS.BLACK); setBlock(map, EX + 1, HY + 0.5, HZ + 1, COLORS.BLACK);
            setBlock(map, EX - 1, EY, EZ, COLORS.TALON); setBlock(map, EX + 1, EY, EZ, COLORS.TALON);
        }
        buildMiniEagle(-10, 2, false);
        buildMiniEagle(10, -2, true);
        return Array.from(map.values());
    },

    Dog: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const DY = CONFIG.FLOOR_Y + 1; // -11
        // Paws & Legs
        [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([x, z]) => {
            generateCylinder(map, x, DY + 2, z, 1.2, 4, COLORS.BROWN, 'y');
            // White paws
            generateBox(map, x - 1, DY, z - 1, x + 1, DY + 1, z + 1, COLORS.WHITE);
        });
        // Body (golden brown torso)
        generateBox(map, -3, DY + 4, -4, 3, DY + 9, 4, COLORS.BROWN);
        // Collar (cute red band around neck)
        generateBox(map, -2.5, DY + 10, 2, 2.5, DY + 10, 3.5, COLORS.RED);
        // Head (golden brown head box)
        generateBox(map, -2.5, DY + 11, 1, 2.5, DY + 16, 5, COLORS.BROWN);
        // Snout
        generateBox(map, -1.5, DY + 11, 5, 1.5, DY + 13, 7, COLORS.BROWN);
        setBlock(map, 0, DY + 13, 7, COLORS.BLACK); // Nose
        setBlock(map, 0, DY + 12, 7, COLORS.BLACK);
        // Eyes
        setBlock(map, -1, DY + 14, 5, COLORS.BLACK);
        setBlock(map, 1, DY + 14, 5, COLORS.BLACK);
        setBlock(map, -1, DY + 15, 4.8, COLORS.WHITE);
        setBlock(map, 1, DY + 15, 4.8, COLORS.WHITE);
        // Floppy ears (dark brown, hanging down)
        generateBox(map, -3.5, DY + 11, 2, -2.5, DY + 15, 3.5, COLORS.DARK);
        generateBox(map, 2.5, DY + 11, 2, 3.5, DY + 15, 3.5, COLORS.DARK);
        // Tail (curled up-back tail)
        for (let i = 0; i < 5; i++) {
            setBlock(map, 0, DY + 9 + i, -4 - i, COLORS.BROWN);
        }
        return Array.from(map.values());
    },

    Elephant: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const EY = CONFIG.FLOOR_Y + 1; // -11
        // Thick Legs
        [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(([x, z]) => {
            generateCylinder(map, x, EY + 3, z, 1.8, 6, COLORS.GRAY, 'y');
            // White toenails
            setBlock(map, x - 1, EY, z + 1.5, COLORS.WHITE);
            setBlock(map, x, EY, z + 1.5, COLORS.WHITE);
            setBlock(map, x + 1, EY, z + 1.5, COLORS.WHITE);
        });
        // Big body
        generateBox(map, -5, EY + 6, -6, 5, EY + 13, 6, COLORS.GRAY);
        // Head
        generateBox(map, -3.5, EY + 10, 6, 3.5, EY + 17, 11, COLORS.GRAY);
        // Big flat ears
        generateBox(map, -7, EY + 9, 3, -4.5, EY + 16, 7, COLORS.GRAY);
        generateBox(map, 4.5, EY + 9, 3, 7, EY + 16, 7, COLORS.GRAY);
        // Inner ears (pink highlight)
        generateBox(map, -6.5, EY + 10, 5, -4.8, EY + 15, 5.5, COLORS.PINK);
        generateBox(map, 4.8, EY + 10, 5, 6.5, EY + 15, 5.5, COLORS.PINK);
        // Trunk (curves down then up)
        generateBox(map, -1.5, EY + 12, 11, 1.5, EY + 15, 12, COLORS.GRAY);
        generateBox(map, -1, EY + 8, 12, 1, EY + 11, 13, COLORS.GRAY);
        generateBox(map, -1, EY + 5, 13, 1, EY + 7, 14, COLORS.GRAY);
        generateBox(map, -1, EY + 3, 13, 1, EY + 4, 15, COLORS.GRAY);
        generateBox(map, -1, EY + 4, 15, 1, EY + 6, 16, COLORS.GRAY); // tip
        // Tusks (white)
        generateBox(map, -2.5, EY + 10, 11, -1.5, EY + 10, 12, COLORS.WHITE);
        generateBox(map, 1.5, EY + 10, 11, 2.5, EY + 10, 12, COLORS.WHITE);
        // Eyes
        setBlock(map, -2, EY + 14, 11, COLORS.BLACK);
        setBlock(map, 2, EY + 14, 11, COLORS.BLACK);
        setBlock(map, -2, EY + 15, 10.8, COLORS.WHITE);
        setBlock(map, 2, EY + 15, 10.8, COLORS.WHITE);
        // Small tail
        generateCylinder(map, 0, EY + 9, -6.5, 0.6, 4, COLORS.GRAY, 'y');
        return Array.from(map.values());
    },

    Lion: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const LY = CONFIG.FLOOR_Y + 1; // -11
        // Legs
        [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([x, z]) => {
            generateCylinder(map, x, LY + 2, z, 1.1, 5, COLORS.GOLD, 'y');
        });
        // Body (Golden yellow torso)
        generateBox(map, -3, LY + 5, -4, 3, LY + 9, 4, COLORS.GOLD);
        // Magnificent Orange Mane (massive ring)
        generateBox(map, -5, LY + 6, 2, 5, LY + 16, 5, COLORS.ORANGE);
        // Golden face / head nested inside
        generateBox(map, -3, LY + 9, 3, 3, LY + 14, 6, COLORS.GOLD);
        // Ears peeking out
        generateBox(map, -3.5, LY + 15, 4, -2.5, LY + 16, 5, COLORS.ORANGE);
        generateBox(map, 2.5, LY + 15, 4, 3.5, LY + 16, 5, COLORS.ORANGE);
        // Snout
        generateBox(map, -1.5, LY + 9, 6.5, 1.5, LY + 11, 7.5, COLORS.WHITE);
        setBlock(map, 0, LY + 11.5, 7.5, COLORS.BLACK); // Nose
        // Eyes
        setBlock(map, -1.2, LY + 12.5, 6.2, COLORS.BLACK);
        setBlock(map, 1.2, LY + 12.5, 6.2, COLORS.BLACK);
        // Tail
        for (let i = 0; i < 6; i++) {
            setBlock(map, 0, LY + 9 - i * 0.5, -4.5 - i, COLORS.GOLD);
        }
        // Tail brown tuft
        generateSphere(map, 0, LY + 6, -10.5, 1.2, COLORS.BROWN);
        return Array.from(map.values());
    },

    Flamingo: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const FY = CONFIG.FLOOR_Y + 1; // -11
        // Long Orange Legs
        generateCylinder(map, -1, FY + 4, 0, 0.6, 9, COLORS.ORANGE, 'y');
        generateCylinder(map, 1, FY + 4, 0, 0.6, 9, COLORS.ORANGE, 'y');
        // Elegant pink body
        generateSphere(map, 0, FY + 11, 0, 4.2, COLORS.PINK, 0.8);
        // Tail feathers (white & dark pink)
        generateBox(map, -1.5, FY + 11, -4.5, 1.5, FY + 12, -3.5, COLORS.WHITE);
        // Wings on sides
        generateBox(map, -4.5, FY + 10, -2, -3.8, FY + 12, 2, COLORS.PINK);
        generateBox(map, 3.8, FY + 10, -2, 4.5, FY + 12, 2, COLORS.PINK);
        // S-curve neck
        generateCylinder(map, 0, FY + 15, 3.5, 1.0, 4, COLORS.PINK, 'y'); // Base neck
        generateCylinder(map, 0, FY + 18, 4.5, 1.0, 4, COLORS.PINK, 'y'); // Middle neck
        generateCylinder(map, 0, FY + 21, 3.5, 1.0, 4, COLORS.PINK, 'y'); // Upper neck
        // Head
        generateSphere(map, 0, FY + 23.5, 2.5, 2.2, COLORS.PINK);
        // Beak (Curved downwards)
        setBlock(map, 0, FY + 23.5, 4.5, COLORS.GOLD);
        setBlock(map, 0, FY + 22.5, 5.0, COLORS.BLACK);
        setBlock(map, 0, FY + 21.5, 4.8, COLORS.BLACK);
        // Eyes
        setBlock(map, -1.2, FY + 24, 3.2, COLORS.BLACK);
        setBlock(map, 1.2, FY + 24, 3.2, COLORS.BLACK);
        return Array.from(map.values());
    },

    Parrot: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        // Perch/Branch
        for (let x = -8; x <= 8; x++) {
            const y = Math.sin(x * 0.3) * 1.0 - 4;
            generateSphere(map, x, y, 0, 1.5, COLORS.WOOD);
        }
        // Red and Blue body
        generateSphere(map, 0, 1, 0, 3.8, COLORS.RED, 1.5);
        generateSphere(map, 0, -1, -0.5, 3.2, COLORS.GREEN, 1.2); // Green belly/bottom
        // Blue wings on sides
        generateBox(map, -4, -1, -2, -3.2, 3, 1, COLORS.BLUE);
        generateBox(map, 3.2, -1, -2, 4, 3, 1, COLORS.BLUE);
        // Red Head
        generateSphere(map, 0, 6.5, 0.5, 2.8, COLORS.RED);
        // Yellow face patches
        setBlock(map, -1.5, 6.5, 2.5, COLORS.YELLOW);
        setBlock(map, 1.5, 6.5, 2.5, COLORS.YELLOW);
        // Beak (Golden hooked beak)
        setBlock(map, 0, 6.0, 3.2, COLORS.GOLD);
        setBlock(map, 0, 5.0, 3.0, COLORS.GOLD);
        // Eyes
        setBlock(map, -1.5, 7.2, 2.0, COLORS.BLACK);
        setBlock(map, 1.5, 7.2, 2.0, COLORS.BLACK);
        // Long red & blue tail dangling below branch
        for (let i = 0; i < 9; i++) {
            const color = i % 2 === 0 ? COLORS.RED : COLORS.BLUE;
            setBlock(map, 0, -3 - i, -2, color);
            setBlock(map, -0.5, -4 - i, -2, color);
            setBlock(map, 0.5, -4 - i, -2, color);
        }
        return Array.from(map.values());
    },

    Owl: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        // Perched on a branch
        for (let x = -7; x <= 7; x++) {
            const y = -5;
            generateCylinder(map, x, y, 0, 1.2, 2, COLORS.WOOD, 'x');
        }
        // Round fat body (brown with beige/white belly)
        generateSphere(map, 0, -1, 0, 4.5, COLORS.BROWN, 1.2);
        generateBox(map, -2, -3, 2.8, 2, 1, 3.8, COLORS.WHITE); // White breast
        // Wings on sides
        generateBox(map, -5, -2, -2, -4.2, 2, 1, COLORS.BROWN);
        generateBox(map, 4.2, -2, -2, 5, 2, 1, COLORS.BROWN);
        // Huge head
        generateSphere(map, 0, 5.2, 0, 3.8, COLORS.BROWN);
        // Giant Wise Owl Eyes (Yellow outer ring, black inner pupil)
        [[-1.8, 1.8], [1.8, 1.8]].forEach(([ex, ey]) => {
            generateSphere(map, ex, 5.5, 2.8, 1.5, COLORS.YELLOW);
            setBlock(map, ex, 5.5, 3.8, COLORS.BLACK);
            setBlock(map, ex + 0.5, 6.0, 3.6, COLORS.WHITE); // eye shine
        });
        // Curved Beak (Yellow)
        setBlock(map, 0, 4.2, 3.5, COLORS.GOLD);
        setBlock(map, 0, 3.6, 3.3, COLORS.GOLD);
        // Horns/Tufts (Pointy ears on top)
        setBlock(map, -2.5, 8.5, 1, COLORS.BROWN);
        setBlock(map, -3.0, 9.0, 1, COLORS.BROWN);
        setBlock(map, -3.5, 9.5, 1, COLORS.BROWN);
        setBlock(map, 2.5, 8.5, 1, COLORS.BROWN);
        setBlock(map, 3.0, 9.0, 1, COLORS.BROWN);
        setBlock(map, 3.5, 9.5, 1, COLORS.BROWN);
        return Array.from(map.values());
    },

    Camera: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const CY = CONFIG.FLOOR_Y + 1; // -11
        // Silver bottom plate
        generateBox(map, -8, CY, -3, 8, CY + 1, 3, COLORS.SILVER);
        // Black main body (leatherette look)
        generateBox(map, -8, CY + 2, -3, 8, CY + 7, 3, COLORS.BLACK);
        // Silver top plate
        generateBox(map, -8, CY + 8, -3, 8, CY + 9, 3, COLORS.SILVER);
        // Camera grip detail
        generateBox(map, -7.8, CY + 2, 3.1, -5.5, CY + 7, 3.3, COLORS.DARK);
        // Big round lens cylinder (center)
        generateCylinder(map, 0, CY + 5, 3, 4, 5, COLORS.GRAY, 'z');
        generateCylinder(map, 0, CY + 5, 5, 3.2, 2, COLORS.BLACK, 'z');
        // Blue lens element reflection in center
        generateSphere(map, 0, CY + 5, 6, 1.8, COLORS.BLUE);
        generateSphere(map, 0.8, CY + 5.8, 6.2, 0.8, COLORS.WHITE); // glass highlight
        // Red logo dot (classic Leica style)
        generateSphere(map, -4.5, CY + 7, 3.2, 0.8, COLORS.RED);
        // Viewfinder block on top back
        generateBox(map, -1.5, CY + 10, -2, 1.5, CY + 11, 2, COLORS.SILVER);
        setBlock(map, 0, CY + 10.5, 2.2, COLORS.SKY_BLUE); // viewfinder glass front
        // Shutter release button (cylinder on top left)
        generateCylinder(map, -5, CY + 10.5, 0, 1.0, 2, COLORS.SILVER, 'y');
        setBlock(map, -5, CY + 11.5, 0, COLORS.BLACK); // button top
        // Mode dial (cylinder on top right)
        generateCylinder(map, 5, CY + 10.5, 0, 1.2, 2, COLORS.SILVER, 'y');
        return Array.from(map.values());
    },

    CoffeeCup: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const MY = CONFIG.FLOOR_Y + 1; // -11
        // Mug base plate
        generateCylinder(map, 0, MY, 0, 4.8, 1, COLORS.WHITE, 'y');
        // Main mug body (hollow cylinder structure)
        for (let y = MY + 1; y <= MY + 12; y++) {
            generateCylinder(map, 0, y, 0, 5.0, 1, COLORS.WHITE, 'y');
            // Hollow inside (radius 4.0) with air (by not writing or deleting, but since we are generating fresh, we just write the outer rim)
            generateCylinder(map, 0, y, 0, 4.0, 1, 0xFFFFFF, 'y'); // clear interior
        }
        // Let's explicitly build the outer ceramic walls and hot coffee inside to be clean
        generateBox(map, -5, MY + 1, -5, 5, MY + 12, 5, COLORS.WHITE);
        // Hollow it out
        for (let x = -4; x <= 4; x++) {
            for (let y = MY + 1; y <= MY + 12; y++) {
                for (let z = -4; z <= 4; z++) {
                    const dist2 = x*x + z*z;
                    if (dist2 <= 16) {
                        // Empty inside
                        const key = `${x},${y},${z}`;
                        map.delete(key);
                    }
                }
            }
        }
        // Fill the mug bottom
        generateCylinder(map, 0, MY + 1, 0, 4.0, 1, COLORS.WHITE, 'y');
        // Add Dark Brown Coffee inside (at height MY + 9)
        generateCylinder(map, 0, MY + 9, 0, 4.0, 1, COLORS.DARK, 'y');
        // Latte art details (creamy light brown/white swirls)
        setBlock(map, 0, MY + 9.1, 0, COLORS.WHITE);
        setBlock(map, 1, MY + 9.1, 0, COLORS.WHITE);
        setBlock(map, -1, MY + 9.1, 1, COLORS.LIGHT);
        setBlock(map, 0, MY + 9.1, -1.5, COLORS.LIGHT);
        // Sturdy white handle on the right side
        generateBox(map, 5, MY + 3, -1, 7, MY + 10, 1, COLORS.WHITE);
        // Hollow the handle out
        for (let y = MY + 5; y <= MY + 8; y++) {
            const key1 = `5,${y},0`;
            const key2 = `6,${y},0`;
            map.delete(key1);
            map.delete(key2);
        }
        // Floating steam (wavy white/beige blocks above)
        [[-1.5, -0.5], [1.5, 0.5]].forEach(([sx, sz], idx) => {
            for (let i = 0; i < 6; i++) {
                const waveX = sx + Math.sin(i * 0.8) * 0.8;
                setBlock(map, waveX, MY + 14 + i, sz, COLORS.WHITE);
                setBlock(map, waveX + 0.5, MY + 14 + i, sz, COLORS.WHITE);
            }
        });
        return Array.from(map.values());
    },

    Rocket: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const RY = CONFIG.FLOOR_Y + 1; // -11
        // Exhaust Blast / Fire at the very bottom
        generateCylinder(map, 0, RY, 0, 2.5, 2, COLORS.RED, 'y');
        generateCylinder(map, 0, RY + 1, 0, 2.0, 2, COLORS.ORANGE, 'y');
        generateCylinder(map, 0, RY + 2, 0, 1.2, 2, COLORS.GOLD, 'y');
        // Sleek Rocket Body (White vertical cylinder)
        generateCylinder(map, 0, RY + 8, 0, 3.5, 12, COLORS.WHITE, 'y');
        // Red Nose Cone (tapering at the top)
        generateCylinder(map, 0, RY + 15, 0, 2.8, 2, COLORS.RED, 'y');
        generateCylinder(map, 0, RY + 17, 0, 2.0, 2, COLORS.RED, 'y');
        generateCylinder(map, 0, RY + 19, 0, 1.2, 2, COLORS.RED, 'y');
        setBlock(map, 0, RY + 20, 0, COLORS.RED);
        setBlock(map, 0, RY + 21, 0, COLORS.GOLD); // Antenna tip
        // Wings/Fins (aerodynamic wedges at bottom sides)
        // Left Fin
        generateBox(map, -6, RY + 3, -0.5, -3.5, RY + 6, 0.5, COLORS.RED);
        setBlock(map, -6.5, RY + 2, 0, COLORS.RED);
        // Right Fin
        generateBox(map, 3.5, RY + 3, -0.5, 6, RY + 6, 0.5, COLORS.RED);
        setBlock(map, 6.5, RY + 2, 0, COLORS.RED);
        // Front Fin
        generateBox(map, -0.5, RY + 3, 3.5, 0.5, RY + 6, 6, COLORS.RED);
        setBlock(map, 0, RY + 2, 6.5, COLORS.RED);
        // Back Fin
        generateBox(map, -0.5, RY + 3, -6, 0.5, RY + 6, -3.5, COLORS.RED);
        setBlock(map, 0, RY + 2, -6.5, COLORS.RED);
        // Circular window in the middle-front
        generateCylinder(map, 0, RY + 9, 3.0, 1.6, 2, COLORS.SILVER, 'z');
        generateCylinder(map, 0, RY + 9, 3.8, 1.0, 1, COLORS.SKY_BLUE, 'z');
        setBlock(map, 0.3, RY + 9.3, 4.4, COLORS.WHITE); // Reflection dot
        return Array.from(map.values());
    }
};

// --- Procedural Bird Generator & Presets ---

export const BIRD_PRESETS: Record<string, any> = {
  'Sparrow': { bodyColor: 0x8B5A2B, bellyColor: 0xD3B89A, beakType: 'short', tailType: 'short', wingColor: 0x5C3D24 },
  'Peacock': { bodyColor: 0x0F52BA, bellyColor: 0x50C878, crestColor: 0x0F52BA, crestType: 'fan', tailType: 'peacock', wingColor: 0x1E90FF, beakColor: 0xC0C0C0 },
  'Parrot': { bodyColor: 0xDF2020, bellyColor: 0xFFFF00, wingColor: 0x1E90FF, beakType: 'hooked', tailType: 'long', beakColor: 0xFFD700 },
  'Eagle': { bodyColor: 0x4A3728, bellyColor: 0x654321, headColor: 0xF0F0F0, beakType: 'hooked', beakColor: 0xFFD700, tailColor: 0xF0F0F0, tailType: 'short' },
  'Pigeon': { bodyColor: 0x9E9E9E, bellyColor: 0x9E9E9E, neckColor: 0x9C27B0, beakType: 'short', tailType: 'short', beakColor: 0x333333 },
  'Crow': { bodyColor: 0x111111, bellyColor: 0x111111, wingColor: 0x222222, beakType: 'medium', beakColor: 0x111111 },
  'Owl': { bodyColor: 0x8B4513, bellyColor: 0xF5F5DC, crestType: 'small', beakType: 'hooked', tailType: 'short', beakColor: 0xFFD700 },
  'Kingfisher': { bodyColor: 0x00BFFF, bellyColor: 0xFF8C00, beakType: 'long', beakColor: 0x111111 },
  'Woodpecker': { bodyColor: 0x222222, bellyColor: 0xF5F5F5, crestColor: 0xDF2020, crestType: 'small', beakType: 'long', beakColor: 0x555555 },
  'Dove': { bodyColor: 0xFFFFFF, bellyColor: 0xFFFFFF, beakType: 'short', beakColor: 0xFFC0CB, tailType: 'short' },
  'Duck': { bodyColor: 0x8B5A2B, bellyColor: 0x5C2E0B, headColor: 0x124E3F, beakType: 'medium', beakColor: 0xFFD700, isWaterBird: true },
  'Swan': { bodyColor: 0xFFFFFF, bellyColor: 0xFFFFFF, headColor: 0xFFFFFF, hasLongNeck: true, beakType: 'medium', beakColor: 0xFF8C00, isWaterBird: true },
  'Hen': { bodyColor: 0xCD853F, bellyColor: 0xD2B48C, crestType: 'comb', crestColor: 0xDF2020, beakType: 'short', isLargeFlat: true },
  'Rooster': { bodyColor: 0xCD853F, bellyColor: 0xFF8C00, crestType: 'comb', crestColor: 0xDF2020, tailType: 'long', tailColor: 0x111111, isLargeFlat: true },
  'Turkey': { bodyColor: 0x4E3629, bellyColor: 0x5C2E0B, neckColor: 0xDF2020, tailType: 'fan', tailColor: 0x8B4513, isLargeFlat: true },
  'Penguin': { bodyColor: 0x111111, bellyColor: 0xFFFFFF, headColor: 0x111111, beakType: 'medium', beakColor: 0xFF8C00, isUpright: true, isWaterBird: true },
  'Ostrich': { bodyColor: 0x222222, bellyColor: 0x555555, headColor: 0xFFC0CB, neckColor: 0xFFC0CB, hasLongNeck: true, hasLongLegs: true, beakType: 'medium', isUpright: true },
  'Flamingo': { bodyColor: 0xFF69B4, bellyColor: 0xFF1493, hasLongNeck: true, hasLongLegs: true, beakType: 'hooked', beakColor: 0x111111, isWaterBird: true },
  'Pelican': { bodyColor: 0xFFFFFF, bellyColor: 0xF5F5F5, beakType: 'huge', beakColor: 0xFFD700, isWaterBird: true },
  'Hawk': { bodyColor: 0x5C4033, bellyColor: 0xF5F5DC, beakType: 'hooked', beakColor: 0x111111, tailType: 'long' },
  'Falcon': { bodyColor: 0x708090, bellyColor: 0xFFFFFF, beakType: 'hooked', beakColor: 0x111111, tailType: 'short' },
  'Kite': { bodyColor: 0x8B4513, bellyColor: 0xCD853F, beakType: 'hooked', tailType: 'forked' },
  'Vulture': { bodyColor: 0x222222, bellyColor: 0x333333, neckColor: 0xFFC0CB, headColor: 0xFFC0CB, beakType: 'hooked', beakColor: 0x555555 },
  'Crane': { bodyColor: 0xFFFFFF, bellyColor: 0xFFFFFF, headColor: 0xDF2020, hasLongNeck: true, hasLongLegs: true, beakType: 'long', beakColor: 0x555555 },
  'Heron': { bodyColor: 0x708090, bellyColor: 0xE6E6FA, hasLongNeck: true, hasLongLegs: true, beakType: 'long', beakColor: 0xFFD700 },
  'Cuckoo': { bodyColor: 0x808080, bellyColor: 0xF5F5F5, beakType: 'medium', tailType: 'long' },
  'Koel': { bodyColor: 0x111111, bellyColor: 0x111111, eyeColor: 0xDF2020, beakType: 'medium', beakColor: 0xC0C0C0 },
  'Robin': { bodyColor: 0x5C4033, bellyColor: 0xFF4500, beakType: 'short', tailType: 'short' },
  'Nightingale': { bodyColor: 0x8B7355, bellyColor: 0xEAEAEA, beakType: 'short' },
  'Hummingbird': { bodyColor: 0x00FA9A, bellyColor: 0x00E5EE, neckColor: 0xFF1493, beakType: 'thin', beakColor: 0x111111, tailType: 'long' },
  'Canary': { bodyColor: 0xFFEE00, bellyColor: 0xFFEE00, beakType: 'short', beakColor: 0xFFD700 },
  'Finch': { bodyColor: 0x8B4513, bellyColor: 0xFF69B4, headColor: 0xFF69B4, beakType: 'short', beakColor: 0x8B5A2B },
  'Magpie': { bodyColor: 0x111111, bellyColor: 0xFFFFFF, wingColor: 0x1E90FF, tailType: 'long', tailColor: 0x111111 },
  'Blue Jay': { bodyColor: 0x1E90FF, bellyColor: 0xFFFFFF, headColor: 0x1E90FF, crestType: 'small', crestColor: 0x1E90FF, beakType: 'short', tailType: 'long' },
  'Myna': { bodyColor: 0x4A3B32, bellyColor: 0x4A3B32, headColor: 0x111111, beakType: 'medium', beakColor: 0xFFD700 },
  'Hornbill': { bodyColor: 0x111111, bellyColor: 0xFFFFFF, beakType: 'huge', beakColor: 0xFF8C00, crestType: 'tall', crestColor: 0xFFD700 },
  'Macaw': { bodyColor: 0xDF2020, bellyColor: 0xFFD700, wingColor: 0x1E90FF, beakType: 'hooked', tailType: 'long' },
  'Lovebird': { bodyColor: 0x32CD32, bellyColor: 0xFF8C00, headColor: 0xFF4500, beakType: 'hooked', beakColor: 0xDF2020 },
  'Cockatoo': { bodyColor: 0xFFFFFF, bellyColor: 0xFFFFFF, crestType: 'tall', crestColor: 0xFFEE00, beakType: 'hooked', beakColor: 0x111111 },
  'Goose': { bodyColor: 0x808080, bellyColor: 0xF5F5F5, headColor: 0x808080, hasLongNeck: true, beakType: 'medium', beakColor: 0xFF8C00, isWaterBird: true },
  'Quail': { bodyColor: 0x8B5A2B, bellyColor: 0xD3B89A, crestType: 'small', crestColor: 0x111111, isLargeFlat: true },
  'Pheasant': { bodyColor: 0x8B4513, bellyColor: 0xDF2020, headColor: 0x124E3F, tailType: 'long', tailColor: 0xCD853F },
  'Albatross': { bodyColor: 0xFFFFFF, bellyColor: 0xFFFFFF, wingColor: 0x333333, beakType: 'huge', beakColor: 0xFFD700, isWaterBird: true },
  'Seagull': { bodyColor: 0xFFFFFF, bellyColor: 0xFFFFFF, wingColor: 0x808080, beakType: 'medium', beakColor: 0xFFEE00, isWaterBird: true },
  'Toucan': { bodyColor: 0x111111, bellyColor: 0xFFEE00, beakType: 'huge', beakColor: 0xFF8C00 },
  'Puffin': { bodyColor: 0x111111, bellyColor: 0xFFFFFF, headColor: 0x111111, beakType: 'huge', beakColor: 0xDF2020, isWaterBird: true },
  'Lark': { bodyColor: 0xCD853F, bellyColor: 0xF5F5DC, crestType: 'small', beakType: 'short' },
  'Weaver Bird': { bodyColor: 0x8B5A2B, bellyColor: 0xFFEE00, headColor: 0x111111, beakType: 'short' },
  'Bulbul': { bodyColor: 0x808080, bellyColor: 0xF5F5F5, headColor: 0x111111, crestType: 'small', crestColor: 0x111111, tailColor: 0xDF2020, tailType: 'short' },
  'Sunbird': { bodyColor: 0x111111, bellyColor: 0xFF8C00, headColor: 0x9C27B0, beakType: 'thin', beakColor: 0x111111 }
};

export function generateProceduralBird(config: {
    name: string;
    bodyColor: number;
    bellyColor?: number;
    beakColor?: number;
    beakType?: 'short' | 'medium' | 'long' | 'hooked' | 'huge' | 'thin';
    wingColor?: number;
    crestColor?: number;
    crestType?: 'none' | 'small' | 'tall' | 'fan' | 'comb';
    hasLongLegs?: boolean;
    hasLongNeck?: boolean;
    isWaterBird?: boolean;
    isLargeFlat?: boolean;
    isUpright?: boolean;
    tailType?: 'none' | 'short' | 'long' | 'peacock' | 'forked' | 'fan';
    tailColor?: number;
    neckColor?: number;
    headColor?: number;
    eyeColor?: number;
}): VoxelData[] {
    const map = new Map<string, VoxelData>();
    
    // 1. Base / Perch / Ground
    const baseType = config.isWaterBird ? 'water' : (config.isUpright || config.isLargeFlat || config.hasLongLegs ? 'grass' : 'wood');
    const BY = CONFIG.FLOOR_Y + 1.5; // -10.5
    
    if (baseType === 'water') {
        for (let x = -6; x <= 6; x++) {
            for (let z = -6; z <= 6; z++) {
                if (x*x + z*z <= 36) {
                    setBlock(map, x, BY, z, 0x1E90FF); // Water
                    if (x*x + z*z >= 25 && Math.random() > 0.6) {
                        setBlock(map, x, BY, z, 0xF0F0F0); // white cap
                    }
                }
            }
        }
    } else if (baseType === 'grass') {
        for (let x = -6; x <= 6; x++) {
            for (let z = -6; z <= 6; z++) {
                if (x*x + z*z <= 36) {
                    setBlock(map, x, BY, z, 0x2E8B57); // Grass
                    if (Math.random() > 0.95) {
                        setBlock(map, x, BY + 1, z, Math.random() > 0.5 ? 0xFF69B4 : 0xFFD700);
                    }
                }
            }
        }
    } else {
        for (let x = -7; x <= 7; x++) {
            const y = Math.sin(x * 0.3) * 0.8 + BY + 1;
            generateSphere(map, x, y, 0, 1.2, COLORS.WOOD);
            if (Math.random() > 0.8) {
                generateSphere(map, x, y + 1.2, (Math.random() - 0.5) * 2, 0.8, COLORS.GREEN);
            }
        }
    }

    const legLen = config.hasLongLegs ? 6 : 1.5;
    const bodyY = BY + legLen + 1;
    
    const legC = config.beakColor || 0xFF8C00;
    if (config.hasLongLegs) {
        for (let y = BY + 1; y <= bodyY; y++) {
            setBlock(map, -1.2, y, 0, legC, 'leg_l');
            setBlock(map, 1.2, y, 0, legC, 'leg_r');
        }
    } else if (!config.isWaterBird) {
        setBlock(map, -1.2, BY + 1, 0.5, legC, 'leg_l');
        setBlock(map, -1.2, BY + 1.5, 0.2, legC, 'leg_l');
        setBlock(map, 1.2, BY + 1, 0.5, legC, 'leg_r');
        setBlock(map, 1.2, BY + 1.5, 0.2, legC, 'leg_r');
    }

    // 2. Body
    const bodyC = config.bodyColor;
    const bellyC = config.bellyColor;
    const wingC = config.wingColor || bodyC;
    
    let bodyR = 3.2;
    let bodySy = 1.0;
    if (config.isUpright) {
        bodySy = 1.4;
        bodyR = 2.8;
    } else if (config.isLargeFlat) {
        bodySy = 0.8;
        bodyR = 3.6;
    }
    
    generateSphere(map, 0, bodyY + bodyR * bodySy - 1, 0, bodyR, bodyC, bodySy, 'body');
    
    if (bellyC !== undefined) {
        for (let x = -1.5; x <= 1.5; x++) {
            for (let y = bodyY + 1; y <= bodyY + bodyR * bodySy * 2 - 2; y++) {
                const zVal = Math.round(Math.sqrt(Math.max(0, bodyR * bodyR - x*x - (y - (bodyY + bodyR * bodySy - 1)) * (y - (bodyY + bodyR * bodySy - 1)))));
                if (zVal > 0) {
                    setBlock(map, x, y, zVal, bellyC, 'body');
                    setBlock(map, x, y, zVal - 1, bellyC, 'body');
                }
            }
        }
    }

    // 3. Neck & Head
    let headX = 0;
    let headY = bodyY + bodyR * bodySy * 2 - 1.5;
    let headZ = 0.5;
    let headR = 2.0;

    if (config.hasLongNeck) {
        const neckC = config.neckColor || bodyC;
        headZ = 2.5;
        headY = bodyY + 9;
        for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            const ny = (bodyY + bodyR * bodySy * 2 - 2) * (1 - t) + headY * t;
            const nz = 0.8 * (1 - t) + headZ * t + Math.sin(t * Math.PI) * 1.2;
            generateSphere(map, 0, ny, nz, 1.0, neckC, 1, 'head');
        }
    } else {
        const neckC = config.neckColor || bodyC;
        for (let y = headY - 1.2; y <= headY; y++) {
            generateSphere(map, 0, y, headZ, 1.3, neckC, 1, 'head');
        }
    }

    const headC = config.headColor || bodyC;
    generateSphere(map, headX, headY, headZ, headR, headC, 1, 'head');

    // 4. Beak
    const beakC = config.beakColor || 0xFFD700;
    const bType = config.beakType || 'short';
    
    if (bType === 'short') {
        setBlock(map, headX, headY, headZ + headR, beakC, 'beak');
        setBlock(map, headX, headY - 0.5, headZ + headR, beakC, 'beak');
    } else if (bType === 'medium') {
        setBlock(map, headX, headY, headZ + headR, beakC, 'beak');
        setBlock(map, headX, headY, headZ + headR + 1, beakC, 'beak');
        setBlock(map, headX, headY - 0.5, headZ + headR, beakC, 'beak');
    } else if (bType === 'long') {
        for (let dz = 0; dz < 4; dz++) {
            setBlock(map, headX, headY - 0.2, headZ + headR + dz, beakC, 'beak');
            if (dz < 2) setBlock(map, headX, headY - 0.8, headZ + headR + dz, beakC, 'beak');
        }
    } else if (bType === 'thin') {
        for (let dz = 0; dz < 4; dz++) {
            setBlock(map, headX, headY - 0.2, headZ + headR + dz, beakC, 'beak');
        }
    } else if (bType === 'hooked') {
        setBlock(map, headX, headY, headZ + headR, beakC, 'beak');
        setBlock(map, headX, headY, headZ + headR + 1, beakC, 'beak');
        setBlock(map, headX, headY - 0.6, headZ + headR + 1, beakC, 'beak');
        setBlock(map, headX, headY - 1.2, headZ + headR + 0.8, beakC, 'beak');
    } else if (bType === 'huge') {
        for (let dz = 0; dz < 4; dz++) {
            for (let dy = -1.2; dy <= 0.8; dy += 0.6) {
                const w = dz < 2 ? 0.8 : 0.4;
                for (let dx = -w; dx <= w; dx += 0.6) {
                    setBlock(map, headX + dx, headY + dy, headZ + headR + dz, beakC, 'beak');
                }
            }
        }
        if (config.name === 'Toucan') {
            setBlock(map, headX, headY + 0.5, headZ + headR + 3, 0x111111, 'beak');
            setBlock(map, headX, headY - 0.5, headZ + headR + 3, 0x111111, 'beak');
        } else if (config.name === 'Puffin') {
            setBlock(map, headX, headY + 0.2, headZ + headR + 1, 0xDF2020, 'beak');
        }
    }

    // 5. Eyes
    const eyeC = config.eyeColor || 0x111111;
    setBlock(map, headX - headR + 0.5, headY + 0.5, headZ + headR - 0.8, eyeC, 'eye');
    setBlock(map, headX - headR + 0.3, headY + 0.8, headZ + headR - 1.0, 0xFFFFFF, 'eye');
    setBlock(map, headX + headR - 0.5, headY + 0.5, headZ + headR - 0.8, eyeC, 'eye');
    setBlock(map, headX + headR - 0.3, headY + 0.8, headZ + headR - 1.0, 0xFFFFFF, 'eye');

    // 6. Wings
    if (config.isUpright) {
        for (let y = 0; y < 5; y++) {
            setBlock(map, -bodyR - 0.2, bodyY + 3 - y, 0.2, wingC, 'wing_l');
            setBlock(map, bodyR + 0.2, bodyY + 3 - y, 0.2, wingC, 'wing_r');
        }
    } else {
        const wLen = 6;
        for (let dz = -2; dz <= 2; dz++) {
            for (let dy = 0; dy < 4; dy++) {
                const wx = bodyR - 0.5 + Math.abs(dz) * 0.3;
                setBlock(map, -wx, bodyY + 1 + dy, dz, wingC, 'wing_l');
                setBlock(map, wx, bodyY + 1 + dy, dz, wingC, 'wing_r');
            }
        }
    }

    // 7. Crest / Comb
    const crestC = config.crestColor || bodyC;
    const cType = config.crestType || 'none';
    if (cType === 'small') {
        setBlock(map, headX, headY + headR, headZ - 0.5, crestC, 'crest');
        setBlock(map, headX, headY + headR + 0.6, headZ - 0.8, crestC, 'crest');
    } else if (cType === 'tall') {
        for (let i = 0; i < 3; i++) {
            setBlock(map, headX, headY + headR + i * 0.6, headZ + 0.5 - i * 0.5, crestC, 'crest');
        }
    } else if (cType === 'fan') {
        for (let dx = -1.5; dx <= 1.5; dx += 1.0) {
            setBlock(map, headX + dx, headY + headR + 1.2, headZ - 0.5, 0x50C878, 'crest');
            setBlock(map, headX + dx * 0.8, headY + headR + 0.6, headZ - 0.2, crestC, 'crest');
        }
    } else if (cType === 'comb') {
        for (let dz = -1; dz <= 1; dz++) {
            const h = dz === 0 ? 1.5 : 1.0;
            setBlock(map, headX, headY + headR + h - 0.5, headZ + dz, 0xDF2020, 'crest');
        }
    }

    // 8. Tail
    const tailC = config.tailColor || bodyC;
    const tType = config.tailType || 'short';
    
    if (tType === 'short') {
        setBlock(map, 0, bodyY + 2, -bodyR, tailC, 'tail');
        setBlock(map, 0, bodyY + 2.5, -bodyR - 0.5, tailC, 'tail');
    } else if (tType === 'long') {
        for (let i = 0; i < 7; i++) {
            setBlock(map, 0, bodyY + 2 - i * 0.8, -bodyR - i * 0.4, tailC, 'tail');
            setBlock(map, -0.6, bodyY + 1.5 - i * 0.8, -bodyR - i * 0.4, tailC, 'tail');
            setBlock(map, 0.6, bodyY + 1.5 - i * 0.8, -bodyR - i * 0.4, tailC, 'tail');
        }
    } else if (tType === 'forked') {
        for (let i = 0; i < 5; i++) {
            setBlock(map, -0.6 - i * 0.3, bodyY + 2 - i * 0.6, -bodyR - i * 0.5, tailC, 'tail');
            setBlock(map, 0.6 + i * 0.3, bodyY + 2 - i * 0.6, -bodyR - i * 0.5, tailC, 'tail');
        }
    } else if (tType === 'fan' || tType === 'peacock') {
        const spread = tType === 'peacock' ? 8 : 4;
        const colorMain = tType === 'peacock' ? 0x0F52BA : tailC;
        const colorDecor = tType === 'peacock' ? 0x50C878 : 0xFFD700;
        
        for (let dx = -spread; dx <= spread; dx += 1.5) {
            const dy = Math.sqrt(Math.max(0, spread * spread - dx * dx)) * 0.8;
            for (let d = 0; d < 5; d++) {
                const t = d / 4;
                const fx = dx * t;
                const fy = bodyY + 2 + dy * t;
                const fz = -bodyR - 1 - d * 0.3;
                setBlock(map, fx, fy, fz, colorMain, 'tail');
                if (d === 4) {
                    setBlock(map, fx, fy + 0.5, fz, colorDecor, 'tail');
                    if (tType === 'peacock') setBlock(map, fx, fy + 1.0, fz, 0xFFD700, 'tail');
                }
            }
        }
    }

    return Array.from(map.values());
}

// Register dynamic procedural bird generators
Object.keys(BIRD_PRESETS).forEach(bird => {
    if (!(Generators as any)[bird]) {
        (Generators as any)[bird] = () => generateProceduralBird({ name: bird, ...BIRD_PRESETS[bird] });
    }
});

