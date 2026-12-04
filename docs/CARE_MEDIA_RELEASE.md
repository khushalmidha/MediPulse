# Care, chat and education media

## Candidate

- Community and hospital staff conversations support JPEG/PNG and microphone recordings. Attachments use the existing account or staff session, conversation authorization and moderation boundaries. The server limits uploads to 4 MiB and 12 per account per hour. History and socket notifications contain attachment type only. A separate authenticated request streams the bytes. Removed community messages cannot serve attachments. Voice recordings stop at 60 seconds.
- The browser sends live-call attachments over the existing authenticated appointment socket. The active consultation and participants are checked on send and delivery. The relay limits each payload to 768 KiB and never saves the bytes to a visit or chat history.
- Verified doctors can use Reel Studio to upload an AAC M4A episode up to 30 minutes or an H.264 MP4 episode up to 15 minutes. The existing 200 MiB upload cap, private storage, asynchronous processing, publication attestation and moderation rules apply. The worker remuxes rather than transcodes the long recording. Patients open Episodes under Reels, where playback uses a seekable authenticated file. Existing short Reels stay in their usual feeds.
- Medi, the Care Guide, appears in Health Records. Patients choose a completed OPD or online visit for themselves. Medi shows the exact approved plan and its approval date. The server checks that the notes still match the version the clinician signed. If the device has a local speech voice, the patient can play or stop a reading of the plan. The guide links to the NHS nutrition guide and exercise photos without attaching visit details.
- In the online or OPD clinician workspace, open **SOAP draft and clinician review** and choose **Add patient Care Guide**. The clinician can start from the current SOAP assessment and write individualized symptom explanations, nutrition, movement and self-care instructions. The clinician can attach an exercise illustration only alongside movement instructions. The patient sees the plan after the clinician signs the exact version and the consultation is complete. Edited or stale source notes invalidate the review.
- The two unmodified exercise illustrations are by BruceBlaus under CC BY-SA 4.0. Attribution and licence links are shown with each image. [Chair squat](https://commons.wikimedia.org/wiki/File:Exercise_Chair_Squat.png) · [Single-leg heel raise](https://commons.wikimedia.org/wiki/File:Exercise_Heel_Raise_One_Leg.png)

## Clinical generation evaluation

The current workflow lets clinicians individualize guidance after reviewing the visit. Automated patient-specific generation from symptoms and prior records remains disabled. Evaluate that workflow with synthetic cases covering urgent escalation, consent, allergies, medication interactions, and diet or exercise restrictions before any provider receives patient history. Clinicians must verify the exact generated guidance and illustrations before releasing them.

References: [NHS Eatwell Guide](https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-eatwell-guide/), [NHS sitting exercise photographs](https://www.nhs.uk/live-well/exercise/sitting-exercises/) and [WHO guidance on large multimodal models in health](https://www.who.int/publications/i/item/9789240084759).

## Release checks

Isolated Mongo/Redis smoke tests passed for a persisted community photo, membership checks and moderation removal, plus 310-second AAC upload, outbox processing, verified-author publication, episode feed separation, authenticated range playback and invalid-session rejection. Focused access tests also cover staff uploads, cross-tenant attachment reads and the live socket path for call photos. Six desktop/mobile browser regressions, 62 UI unit checks and the frontend build passed. Exercise physical-device microphone permission and Safari/Android playback, and check long uploads and resource use on the EC2 class before rollout. Review chat-media retention with the existing message policy, which preserves moderated messages.

The AWS updater holds model-file changes for review. Ship this candidate as one frontend and backend release. The five model files add optional fields or adjust private projections. Existing indexes are retained. The one-time command checks the production instance, exact GitHub main commit and timer before queuing the build. The updater checks the approved model file paths against the actual diff, runs isolated tests and retains the previous release for rollback. It mounts the frontend read-only for backend tests that import shared utilities. Regular automatic updates keep the same model-change gate.

## Routine Antigravity task

Use the desktop Antigravity review script with the relevant JSX/CSS files and this brief. Inspect staff, community and in-call chat at 320, 375 and 430 pixels. Return a small patch only for clipping, input zoom, overflow, wrapping and tap targets. Check keyboard focus. Keep routing, auth, API, patient data, deployment and visual tokens outside the task.
