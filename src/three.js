// Local Offline-First bridge to vendor/three.min.js and vendor/OrbitControls.js
const THREE = window.THREE;

if (!THREE) {
  throw new Error('Three.js wurde nicht lokal aus vendor/three.min.js geladen.');
}

export const OrbitControls = THREE.OrbitControls;
export default THREE;

