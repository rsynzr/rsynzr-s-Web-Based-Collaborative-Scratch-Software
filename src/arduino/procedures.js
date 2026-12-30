// "My Blocks": Blockly's function blocks, worded for this editor and written as C++ functions.
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import { ORDER } from './generator.js';

const TYPES = { String: 'String', Boolean: 'bool', Colour: 'uint32_t' };

export function setupProcedures(generator) {
  Object.assign(Blockly.Msg, {
    PROCEDURES_DEFNORETURN_TITLE: 'define', PROCEDURES_DEFRETURN_TITLE: 'define',
    PROCEDURES_DEFNORETURN_PROCEDURE: 'my block', PROCEDURES_DEFRETURN_PROCEDURE: 'my reporter',
    PROCEDURES_DEFRETURN_RETURN: 'answer with', PROCEDURES_BEFORE_PARAMS: 'with', PROCEDURES_CALL_BEFORE_PARAMS: 'with',
    PROCEDURES_MUTATORCONTAINER_TITLE: 'inputs', PROCEDURES_MUTATORARG_TITLE: 'number input',
    PROCEDURES_CALLNORETURN_HELPURL: '', PROCEDURES_CALLRETURN_HELPURL: '', PROCEDURES_DEFNORETURN_HELPURL: '',
    PROCEDURES_DEFRETURN_HELPURL: '', PROCEDURES_IFRETURN_HELPURL: '',
    PROCEDURES_DEFNORETURN_TOOLTIP: 'Makes your own block. Use the gear to add inputs.',
    PROCEDURES_DEFRETURN_TOOLTIP: 'Makes your own block that answers with a value.'
  });

  const define = (withAnswer) => (block, g) => {
    const name = g.getProcedureName(block.getFieldValue('NAME'));
    const inputs = block.getVarModels().map((model) => `${g.number} ${g.variable(model.getId())}`).join(', ');
    const type = withAnswer ? TYPES[g.returnKind(block)] || g.number : 'void';
    const answer = withAnswer ? g.value(block, 'RETURN', ORDER.NONE, type === 'String' ? 'String("")' : '0') : '';
    const code = g.scrub_(block, `${type} ${name}(${inputs}) {\n${block.getInput('STACK') ? g.statementToCode(block, 'STACK') : ''}` +
      `${answer ? `  return ${answer};\n` : ''}}`, true);
    g.procedures.push({ prototype: `${type} ${name}(${inputs});`, code });
    return null;
  };
  const invoke = (block, g) => `${g.getProcedureName(block.getFieldValue('NAME'))}(` +
    `${block.getVarModels().map((_, i) => g.value(block, `ARG${i}`)).join(', ')})`;

  Object.assign(generator.forBlock, {
    procedures_defnoreturn: define(false),
    procedures_defreturn: define(true),
    procedures_callnoreturn: (block, g) => `${invoke(block, g)};\n`,
    procedures_callreturn: (block, g) => [invoke(block, g), ORDER.ATOMIC],
    procedures_ifreturn: (block, g) => `if (${g.value(block, 'CONDITION', ORDER.NONE, 'false')}) return` +
      `${block.getInput('VALUE') ? ` ${g.value(block, 'VALUE')}` : ''};\n`
  });
}
