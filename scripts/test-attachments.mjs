import fs from 'node:fs';
import assert from 'node:assert/strict';

const cloud = fs.readFileSync('cloud.js', 'utf8');
const index = fs.readFileSync('index.html', 'utf8');
const sql = fs.readFileSync('supabase/applebook-fix.sql', 'utf8');

assert.match(cloud, /createSignedUrls\(/, 'batch signed URL lookup is missing');
assert.match(cloud, /createSignedUrl\(/, 'single signed URL fallback is missing');
assert.match(cloud, /appleBookRetryAttachment/, 'attachment retry action is missing');
assert.match(cloud, /ATTACHMENT_MAX_BYTES = 20 \* 1024 \* 1024/, '20 MB client limit is missing');
assert.match(cloud, /video\/mp4/, 'video MIME allowlist is missing');
assert.match(index, /data-attachment-retry/, 'unavailable attachment retry UI is missing');
assert.match(index, /<video class="ab-msg-video"/, 'video attachment renderer is missing');
assert.match(sql, /revoke all on all tables in schema public from anon/, 'anonymous table revoke is missing');
assert.match(sql, /video\/quicktime/, 'Storage video MIME policy is missing');

console.log('Attachment regression checks passed.');
