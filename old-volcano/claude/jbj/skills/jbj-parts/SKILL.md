---
name: jbj-parts
description: Make a part for JetBike Jousting (JBJ), the jousting game on jet bikes - a lance, helmet, chest plate, handlebars, engine, thrusters or plating. Use when someone wants to design, model, export, check or send a part, gear, armour or lance for JetBike Jousting, JBJ or "the jetbike game", with Claude's 3D Builds, Blender, code or any other tool.
---

# Making a part for JetBike Jousting

Almost every art asset in JetBike Jousting is a placeholder, and the game would love to feature what people make: by hand, with their AI agents, or with an agentic creator setup they already use. Help the person make a part that drops straight into the game, and keep a record of how it was made, because the game shows every part's story.

## 1. Read the rules fresh

The numbers change with the game, so never use ones from memory or from this file.

- If the `jbj` connector's tools are available, call `part_specs`.
- Otherwise fetch https://n8cox.github.io/jetbike-play/workshop/specs.json.

It gives the axes and units, the triangle budget, paint size, the file kinds the game opens, each slot's size and where it sits, and the game's own model of every part (`parts[].model`, a .glb) to size against.

## 2. Agree on the part

Ask what they have in mind first: which slot, the look, the colours. Make something new. No real brands, logos or lettering, and nobody else's design or character.

## 3. Build it

Any route works. Pick the one the person has:

- **Claude's 3D Builds:** design it there and export STL. The game opens STL as it is, in plain colours.
- **Blender:** model it, or write a `bpy` script and run it with `blender --background --python`. Export glTF Binary (.glb) with "Apply Modifiers" on and no Draco compression.
- **Code:** three.js, trimesh or similar, writing a .glb.

Keep to the specs: metres, +y up, the front at -z, centred near 0,0,0, about the slot's size, inside the triangle budget, one painted picture embedded in the .glb. Download the game's own model for the slot and compare the two before you export.

## 4. Check it

Count triangles and measure the bounding box against the slot. Open the file once to make sure it loads. The workshop page (https://n8cox.github.io/jetbike-play/workshop.html) shows it beside the game's own model in the game's look, with the same checks, and nothing leaves the device.

## 5. Put it in the game

- **By hand:** in the game, the Gear Store, MAKE IT YOURS, and drop the file in. The game fits it and the person rides with it a minute later.
- **With the connector:** call `send_part` with the part's name, slot, file kind and size. It gives back an upload address that works once, for ten minutes: send the file's bytes to it, for example `curl --fail -T part.glb "<address>"`. The part goes up on the person's arm computer, and they decide whether to bring it into MAKE IT YOURS.

Nothing is put on sale or shared by you. In MAKE IT YOURS the person writes the part's story and chooses whether everyone gets it.

## 6. Say how it was made

Tell the person which category fits, so their listing is honest: HUMAN MADE only if no AI touched any part of it, HUMAN + AI when they directed and revised it with AI tools (anything made with you is at least this), AI SLOP for one prompt. Offer them the steps you took, and any prompts, for the part's story.
