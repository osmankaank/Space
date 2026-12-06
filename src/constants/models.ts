export const MODEL_PATHS = {
    ships: {
        phoenix: '/assets/models/phoenix.glb',   // Player default
        spectre: '/assets/models/spectre.glb',   // Fast enemy
        titan: '/assets/models/titan.glb',       // Boss
        valkyrie: '/assets/models/valkyrie.glb', 
    },
    motherships: {
        mothership_1: '/assets/models/mothership_1.glb',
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
        spectre: { id: 'spectre', path: MODEL_PATHS.ships.spectre },
        titan: { id: 'titan', path: MODEL_PATHS.ships.titan },
        valkyrie: { id: 'valkyrie', path: MODEL_PATHS.ships.valkyrie },
    },
    motherships: {
        mothership_1: { id: 'mothership_1', path: MODEL_PATHS.motherships.mothership_1 },
    },
    structures: {
        portal: { id: 'portal', path: MODEL_PATHS.structures.portal },
        base: { id: 'base', path: MODEL_PATHS.structures.base },
    },
    loot: {
         bonus_box: { id: 'bonus_box', path: MODEL_PATHS.loot.bonus_box },
    }
};
