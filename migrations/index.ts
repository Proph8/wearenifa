import * as migration_20261213_151210_initial from './20261213_151210_initial';

export const migrations = [
  {
    up: migration_20261213_151210_initial.up,
    down: migration_20261213_151210_initial.down,
    name: '20261213_151210_initial'
  },
];
