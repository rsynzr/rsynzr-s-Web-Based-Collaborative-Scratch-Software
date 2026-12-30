// Scratch leaves the ids of small default blocks (the 10 in "move 10 steps") out of a saved project and invents new ones on
// every opening. People who edit together need the same ids, so shared projects store those blocks in full.
const PRIMITIVES = {
  4: ['math_number', 'NUM'], 5: ['math_positive_number', 'NUM'], 6: ['math_whole_number', 'NUM'], 7: ['math_integer', 'NUM'], 8: ['math_angle', 'NUM'],
  9: ['colour_picker', 'COLOUR'], 10: ['text', 'TEXT'], 11: ['event_broadcast_menu', 'BROADCAST_OPTION'], 12: ['data_variable', 'VARIABLE'], 13: ['data_listcontents', 'LIST']
};
const VALUES_ONLY = 10; // later kinds are known by an id as well as a name
const VARIABLES = 12; // these are ordinary blocks, not defaults

/**
 * Replaces shortened blocks inside inputs by complete ones.
 * @param {object} target a sprite from project.json, changed in place
 * @param {(blockId: string, input: string, covered: boolean) => string} idFor `covered`: the default that lies under another block
 */
export function writeOutBlocks(target, idFor) {
  for (const [blockId, block] of Object.entries(target.blocks)) {
    if (Array.isArray(block)) {
      // A variable that lies loose on the workspace.
      const [opcode, field] = PRIMITIVES[block[0]] || [];
      if (opcode) target.blocks[blockId] = { opcode, next: null, parent: null, inputs: {}, fields: { [field]: [block[1], block[2]] }, shadow: false, topLevel: true, x: block[3] || 0, y: block[4] || 0 };
      else delete target.blocks[blockId];
      continue;
    }
    if (!block?.inputs) continue;
    for (const [name, input] of Object.entries(block.inputs)) {
      if (!Array.isArray(input)) continue;
      for (const slot of [1, 2]) {
        const short = input[slot];
        const [opcode, field] = (Array.isArray(short) && PRIMITIVES[short[0]]) || [];
        if (!opcode) continue;
        const id = idFor(blockId, name, slot === 2);
        target.blocks[id] = {
          opcode, next: null, parent: blockId, inputs: {}, fields: { [field]: short[0] > VALUES_ONLY ? [short[1], short[2]] : [short[1]] },
          shadow: short[0] < VARIABLES, topLevel: false
        };
        input[slot] = id;
      }
    }
  }
  return target;
}

const ASSET = /^[a-f0-9]{32}\.(svg|png|jpg|jpeg|bmp|gif|wav|mp3)$/;
export const isAssetName = (name) => typeof name === 'string' && ASSET.test(name);

/** File names of all costumes and sounds that these sprites use. */
export const assetsOf = (targets) => [...new Set(targets.flatMap((target) => [...target.costumes, ...target.sounds])
  .map((asset) => asset?.md5ext || `${asset?.assetId}.${asset?.dataFormat}`))].filter(isAssetName);
