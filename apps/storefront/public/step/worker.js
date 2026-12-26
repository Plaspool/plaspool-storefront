importScripts("occt-import-js.js");

onmessage = async ({ data }) => {
  const occt = await occtimportjs();
  const { success, meshes } = occt.ReadStepFile(new Uint8Array(data), { linearUnit: "millimeter" });
  const parts = success
    ? meshes.map((mesh) => ({
        position: new Float32Array(mesh.attributes.position.array),
        index: new Uint32Array(mesh.index.array),
      }))
    : [];
  postMessage(parts, parts.flatMap((part) => [part.position.buffer, part.index.buffer]));
};
