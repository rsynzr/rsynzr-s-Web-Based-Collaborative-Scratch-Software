// Everything needed to turn saved blocks into a sketch, with or without a screen.
import * as Blockly from 'blockly/core';
import * as en from 'blockly/msg/en';
import { ArduinoGenerator } from './generator.js';
import { BLOCKS, CATEGORIES, defineBlocks } from './define.js';
import './blocks.js';
import { setupLibraryBlocks } from './library-blocks.js';
import { setupProcedures } from './procedures.js';

export const generator = new ArduinoGenerator();
let ready = false;
/** @param {{FieldColour: Function, FieldBitmap: Function}} fields picker plugins, passed in because they differ in Node and the browser */
export function prepare(fields) {
  if (ready) return;
  ready = true;
  Blockly.setLocale(en.default || en);
  setupProcedures(generator);
  defineBlocks(generator, fields);
  setupLibraryBlocks(generator);
  // Bumping blocks to random places would put them somewhere else on every screen.
  Blockly.config.bumpRandomness = 0;
}
export const generate = (workspace, boardId) => generator.generate(workspace, boardId);
export { BLOCKS, CATEGORIES };
