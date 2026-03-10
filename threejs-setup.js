// threejs-setup.js - Minimal Three.js setups for MoneyLab

async function initCoin(containerId) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { Scene, PerspectiveCamera, WebGLRenderer, Mesh, CylinderGeometry, MeshStandardMaterial, AmbientLight, DirectionalLight } = await import('https://unpkg.com/three@0.158.0/build/three.module.js');

  const container = document.getElementById(containerId);
  if (!container) return;
  
  const scene = new Scene();
  const camera = new PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.z = 4;
  
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // performance
  container.appendChild(renderer.domElement);

  // A basic coin made of a thin cylinder
  const geometry = new CylinderGeometry(1.2, 1.2, 0.15, 32);
  // Gold-like material
  const material = new MeshStandardMaterial({ 
    color: 0xffcc00,
    metalness: 0.8, 
    roughness: 0.2
  });
  
  const coin = new Mesh(geometry, material);
  // Rotate so it faces the camera initially like a coin
  coin.rotation.x = Math.PI / 2;
  scene.add(coin);

  const ambient = new AmbientLight(0xffffff, 0.6);
  const dir = new DirectionalLight(0xffffff, 1.2);
  dir.position.set(5, 5, 5);
  scene.add(ambient, dir);

  function animate() {
    // Spin around the Y-axis (which is pointing up through the thin part of the cylinder)
    coin.rotation.y += 0.01;
    // Add a very subtle wobble
    coin.rotation.x = (Math.PI / 2) + Math.sin(Date.now() * 0.002) * 0.1;

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  new ResizeObserver(() => {
    renderer.setSize(container.clientWidth, container.clientHeight);
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
  }).observe(container);
}

// Map endpoints to initializations
document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.endsWith('crypto.html')) {
    initCoin('coin-container');
  }
});
