# Renaiss Nexus

Renaiss Nexus is a collector copilot built on top of Renaiss data.

The idea is simple: collectors should not need to keep opening dashboards, reading raw market data, or manually checking the same cards every day.

Nexus lets a collector ask a normal question, check a seller offer, inspect a graded cert, create a price watch, and receive important market changes directly in Telegram.

Live demo: `https://renaiss-nexus.netlify.app/`

Telegram bot: `@renaiss_nexus_bots`

## The problem

Collectors often ask the same practical questions:

What is this card?

What does this cert belong to?

Is the seller asking too much?

Has the market moved?

Did this card reach my target price?

Is there anything new worth looking at?

The data may already exist, but the workflow is fragmented. A collector has to search, compare, remember prices, and keep checking for changes.

Renaiss Nexus turns those repeated workflows into one assistant.

## Core use cases

### 1. Deal Check

A collector gives Nexus a card or graded cert and the seller asking price.

Example:

`Seller wants $900 for PSA52269439. Is that expensive?`

Nexus checks the available Renaiss reference data and explains how the asking price sits against the reference.

The answer focuses on the gap, available market context, and whether the ask is below, near, or above the current reference.

Nexus does not promise profit or treat a reference value as a guaranteed sale price.

Telegram shortcut:

`/deal PSA52269439 900`

### 2. Price Drop Watch

Collectors should not need to search the same card every day.

A user can create a Telegram price watch:

`/watch Pikachu PSA 10 700`

Nexus saves the watch and checks the available Renaiss reference on a schedule.

When the reference reaches the target, the user receives a Telegram message.

The user can view and remove watches with:

`/watchlist`

`/unwatch 1`

### 3. Market Mover Alerts

Nexus monitors the featured Renaiss Index snapshot.

A user can enable mover alerts with:

`/movers_on`

When the featured market snapshot changes, Nexus can send an update directly to Telegram.

The user can also ask for the current market view at any time:

`/movers`

### 4. New Card Radar

New Card Radar watches the featured Renaiss Index snapshot for cards that were not present in the previous saved snapshot.

Enable it with:

`/radar_on`

When a new card appears in the monitored snapshot, Nexus sends a Telegram alert.

This is intentionally described as a featured Index radar. It does not claim to detect every new collectible or every new collection across Renaiss.

### 5. Cert Intelligence

Users can enter a PSA, CGC, or BGS cert.

Example:

`PSA52269439`

Nexus uses the available graded card data and explains the card, grading context, and available reference information in normal collector language.

Telegram shortcut:

`/cert PSA52269439`

## Same AI on web and Telegram

The website and Telegram bot use the same Nexus AI flow.

A user can talk normally to `@renaiss_nexus_bots`.

Example conversation:

`Is Pikachu PSA 10 moving right now?`

`What about recent trades?`

`Is it expensive at $900?`

`Compare it with Charizard PSA 10.`

Nexus keeps recent Telegram conversation context so follow up questions can continue naturally.

Commands are shortcuts, not the main experience.

## Daily market pulse

Users can enable a compact Telegram market update with:

`/daily_on`

The pulse uses the available featured and recent activity data to provide a quick collector update.

## FMV Duel

Renaiss Nexus also includes FMV Duel.

The game loads real available featured card data from the Renaiss OS Index.

Two indexed cards are shown with their card images.

The player guesses which card has the higher Renaiss reference value.

After choosing, both values are revealed.

The goal is to turn market familiarity into a simple collector game rather than adding an unrelated mini game.

## Renaiss integration

Renaiss is the data layer behind Nexus.

The project uses the Renaiss OS Index API for workflows including:

Card search

Featured cards

Recent trades

Market indices

Graded cert lookup

Card reference data

Card details

Trade and listing context

Price series

FMV series

Nexus uses this information behind the product and presents the result as a collector workflow.

Users do not need to understand API routes, raw JSON, or data structures.

The Renaiss developer tooling is used by us as builders. It is not exposed as the main product experience.

## Why Telegram matters

The website is useful when a collector wants to actively research a card or check a deal.

Telegram solves a different problem.

A collector should not need to keep the website open to know when a watched card reaches a target or when a monitored market snapshot changes.

Nexus brings those changes back to the collector.

This turns the project from a one time lookup tool into a small monitoring assistant.

Telegram bot:

`@renaiss_nexus_bots`

## Data assumptions and limitations

Renaiss Index data is currently beta.

Some data may be incomplete, missing, delayed, or updated.

Nexus treats Renaiss values as market references.

It does not present reference values as guaranteed sale prices.

It does not promise profit.

New Card Radar monitors changes in the featured Index snapshot. It should not be interpreted as a complete feed of every newly created collection or card.

Price watches are based on the best available reference returned by the integrated Renaiss data flow.

## Tech stack

Frontend: HTML, CSS, JavaScript

Backend: Netlify Functions

AI: Groq hosted model

Collector data: Renaiss OS Index API

Storage: Netlify Blobs

Notifications: Telegram Bot API

Scheduled monitoring: Netlify Scheduled Functions

Hosting: Netlify

## Environment variables

Set these in Netlify:

```env
GROQ_API_KEY=
GROQ_MODEL=

RENAISS_KEY_ID=
RENAISS_SECRET=

TELEGRAM_BOT_TOKEN=
TELEGRAM_BOT_USERNAME=renaiss_nexus_bots
TELEGRAM_WEBHOOK_SECRET=
```

Never commit real keys or secrets.

## Local setup

```bash
npm install
npx netlify dev
```

## Telegram webhook setup

After deploying the project, open:

```text
https://YOUR-SITE.netlify.app/.netlify/functions/telegram-setup
```

This registers the Telegram webhook and bot command menu.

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

Normal private conversation also works without `/nexus`.

## Quick demo flow

1. Open the website.

2. Ask:

`check PSA52269439`

3. Ask:

`Seller wants $900 for this. Is that expensive?`

4. Open Telegram and message `@renaiss_nexus_bots`.

5. Send:

`/watch Pikachu PSA 10 700`

6. Send:

`/movers_on`

7. Open FMV Duel and play one round using live available featured Renaiss card data.

## Built for HackS1

Renaiss Nexus was built for Renaiss Tech Hackathon Season 1.

The project focuses on a practical collector workflow: understand a card, check a deal, monitor a target, and receive important changes without repeatedly checking the same data.
