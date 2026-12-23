import * as migration_20261220_070803_init_cms from './20261220_070803_init_cms';
import * as migration_20261220_095346_add_reel_videos from './20261220_095346_add_reel_videos';
import * as migration_20261220_100848_expand_homepage_sections_and_map from './20261220_100848_expand_homepage_sections_and_map';

export const migrations = [
  {
    up: migration_20261220_070803_init_cms.up,
    down: migration_20261220_070803_init_cms.down,
    name: '20261220_070803_init_cms',
  },
  {
    up: migration_20261220_095346_add_reel_videos.up,
    down: migration_20261220_095346_add_reel_videos.down,
    name: '20261220_095346_add_reel_videos',
  },
  {
    up: migration_20261220_100848_expand_homepage_sections_and_map.up,
    down: migration_20261220_100848_expand_homepage_sections_and_map.down,
    name: '20261220_100848_expand_homepage_sections_and_map'
  },
];
