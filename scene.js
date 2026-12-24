(function (global) {
  'use strict';

  var TREE_HEIGHT = 7.4;
  var HALF_H = TREE_HEIGHT * 0.5;
  var BASE_RADIUS = 2.48;
  var STAR_Y = HALF_H + 0.34;
  var ASSEMBLE_DURATION = 2.65;

  var VERTEX_SHADER = [
    'attribute vec3 aStartPos;',
    'attribute vec3 aTargetPos;',
    'attribute vec3 aColor;',
    'attribute float aSize;',
    'attribute float aPhase;',
    'attribute float aDelay;',
    'attribute float aType;',
    'uniform float uAssemble;',
    'uniform float uTime;',
    'uniform float uPixelRatio;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  float localP = clamp((uAssemble * 1.48 - aDelay * 0.48), 0.0, 1.0);',
    '  float eased = 1.0 - pow(1.0 - localP, 3.0);',
    '  float swirl = (1.0 - eased) * (aType > 1.5 && aType < 2.5 ? 4.2 : 7.5);',
    '  vec3 pos = mix(aStartPos, aTargetPos, eased);',
    '  float c = cos(swirl);',
    '  float s = sin(swirl);',
    '  pos.xz = mat2(c, -s, s, c) * pos.xz;',
    '  // Gentle vertical wave during formation',
    '  pos.y += sin(localP * 3.14159265) * 0.42 * (1.0 - abs(aDelay - 0.5));',
    '  // Post-assembly subtle breathing & breeze',
    '  float settled = smoothstep(0.7, 1.0, eased);',
    '  if (aType < 0.5) {',
    '    float sway = sin(uTime * 1.15 + aPhase + pos.y * 0.55) * 0.028 * settled;',
    '    pos.x += sway;',
    '    pos.z += cos(uTime * 0.95 + aPhase + pos.y * 0.4) * 0.022 * settled;',
    '  } else if (aType > 1.5 && aType < 2.5) {',
    '    // Slow orbit for base stardust magic rings',
    '    float rAngle = uTime * 0.16 * settled;',
    '    float rc = cos(rAngle);',
    '    float rs = sin(rAngle);',
    '    pos.xz = mat2(rc, -rs, rs, rc) * pos.xz;',
    '    pos.y += sin(uTime * 1.6 + aPhase) * 0.03 * settled;',
    '  }',
    '  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
    '  gl_Position = projectionMatrix * mvPosition;',
    '  float dist = max(-mvPosition.z, 1.5);',
    '  float twinkle = 0.72 + 0.28 * sin(uTime * 2.7 + aPhase * 6.28318);',
    '  vec3 col = aColor;',
    '  float sizeBoost = 1.0;',
    '  float alpha = 0.85;',
    '  if (aType > 0.5 && aType < 1.5) {',
    '    // Double-helix champagne ribbon upward flowing shimmer',
    '    float flow = sin(aTargetPos.y * 2.3 - uTime * 3.2 + aPhase * 2.0) * 0.5 + 0.5;',
    '    float pulse = pow(flow, 3.0);',
    '    col = mix(aColor, vec3(1.0, 0.97, 0.86), pulse * 0.65);',
    '    sizeBoost = 1.0 + pulse * 0.45;',
    '    alpha = 0.78 + 0.22 * twinkle + pulse * 0.2;',
    '  } else if (aType > 2.5) {',
    '    // Warm inner-core amber bokeh',
    '    float glow = 0.65 + 0.35 * sin(uTime * 1.9 + aPhase * 4.0);',
    '    sizeBoost = 1.0 + glow * 0.3;',
    '    alpha = (0.38 + 0.26 * glow) * mix(0.35, 1.0, eased);',
    '  } else if (aType > 1.5) {',
    '    alpha = (0.48 + 0.42 * twinkle) * mix(0.25, 1.0, eased);',
    '  } else {',
    '    alpha = (0.62 + 0.38 * twinkle) * mix(0.45, 1.0, eased);',
    '    sizeBoost = 0.9 + 0.2 * twinkle;',
    '  }',
    '  // Slight extra brilliance during convergence burst',
    '  col += vec3(0.18, 0.14, 0.06) * sin(localP * 3.14159265) * 0.55;',
    '  vColor = col;',
    '  vAlpha = alpha;',
    '  float ptSize = aSize * sizeBoost * uPixelRatio * (175.0 / dist);',
    '  gl_PointSize = clamp(ptSize, 1.4, aType > 2.5 ? 42.0 : 30.0);',
    '}'
  ].join('\n');

  var FRAGMENT_SHADER = [
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  vec2 uv = gl_PointCoord - vec2(0.5);',
    '  float d = length(uv);',
    '  if (d > 0.5) discard;',
    '  float t = max(0.0, 1.0 - d * 2.0);',
    '  float core = t * t * t;',
    '  float halo = t * 0.52;',
    '  float strength = clamp(core + halo, 0.0, 1.0);',
    '  vec3 color = vColor * (0.82 + 0.65 * core);',
    '  gl_FragColor = vec4(color, strength * vAlpha);',
    '}'
  ].join('\n');

  var SNOW_VERTEX_SHADER = [
    'attribute float aSize;',
    'attribute float aPhase;',
    'uniform float uPixelRatio;',
    'varying float vAlpha;',
    'void main() {',
    '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
    '  gl_Position = projectionMatrix * mvPosition;',
    '  float dist = max(-mvPosition.z, 1.5);',
    '  gl_PointSize = clamp(aSize * uPixelRatio * (145.0 / dist), 1.0, 32.0);',
    '  vAlpha = clamp(1.25 - dist * 0.032, 0.18, 0.85) * (0.7 + 0.3 * sin(aPhase));',
    '}'
  ].join('\n');

  var SNOW_FRAGMENT_SHADER = [
    'varying float vAlpha;',
    'void main() {',
    '  vec2 uv = gl_PointCoord - vec2(0.5);',
    '  float d = length(uv);',
    '  if (d > 0.5) discard;',
    '  float soft = pow(max(0.0, 1.0 - d * 2.0), 1.85);',
    '  gl_FragColor = vec4(0.95, 0.97, 1.0, soft * vAlpha);',
    '}'
  ].join('\n');

  var FIREWORK_VERTEX_SHADER = [
    'attribute vec3 aColor;',
    'attribute float aSize;',
    'attribute float aLife;',
    'uniform float uPixelRatio;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
    '  gl_Position = projectionMatrix * mvPosition;',
    '  float dist = max(-mvPosition.z, 1.5);',
    '  gl_PointSize = clamp(aSize * (0.4 + 0.6 * aLife) * uPixelRatio * (180.0 / dist), 1.0, 48.0);',
    '  vColor = aColor;',
    '  vAlpha = clamp(aLife, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FIREWORK_FRAGMENT_SHADER = [
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  vec2 uv = gl_PointCoord - vec2(0.5);',
    '  float d = length(uv);',
    '  if (d > 0.5) discard;',
    '  float t = max(0.0, 1.0 - d * 2.0);',
    '  float core = t * t * t * t;',
    '  float halo = t * t * 0.58;',
    '  gl_FragColor = vec4(vColor * (0.85 + 0.7 * core), (core + halo) * vAlpha);',
    '}'
  ].join('\n');

  function createGlowTexture(innerRgba, midRgba, edgeRgba, rays, zeroRgba) {
    var size = 256;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var g = c.getContext('2d');
    var cx = size / 2;
    var cy = size / 2;

    var fadeOut = zeroRgba || 'rgba(255,210,120,0)';
    var grad = g.createRadialGradient(cx, cy, 0, cx, cy, cx * 0.96);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.2, midRgba);
    grad.addColorStop(0.45, edgeRgba);
    grad.addColorStop(0.72, fadeOut);
    grad.addColorStop(1, fadeOut);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);

    if (rays) {
      g.save();
      g.translate(cx, cy);
      g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 4; i++) {
        g.save();
        g.rotate((i * Math.PI) / 4);
        var len = i % 2 === 0 ? cx * 0.92 : cx * 0.56;
        var thick = i % 2 === 0 ? 5.2 : 3.0;
        var rg = g.createLinearGradient(-len, 0, len, 0);
        rg.addColorStop(0, 'rgba(255,232,165,0)');
        rg.addColorStop(0.25, 'rgba(255,238,185,0.14)');
        rg.addColorStop(0.45, 'rgba(255,244,205,0.48)');
        rg.addColorStop(0.5, 'rgba(255,255,240,0.92)');
        rg.addColorStop(0.55, 'rgba(255,244,205,0.48)');
        rg.addColorStop(0.75, 'rgba(255,238,185,0.14)');
        rg.addColorStop(1, 'rgba(255,232,165,0)');
        g.fillStyle = rg;
        g.fillRect(-len, -thick * 0.5, len * 2, thick);
        g.restore();
      }
      g.restore();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createFacetedStarGeometry(outerR, innerR, depth) {
    var points = 5;
    var ring = [];
    for (var i = 0; i < points * 2; i++) {
      var angle = (i * Math.PI) / points + Math.PI / 2;
      var r = i % 2 === 0 ? outerR : innerR;
      ring.push([Math.cos(angle) * r, Math.sin(angle) * r, 0]);
    }
    var positions = [];
    var front = [0, 0, depth];
    var back = [0, 0, -depth];
    for (var j = 0; j < ring.length; j++) {
      var a = ring[j];
      var b = ring[(j + 1) % ring.length];
      // Front triangle (CCW)
      positions.push(front[0], front[1], front[2], a[0], a[1], a[2], b[0], b[1], b[2]);
      // Back triangle (CW flipped for outward normal)
      positions.push(back[0], back[1], back[2], b[0], b[1], b[2], a[0], a[1], a[2]);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildTreeParticleData() {
    var foliageCount = 5600;
    var coreBokehCount = 380;
    var ribbonCount = 1600;
    var ringCount = 1300;
    var total = foliageCount + coreBokehCount + ribbonCount + ringCount;

    var startPos = new Float32Array(total * 3);
    var targetPos = new Float32Array(total * 3);
    var colors = new Float32Array(total * 3);
    var sizes = new Float32Array(total);
    var phases = new Float32Array(total);
    var delays = new Float32Array(total);
    var types = new Float32Array(total);

    var cDeepGreen = new THREE.Color('#0f6b46');
    var cEmerald = new THREE.Color('#24b374');
    var cBrightGreen = new THREE.Color('#4ce09b');
    var cMint = new THREE.Color('#a3f7ce');
    var cGoldTip = new THREE.Color('#f5d47a');
    var cChampagne = new THREE.Color('#ffe599');
    var cWarmGold = new THREE.Color('#ffbf47');
    var cIvory = new THREE.Color('#fff8e0');
    var cAmber = new THREE.Color('#f59f3d');
    var tmpColor = new THREE.Color();

    var idx = 0;

    function pushParticle(sx, sy, sz, tx, ty, tz, col, size, delay, type) {
      var i3 = idx * 3;
      startPos[i3] = sx;
      startPos[i3 + 1] = sy;
      startPos[i3 + 2] = sz;
      targetPos[i3] = tx;
      targetPos[i3 + 1] = ty;
      targetPos[i3 + 2] = tz;
      colors[i3] = col.r;
      colors[i3 + 1] = col.g;
      colors[i3 + 2] = col.b;
      sizes[idx] = size;
      phases[idx] = Math.random();
      delays[idx] = delay;
      types[idx] = type;
      idx++;
    }

    function randomNebula() {
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      var r = randRange(4.8, 12.2);
      return [
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * 0.72 + randRange(-0.8, 1.2),
        r * Math.sin(phi) * Math.sin(theta)
      ];
    }

    // 1. Tiered Emerald Pine Foliage (~6,800)
    var tiers = 8;
    for (var i = 0; i < foliageCount; i++) {
      var u = Math.pow(Math.random(), 0.76); // slightly denser lower down
      var hNorm = 1.0 - u; // 0 bottom -> 1 apex
      var tierIdx = Math.min(tiers - 1, Math.floor(hNorm * tiers));
      var tierFrac = hNorm * tiers - tierIdx; // 0 bottom of tier -> 1 top of tier

      var baseConeR = BASE_RADIUS * Math.pow(1.0 - hNorm, 0.88);
      // Distinct layered bough silhouette
      var tierFlare = 1.0 + 0.34 * Math.pow(1.0 - tierFrac, 1.35);
      var branchCount = Math.max(5, 9 - Math.floor(hNorm * 4));
      var angle = Math.random() * Math.PI * 2;
      var branchWave = 0.82 + 0.24 * Math.pow(0.5 + 0.5 * Math.cos(angle * branchCount + tierIdx * 1.1), 1.6);

      var shellBias = Math.pow(Math.random(), 0.42); // rich volume with crisp outer tips
      var r = baseConeR * tierFlare * branchWave * shellBias;
      if (hNorm > 0.96) r *= 0.35;

      var droop = -0.24 * (r / Math.max(BASE_RADIUS, 0.01)) * (1.0 - tierFrac * 0.65);
      var y = -HALF_H + hNorm * TREE_HEIGHT + droop + randRange(-0.07, 0.07);
      var x = Math.cos(angle) * r;
      var z = Math.sin(angle) * r;

      if (shellBias > 0.91 && Math.random() < 0.28) {
        tmpColor.copy(cGoldTip).lerp(cChampagne, Math.random() * 0.45);
      } else if (shellBias > 0.78 && Math.random() < 0.32) {
        tmpColor.copy(cBrightGreen).lerp(cMint, Math.random() * 0.55);
      } else {
        tmpColor.copy(cDeepGreen).lerp(cEmerald, Math.min(1, shellBias * 0.85 + hNorm * 0.25));
      }

      var size = randRange(0.20, 0.38) * (shellBias > 0.86 ? 1.15 : 0.95);
      var neb = randomNebula();
      var delay = Math.min(1, Math.max(0, hNorm * 0.92 + Math.random() * 0.08));
      pushParticle(neb[0], neb[1], neb[2], x, y, z, tmpColor, size, delay, 0.0);
    }

    // 2. Warm Inner-Core Amber Bokeh (~520)
    for (var b = 0; b < coreBokehCount; b++) {
      var bh = Math.pow(Math.random(), 1.15);
      var br = BASE_RADIUS * (1.0 - bh) * 0.48 * Math.sqrt(Math.random());
      var bang = Math.random() * Math.PI * 2;
      var bx = Math.cos(bang) * br;
      var by = -HALF_H + bh * TREE_HEIGHT * 0.92;
      var bz = Math.sin(bang) * br;
      tmpColor.copy(cAmber).lerp(cWarmGold, Math.random() * 0.65);
      var bNeb = randomNebula();
      pushParticle(bNeb[0], bNeb[1], bNeb[2], bx, by, bz, tmpColor, randRange(0.28, 0.52), bh * 0.85, 3.0);
    }

    // 3. Double-Helix Champagne-Gold Ribbons (~1,800)
    var turns = 4.5;
    for (var k = 0; k < ribbonCount; k++) {
      var strand = k % 2;
      var t = Math.random(); // 0 bottom -> 1 top
      var theta = t * turns * Math.PI * 2 + strand * Math.PI;
      var coneR = BASE_RADIUS * Math.pow(1.0 - t, 0.88) * 1.16 + 0.14 * (1.0 - t);
      var spread = randRange(-0.045, 0.045);
      var rx = Math.cos(theta) * (coneR + spread);
      var rz = Math.sin(theta) * (coneR + spread);
      var ry = -HALF_H + t * (TREE_HEIGHT - 0.12) + randRange(-0.05, 0.05);
      tmpColor.copy(cChampagne).lerp(Math.random() < 0.42 ? cIvory : cWarmGold, Math.random() * 0.65);
      var rNeb = randomNebula();
      pushParticle(rNeb[0], rNeb[1], rNeb[2], rx, ry, rz, tmpColor, randRange(0.24, 0.44), t * 0.95, 1.0);
    }

    // 4. Base Stardust Magic Rings & Snowfield (~1,300)
    for (var m = 0; m < ringCount; m++) {
      var pick = Math.random();
      var gr = 0;
      var gy = -HALF_H - 0.14;
      if (pick < 0.68) {
        // Concentric glowing rings
        var ringChoice = Math.floor(Math.random() * 4);
        var ringRadii = [2.2, 2.85, 3.5, 4.2];
        gr = ringRadii[ringChoice] + randRange(-0.14, 0.14);
        gy += randRange(-0.06, 0.06);
        tmpColor.copy(ringChoice % 2 === 0 ? cChampagne : cEmerald).lerp(cIvory, ringChoice % 2 === 0 ? 0.28 : 0.12);
      } else {
        // Soft stardust snowfield carpet
        gr = Math.sqrt(Math.random()) * 4.8;
        gy += randRange(-0.16, 0.03);
        tmpColor.copy(Math.random() < 0.4 ? cMint : cGoldTip).lerp(cIvory, 0.35);
      }
      var ga = Math.random() * Math.PI * 2;
      var gx = Math.cos(ga) * gr;
      var gz = Math.sin(ga) * gr;
      var gNeb = randomNebula();
      pushParticle(gNeb[0], gNeb[1], gNeb[2], gx, gy, gz, tmpColor, randRange(0.15, 0.30), randRange(0.0, 0.32), 2.0);
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3));
    geo.setAttribute('aStartPos', new THREE.BufferAttribute(startPos, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));
    geo.setAttribute('aType', new THREE.BufferAttribute(types, 1));
    // Generous bounding sphere so frustum culling never clips particles
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 25);
    return geo;
  }

  function buildOrnamentsGroup() {
    var group = new THREE.Group();
    var rubyMat = new THREE.MeshPhongMaterial({
      color: 0xe63946,
      emissive: 0x6b0b18,
      emissiveIntensity: 0.72,
      specular: 0xffd7d7,
      shininess: 95
    });
    var goldMat = new THREE.MeshPhongMaterial({
      color: 0xffb703,
      emissive: 0x824c00,
      emissiveIntensity: 0.65,
      specular: 0xfff6cf,
      shininess: 115
    });
    var rubyGlowTex = createGlowTexture('rgba(255,150,150,0.85)', 'rgba(230,57,70,0.34)', 'rgba(180,20,40,0.08)', false, 'rgba(230,57,70,0)');
    var goldGlowTex = createGlowTexture('rgba(255,244,195,0.88)', 'rgba(255,183,3,0.34)', 'rgba(220,130,10,0.08)', false, 'rgba(255,190,60,0)');

    var sphereGeo = new THREE.SphereGeometry(1, 14, 14);
    var count = 56;
    var goldenAngle = 2.399963229728653;

    for (var i = 0; i < count; i++) {
      var frac = (i + 0.5) / count;
      var hNorm = 0.08 + frac * 0.80;
      var angle = i * goldenAngle;
      var coneR = BASE_RADIUS * Math.pow(1.0 - hNorm, 0.88) * 1.04;
      var x = Math.cos(angle) * coneR;
      var z = Math.sin(angle) * coneR;
      var y = -HALF_H + hNorm * TREE_HEIGHT - 0.08;

      var isRuby = i % 2 === 0;
      var radius = randRange(0.062, 0.092) * (1.0 - hNorm * 0.25);

      var holder = new THREE.Group();
      holder.position.set(x, y, z);

      var ball = new THREE.Mesh(sphereGeo, isRuby ? rubyMat : goldMat);
      ball.scale.setScalar(radius);
      holder.add(ball);

      var haloMat = new THREE.SpriteMaterial({
        map: isRuby ? rubyGlowTex : goldGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.78
      });
      var halo = new THREE.Sprite(haloMat);
      halo.scale.setScalar(radius * 5.2);
      holder.add(halo);

      holder.userData.delay = hNorm * 0.85;
      holder.userData.phase = Math.random() * Math.PI * 2;
      holder.userData.halo = halo;
      holder.scale.setScalar(0.001);
      group.add(holder);
    }

    return group;
  }

  function buildTopStar() {
    var group = new THREE.Group();
    group.position.set(0, STAR_Y, 0);

    var starGeo = createFacetedStarGeometry(0.56, 0.23, 0.18);
    var starMat = new THREE.MeshPhongMaterial({
      color: 0xffdf85,
      emissive: 0xc98a1e,
      emissiveIntensity: 0.65,
      specular: 0xfffbe8,
      shininess: 120
    });
    var starMesh = new THREE.Mesh(starGeo, starMat);
    group.add(starMesh);

    var innerCoreGeo = createFacetedStarGeometry(0.34, 0.14, 0.22);
    var innerCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff6d1,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var innerCore = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    group.add(innerCore);

    var flareTex = createGlowTexture(
      'rgba(255,252,235,1.0)',
      'rgba(255,214,120,0.68)',
      'rgba(235,168,55,0.14)',
      true
    );
    var flareMat = new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.92
    });
    var flareSprite = new THREE.Sprite(flareMat);
    flareSprite.scale.setScalar(2.9);
    group.add(flareSprite);

    var haloTex = createGlowTexture(
      'rgba(255,245,205,0.72)',
      'rgba(245,194,95,0.28)',
      'rgba(180,120,30,0.04)',
      false
    );
    var haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.72
    });
    var haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.setScalar(4.4);
    group.add(haloSprite);

    var light = new THREE.PointLight(0xffd27a, 2.2, 14);
    group.add(light);

    group.scale.setScalar(0.001);
    group.userData = {
      mesh: starMesh,
      flare: flareSprite,
      halo: haloSprite,
      light: light
    };
    return group;
  }

  function buildCelestialStars() {
    var count = 480;
    var pos = new Float32Array(count * 3);
    var col = new Float32Array(count * 3);
    var sizes = new Float32Array(count);
    var phases = new Float32Array(count);
    var warm = new THREE.Color('#fff2d2');
    var cool = new THREE.Color('#cde6ff');
    var gold = new THREE.Color('#f7d58b');
    var tmp = new THREE.Color();

    for (var i = 0; i < count; i++) {
      var r = randRange(18, 42);
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.7 + 2.0;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      var pick = Math.random();
      tmp.copy(pick < 0.55 ? warm : pick < 0.85 ? cool : gold);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
      sizes[i] = randRange(0.14, 0.42);
      phases[i] = Math.random() * Math.PI * 2;
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(count).fill(0.65), 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    var mat = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: 1 } },
      vertexShader: [
        'attribute vec3 aColor;',
        'attribute float aSize;',
        'attribute float aPhase;',
        'uniform float uPixelRatio;',
        'uniform float uTime;',
        'varying vec3 vColor;',
        'varying float vAlpha;',
        'void main() {',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  gl_PointSize = clamp(aSize * uPixelRatio * (220.0 / max(-mv.z, 1.0)), 1.0, 12.0);',
        '  vColor = aColor;',
        '  vAlpha = 0.25 + 0.58 * (0.5 + 0.5 * sin(uTime * 1.4 + aPhase));',
        '}'
      ].join('\n'),
      fragmentShader: FIREWORK_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    mat.uniforms.uTime = { value: 0 };

    return new THREE.Points(geo, mat);
  }

  function buildSnowSystem() {
    var count = 450;
    var pos = new Float32Array(count * 3);
    var vel = new Float32Array(count * 2); // speedY, driftAmp
    var sizes = new Float32Array(count);
    var phases = new Float32Array(count);

    for (var i = 0; i < count; i++) {
      pos[i * 3] = randRange(-12, 12);
      pos[i * 3 + 1] = randRange(-6.5, 11.5);
      pos[i * 3 + 2] = randRange(-12, 12);
      vel[i * 2] = randRange(0.45, 1.22);
      vel[i * 2 + 1] = randRange(0.18, 0.55);
      sizes[i] = randRange(0.14, 0.42);
      phases[i] = Math.random() * Math.PI * 2;
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    var mat = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: 1 } },
      vertexShader: SNOW_VERTEX_SHADER,
      fragmentShader: SNOW_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    var pts = new THREE.Points(geo, mat);
    pts.userData.vel = vel;
    pts.userData.phases = phases;
    return pts;
  }

  // Controller state
  var state = {
    canvas: null,
    renderer: null,
    scene: null,
    camera: null,
    rootGroup: null,
    treeMat: null,
    ornamentsGroup: null,
    topStar: null,
    snowPoints: null,
    starfieldPoints: null,
    fireworks: [],
    rafId: 0,
    lastTime: 0,
    elapsed: 0,
    assembleProgress: 0,
    assembling: false,
    assembled: false,
    starIgniteFired: false,
    interactionEnabled: false,
    callbacks: {},
    pixelRatio: 1,

    // Orbit state
    azimuth: 0.25,
    polar: 1.38,
    radius: 13.5,
    targetAzimuth: 0.25,
    targetPolar: 1.38,
    targetRadius: 13.5,
    velAzimuth: 0,
    baseMinRadius: 7.5,
    baseMaxRadius: 21.0,
    defaultRadius: 13.5,
    lookTargetY: -0.05,
    lastInteractTime: 0,

    // Pointers
    pointers: new Map(),
    dragPointerId: null,
    dragStartX: 0,
    dragStartY: 0,
    dragLastX: 0,
    dragLastY: 0,
    dragMoved: 0,
    dragStartTime: 0,
    lastPinchDist: 0,
    tmpVec: null,
    raycaster: null
  };

  function isSoftwareWebGL() {
    if (!state.renderer) return false;
    try {
      var gl = state.renderer.getContext();
      if (!gl) return false;
      var ext = gl.getExtension('WEBGL_debug_renderer_info');
      var info = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      return /swiftshader|software|llvmpipe/i.test(String(info || ''));
    } catch (err) {
      return false;
    }
  }

  function updateResponsiveFraming() {
    if (!state.canvas || !state.renderer || !state.camera) return;
    var w = window.innerWidth || state.canvas.clientWidth || 390;
    var h = window.innerHeight || state.canvas.clientHeight || 844;
    state.pixelRatio = isSoftwareWebGL() ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    state.renderer.setPixelRatio(state.pixelRatio);
    state.renderer.setSize(w, h, false);

    var aspect = w / Math.max(h, 1);
    state.camera.aspect = aspect;
    state.camera.fov = aspect < 0.72 ? 46 : 42;
    state.camera.updateProjectionMatrix();

    if (state.treeMat) state.treeMat.uniforms.uPixelRatio.value = state.pixelRatio;
    if (state.snowPoints) state.snowPoints.material.uniforms.uPixelRatio.value = state.pixelRatio;
    if (state.starfieldPoints) state.starfieldPoints.material.uniforms.uPixelRatio.value = state.pixelRatio;
    for (var i = 0; i < state.fireworks.length; i++) {
      state.fireworks[i].points.material.uniforms.uPixelRatio.value = state.pixelRatio;
    }

    // Fit full height (base rings to top star flare) cleanly with room for bottom HUD pill
    var desiredHalfV = 5.65;
    var desiredHalfH = 3.35;
    var fovRad = (state.camera.fov * Math.PI) / 180;
    var distV = desiredHalfV / Math.tan(fovRad * 0.5);
    var distH = desiredHalfH / (Math.tan(fovRad * 0.5) * Math.max(aspect, 0.38));
    var fitted = Math.max(12.5, Math.min(20.5, Math.max(distV, distH)));

    state.defaultRadius = fitted;
    state.baseMinRadius = Math.max(6.8, fitted * 0.58);
    state.baseMaxRadius = fitted * 1.48;
    // Slight negative targetY lifts tree upward on mobile portrait to balance bottom pill
    state.lookTargetY = aspect < 0.78 ? -0.22 : -0.05;

    if (!state.lastInteractTime) {
      state.radius = fitted;
      state.targetRadius = fitted;
    } else {
      state.targetRadius = Math.max(state.baseMinRadius, Math.min(state.baseMaxRadius, state.targetRadius));
    }
  }

  function applyCameraPosition() {
    var r = state.radius;
    var sp = Math.sin(state.polar);
    state.camera.position.set(
      r * sp * Math.sin(state.azimuth),
      state.lookTargetY + r * Math.cos(state.polar),
      r * sp * Math.cos(state.azimuth)
    );
    state.camera.lookAt(0, state.lookTargetY, 0);
  }

  function getTopStarScreenPos() {
    if (!state.topStar || !state.camera) return { x: 0, y: 0, visible: false };
    if (!state.tmpVec) state.tmpVec = new THREE.Vector3();
    state.topStar.getWorldPosition(state.tmpVec);
    state.tmpVec.project(state.camera);
    var w = window.innerWidth || state.canvas.clientWidth;
    var h = window.innerHeight || state.canvas.clientHeight;
    var visible = state.tmpVec.z >= -1 && state.tmpVec.z <= 1;
    return {
      x: (state.tmpVec.x * 0.5 + 0.5) * w,
      y: (-state.tmpVec.y * 0.5 + 0.5) * h,
      visible: visible
    };
  }

  function spawnFireworkAtWorld(origin) {
    var count = 95;
    var pos = new Float32Array(count * 3);
    var vel = new Float32Array(count * 3);
    var col = new Float32Array(count * 3);
    var sizes = new Float32Array(count);
    var life = new Float32Array(count);
    var phases = new Float32Array(count);

    var cGold = new THREE.Color('#ffd87a');
    var cIvory = new THREE.Color('#fff6e0');
    var cAmber = new THREE.Color('#ffae38');
    var cRuby = new THREE.Color('#ff5d6c');
    var tmp = new THREE.Color();

    for (var i = 0; i < count; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;

      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      var speed = randRange(1.4, 4.9);
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i * 3 + 1] = Math.cos(phi) * speed + randRange(0.25, 1.0);
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      var pick = Math.random();
      if (pick < 0.45) {
        tmp.copy(cGold).lerp(cIvory, Math.random() * 0.45);
      } else if (pick < 0.8) {
        tmp.copy(cIvory).lerp(cAmber, Math.random() * 0.5);
      } else {
        tmp.copy(cRuby).lerp(cGold, Math.random() * 0.35);
      }
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
      sizes[i] = randRange(0.18, 0.38);
      life[i] = 1.0;
      phases[i] = Math.random() * Math.PI * 2;
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));

    var mat = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: state.pixelRatio } },
      vertexShader: FIREWORK_VERTEX_SHADER,
      fragmentShader: FIREWORK_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    var pts = new THREE.Points(geo, mat);
    state.scene.add(pts);

    // Limit max concurrent bursts for smooth mobile GPU performance
    if (state.fireworks.length >= 6) {
      var oldest = state.fireworks.shift();
      state.scene.remove(oldest.points);
      oldest.points.geometry.dispose();
      oldest.points.material.dispose();
    }

    state.fireworks.push({
      points: pts,
      vel: vel,
      phases: phases,
      age: 0,
      duration: 1.65
    });

    if (typeof state.callbacks.onFirework === 'function') {
      state.callbacks.onFirework();
    }
  }

  function spawnFireworkAtScreen(clientX, clientY) {
    if (!state.camera || !state.canvas) return;
    if (!state.raycaster) state.raycaster = new THREE.Raycaster();
    var w = window.innerWidth || state.canvas.clientWidth;
    var h = window.innerHeight || state.canvas.clientHeight;
    var ndc = new THREE.Vector2((clientX / w) * 2 - 1, -(clientY / h) * 2 + 1);
    state.raycaster.setFromCamera(ndc, state.camera);
    var dist = state.radius * randRange(0.76, 1.08);
    var worldPos = new THREE.Vector3();
    state.raycaster.ray.at(dist, worldPos);
    spawnFireworkAtWorld(worldPos);
  }

  function handlePointerDown(e) {
    if (!state.interactionEnabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (typeof state.canvas.setPointerCapture === 'function') {
      try { state.canvas.setPointerCapture(e.pointerId); } catch (err) {}
    }

    state.lastInteractTime = state.elapsed;

    if (state.pointers.size === 1) {
      state.dragPointerId = e.pointerId;
      state.dragStartX = e.clientX;
      state.dragStartY = e.clientY;
      state.dragLastX = e.clientX;
      state.dragLastY = e.clientY;
      state.dragMoved = 0;
      state.dragStartTime = performance.now();
      state.velAzimuth = 0;
    } else if (state.pointers.size === 2) {
      var pts = Array.from(state.pointers.values());
      state.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      state.dragMoved = 999; // cancel tap during pinch
    }
  }

  function handlePointerMove(e) {
    if (!state.pointers.has(e.pointerId)) return;
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (state.pointers.size === 2) {
      var pts = Array.from(state.pointers.values());
      var dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (state.lastPinchDist > 10 && dist > 10) {
        var scale = state.lastPinchDist / dist;
        state.targetRadius = Math.max(
          state.baseMinRadius,
          Math.min(state.baseMaxRadius, state.targetRadius * scale)
        );
      }
      state.lastPinchDist = dist;
      state.lastInteractTime = state.elapsed;
      return;
    }

    if (state.dragPointerId === e.pointerId) {
      var dx = e.clientX - state.dragLastX;
      var dy = e.clientY - state.dragLastY;
      state.dragLastX = e.clientX;
      state.dragLastY = e.clientY;
      state.dragMoved += Math.hypot(dx, dy);

      var rotScale = 0.0068;
      state.targetAzimuth -= dx * rotScale;
      state.velAzimuth = -dx * rotScale * 0.85;
      state.targetPolar = Math.max(0.95, Math.min(1.48, state.targetPolar - dy * 0.0046));
      state.lastInteractTime = state.elapsed;
    }
  }

  function handlePointerUp(e) {
    if (!state.pointers.has(e.pointerId)) return;
    var wasSingleTap =
      state.dragPointerId === e.pointerId &&
      state.pointers.size === 1 &&
      state.dragMoved < 10 &&
      performance.now() - state.dragStartTime < 350;

    state.pointers.delete(e.pointerId);
    if (state.dragPointerId === e.pointerId) {
      state.dragPointerId = null;
    }
    if (state.pointers.size < 2) {
      state.lastPinchDist = 0;
    }

    if (wasSingleTap && state.interactionEnabled) {
      if (state.assembled) {
        var starPos = getTopStarScreenPos();
        if (starPos.visible && Math.hypot(e.clientX - starPos.x, e.clientY - starPos.y) <= 48) {
          spawnFireworkAtWorld(new THREE.Vector3(0, STAR_Y, 0));
          if (typeof state.callbacks.onTopStarTap === 'function') {
            state.callbacks.onTopStarTap();
          }
          return;
        }
      }
      spawnFireworkAtScreen(e.clientX, e.clientY);
    }
  }

  function handleWheel(e) {
    if (!state.interactionEnabled) return;
    e.preventDefault();
    var delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * 0.012;
    state.targetRadius = Math.max(
      state.baseMinRadius,
      Math.min(state.baseMaxRadius, state.targetRadius + delta)
    );
    state.lastInteractTime = state.elapsed;
  }

  function updateSnow(dt) {
    if (!state.snowPoints) return;
    var posAttr = state.snowPoints.geometry.getAttribute('position');
    var arr = posAttr.array;
    var vel = state.snowPoints.userData.vel;
    var phases = state.snowPoints.userData.phases;
    var count = phases.length;
    var t = state.elapsed;

    for (var i = 0; i < count; i++) {
      var i3 = i * 3;
      var speedY = vel[i * 2];
      var drift = vel[i * 2 + 1];
      arr[i3 + 1] -= speedY * dt;
      arr[i3] += Math.sin(t * 0.55 + phases[i]) * drift * dt;
      arr[i3 + 2] += Math.cos(t * 0.42 + phases[i] * 1.3) * drift * 0.65 * dt;

      if (arr[i3 + 1] < -6.6) {
        arr[i3 + 1] = 11.4;
        arr[i3] = randRange(-12, 12);
        arr[i3 + 2] = randRange(-12, 12);
      }
    }
    posAttr.needsUpdate = true;
  }

  function updateFireworks(dt) {
    for (var i = state.fireworks.length - 1; i >= 0; i--) {
      var fw = state.fireworks[i];
      fw.age += dt;
      var norm = fw.age / fw.duration;
      if (norm >= 1) {
        state.scene.remove(fw.points);
        fw.points.geometry.dispose();
        fw.points.material.dispose();
        state.fireworks.splice(i, 1);
        continue;
      }
      var posAttr = fw.points.geometry.getAttribute('position');
      var lifeAttr = fw.points.geometry.getAttribute('aLife');
      var pos = posAttr.array;
      var life = lifeAttr.array;
      var vel = fw.vel;
      var phases = fw.phases;
      var drag = Math.exp(-dt * 1.95);
      var count = life.length;
      for (var j = 0; j < count; j++) {
        var j3 = j * 3;
        vel[j3] *= drag;
        vel[j3 + 1] = vel[j3 + 1] * drag - 1.85 * dt;
        vel[j3 + 2] *= drag;
        pos[j3] += vel[j3] * dt;
        pos[j3 + 1] += vel[j3 + 1] * dt;
        pos[j3 + 2] += vel[j3 + 2] * dt;
        var twinkle = 0.68 + 0.32 * Math.sin(state.elapsed * 18.0 + phases[j]);
        life[j] = Math.pow(1.0 - norm, 1.35) * twinkle;
      }
      posAttr.needsUpdate = true;
      lifeAttr.needsUpdate = true;
    }
  }

  function tick(now) {
    state.rafId = window.requestAnimationFrame(tick);
    if (!state.lastTime) state.lastTime = now;
    var dt = Math.min((now - state.lastTime) / 1000, 0.05);
    state.lastTime = now;
    state.elapsed += dt;

    // Assembly animation
    if (state.assembling && state.assembleProgress < 1) {
      state.assembleProgress = Math.min(1, state.assembleProgress + dt / ASSEMBLE_DURATION);
      if (state.assembleProgress >= 0.84 && !state.starIgniteFired) {
        state.starIgniteFired = true;
        spawnFireworkAtWorld(new THREE.Vector3(0, STAR_Y, 0));
        if (typeof state.callbacks.onAssembled === 'function') {
          state.callbacks.onAssembled();
        }
      }
      if (state.assembleProgress >= 1) {
        state.assembling = false;
        state.assembled = true;
      }
    }

    if (state.treeMat) {
      state.treeMat.uniforms.uAssemble.value = state.assembleProgress;
      state.treeMat.uniforms.uTime.value = state.elapsed;
    }
    if (state.starfieldPoints) {
      state.starfieldPoints.material.uniforms.uTime.value = state.elapsed;
    }

    // Ornaments reveal smoothly once their height tier settles
    if (state.ornamentsGroup) {
      var children = state.ornamentsGroup.children;
      for (var i = 0; i < children.length; i++) {
        var holder = children[i];
        var d = holder.userData.delay;
        var p = Math.max(0, Math.min(1, (state.assembleProgress - 0.35 - d * 0.42) / 0.25));
        var eased = p === 1 ? 1 : 1 - Math.pow(1 - p, 3);
        var pulse = 1 + 0.06 * Math.sin(state.elapsed * 2.4 + holder.userData.phase);
        holder.scale.setScalar(Math.max(0.001, eased * pulse));
        if (holder.userData.halo) {
          holder.userData.halo.material.opacity = eased * (0.6 + 0.28 * Math.sin(state.elapsed * 3.1 + holder.userData.phase));
        }
      }
    }

    // Top star ignite & pulse
    if (state.topStar) {
      var sp = Math.max(0, Math.min(1, (state.assembleProgress - 0.7) / 0.28));
      var starEase = sp === 0 ? 0.001 : 1 + 0.26 * Math.sin(sp * Math.PI) * (1 - sp);
      var starScale = Math.max(0.001, sp * starEase * (1 + 0.04 * Math.sin(state.elapsed * 2.8)));
      state.topStar.scale.setScalar(starScale);
      state.topStar.userData.mesh.rotation.y = state.elapsed * 0.75;
      var flarePulse = 2.7 + 0.55 * Math.sin(state.elapsed * 3.2);
      state.topStar.userData.flare.scale.setScalar(flarePulse);
      state.topStar.userData.flare.material.opacity = sp * (0.78 + 0.22 * Math.sin(state.elapsed * 2.9));
      state.topStar.userData.halo.material.opacity = sp * (0.58 + 0.16 * Math.sin(state.elapsed * 1.9));
      state.topStar.userData.light.intensity = sp * 2.6;
    }

    // Gentle orbit inertia & auto-rotation
    var idleSince = state.elapsed - state.lastInteractTime;
    if (state.pointers.size === 0) {
      if (Math.abs(state.velAzimuth) > 0.0001) {
        state.targetAzimuth += state.velAzimuth;
        state.velAzimuth *= Math.exp(-dt * 4.5);
      } else if (!state.assembled) {
        state.targetAzimuth += dt * 0.22;
      } else if (idleSince > 1.4) {
        var autoBlend = Math.min(1, (idleSince - 1.4) / 2.0);
        state.targetAzimuth += dt * 0.21 * autoBlend;
      }
    }

    var damp = 1 - Math.exp(-dt * 7.5);
    state.azimuth += (state.targetAzimuth - state.azimuth) * damp;
    state.polar += (state.targetPolar - state.polar) * damp;
    state.radius += (state.targetRadius - state.radius) * damp;
    applyCameraPosition();

    updateSnow(dt);
    updateFireworks(dt);

    state.renderer.render(state.scene, state.camera);
  }

  function init(canvas, callbacks) {
    state.canvas = canvas;
    state.callbacks = callbacks || {};

    state.renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    state.renderer.setClearColor(0x040a10, 1);

    state.scene = new THREE.Scene();
    state.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);

    // Lighting for 3D faceted star & ruby/gold ornaments
    var ambient = new THREE.AmbientLight(0x283a34, 0.95);
    state.scene.add(ambient);
    var keyLight = new THREE.DirectionalLight(0xfff1cc, 1.5);
    keyLight.position.set(5, 8, 6);
    state.scene.add(keyLight);
    var rimLight = new THREE.DirectionalLight(0x7cc8a8, 0.65);
    rimLight.position.set(-6, 3, -5);
    state.scene.add(rimLight);

    // Celestial stars
    state.starfieldPoints = buildCelestialStars();
    state.scene.add(state.starfieldPoints);

    // Main particle tree
    var treeGeo = buildTreeParticleData();
    state.treeMat = new THREE.ShaderMaterial({
      uniforms: {
        uAssemble: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: 1 }
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    var treePoints = new THREE.Points(treeGeo, state.treeMat);
    state.scene.add(treePoints);

    // Ornaments & top star
    state.ornamentsGroup = buildOrnamentsGroup();
    state.scene.add(state.ornamentsGroup);

    state.topStar = buildTopStar();
    state.scene.add(state.topStar);

    // 3D falling snow
    state.snowPoints = buildSnowSystem();
    state.scene.add(state.snowPoints);

    updateResponsiveFraming();
    applyCameraPosition();

    window.addEventListener('resize', updateResponsiveFraming);
    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    state.lastTime = 0;
    state.rafId = window.requestAnimationFrame(tick);
  }

  function assemble() {
    state.assembling = true;
    state.assembled = false;
    state.starIgniteFired = false;
    state.assembleProgress = Math.max(0.02, state.assembleProgress);
    state.targetRadius = state.defaultRadius;
    state.targetPolar = 1.38;
  }

  function resetToScattered() {
    state.assembling = false;
    state.assembled = false;
    state.starIgniteFired = false;
    state.assembleProgress = 0;
    if (state.treeMat) {
      state.treeMat.uniforms.uAssemble.value = 0;
    }
    if (state.topStar) {
      state.topStar.scale.setScalar(0.001);
    }
    if (state.ornamentsGroup) {
      for (var i = 0; i < state.ornamentsGroup.children.length; i++) {
        state.ornamentsGroup.children[i].scale.setScalar(0.001);
      }
    }
  }

  function setInteractionEnabled(enabled) {
    state.interactionEnabled = !!enabled;
  }

  function dispose() {
    if (state.rafId) window.cancelAnimationFrame(state.rafId);
    window.removeEventListener('resize', updateResponsiveFraming);
    if (state.canvas) {
      state.canvas.removeEventListener('pointerdown', handlePointerDown);
      state.canvas.removeEventListener('wheel', handleWheel);
    }
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('pointercancel', handlePointerUp);
    if (state.renderer) state.renderer.dispose();
  }

  global.ChristmasScene = {
    init: init,
    assemble: assemble,
    resetToScattered: resetToScattered,
    setInteractionEnabled: setInteractionEnabled,
    getTopStarScreenPos: getTopStarScreenPos,
    spawnFireworkAtScreen: spawnFireworkAtScreen,
    dispose: dispose
  };
})(window);
