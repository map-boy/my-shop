# Karibu Fit: trust tasks

Goal: until people know Karibu Fit, the job is not "sell more". It is "be easy to trust".
The admin opens on the **Tasks** page, which shows the daily routine below.

## Every day
- Post on WhatsApp Status: one product, a real photo or video, a Kinyarwanda caption, the link
- Answer every message within 5 minutes
- Ask one customer for a photo wearing the clothes
- Follow up with one creator or campus leader
- Post one try-on video (TikTok or Instagram)
- Check photos and stock of the top items

## Week 1: remove the risk
- [x] Pay on delivery for Kigali, shown clearly on every product page (16232f0: TrustBadges, area set in Store settings → Trust)
- [x] "Don't like it, don't pay" guarantee and a 3-day exchange, written on the site (16232f0: product page + Shipping & Returns)
- [ ] Founder video in Kinyarwanda: who you are, where you work, what Karibu Fit is
- [x] Pre-filled WhatsApp message on every product (42aeb86: Order on WhatsApp or Ask on WhatsApp in both modes)
- [ ] WhatsApp Business profile: logo, description, catalog
- [x] Real address or pickup point, phone, Instagram and TikTok visible on the site (6162ecc: footer + Contact show address, pickup point, phone, Instagram, TikTok; the real values are typed in Store settings, see Blocked)

## Month 1: prove you are real
- [ ] Collect 10 to 20 real customer photos or reviews (discount in return)
- [ ] Gift clothes to 5 micro-influencers or campus leaders
- [ ] One pop-up stand at a university or market
- [x] A group-order offer for one class, church youth group or sports team (009f0ec: 10% for 5+ items, WhatsApp group order button; pitching it to a group is still the owner's job)
- [ ] Weekly try-on live session with Q&A in Kinyarwanda

## Later: once people know the brand
- [ ] Agent program: recruit trusted people in each community
- [x] Repeat-customer offers and referral rewards (009f0ec: built, off by default; switch on and set % in Store settings → Trust, offers & founder)
- [x] Push notifications (already built: src/shared/components/PushPrompt.tsx, api/push-send.mjs, /admin/notify)
- [x] Personalization and recommendations (only worth it with repeat customers) (272eb1f: src/shared/lib/recommend.ts, on-device hybrid recommender + MMR, tests/recommend.test.ts)

## How to read the results
- Few visitors: a traffic problem. Post and partner more.
- Visitors but no WhatsApp clicks: a trust or offer problem. Work on week 1 and month 1.
- Clicks but no sales: price, reply speed or delivery.

## Blocked (needs the owner, not code)
- Month 1 in-person items: collecting customer photos/reviews, gifting clothes to creators, the pop-up stand and the weekly live session need people, not code.
- Agent program recruitment: the program pages already exist (/agents, /agent, /admin/agents); recruiting people is the owner's job.
- Founder video in Kinyarwanda: the site slot is ready (5b9f844, About page; paste the link in Store settings → Trust & founder). The video itself must be recorded by the founder.
- WhatsApp Business profile (logo, description, catalog): done inside the WhatsApp Business app on the shop phone; no API access from the repo.
- Real address, pickup point, Instagram and TikTok links: the site shows them as soon as they are typed in Store settings → Contact / Social links / Trust & founder. The values are not in the repo.
