// Screenshot staging: ?shot=cover|map|village|beacon poses a real mid-game moment —
// same simulation, same renderer — then main.js steps it and flags __shotReady.
export function stageShot(S, name) {
  const p = S.player;
  S.screen = 'play';
  S.panel = 'none';
  S.coins = 84;
  S.shardsCollected = 3;
  S.inventory.food = 2;
  S.discovered = ['village', 'windmill', 'farms', 'emberbridge', 'whisperwood', 'lake', 'dock'];
  p.health = 92; p.energy = 78; p.stamina = 100;
  const placeNpc = (id, x, y, angle) => {
    const npc = S.npcs.find((n) => n.id === id);
    if (npc) { npc.x = x; npc.y = y; npc.tx = x; npc.ty = y; npc.angle = angle; npc.wait = 99; }
    return npc;
  };

  if (name === 'cover') {
    // Dusk on the Ember Bridge road: cart rolling east, village and windmill behind,
    // the lit Hearth beacon on its hill, snow peak to the west, river ahead.
    S.time = 18.55; S.weather = 'sun';
    S.quests.main.lit = ['hearth'];
    p.mode = 'cart'; p.x = 2010; p.y = 1852; p.angle = 0.04;
    S.cart.x = 2010; S.cart.y = 1852; S.cart.angle = 0.04; S.cart.trot = 1.2;
    S.cam.x = 1500; S.cam.y = 1540; S.cam.zoom = 0.58; S.cam.targetZoom = 0.58;
    placeNpc('maren', 1300, 1780, 0.6);
    placeNpc('pip', 1460, 1900, -0.8);
    placeNpc('jun', 1500, 2040, 2.6);
  } else if (name === 'map') {
    S.time = 10.2; S.weather = 'sun';
    S.quests.main.lit = ['hearth', 'snowpeak', 'isle'];
    S.discovered = ['village', 'windmill', 'farms', 'emberbridge', 'southford', 'whisperwood',
      'lake', 'dock', 'lighthouse', 'castle', 'snowpeak'];
    p.mode = 'foot'; p.x = 1350; p.y = 1930; p.angle = -1.2;
    S.cam.x = 1350; S.cam.y = 1900; S.cam.zoom = 1; S.cam.targetZoom = 1;
    S.panel = 'map';
  } else if (name === 'village') {
    // Golden hour in the market square, mid-conversation with Elder Maren.
    S.time = 17.85; S.weather = 'sun';
    S.quests.main.lit = ['hearth'];
    p.mode = 'foot'; p.x = 1386; p.y = 1984; p.angle = -0.35;
    S.cam.x = 1350; S.cam.y = 1855; S.cam.zoom = 0.94; S.cam.targetZoom = 0.94;
    S.cart.x = 1710; S.cart.y = 1842; S.cart.angle = 0.06;
    const maren = placeNpc('maren', 1448, 1968, 2.7);
    placeNpc('boro', 1245, 2052, -1.4);
    placeNpc('pip', 1266, 1818, 0.4);
    placeNpc('fern', 1176, 1962, 0.9);
    placeNpc('jun', 1506, 2054, -2.2);
    const pip = S.npcs.find((n) => n.id === 'pip');
    if (pip) { pip.bubble = 'Parcels! Letters!'; pip.bubbleT = 99; }
    S.dialogue = {
      npc: maren,
      text: 'You lit the Hearth beacon, child — look how the hill glows. Four more sleep ' +
        'across the vale: snowpeak, lake isle, castle and ruin. Choose your road; ' +
        'the cart, the boat and your own two feet are all yours.',
      choices: [
        { label: 'I’ll light them all', action: 'closePanel' },
        { label: 'Any advice?', action: 'closePanel' },
      ],
    };
    S.panel = 'dialogue';
  } else if (name === 'beacon') {
    // Night sailing on Mirror Lake toward the lit isle beacon, lighthouse sweeping.
    S.time = 21.6; S.weather = 'sun';
    S.quests.main.lit = ['hearth', 'isle'];
    S.discovered.push('lighthouse', 'castle');
    p.mode = 'boat'; p.x = 3500; p.y = 1150; p.angle = -0.72;
    S.boat.x = 3500; S.boat.y = 1150; S.boat.angle = -0.72;
    S.waypoint = { x: 4500, y: 990 };
    S.cam.x = 3950; S.cam.y = 1020; S.cam.zoom = 0.72; S.cam.targetZoom = 0.72;
    S.t = 2.4; // lighthouse beam raking across the lake
    placeNpc('bram', 4462, 1046, 2.8);
    placeNpc('wren', 3446, 1518, -1.2);
  }
  S.routeDirty = true;
}
