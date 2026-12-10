import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const D = process.argv[2];
for (const f of ['skeleton', 'muscles', 'organs', 'vessels', 'nerves', 'joints', 'skeleton-extra']) {
  const doc = await io.read(`${D}/${f}-male.glb`);
  const nodes = doc.getRoot().listNodes().filter(n => n.getMesh());
  const n0 = nodes[0]; const p = n0.getMesh().listPrimitives()[0];
  console.log(f, 'meshNodes', nodes.length, 'attrs', p.listSemantics().join(','), 'extras', JSON.stringify(n0.getExtras()).slice(0, 200), 'name', n0.getName(), 'mode', p.getMode());
}
