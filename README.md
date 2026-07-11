# Renaiss Nexus

Renaiss Nexus is an AI collector copilot built for graded card collectors.

It helps users check seller offers, understand graded certs, monitor price targets, receive Telegram market alerts, and learn card values through FMV Duel.

## Core use cases

1. Deal Check  
Compare a seller asking price with available Renaiss OS Index reference data.

2. Price Drop Watch  
Set a Telegram price target and receive a message when the available reference reaches the target.

3. Market Mover Alerts  
Get Telegram alerts when the featured market snapshot changes.

4. New Card Radar  
Detect new cards appearing in the featured Renaiss Index snapshot.

5. Cert Intelligence  
Check PSA, CGC, or BGS certs and get a simple collector-focused explanation.

The project also includes FMV Duel, a browser game that uses real indexed card images and reference values.

## Renaiss integration

Renaiss Nexus uses Renaiss OS Index data for card search, featured cards, recent trades, graded cert information, card reference values, market context, and live collector data.

The Renaiss data layer stays behind the product. Users interact through natural language, focused collector workflows, and Telegram alerts rather than raw API responses.

Renaiss Index data is beta and may be incomplete, delayed, or unavailable for some cards. Nexus treats it as reference data and never presents it as guaranteed sale value or guaranteed profit.

## Tech stack

Frontend: HTML, CSS, JavaScript  
Backend: Netlify Functions  
AI: Groq  
Collector data: Renaiss OS Index API  
Storage: Netlify Blobs  
Notifications: Telegram Bot API  
Hosting: Netlify

## Environment variables

Create the following environment variables in Netlify:

```env
GROQ_API_KEY=
GROQ_MODEL=

RENAISS_KEY_ID=
RENAISS_SECRET=

TELEGRAM_BOT_TOKEN=
TELEGRAM_BOT_USERNAME=
TELEGRAM_WEBHOOK_SECRET=
```

Do not commit real secrets.

## Local setup

```bash
npm install
npx netlify dev
```

## Telegram setup

After deploying, open:

```text
https://YOUR-SITE.netlify.app/.netlify/functions/telegram-setup
```

This registers the webhook and command menu.

## Telegram commands

```text
/start
/deal
/cert
/watch
/watchlist
/unwatch
/movers
/movers_on
/radar_on
/daily_on
/alerts_off
/nexus
```

Normal conversation also works in private chat.

## Demo

Live demo:

```text
https://renaiss-nexus.netlify.app/
```

## HackS1

Built for Renaiss Tech Hackathon Season 1.
