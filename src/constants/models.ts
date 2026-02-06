export const MODEL_PATHS = {
    ships: {
        phoenix: '/assets/models/phoenix.glb',   // Player default
        fighter: '/assets/models/fighter.glb',   // Basic enemy
        cruiser: '/assets/models/cruiser.glb',   // Medium enemy
        bomber: '/assets/models/bomber.glb',     // Heavy enemy
        spectre: '/assets/models/spectre.glb',   // Fast enemy
        titan: '/assets/models/titan.glb',       // Boss?
        valkyrie: '/assets/models/valkyrie.glb', 
    },
    structures: {
        portal: '/assets/models/portal.glb',
        base: '/assets/models/base.glb',
    },
    loot: {
        bonus_box: '/assets/models/bonus_box.glb',
    }
};

export const MODEL_MANIFEST = {
    ships: {
        phoenix: { id: 'phoenix', path: MODEL_PATHS.ships.phoenix },
        fighter: { id: 'fighter', path: MODEL_PATHS.ships.fighter },
        cruiser: { id: 'cruiser', path: MODEL_PATHS.ships.cruiser },
        bomber: { id: 'bomber', path: MODEL_PATHS.ships.bomber },
        spectre: { id: 'spectre', path: MODEL_PATHS.ships.spectre },
        titan: { id: 'titan', path: MODEL_PATHS.ships.titan },
        valkyrie: { id: 'valkyrie', path: MODEL_PATHS.ships.valkyrie },
    },
    structures: {
        portal: { id: 'portal', path: MODEL_PATHS.structures.portal },
        base: { id: 'base', path: MODEL_PATHS.structures.base },
    },
    loot: {
         bonus_box: { id: 'bonus_box', path: MODEL_PATHS.loot.bonus_box },
    }
};
