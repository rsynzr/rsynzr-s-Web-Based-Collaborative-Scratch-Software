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
  // Blue is the look of Scratch itself. Whoever picks another theme in the editor's settings keeps that one.
  try { if (!localStorage.getItem('tw:theme')) localStorage.setItem('tw:theme', JSON.stringify({ accent: 'blue' })); } catch { /* private mode */ }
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
        style.textContent = `
          [class*="menu-bar_menu-bar_"] { background: var(--brand) !important; border-bottom: 3px solid var(--brand-2); }
          /* These belong to the TurboWarp website, not to a shared workspace. */
          [class*="menu-bar_menu-bar-item"]:has([class*="community-button_"]),[class*="menu-bar_menu-bar-item"]:has([class*="community-button_"]) + [class*="divider_divider"],[class*="menu-bar_feedback-"],[class*="menu-bar_account-info-group"],[class*="menu-bar_title-field"],[class*="menu-bar_author-info"],[class*="project-title-input_"]{display:none!important}
          body.viewing .blocklyFlyout,body.viewing .blocklyToolboxDiv,body.viewing [class*="sprite-selector_"] [class*="action-menu_"],body.viewing [class*="stage-selector_"] [class*="action-menu_"],body.viewing [class*="menu-bar_file-group"],body.viewing [class*="gui_extension-button-container"]{pointer-events:none!important;opacity:.45}`;
        frame.contentDocument.head.append(style);
        const paint = () => {
          const look = getComputedStyle(document.documentElement);
          const target = frame.contentDocument?.documentElement;
          target?.style.setProperty('--brand', look.getPropertyValue('--accent'));
          target?.style.setProperty('--brand-2', look.getPropertyValue('--secondary'));
        };
        paint();
        addEventListener('look', paint);
        window.dispatchEvent(new CustomEvent('editor-frame', { detail: frame.contentWindow }));
      }
      if (editor?.vm.editingTarget) setTimeout(() => resolve({ ...editor, frame }), 500);
      else if (Date.now() > deadline) reject(new Error('The TurboWarp editor did not start.'));
      else setTimeout(check, 200);
    };
    check();
  });
}
