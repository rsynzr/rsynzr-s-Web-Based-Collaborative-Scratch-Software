// Turns the project in the TurboWarp editor into data that is the same for everyone, and back.
import { strToU8, zipSync } from 'fflate';
import { STAGE } from '../../shared/scratch-model.js';
import { assetsOf, writeOutBlocks } from '../../shared/scratch-project.js';
import { api, each, put } from '../lib/api.js';

export const originals = (vm) => vm.runtime.targets.filter((target) => target.isOriginal);
export const keyOf = (target) => (target.isStage ? STAGE : target.getName());

/** Restores the real ids of the small default blocks, which the saved form leaves out. */
function withIds(json, target) {
  return writeOutBlocks(json, (blockId, input, covered) => {
    const real = target.blocks._blocks[blockId]?.inputs[input];
    return (covered ? real?.shadow : real?.block || real?.shadow) || `${blockId}.${input}`;
  });
}

/** The whole project. TurboWarp would otherwise also shorten every id, and then nobody else could follow later edits. */
export function readProject(vm) {
  const project = JSON.parse(vm.toJSON(undefined, { allowOptimization: false }));
  originals(vm).forEach((target, i) => withIds(project.targets[i], target));
  return project;
}
export const readSprite = (vm, target) => withIds(JSON.parse(vm.toJSON(target.id, { allowOptimization: false })), target);

const NUMBERS = ['x', 'y', 'size', 'direction', 'volume', 'tempo', 'videoTransparency'];
/** Everything about a sprite except its blocks and variables, which have edits of their own. */
export function readLook(target) {
  const now = target.toJSON();
  const asset = (item) => item.broken || item;
  const look = {
    isStage: target.isStage, name: target.isStage ? 'Stage' : target.getName(), currentCostume: now.currentCostume,
    costumes: now.costumes.map((item) => ({ name: item.name, bitmapResolution: asset(item).bitmapResolution, dataFormat: asset(item).dataFormat.toLowerCase(), assetId: asset(item).assetId, md5ext: asset(item).md5, rotationCenterX: asset(item).rotationCenterX, rotationCenterY: asset(item).rotationCenterY })),
    sounds: now.sounds.map((item) => ({ name: item.name, assetId: asset(item).assetId, dataFormat: asset(item).dataFormat.toLowerCase(), format: asset(item).format, rate: asset(item).rate, sampleCount: asset(item).sampleCount, md5ext: asset(item).md5 }))
  };
  for (const name of target.isStage ? ['tempo', 'videoTransparency', 'videoState', 'volume'] : ['volume', 'visible', 'x', 'y', 'size', 'direction', 'draggable', 'rotationStyle']) {
    if (now[name] !== undefined) look[name] = NUMBERS.includes(name) ? Math.round(now[name] * 1000) / 1000 : now[name];
  }
  return JSON.parse(JSON.stringify(look));
}

const place = (roomId, name) => `/api/projects/${roomId}/assets/${name}`;

/** Sends the costumes and sounds that the server does not have yet. */
export async function sendAssets(roomId, vm, names) {
  if (!names.length) return;
  const { missing } = await api(`/api/projects/${roomId}/assets`, { body: { names } });
  if (!missing.length) return;
  const known = new Map(vm.assets.map((asset) => [`${asset.assetId}.${asset.dataFormat}`, asset.data]));
  await each(missing.filter((name) => known.has(name)), (name) => put(place(roomId, name), known.get(name)));
}

/** Browsers keep these files, so opening a project again is quick. */
export async function getAssets(roomId, names) {
  const files = {};
  await each(names, async (name) => {
    const response = await fetch(place(roomId, name)).catch(() => null);
    if (response?.ok) files[name] = [new Uint8Array(await response.arrayBuffer()), { level: 0 }];
    else if (response?.status !== 404) throw new Error('A costume or sound could not be loaded.');
  });
  return files;
}

export async function asArchive(roomId, project) {
  return zipSync({ 'project.json': strToU8(JSON.stringify(project)), ...await getAssets(roomId, assetsOf(project.targets)) }, { level: 0 });
}
