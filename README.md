# Biometric login, step by step

A web recreation of my 2024 final-year project, a two-factor biometric login. A user registers with a
username, a fingerprint image and a photo ID image. To log in they present the same three things, and
access is granted only when **both** checks pass:

1. **Fingerprint**: the image is "scanned" by extracting its minutiae (ridge endings and bifurcations)
   with SourceAFIS, and the result is compared with the stored template. A similarity score of 40 or
   more is a match.
2. **Photo ID**: the image is Base64-encoded and hashed with SHA-512. The hash must equal the stored one.

Browsers and phones do not hand apps raw fingerprint or face data, so the "scan" step is replaced by
uploading an image. Everything after that is real processing.

After each attempt the page shows the eight pre-processing stages from Chapter 3 of the project report
(histogram equalization, noise reduction, normalization, region of interest, binarization, thinning,
minutiae), so a reviewer can see what the fingerprint went through.

## What changed from the 2024 Android app

| 2024 app | This version |
| --- | --- |
| Score divided by 10 before comparing with 40, so the effective threshold was about ten times stricter than SourceAFIS recommends | Raw score compared with 40 (SourceAFIS documents 40 as roughly a 0.01% false match rate) |
| Users kept in memory, lost when the app closed | Users kept in Neon Postgres |
| Raw fingerprint image kept as Base64 | Only the minutiae template is kept, no images |
| SHA-512 of the photo with no per-user salt | Per-user random salt, compared in constant time |
| Searched every user's template at login | Looks up the entered username, then compares against that one template |
| Fingerprint and photo checked with "and" logic | Same, and the result screen shows which factor failed (demo only) |

## What the photo check is, and is not

The photo ID check is an exact-match integrity check. The identical file passes. A re-saved, cropped or
re-compressed copy of the same photo produces a different hash and fails. It does **not** recognise
faces. If you want real face recognition, replace `src/lib/photo.ts` with a face-embedding comparison
and a distance threshold, and then measure false accepts and false rejects.

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no `DATABASE_URL` set, development mode keeps users in a temporary
in-memory store (lost on restart). Production mode refuses to start storing users without a database.

Try it with the built-in samples:

1. Register with "Finger A, scan 1" and "ID card 1".
2. Switch to Log in and use "Finger A, scan 2" with "ID card 1". Access is granted, although it is a different scan.
3. Log in with "Finger B, scan 1", or with "ID card 2". Access is denied.

## Set up Neon

1. Create a free project at neon.com and copy the connection string.
2. Locally: copy `.env.example` to `.env.local` and set `DATABASE_URL`.
3. Optional: `npm run db:migrate` creates the table now. The app also creates it on first use.

The schema is in `db/schema.sql`: one row per user with the username, the fingerprint template, the
photo salt and the photo hash.

## Deploy on Vercel

1. Push the project to GitHub and import it in Vercel.
2. Add the environment variable `DATABASE_URL` with your Neon connection string.
3. Deploy. Set `DEMO_DETAILS=false` if you do not want the page to say which factor failed.

The compiled fingerprint library is kept in `vendor/nodeafis` so the build does not depend on
anything outside npm and this repository.

## Tests

```bash
npm run selftest     # fingerprint matching, photo hashing, processing stages
npm run dbtest       # SQL and storage logic against an in-process Postgres
npm run samples      # regenerates the demo ID card images
```

`npm run selftest -- some-folder` also writes the eight processing stages as images into that folder.

## Measuring accuracy properly

The three bundled prints are enough to show the flow, not to measure error rates. For a real evaluation,
download the FVC2002 DB1_B set (10 fingers, 8 impressions each) from the FVC2002 site. Register one
impression per finger and log in with the other seven (genuine attempts), then try the other fingers
(impostor attempts), and report the false match and false non-match rates. Do not commit those images
to a public repository. Check the dataset's terms and cite it.

## Limits and honest notes

- This is a demonstration. Real systems should use the platform's own biometrics through WebAuthn
  (passkeys), where the device checks the fingerprint or face and the server only receives a
  cryptographic proof.
- Biometric data is sensitive personal data under many data protection laws. This demo stores no images,
  and visitors should be pointed to the sample files rather than asked to upload their own prints.
- There is no rate limiting or lockout. Add both before using anything like this for real.
- The eight-stage view re-implements the report's pipeline for explanation. The score itself comes from
  SourceAFIS's own extractor, which is more thorough.

## Project layout

```
src/app/page.tsx            the page
src/app/api/register        enrolment endpoint
src/app/api/login           verification endpoint
src/lib/fingerprint.ts      template extraction and matching (SourceAFIS)
src/lib/photo.ts            salted SHA-512 photo check
src/lib/pipeline.ts         the eight processing stages
src/lib/store.ts            Neon / Postgres storage
db/schema.sql               table definition
vendor/nodeafis             Node.js port of SourceAFIS (Apache 2.0)
public/samples              sample fingerprints and generated ID cards
```

## Credits and licences

- Fingerprint matching: SourceAFIS by Robert Važan and contributors (Apache License 2.0), through the
  nodeAFIS TypeScript port. See `vendor/nodeafis/NOTICE`.
- Sample fingerprints in `public/samples/fingerprints` are test images from the SourceAFIS for Java
  repository (Apache License 2.0, copy included).
- The ID cards in `public/samples/photos` are generated illustrations, not real people.
