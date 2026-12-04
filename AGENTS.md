# Architecture rules
- Keep founder facts and identity-query matching in one shared frontend module so public pages and local chat answers stay consistent.
- Make the founder and launch pages publicly accessible without bypassing the access gate for the chat application.
- Stream web-search source metadata separately from answer text so the chat can render trustworthy, clickable citations.