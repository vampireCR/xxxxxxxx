# Apple Book v50 — winter physics and chat reliability

## Winter interaction
- Falling flakes now collide with the visible dock/composer snow ridge and deposit snow into the same profile used by the scoop/roll physics.
- Removed artificial uniform snow growth; the drift grows from visible snowfall and user interaction.
- Snowballs use soft radial shading, contact shadows and highlights.
- Snowman now has a scarf, buttons, twig arms, face details and a small top hat.
- Existing pointer/touch scooping, throwing, stacking, persistence and reduced-motion behavior remain in place.
- The existing target behavior remains: the visible chat composer in a private chat, otherwise the bottom navigation dock.

## Chat attachments
- Added an attachment chip with optional image thumbnail, file size and a dedicated remove control.
- File-send failures restore the draft and, where the browser supports `DataTransfer`, restore the selected file as well.
- Prevented file uploads from being silently ignored while editing a text message.
- Local object URLs are promoted to signed storage URLs after successful upload and revoked to avoid leaking memory.
- Added one-time signed-URL refresh for message images that fail to load.
- Added path metadata to image/file links for safer attachment recovery.
- Group/channel attachment uploads now clean up orphaned storage objects if the database insert fails; new-tab attachment links use `noopener noreferrer`.

## Visual refinement
- Added a restrained v50 style layer for the dock, chat bubbles/composer, attachment cards, groups/channels, admin surfaces and settings/notification panels.
- Existing feature logic, database schema, authentication, E2EE protocol and routes are preserved.

## Validation
- JavaScript syntax and inline-script syntax checked.
- Security audit and build verification run through the existing project scripts.
- E2EE primitive round-trip tests run through the existing project script.
- Browser/device visual QA and live Supabase upload tests require the deployed site and an authenticated test account; they are not claimed as completed here.
