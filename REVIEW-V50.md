# Apple Book v50 review

This release is a focused refinement of the supplied v49 project. It does not replace the application architecture or alter the Supabase schema.

## Implemented
- Snow is deposited by falling flakes on the currently visible dock surface.
- Scooping, rolling, throwing, ball collision and snowman stacking are retained.
- Snowman rendering and snowball materials are refined.
- Bottom navigation, chat, group/channel, admin and settings/notification surfaces receive a consistent visual polish layer.
- Attachment selection has a clearer preview/removal affordance.
- Failed uploads attempt to restore both text and the selected file.
- Successful uploads replace local object URLs with short-lived signed URLs and release the temporary object URL.
- Expired/broken message-image URLs get one signed-URL refresh attempt; opening file/image attachments refreshes the signed link first.
- Group/channel file and voice uploads remove the just-uploaded object if the matching database insert fails.

## Existing limitations preserved
- The current message schema stores one attachment path per message; this release does not introduce multi-file messages or database migrations.
- E2EE attachment behavior remains governed by the existing encrypted-attachment implementation and allowed MIME list.
- Supabase bucket policies, RLS and production secrets are not changed by this frontend update.
- Real-device browser tests and authenticated upload/download tests must be performed against the user's deployment.

## Risk controls
- Existing routes, message IDs, database columns, E2EE payload format and service APIs are unchanged.
- No existing admin permissions or server-side authorization checks are weakened.
- Build output is regenerated from the source tree; dist is not hand-edited.
