# 0005: Plant knowledge is a versioned, read-only dataset

Status: proposed

## Context

Plant knowledge feeds plant pages (KNOW-001 to KNOW-005), care suggestions
(CARE-002, CARE-003) and "what can I plant here now?" (KNOW-004). Sow and
plant-out windows must show as dates for the grower's garden (KNOW-002). The
regions, languages and content source are still open (brief question Q2, for
the Product Owner). The content must not block offline use of the Today list
and bed screens.

## Options

**A. Call a third-party plant API at run time.** No offline use, licence and
cost per request, and the app breaks when the provider changes or closes.

**B. Knowledge in database tables, edited at run time.** Needs an admin tool
and a content team that we do not have.

**C. A dataset in our own format, built from sources by import scripts,
published as versioned static files, and cached by the client.**

## Decision

Option C.

1. **Format.** One record per plant, with a stable `plantId`. Facts and text
   are separate:
   - Facts: family, water need (low, medium, high), default watering interval
     in days per stage, sun need, spacing, days to harvest, sow and plant-out
     windows, pest ids, companion ids.
   - Text: name, description, care notes and pest pages, one file per
     language.
2. **Windows relative to frost.** A window is stored in weeks before or after
   the last spring frost or the first autumn frost (for example "sow outdoors
   from 2 weeks before to 4 weeks after last frost"). One dataset then serves
   many regions. A plant can use fixed months instead, for climates without
   frost.
3. **Climate per garden.** `ClimateSource` turns the garden location into
   `{ lastFrost, firstFrost, zone }`. The owner can override the dates on the
   garden (brief assumption A2). `windowDates(window, climate, year)` is a pure
   function in the domain core.
4. **Delivery.** The dataset is static files with a `datasetVersion`. The
   client caches the facts for every plant in its gardens, so suggestions and
   bed screens work offline. Plant pages and search need a connection in R1
   (OFF-004 shows "Needs a connection" for plant search).
5. **References.** A planting stores `plantId`, not a copy of the facts. A
   custom plant (PLT-003) has no `plantId` and gets no suggestions.
6. **Sources are adapters.** Each content source (licensed data, our own
   writing) has an import script that writes the dataset format. A new source
   needs no app change.

## Consequences

- The Q2 answer sets which import scripts and languages we build, not the
  app design.
- We need a climate data source for frost dates. It has the same licence
  question as Q2.
- Fixes to content ship by publishing a new dataset version, with no app
  release.
- Users cannot edit library plants. A grower who needs other values uses a
  custom plant or edits the care plan.
