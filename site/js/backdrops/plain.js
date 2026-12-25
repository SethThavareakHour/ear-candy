// The first backdrop: one flat pink and the shadow of the box.
export default ({ THREE, scene }) => {
  scene.background = new THREE.Color().setRGB(1.114, 0.73, 0.812, THREE.LinearSRGBColorSpace); // what tone mapping turns into the paper colour
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#7a2338', opacity: 0.32 })); floor.receiveShadow = true; scene.add(floor);
  return { look: { paper: '#f3c9d3', ink: '#3a1420' } };
};
