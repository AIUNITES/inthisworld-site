# UON — Universal Object Notation
## Specification v1.0.1 (draft)

**Protocol family:** VWN (Virtual World Notation), peer to VMN, BEN and ENS
**Maintained by:** AIUNITES LLC
**Published:** 2026-12-04
**Status:** DRAFT — reference tools working, first cross-grid proof (Wedge Runner) in progress
**Primary platforms:** InThisWorld (inthisworld.com) / Second Life / OpenSim and the Hypergrid

© 2026 AIUNITES LLC. All Rights Reserved. DMCA Protected.
UON, its field sets, the card line format, the read-back format and the completeness
rules in this document are original works of AIUNITES LLC.
Published freely for educational and professional use.
(Not related to Apache Juneau's "URL-Encoded Object Notation", which shares the initials.)

---

## 1. Overview

UON is a complete, grid-independent definition of a prim-built object: every prim,
every face, everything in its contents, and the state its scripts keep — enough to
rebuild the object on any Second Life–compatible grid and to **prove** the rebuild matches.

The question UON answers: *if a rebuilt object comes out wrong, is it our data or the platform?*
An object whose UON passes the completeness rules (section 7) and still builds wrong
points at the grid; one that fails them points at missing data.

UON is the definition layer of VWN. BEN, VMN and ENS describe what objects *do*;
UON describes what an object *is*, so that it can travel.

### 1.1 Prior art (what UON builds on)

| Existing | What it does | What UON adds |
|---|---|---|
| OpenSim OAR / IAR archives | Whole regions / inventories as gzipped tar with XML objects and assets | Single-object, text-first, grid-independent texture references, verification |
| Firestorm backup (.oxp) | Viewer export of your own prims, re-importable to SL or OpenSim | Open documented fields, contents and script state, a read-back check |
| SL wiki Prim Package Format | Serialized prim shapes and textures | Contents, linkset data, kits, per-grid key tables |
| Script backup tools (e.g. text backup/restore scripts) | In-world text dump of prims and rebuild from text | A formal spec, JSON form, completeness rules |
| glTF + OMI extensions, OpenUSD | Mesh scenes and portable 3D media | Native prim parameters, LSL contents and state — complementary, not competing |

### 1.2 Design rules

1. **Plain text, three forms of one model** — JSON (master), card lines (compact, for in-world
   notecards), read-back lines (what a built object reports about itself).
2. **Assets by name, never by grid key.** Each grid has its own key table.
3. **Nothing implicit.** Anything a script needs from contents is listed, even if it cannot be
   delivered automatically.
4. **Verifiable.** A build can report itself and be compared field by field.
5. **Creator's own content only.** UON is for objects whose every part the exporter created or
   is licensed to rebuild (section 9).

---

## 2. Model

```
Kit ─┬─ Object (linkset) ─┬─ Link (prim) ─┬─ shape, size, local position/rotation
     │                    │               ├─ material, physics shape, phantom
     │                    │               ├─ Face[] ── texture, repeats, offsets, rotation,
     │                    │               │            colour, alpha, alpha mode, glow,
     │                    │               │            fullbright, shiny, bump, texgen
     │                    │               ├─ light, hover text, flexible, click action
     │                    │               └─ contents (only for the root, today)
     │                    ├─ contents: scripts (name, version, running), notecards,
     │                    │            animations, sounds, textures, objects
     │                    ├─ state: linkset data (key → value)
     │                    └─ placements (where copies go), permissions, licence
     ├─ assets/  (textures .png, animations .bvh, notecards .txt, scripts .lsl)
     └─ grids/   (<grid>.keys.csv: asset name → that grid's key)
```

Links are identified by a stable **part number** (`lk<n>` names while building), not by link
number — link order is not guaranteed across grids or relinks.

---

## 3. JSON form (master)

File: `<name>.uon.json`. Schema: `UON_SCHEMA_v1.json`.

```json
{
  "uon": "1.0",
  "object": "Wedge Runner Prim S",
  "creator": "AIUNITES LLC (InThisWorld)",
  "licence": "© 2026 AIUNITES LLC. Next owner copy+modify; scripts copy only.",
  "links": [
    { "part": 1, "name": "Wedge Runner Prim S", "shape": {"type": "box", "cut": [0,1], "hollow": 0},
      "size": [4.4, 2.06, 0.55], "pos": [0,0,0], "rot": [0,0,0,1],
      "material": "metal", "physics": "prim",
      "faces": { "all": { "texture": "blank", "colour": [0.08,0.32,0.36], "alpha": 1 } } },
    { "part": 2, "name": "floor", "shape": {"type": "box"}, "size": [4.0908, 1.78, 0.044],
      "pos": [-0.0546, 0, 0.0012], "rot": [0,0,0,1],
      "faces": { "all": { "texture": "blank" }, "0": { "texture": "wedge_floor_holes_v2" } } }
  ],
  "contents": [
    { "type": "script", "name": "VehicleDrive", "version": "8.1", "running": true },
    { "type": "animation", "name": "Drive Low 20 lean 30 v3", "asset": "animations/Drive Low 20 lean 30 v3.bvh" }
  ],
  "state": { "sw:hover": "…", "drive:edge": "1" },
  "placements": [ { "pos": [131,122,32.65], "yaw": 45 } ]
}
```

Units: metres, unit quaternions `[x,y,z,s]`, colours 0–1, angles in degrees except where a
field says radians. Omitted fields mean the grid default.

---

## 4. Card form (in-world notecards)

A notecard holds at most 64 KB and LSL reads lines, so the card is the compiled form of the
JSON. One line per record, `|`-separated. A card may continue in another with `NEXT|<card>`.

| Line | Fields | Meaning |
|---|---|---|
| `PDATA` | part, name, type, pos x y z, size x y z, rot x y z s, cut b e, hollow, taper x y, shear x y, dimple b e, slice b e, twist b e, hole, advanced cut b e, revolutions, radius offset, skew | One prim's shape (types 0 box, 1 cylinder, 2 prism, 3 sphere, 4 torus, 5 tube, 6 ring) |
| `SET` | part \| root \| all \| others, then typed values | Any prim-parameter rule; values typed `i:` int, `f:` float, `v:` vector, `r:` rotation, `s:` text, `k:` key |
| `SCRIPT` | name | Script to load into the root |
| `W` | channel, widget, data… | State for a script (stored as linkset data by that script) |
| `AT` | `<x,y,z>`, yaw | Build a copy at this place |
| `PHANTOM` | 0 / 1 | Whole object phantom |
| `NEXT` | card | Continue in that card |

`SET` uses the platform's prim-parameter codes, so new features need no new reader. Common
codes: 17 texture (face, key, repeats, offsets, rotation), 18 colour (face, colour, alpha),
19 shiny/bump, 20 fullbright, 22 texgen, 25 glow, 38 alpha mode (face, mode, cutoff),
2 material, 30 physics shape, 23 point light, 26 hover text, 43 click action. Face `-1` means
every face.

---

## 5. Read-back form (what was actually built)

A `ReadBack` script dropped into the root reports the object to its owner in chat as
`RB|<seq>|<record>;;<record>…` and removes itself. Records:

| Record | Fields |
|---|---|
| `H` | object, prim count, grid channel, grid version, region, scripts total, scripts running, phantom/physics/temp, ReadBack version, time |
| `L` | link, name, description, faces, size, local position, local rotation, material, physics shape, prim type list |
| `S` | link, slice, click action |
| `X` | link, point light / hover text / flexible (only when set) |
| `F` | link, face (`-1` = all faces equal), texture, repeats, offsets, rotation, colour, alpha, glow, fullbright, shiny, bump, texgen, alpha mode, cutoff |
| `I` | contents type, name, running (scripts) |
| `D` | linkset data key, value |
| `E` | end |

Read-back is plain LSL (no grid-specific functions) so the same script runs on every grid.

---

## 6. Kit (portable package)

```
<kit>/
  kit.json                 name, version, creator, licence, objects, required assets
  objects/<name>.uon.json  one per object
  cards/<name>.txt         compiled card form (optional, regenerated from JSON)
  assets/textures/*.png    assets/animations/*.bvh   assets/notecards/*.txt   assets/scripts/*.lsl
  grids/<grid>.keys.csv    name,key  — filled in once per grid after uploading the assets
```

A **hyper account** ("Hypertar") carries a set of kits — for example body, home and car.
On arriving at a new grid the owner uploads the assets once, records that grid's keys, and
the builder rebuilds every object from its cards. Hypergrid travel then only needs the kit,
not access to the home grid's asset server.

---

## 7. Completeness rules

An object's UON is **complete** when:

1. every script named has a source file and version;
2. every texture is a named asset with a key for the target grid;
3. everything a script reads from contents (animations, notecards, pictures, sounds) is listed,
   with an asset file — including items the builder cannot deliver and a person must add;
4. state the object needs (linkset data) is in `state` or comes from `W` lines.

A build is **verified** when its read-back matches the UON: prim count, every link's shape, size,
position and rotation, every specified face, contents and running scripts. Tolerances in the
reference tool: size 3 mm, position 6 mm, colour/alpha/glow 0.01.

Conformance levels: **UON-S** shapes only · **UON-F** shapes and faces · **UON-C** plus contents and
state (complete) · **UON-V** complete and verified on a named grid.

---

## 8. Known grid differences

| Area | Difference | Handled by |
|---|---|---|
| Asset keys | Different on every grid | Names + `grids/<grid>.keys.csv` |
| Linking | Which part ends up root after linking can differ (OpenSim) | Builder makes part 1 root; read-back checks it |
| Physics | Different engines; vehicles handle differently | Out of scope; note per grid |
| Materials | PBR materials exist only on some grids | Optional `pbr` block, ignored where unsupported |
| Region edges | Standalone regions have no neighbour | Behaviour (VMN), not definition |

If a UON-C object builds wrong and the read-back shows only rows from this table, the cause is
the platform, not the data.

---

## 8a. Grid-safe profile (for kits that travel)

A kit marked **UON-GS** must build and run on any grid that speaks LSL, including older OpenSim and the Hypergrid. Rules:

1. **Fixed data lives in notecards** inside the object (poses, presets, tables). A card gives them with `SCRIPT|<name>` - the emitter gives any item type (notecard, animation, object, texture), not only scripts.
2. **A data script reads the notecard into script memory** and hands values to other scripts by link message.
3. **Linkset data holds only small state** (current mode, a few flags) and every script checks it is there before using it. Littlefield (OpenSim 0.9.3.1) gives about 32 KB per object, Second Life 128 KB; older OpenSim may have none. A write that does not fit fails silently.
4. **Plain LSL only**: no OSSL functions, no HTTP-in, no experience tools.
5. **Find parts by name or tag, never by link number** - OpenSim can order links differently.
6. **Prim count = links minus seated avatars** (count down from the last link while it is an avatar); do not rely on `llGetObjectPrimCount`.
7. **Do not call face functions on avatar links** (`llGetLinkNumberOfSides` on an avatar stops the script on OpenSim).

Reference: the Wedge Runner keeps its 173 poses in the "Wedge Runner Poses" notecard; VehicleData loads one mode at a time into linkset data when Morph asks for it.

---

## 9. Permissions and licensing

Export and rebuild only content you created or are licensed to rebuild. Third-party viewer
policy for Second Life requires exporters to check the creator of every component; UON tools
follow the same rule. Sale copies carry the licence block; next-owner permissions are set by the
builder, not trusted from the file.

---

## 10. Reference implementation (InThisWorld)

| Tool | Role |
|---|---|
| Card generator (studio) | JSON / studio data → card lines |
| PrimEmitter + NoteBuilder + PrimNetApplier | Build a card in-world on any grid |
| `check_recreate.py` | Completeness rules 1–3 over every card |
| `ReadBack` (LSL) | Read-back form from a built object |
| `read_back_compare.py` | Card vs build, or build vs build on two grids (textures matched by name) |

---

## 11. Version history

| Version | Date | Notes |
|---|---|---|
| 1.0.1 draft | 2026-12-05 | Grid-safe profile (UON-GS): notecard data, small linkset data, plain LSL, emitter gives any item |
| 1.0.0 draft | 2026-12-04 | First publication: model, three forms, kits, completeness and verification rules |
