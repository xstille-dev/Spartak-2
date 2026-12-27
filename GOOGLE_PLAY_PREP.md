# SPARTAK STICKMAN — Google Play Release Preparation (v1.0.0)

> **Build & Packaging Notice:** This web workspace builds and verifies the **WebGL/React/Three.js production bundle (`dist/`)** configured for landscape Capacitor Android packaging (`com.spartakstudio.spartakstickman`). Native Android binaries (`.apk` / `.aab`) are **not** compiled inside this web sandbox and must be generated locally in Android Studio using Capacitor (see `ANDROID_BUILD.md`).

---

## 1. Store Listing Metadata

- **App Title:** SPARTAK STICKMAN: Rise of the Gladiator
- **Short Description (≤80 chars):** Born free. Enslaved. Fight 13 Roman arenas to become the last gladiator standing.
- **Category:** Action / Survival
- **Orientation:** Landscape (Fullscreen)
- **Network Requirement:** Offline single-player (zero mandatory internet, zero ads, zero pay-to-win)
- **Languages Supported:** English (`en`), Russian (`ru`), Tajik (`tg`)

### Full Description
Enter the sunlit sands of ancient Rome in **SPARTAK STICKMAN: Rise of the Gladiator**.

Stripped of freedom and cast into the arena, Spartak must survive 13 escalating free-for-all gladiator battles where rival fighters battle both you and each other. Outlast them all to claim your freedom.

**Key Features:**
- **13-Level Campaign** with strict sequential progression and persistent local saves
- **5-Scene Opening Cinematic** depicting Spartak's Thracian village, Roman capture, slavery quarry, underground prison, and awakening inside the Colosseum
- **8 Ancient Weapons & Scutum Shields:** Gladius, Long Spear (throwable), War Bow, Dagger, Battle Axe, War Scythe, Trident, and Two-Handed Sword
- **Physical Blade-Segment Combat & Hit Zones:** Distinct reactions for head, torso, arms, and legs plus block, dodge roll, and stamina management
- **Free-For-All Gladiator AI:** Independent fighters with unique personalities that target, flank, block, dodge, retreat, and pick up dropped weapons
- **Armory Customization:** Cosmetic-only helmets, cloaks, armor finishes, and shields unlocked purely through victories and achievements
- **Cinematic Slow Motion, Instant Replay & Photo Mode:** Optional dramatic slow motion, last-moment battle replay, and high-resolution PNG screenshots
- **Career Statistics & 8 Achievements** saved offline on your device
- **Full EN / RU / TG Localization** and configurable touch controls for mobile play

---

## 2. Content Rating & Privacy Summary

- **Violence Level:** Stylized fantasy/historical combat between stylized stickman characters. Includes a **Reduced Violence** toggle in Settings.
- **In-App Purchases:** None.
- **Ads / Analytics / Trackers:** None.
- **Permissions Required:** None (local `localStorage` only for save data, settings, achievements, and stats).

### Privacy Policy Template
```
SPARTAK STICKMAN Privacy Policy (Effective Date: [DATE])

SPARTAK STICKMAN ("the App") is a single-player offline game.
- We do NOT collect, transmit, sell, or share any personal data.
- We do NOT use third-party analytics, advertising SDKs, or cloud accounts.
- Game progress, settings, career statistics, and achievements are stored strictly locally on your device.
- Uninstalling the App or pressing "Reset Campaign Progress" permanently deletes local save data.
- Sharing a Victory Card PNG only occurs when you explicitly tap the Share button and uses your device's standard share sheet or download handler.

Contact: [YOUR_SUPPORT_EMAIL]
```

---

## 3. Release Notes — v1.0.0
- Fixed arena overexposure lighting and calibrated ACES Filmic exposure, PBR sand/travertine albedos, environment intensity, and subtle bloom.
- Rebuilt the 5-scene opening cinematic with dedicated sunrise village, Roman legion arrival, slavery quarry, and torchlit prison environments with full outfit continuity.
- Added the War Scythe weapon, world-space blade-segment collision detection, anatomical hit-zone reactions, and weapon swing trails.
- Enforced strict sequential campaign locking (Level 1 unlocked initially; victory required to unlock the next level).
- Added optional Cinematic Slow Motion, Instant Replay ring buffer, Photo Mode, Armory customization, 8 Achievements, Career Statistics, Shareable Victory Card PNG, dynamic crowd chants, and EN/RU/TG localization.

---

## 4. Honest Asset Manifest (Procedural vs. External Production Assets)

| System | Currently Implemented (In This Repo) | Optional External Studio Upgrade |
|---|---|---|
| **3D Characters & Armor** | Procedural sculpted Three.js rigs (`LatheGeometry` limbs/torso, `ExtrudeGeometry` helmet crests, cloth capes, outfit modes) | Rigged external `.glb` character meshes with skeletal mocap clips |
| **Environments (Colosseum, Village, Quarry, Prison)** | Procedural Three.js geometry with instanced spectators, procedural PBR sand/travertine/leather/metal canvas maps | High-poly baked architectural `.glb` environments & 4K photogrammetry textures |
| **Weapons & Shields** | 8 procedural composite PBR weapon meshes + curved Roman scutum shield variants | Hand-sculpted weapon `.glb` assets with normal/AO maps |
| **Audio & Crowd Chants** | Procedural Web Audio synthesizer (swings, clangs, shields, footsteps, wind, crowd roars/chants, water drips, effort/pain SFX) + device `speechSynthesis` narration | Recorded studio `.wav`/`.ogg` foley, orchestral score, and professional voiceover acting (EN/RU/TG) |
| **UI & Localization** | Custom React + Tailwind CSS v4 with `Cinzel` / `Plus Jakarta Sans` typography and EN/RU/TG dictionaries | Native Android splash/adaptive icons & Play Store feature graphic banners (1024×500) |
