# Mandir attraction images: sources

- Source page: https://www.baps.org/sarangpur/explore/major-attractions
- Retrieved: 2026-12-04, using desktop Google Chrome driven by Playwright
- Permission: the site owner reports that BAPS granted permission to use these official images.
- Selection rule: each file is the image that the page shows inside that attraction's own section. Selection was based on the page layout, and every image was also checked by eye.
- Resolution: the BAPS CDN serves only `display` and `thumbnail` versions. Every file here is the `display` version, which is the largest one available. Guessed `original`, `large`, and `full` paths return 404.
- Validation: every file is a JPEG that macOS `sips` decodes without error. No two files have the same MD5 hash.
- Deployment assets: the app uses metadata-free WebP files with matching base names; the JPEG downloads are retained locally and excluded from Git deployment.

| Attraction | Local file | Size (px) | Original source URL |
|---|---|---|---|
| Yagnapurush Smruti Mandir | `yagnapurush-smruti-mandir.jpg` | 1440×810 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-1%2Fdisplay%2FYagnapurush_Smruti_Mandir_display-1785235890575.jpg |
| Pramukh Swami Maharaj Smruti Mandir | `pramukh-swami-maharaj-smruti-mandir.jpg` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-5%2Fdisplay%2FPramukh_Swami_Maharaj_Smruti_Mandir_display-1785234756847.jpg |
| Charnavind (Smruti Chhatri) | `charnavind-smruti-chhatri.jpg` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-1%2Fdisplay%2FCharnavind_(Smruti_Chhatri)_display-1785234641329.jpg |
| Chuno | `chuno.jpg` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-2%2Fdisplay%2FChuno_display-1785234678241.jpg |
| Holy Tree (Khijado) | `holy-tree-khijado.jpg` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-4%2Fdisplay%2FHoly_Tree_(Khijado)_display-1785234730008.jpg |
| Gateway | `gateway.webp` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-3%2Fdisplay%2FGateway_display-1785234705565.jpg |
| Rang Mandap | `rang-mandap.jpg` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-1%2Fdisplay%2FRang_Mandap_display-1785234835318.jpg |
| Rojo | `rojo.jpg` | 1200×800 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-2%2Fdisplay%2F2026_07_18_001_Sarangpur_display-1785235629516.jpg |
| Roop Chowki | `roop-chowki.jpg` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-1%2Fdisplay%2FRoop_Chowki_display-1785235707935.jpg |
| Sabha Mandap | `sabha-mandap.jpg` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-2%2Fdisplay%2FSabha_Mandap_display-1785235748073.jpg |
| Sarvasva | `sarvasva.jpg` | 1200×800 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-3%2Fdisplay%2F2019_06_06_008_Sarangpur_display-1785235808898.jpg |
| Well (Kuvo) | `well-kuvo.jpg` | 1200×800 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-2%2Fdisplay%2F2019_05_25_031_Sarangpur_display-1785235937454.jpg |
| Shastriji Maharaj's Room | `shastriji-maharajs-room.jpg` | 1200×800 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-3%2Fdisplay%2F2026_06_13_010_Sarangpur_display-1785235986135.jpg |
| Yogiji Maharaj's Room | `yogiji-maharajs-room.jpg` | 800×500 | https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-4%2Fdisplay%2FYogiji_Maharaj's_Room_display-1785236034128.jpg |

## Notes: missing, duplicate, and mismatched images

- **Missing:** none. All 14 named attractions have an image.
- **Duplicates:** none among the saved files. The page's top banner carousel repeats 5 attraction images: Yagnapurush Smruti Mandir, Well (Kuvo), Sarvasva, Rojo, and Holy Tree (Khijado). Those copies have different URLs (timestamp `1785232862521`), but their bytes are identical to images the page also shows in the attraction sections or galleries. The carousel copies were not downloaded.
- **Section image vs. file named after the attraction:** each attraction also has a lightbox gallery. For 5 attractions, the image shown in the section is a dated photo, and a different file named after the attraction appears only in the gallery. The section image was kept in each case. The gallery file named after the attraction is 800×500, except where noted below.
- **Gateway:** the app uses the official gallery file named `Gateway_display`, showing the gateway facade and horse statue, rather than the differently labelled section photo.
  - Rojo: both images show the same horse statue, photographed from different angles.
  - Sarvasva: the section photo shows a decorated seat with a sadhu. `Sarvasva_display-1785235808898.jpg` is a dim view of the hall.
  - Well (Kuvo): the section photo shows sadhus at a covered well. `Well_(Kuvo)_display-1785235937454.jpg` shows the open well with the mandir behind it.
  - Shastriji Maharaj's Room: both images show the same room. The section photo is 1200×800.
- **Roop Chowki:** the section shows 3 images side by side, all 3 uploaded together. The chosen file `Roop_Chowki_display-1785235707935.jpg` shows only the structure. The other two are 1200×800 photos with a sadhu present: `2019_06_08_021_Sarangpur_display-1785235707935.jpg` and `2019_06_11_013_Sarangpur_display-1785235707935.jpg`.
- **Low resolution (800×500):** Pramukh Swami Maharaj Smruti Mandir, Charnavind, Chuno, Holy Tree, Rang Mandap, Roop Chowki, Sabha Mandap, and Yogiji Maharaj's Room. Their galleries contain larger photos of the same places (up to 1200×900), but those are different shots and were not substituted.

## Feature image: "More than a wedding venue"

- File: `public/images/mandir-visit.webp` (1410×700, metadata-free WebP). The original JPEG is kept as `mandir-visit.jpg` in this folder and excluded from Git.
- Source URL: https://www.baps.org/Data/Sites/1/Media/LocationImages/Activities/145_264770_0%20MANDIR%20VISIT.jpg
- Chosen by the site owner. Shows the mandir from above with courtyards, gardens, and visitors.

## Featured nearby shrine: Kashtabhanjan Dev Hanumanji Mandir

- App asset: `kashtabhanjan-hanumanji.webp` (metadata-free WebP).
- Local authorized source download: `kashtabhanjan-hanumanji.jpg` (excluded from Git deployment).
- Source URL: https://static.wn.baps-apps.org/photo%2Fwebnext%2F2026%2F196%2Fdocument%2FLOCAL-5%2Fdisplay%2FSarangpur_Hanuman_Mandir_display-1785233268784.jpg
- Permission: the site owner reports that BAPS granted permission to use official images.
