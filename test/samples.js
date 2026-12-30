// Builds one small program around every block, using the same default inputs as the toolbox.
import { getBoard } from '../shared/boards.js';
import { freshBlock } from '../src/arduino/define.js';
import { BLOCKS, CATEGORIES } from '../src/arduino/program.js';

const text = (value) => ({ shadow: { type: 'words', fields: { TEXT: value } } });

export function samplePrograms(board = 'uno') {
  const state = (type, { inputs, ...extra } = {}) => { const { kind, ...block } = freshBlock(type, getBoard(board)); return { ...block, ...extra, ...(inputs && { inputs }) }; };
  const programs = {};
  for (const category of CATEGORIES) {
    for (const item of category.contents) {
      if (item.kind !== 'block') continue;
      const { json, hat } = BLOCKS[item.type];
      const toggle = state('pin_toggle');
      let blocks;
      if (hat) blocks = [state(item.type, { next: { block: toggle } }), state('event_start', { next: { block: state('serial_print') } })];
      else if ('output' in json) {
        const check = json.output;
        const target = check === 'Boolean' ? state('control_if', { inputs: { COND: { block: state(item.type) }, DO: { block: toggle } } })
          : check === 'Colour' ? state('neo_fill', { inputs: { COLOUR: { block: state(item.type) } } })
            : state('serial_print', { inputs: { TEXT: { ...text(''), block: state(item.type) } } });
        blocks = [state('event_loop', { next: { block: target } })];
      } else {
        blocks = [state('event_start', { next: { block: state(item.type) } })];
        if ('nextStatement' in json) blocks.push(state('event_every', { next: { block: state(item.type) } }));
      }
      programs[item.type] = { blocks: { languageVersion: 0, blocks } };
    }
  }
  return programs;
}
