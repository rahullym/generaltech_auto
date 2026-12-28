import * as migration_20260818_085319_initial from './20260818_085319_initial';
import * as migration_20260819_151924_block_variants from './20260819_151924_block_variants';
import * as migration_20260820_023215_industries_blocks from './20260820_023215_industries_blocks';
import * as migration_20260905_074435_page_blocks from './20260905_074435_page_blocks';
import * as migration_20261008_101130_inner_pages from './20261008_101130_inner_pages';
import * as migration_20261031_081203_industries_links_logo_descriptions from './20261031_081203_industries_links_logo_descriptions';
import * as migration_20261204_122551_bom_application_notes from './20261204_122551_bom_application_notes';
import * as migration_20261228_114931_bom_datasheet from './20261228_114931_bom_datasheet';

export const migrations = [
  {
    up: migration_20260818_085319_initial.up,
    down: migration_20260818_085319_initial.down,
    name: '20260818_085319_initial',
  },
  {
    up: migration_20260819_151924_block_variants.up,
    down: migration_20260819_151924_block_variants.down,
    name: '20260819_151924_block_variants',
  },
  {
    up: migration_20260820_023215_industries_blocks.up,
    down: migration_20260820_023215_industries_blocks.down,
    name: '20260820_023215_industries_blocks',
  },
  {
    up: migration_20260905_074435_page_blocks.up,
    down: migration_20260905_074435_page_blocks.down,
    name: '20260905_074435_page_blocks',
  },
  {
    up: migration_20261008_101130_inner_pages.up,
    down: migration_20261008_101130_inner_pages.down,
    name: '20261008_101130_inner_pages',
  },
  {
    up: migration_20261031_081203_industries_links_logo_descriptions.up,
    down: migration_20261031_081203_industries_links_logo_descriptions.down,
    name: '20261031_081203_industries_links_logo_descriptions',
  },
  {
    up: migration_20261204_122551_bom_application_notes.up,
    down: migration_20261204_122551_bom_application_notes.down,
    name: '20261204_122551_bom_application_notes',
  },
  {
    up: migration_20261228_114931_bom_datasheet.up,
    down: migration_20261228_114931_bom_datasheet.down,
    name: '20261228_114931_bom_datasheet'
  },
];
