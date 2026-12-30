// Blockly without a screen, for tests.
import { JSDOM } from 'jsdom';
import * as Blockly from 'blockly/core';
import { FieldColour } from '@blockly/field-colour';
import { FieldBitmap } from '@blockly/field-bitmap';
import { prepare } from '../src/arduino/program.js';

const { window } = new JSDOM('<!DOCTYPE html>');
// The colour picker builds its swatches early and checks their class.
Object.assign(globalThis, { document: window.document, HTMLElement: window.HTMLElement });
Blockly.utils.xml.injectDependencies(window);
prepare({ FieldColour, FieldBitmap });
export { Blockly };
