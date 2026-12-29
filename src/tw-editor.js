// Runs the unmodified TurboWarp editor in a same-origin iframe and finds its VM and blocks.
function findEditor(doc) {
  const pending = [doc.querySelector('#app'), ...doc.body.children].filter(Boolean);
  while (pending.length) {
    const element = pending.pop();
    const key = Object.keys(element).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
    for (let fiber = key && element[key]; fiber; fiber = fiber.return) {
      const node = fiber.stateNode;
      if (node?.workspace && node.ScratchBlocks && node.props?.vm) {
        return { vm: node.props.vm, workspace: node.workspace, ScratchBlocks: node.ScratchBlocks };
      }
    }
    pending.push(...element.children);
  }
  return null;
}

export function mountTurboWarp(container) {
  const frame = document.createElement('iframe');
  frame.src = '/tw/editor.html';
  frame.title = 'TurboWarp editor';
  frame.allow = 'microphone; fullscreen; clipboard-read; clipboard-write';
  container.replaceChildren(frame);
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + 60_000;
    const check = () => {
      const editor = frame.contentDocument?.body && findEditor(frame.contentDocument);
      // wait for the default project, otherwise it would overwrite the shared one
      if (editor?.vm.editingTarget && !frame.contentDocument.querySelector('#brand-theme')) {
        const style = frame.contentDocument.createElement('style');
        style.id = 'brand-theme';
        style.textContent = ':root{--looks-secondary:#0f766e!important;--looks-secondary-dark:#0b5c56!important;--looks-transparent:#0f766e59!important;--looks-light-transparent:#0f766e26!important;--extensions-primary:#0f766e!important;--extensions-tertiary:#0b5c56!important;--menu-bar-background:#0f766e!important}';
        frame.contentDocument.head.append(style);
      }
      if (editor?.vm.editingTarget) setTimeout(() => resolve(editor), 500);
      else if (Date.now() > deadline) reject(new Error('The TurboWarp editor did not start.'));
      else setTimeout(check, 200);
    };
    check();
  });
}
