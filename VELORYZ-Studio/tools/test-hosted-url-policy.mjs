import assert from 'node:assert/strict';import {hostedPreviewUrl,allowHostedPreview} from '../lib/design-hosted-preview.ts';
assert.equal(hostedPreviewUrl('https://example.com/'),'https://example.com/?veloryz-studios');
assert.equal(hostedPreviewUrl('https://example.com/a?x=1#hero'),'https://example.com/a?x=1&veloryz-studios#hero');
assert.equal(hostedPreviewUrl('https://example.com/?veloryz-studios'),'https://example.com/?veloryz-studios');
for(const bad of ['javascript:alert(1)','http://example.com','https://veloryz.online','https://sub.veloryz.online','https://user:pass@example.com','https://127.0.0.1'])assert.equal(hostedPreviewUrl(bad),'');
const response=new Response('preview',{headers:{'Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'self'"}});
allowHostedPreview(response,'https://demo.example.com/path');
assert.equal(response.headers.get('Content-Security-Policy'),"default-src 'self'; object-src 'none'; frame-ancestors 'self'; frame-src 'self' https://demo.example.com");
console.log('PASS: URL tagging and narrowly scoped frame policy');
