# Canopi Christmas card 2026

A signable 3D pop up Christmas card from Canopi Logistics.

Open the card, sign it and leave a note. Signatures are saved in Firebase (project `canopi-xmas-card`).

- `firebase-config.js`: Firebase web config (public; access is controlled by `firestore.rules`)
- `firebase-shim.js`: connects the card to Firestore with anonymous sign in
- To close signing, create the document `card/config` in Firestore with the field `locked` set to `true`.

Music: Jingle Bells (traditional, public domain), arranged and rendered for this card. Drum samples: Virtuosity Drums (CC0).
