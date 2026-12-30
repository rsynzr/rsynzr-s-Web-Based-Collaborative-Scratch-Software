// Keeps one Blockly workspace equal to everyone else's.
// The server gives every change a number. A second, invisible workspace (`shared`) applies only numbered changes, in that
// order, so it is the same in every browser. What you see runs ahead of it with your own changes. When nothing is waiting
// any more and the two differ, because people edited the same block at once, the visible one is brought back to `shared`.
import * as Blockly from 'blockly/core';

const SHARED = new Set([
  'create', 'delete', 'change', 'move', 'var_create', 'var_delete', 'var_rename', 'var_type_change',
  'comment_create', 'comment_delete', 'comment_change', 'comment_move', 'comment_collapse', 'comment_resize'
]);

/** Describes a program block by block, sorted, so two workspaces can be compared. */
export function describe(workspace) {
  const rows = workspace.getAllBlocks(false).map((block) => {
    const parent = block.getParent();
    const input = parent && (parent.getInputWithBlock(block)?.name || 'next');
    const fields = block.inputList.flatMap((row) => row.fieldRow).filter((field) => field.name && field.SERIALIZABLE)
      .map((field) => `${field.name}=${JSON.stringify(field.saveState())}`);
    const extra = block.saveExtraState ? JSON.stringify(block.saveExtraState()) : '';
    // A filled-in default has no life of its own: it is known by the input it sits in.
    const id = block.isShadow() && parent ? `${parent.id}.${input}` : block.id;
    return [id, block.type, parent && !block.isShadow() ? `${parent.id}.${input}` : '', block.getCommentText() || '', extra, ...fields].join('|');
  });
  for (const variable of workspace.getVariableMap().getAllVariables()) rows.push(`var ${variable.getId()}|${variable.getName()}|${variable.getType()}`);
  return rows.sort();
}

/** A short fingerprint of the program. */
export function digest(workspace) {
  const rows = describe(workspace);
  let hash = 0x811c9dc5;
  for (const char of rows.join('\n')) hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193);
  return `${rows.length}-${(hash >>> 0).toString(16)}`;
}

function samePlaces(a, b) {
  return a.getTopBlocks(false).every((block) => {
    const other = b.getBlockById(block.id);
    if (!other) return false;
    const [one, two] = [block.getRelativeToSurfaceXY(), other.getRelativeToSurfaceXY()];
    return Math.abs(one.x - two.x) < 3 && Math.abs(one.y - two.y) < 3;
  });
}

export class WorkspaceSync {
  /**
   * @param {Blockly.Workspace} workspace what the person sees
   * @param {{send: (message: object) => boolean, changed: () => void, busy?: () => boolean}} hooks
   */
  constructor(workspace, { send, changed, busy = () => false }) {
    this.workspace = workspace;
    this.shared = new Blockly.Workspace();
    this.send = send;
    this.changed = changed;
    this.busy = busy;
    this.pending = [];
    this.batch = [];
    this.incoming = [];
    this.sequence = 0;
    this.stored = 0; // the last change of mine that is on the server's disk
    this.mine = 0; // the last change of mine that has a number
    this.revision = null;
    this.ready = false;
    workspace.addChangeListener((event) => this.capture(event));
    const undo = workspace.undo.bind(workspace);
    workspace.undo = (redo) => {
      // Undoing can reach a block that a collaborator has deleted.
      try { undo(redo); } catch (error) { console.warn('Nothing left to undo here:', error.message); }
    };
  }

  /** Whether everything I did is safe on the server. */
  get safe() { return !this.pending.length && !this.batch.length && this.stored >= this.mine; }
  get clean() { return !this.pending.length && !this.batch.length && !this.incoming.length; }

  capture(event) {
    if (!this.ready || event.isUiEvent || !SHARED.has(event.type)) return;
    this.batch.push(this.outgoing(event));
    // One action often makes several events; they travel together.
    this.timer ||= setTimeout(() => this.flush(), 25);
    this.changed();
  }

  /** Default blocks get a new id in every browser, so an edit to one is addressed by its input instead. */
  outgoing(event) {
    const json = event.toJson();
    const block = json.type === 'change' && this.workspace.getBlockById(json.blockId);
    const parent = block && block.isShadow() && block.getParent();
    if (parent) json.at = [parent.id, parent.getInputWithBlock(block)?.name || ''];
    return json;
  }

  flush() {
    clearTimeout(this.timer);
    this.timer = null;
    if (!this.batch.length) return;
    const op = { type: 'arduino:op', id: crypto.randomUUID(), revision: this.revision, events: this.batch };
    this.batch = [];
    this.pending.push(op);
    this.send(op);
  }

  run(workspace, events) {
    for (const event of events) {
      let json = event;
      try {
        if (json.at) {
          const target = workspace.getBlockById(json.at[0])?.getInputTargetBlock(json.at[1]);
          if (!target?.isShadow()) continue;
          json = { ...json, blockId: target.id };
        }
        Blockly.Events.fromJson(json, workspace).run(true);
      } catch (error) {
        // The block was removed by someone else in the meantime: there is nothing left to change.
        console.warn('Skipped a block change:', json.type, error.message);
      }
    }
  }

  quietly(action) {
    Blockly.Events.disable();
    try { action(); } finally { Blockly.Events.enable(); }
  }

  /** Copies `shared` into the visible workspace. */
  show() {
    const view = this.workspace.rendered && { scale: this.workspace.scale, x: this.workspace.scrollX, y: this.workspace.scrollY };
    const state = Blockly.serialization.workspaces.save(this.shared);
    this.quietly(() => {
      this.workspace.clear();
      Blockly.serialization.workspaces.load(state, this.workspace, { recordUndo: false });
      for (const op of this.pending) this.run(this.workspace, op.events);
    });
    this.workspace.clearUndo();
    if (view && this.sequence) {
      this.workspace.setScale(view.scale);
      this.workspace.scroll(view.x, view.y);
    }
  }

  /** Loads the shared project, then puts back changes that the server has not seen yet. */
  load(document) {
    const sameProject = this.revision === document.revision;
    this.flush();
    const accepted = new Set([...(document.acceptedIds || []), ...document.ops.map((op) => op.id)]);
    this.pending = sameProject ? this.pending.filter((op) => !accepted.has(op.id)) : [];
    this.incoming = [];
    this.quietly(() => {
      this.shared.clear();
      Blockly.serialization.workspaces.load(document.state || {}, this.shared, { recordUndo: false });
      for (const op of document.ops) this.run(this.shared, op.events);
    });
    this.show();
    this.revision = document.revision;
    this.sequence = document.sequence;
    this.mine = this.stored = 0;
    this.ready = true;
    this.pending.forEach((op) => this.send(op));
    this.changed();
  }

  receive(op) {
    if (!this.ready) return;
    this.incoming.push(op);
    this.process();
  }

  /** Waits while a block is being dragged, because its parent must not change under the pointer. */
  process() {
    clearTimeout(this.retry);
    while (this.incoming.length) {
      const op = this.incoming[0];
      const mine = this.pending.findIndex((candidate) => candidate.id === op.id);
      if (mine < 0 && this.busy()) {
        this.retry = setTimeout(() => this.process(), 60);
        return;
      }
      this.incoming.shift();
      if (mine >= 0) { this.pending.splice(mine, 1); this.mine = Math.max(this.mine, op.sequence); }
      if (op.sequence <= this.sequence) continue;
      this.sequence = op.sequence;
      this.quietly(() => {
        this.run(this.shared, op.events);
        if (mine < 0) this.run(this.workspace, op.events);
      });
      if (mine < 0) this.compare = true;
    }
    this.settle();
    this.changed();
  }

  /** Once nothing is waiting, makes sure that this screen shows exactly what everyone else has. */
  settle() {
    if (!this.compare || !this.clean) return;
    if (this.busy()) {
      this.retry = setTimeout(() => this.process(), 200);
      return;
    }
    this.compare = false;
    if (digest(this.workspace) !== digest(this.shared) || !samePlaces(this.workspace, this.shared)) this.show();
  }

  /** The project exactly as the server numbered it, ready to be saved. */
  save() { return { sequence: this.sequence, state: Blockly.serialization.workspaces.save(this.shared) }; }
}
