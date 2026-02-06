// ================================================
// Ship Definitions
// ================================================

export interface ShipStats {
    id: string;
    name: string;
    health: number;
    maxHealth: number;
    shield: number;
    maxShield: number;
    speed: number;
    cargo: number;
    lasers: number; // Slots
    generators: number; // Slots
    price: number;
    currency: 'credits' | 'uridium';
    description: string;
    model: string; // Model asset name to load
}

export const SHIP_TYPES: Record<string, ShipStats> = {
    phoenix: {
        id: 'phoenix',
        name: 'Phoenix',
        health: 4000,
        maxHealth: 4000,
        shield: 0,
        maxShield: 4000,
        speed: 300,
        cargo: 100,
        lasers: 1,
        generators: 1,
        price: 0,
        currency: 'credits',
        description: 'A reliable starter ship for new pilots.',
        model: 'ship_phoenix'
    },
    fighter: {
        id: 'fighter',
        name: 'Fighter',
        health: 8000,
        maxHealth: 8000,
        shield: 4000,
        maxShield: 6000,
        speed: 340,
        cargo: 200,
        lasers: 3,
        generators: 3,
        price: 15000,
        currency: 'credits',
        description: 'Fast and agile combat ship.',
        model: 'ship_fighter'
    },
    valkyrie: {
        id: 'valkyrie',
        name: 'Valkyrie',
        health: 16000,
        maxHealth: 16000,
        shield: 8000,
        maxShield: 10000,
        speed: 360,
        cargo: 500,
        lasers: 6,
        generators: 6,
        price: 40000,
        currency: 'credits',
        description: 'Fast and agile, perfect for hit-and-run.',
        model: 'ship_valkyrie'
    },
    titan: {
        id: 'titan', // Big boy
        name: 'Titan', // Goliath equivalent
        health: 256000,
        maxHealth: 256000,
        shield: 100000,
        maxShield: 200000,
        speed: 300,
        cargo: 1500,
        lasers: 15,
        generators: 15,
        price: 80000,
        currency: 'uridium',
        description: 'The ultimate battlecruiser. High durability and firepower.',
        model: 'ship_titan'
    },
    spectre: {
        id: 'spectre', // Vengeance equivalent
        name: 'Spectre',
        health: 180000,
        maxHealth: 180000,
        shield: 50000,
        maxShield: 100000,
        speed: 380, // Fastest
        cargo: 1000,
        lasers: 10,
        generators: 10,
        price: 30000,
        currency: 'uridium',
        description: 'Speed is life. Outrun anything you cant outgun.',
        model: 'ship_spectre'
    }
};
