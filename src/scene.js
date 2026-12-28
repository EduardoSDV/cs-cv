// The river, the hills and three single sculls. Everything is made from simple shapes.
import {
  AmbientLight, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry,
  RingGeometry, Scene, Shape, ShaderMaterial, ShapeGeometry, SphereGeometry, Vector3, WebGLRenderer, BoxGeometry,
} from "three";

export const START = -7.5, FINISH = 13.5;
const LANES = [-3.4, 0.4, 4.4];
const SKY = "#ffd9b8", DEEP = "#0b4a59", LIGHT = "#2f8a94";

const lambert = (color) => new MeshLambertMaterial({ color });

function hills(z, height, color, seed) {
  const shape = new Shape();
  shape.moveTo(-90, -1);
  for (let x = -90; x <= 90; x += 1.5) shape.lineTo(x, height * (0.55 + 0.25 * Math.sin(x * 0.07 + seed) + 0.14 * Math.sin(x * 0.19 + seed * 2.3) + 0.05 * Math.sin(x * 0.6 + seed)));
  shape.lineTo(90, -1);
  const mesh = new Mesh(new ShapeGeometry(shape), new MeshBasicMaterial({ color, fog: false }));
  mesh.position.z = z;
  return mesh;
}

function trees() {
  const count = 260, mesh = new InstancedMesh(new ConeGeometry(0.75, 3, 6), lambert("#ffffff"), count), at = new Matrix4(), tint = new Color();
  for (let i = 0; i < count; i++) {
    const r = (n) => Math.abs(Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1, size = 0.6 + r(1) * 0.9;
    at.makeScale(size, size * (0.8 + r(2) * 0.7), size).setPosition(-52 + r(3) * 104, size * 1.1 - 0.3, -17 - r(4) * 6);
    mesh.setMatrixAt(i, at);
    mesh.setColorAt(i, tint.set(["#0f4a45", "#1a5c4f", "#c4622d", "#8f2f2b", "#246b56", "#14504a"][Math.floor(r(5) * 6)]));
  }
  return mesh;
}

function water() {
  const material = new ShaderMaterial({
    uniforms: { time: { value: 0 }, deep: { value: new Color(DEEP) }, light: { value: new Color(LIGHT) }, sky: { value: new Color(SKY) } },
    vertexShader: "varying vec3 place; void main() { place = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0); }",
    fragmentShader: `
      uniform float time; uniform vec3 deep, light, sky; varying vec3 place;
      float wave(vec2 p) { return sin(p.x * 0.9 + time * 0.7 + sin(p.y * 1.7 + time * 0.3) * 1.3) * sin(p.y * 2.9 - time * 0.5 + sin(p.x * 0.45) * 1.6); }
      void main() {
        float near = smoothstep(-20.0, 16.0, place.z);
        vec3 color = mix(mix(light, sky, 0.18), deep, near);
        float glint = wave(place.xz) * 0.6 + wave(place.xz * 2.3 + 4.0) * 0.4;
        color = mix(color, light, smoothstep(0.42, 0.5, glint) * 0.55);
        float sun = exp(-pow((place.x - 12.0 + place.z * 0.12) / 5.0, 2.0)) * (1.0 - near * 0.75);
        color = mix(color, vec3(1.0, 0.86, 0.62), smoothstep(0.25, 0.4, glint) * sun * 0.9);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(220, 84), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.z = 8;
  return mesh;
}

function scull(color) {
  const boat = new Group(), hull = new Mesh(new SphereGeometry(1, 24, 12), lambert("#f7fbfb"));
  hull.scale.set(3.5, 0.26, 0.27);
  hull.position.y = 0.12;
  const deck = new Mesh(new SphereGeometry(1, 24, 12), lambert(color));
  deck.scale.set(3.3, 0.16, 0.2);
  deck.position.y = 0.26;
  boat.add(hull, deck);

  const rower = new Group();
  const back = new Mesh(new CapsuleGeometry(0.2, 0.5, 4, 10), lambert(color)), head = new Mesh(new SphereGeometry(0.17, 14, 12), lambert("#e0a884"));
  back.position.y = 0.42;
  head.position.y = 0.98;
  rower.add(back, head);
  rower.position.set(0, 0.42, 0);
  const legs = new Mesh(new BoxGeometry(0.85, 0.16, 0.3), lambert("#12343d"));
  legs.position.set(-0.5, 0.48, 0);
  boat.add(rower, legs);

  const oars = [-1, 1].map((side) => {
    const oar = new Group(), turn = new Group();
    const shaft = new Mesh(new CylinderGeometry(0.028, 0.028, 2.7, 6), lambert("#f2efe6")), blade = new Mesh(new BoxGeometry(0.3, 0.05, 0.62), lambert(color));
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = side * 1.0;
    blade.position.z = side * 2.5;
    turn.add(shaft, blade);
    oar.add(turn);
    oar.position.set(-0.25, 0.55, side * 0.35);
    boat.add(oar);
    return { oar, turn, blade, side };
  });
  return { boat, rower, oars };
}

export function buildScene(canvas, colors) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0, 0);
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 200);
  scene.fog = new Fog(SKY, 30, 95);
  scene.add(new AmbientLight("#cfe6ee", 1.9));
  const sun = new DirectionalLight("#ffe2b8", 2.6);
  sun.position.set(14, 12, 6);
  scene.add(sun);
  const disc = new Mesh(new CircleGeometry(4.6, 48), new MeshBasicMaterial({ color: "#fff3d6", fog: false }));
  disc.position.set(37, 6.5, -70);
  const river = water();
  scene.add(disc, hills(-60, 11, "#8fb9bd", 1.4), hills(-45, 7.5, "#5c9599", 4.1), hills(-32, 4.6, "#2f7076", 7.7), trees(), river);

  // Buoys between the lanes, yellow for the last stretch, as on a real course.
  const buoys = new InstancedMesh(new SphereGeometry(0.11, 10, 8), lambert("#ffffff"), 4 * 25), at = new Matrix4();
  [-5.4, -1.5, 2.4, 6.5].forEach((z, row) => {
    for (let i = 0; i < 25; i++) {
      at.makeTranslation(-13 + (i * 30) / 24, 0.05, z);
      buoys.setMatrixAt(row * 25 + i, at);
      buoys.setColorAt(row * 25 + i, new Color(i > 19 ? "#ffc531" : "#ffffff"));
    }
  });
  scene.add(buoys);

  const boats = LANES.map((z, i) => {
    const made = scull(colors[i]);
    made.boat.position.set(START, 0, z);
    made.boat.scale.setScalar(1.12);
    scene.add(made.boat);
    return { ...made, z, x: START, speed: 0, stroke: 1, waiting: 0 };
  });

  // Each stroke leaves two rings on the water, which grow and fade.
  const rings = Array.from({ length: 48 }, () => {
    const ring = new Mesh(new RingGeometry(0.75, 1, 28), new MeshBasicMaterial({ color: "#d9f3f3", transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.age = 9;
    scene.add(ring);
    return ring;
  });
  let next = 0;

  // A wake: a long thin triangle behind each boat.
  for (const boat of boats) {
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute([-2.8, 0.02, 0, -8, 0.02, -0.75, -8, 0.02, 0.75], 3));
    boat.wake = new Mesh(shape, new MeshBasicMaterial({ color: "#d9f3f3", transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }));
    boat.boat.add(boat.wake);
  }

  const spot = new Vector3();
  return {
    boats,
    size(width, height) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      const narrow = Math.max(0, Math.min(1, (1.7 - width / height) / 1.1));
      camera.aspect = width / height;
      camera.fov = 27 + narrow * 27;
      camera.position.set(3, 7.5 + narrow * 7, 31 + narrow * 8);
      camera.lookAt(2.4, 4.6 - narrow * 0.8, 0);
      camera.updateProjectionMatrix();
    },
    step(seconds, time) {
      river.material.uniforms.time.value = time;
      boats.forEach((boat, i) => {
        if (boat.stroke >= 1 && boat.waiting > 0) {
          boat.waiting--;
          boat.stroke = 0;
          boat.splashed = false;
        }
        // The first 45% of a stroke is the pull, with the blades in the water. Then they swing back above it.
        if (boat.stroke < 1) boat.stroke = Math.min(1, boat.stroke + seconds / 0.52);
        const pull = Math.min(1, boat.stroke / 0.45), swing = Math.max(0, (boat.stroke - 0.45) / 0.55), ease = (t) => t * t * (3 - 2 * t);
        const reach = boat.stroke < 0.45 ? 1 - ease(pull) : ease(swing);
        for (const { oar, turn, side, blade } of boat.oars) {
          oar.rotation.y = side * (reach * 1.15 - 0.55);
          turn.rotation.x = side * (boat.stroke < 0.45 ? 0.2 : 0.2 - Math.sin(swing * Math.PI * 0.5) * 0.19);
          blade.rotation.z = boat.stroke < 0.45 ? Math.PI / 2 : 0;
        }
        boat.rower.rotation.z = -0.32 + reach * 0.62;
        boat.rower.position.x = 0.22 - reach * 0.5;
        if (boat.stroke > 0.4 && !boat.splashed) {
          boat.splashed = true;
          for (const side of [-1, 1]) {
            const ring = rings[next++ % rings.length];
            ring.position.set(boat.x - 1.2, 0.03, boat.z + side * 3);
            ring.age = 0;
          }
        }
        boat.x += (boat.goal - boat.x) * Math.min(1, seconds * 3.2) || 0;
        boat.speed += ((boat.goal - boat.x) * 3 - boat.speed) * Math.min(1, seconds * 4) || 0;
        boat.wake.material.opacity = Math.min(0.3, boat.speed * 0.16);
        boat.boat.position.set(boat.x, Math.sin(time * 1.6 + i * 2) * 0.025, boat.z);
        boat.boat.rotation.z = Math.sin(time * 1.3 + i) * 0.006;
      });
      for (const ring of rings) {
        ring.age += seconds;
        const size = 0.22 + ring.age * 0.4;
        ring.scale.set(size, size, 1);
        ring.material.opacity = Math.max(0, 0.75 - ring.age * 0.32);
      }
      renderer.render(scene, camera);
    },
    // Where a boat is on the page, for its label.
    place(i, width, height) {
      spot.set(boats[i].x, 1.9, boats[i].z).project(camera);
      return { x: ((spot.x + 1) / 2) * width, y: ((1 - spot.y) / 2) * height };
    },
  };
}
