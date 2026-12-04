# 0011: Region-neutral climate model and a plant knowledge dataset

Status: proposed

## Context

Plant knowledge feeds plant pages (KNOW-001 to KNOW-005), care suggestions
(CARE-002, CARE-003) and "what can I plant here now?" (KNOW-004). Sow and
plant-out windows must show as dates for the grower's garden (KNOW-002).

Regions, languages and the content source are still open (brief 0003, Q2).
The Product Owner asked for a model that is not specific to the US. Hardiness
zones are regional schemes: USDA zones are for the US, the RHS uses H1 to H7,
and Australia has its own. The Köppen–Geiger classification is global but too
coarse for sowing dates. What decides "what can I plant now" in any country is
the frost dates and the cold that a plant can survive.

Suggestions and bed screens must also work offline
([ADR 0009](0009-offline-task-actions-outbox.md)).

## Options

**Climate:**

- **A. Store a hardiness zone per garden.** Regional, coarse, and there is no
  zone scheme that works everywhere.
- **B. Store physical values per garden, in SI units:** location (latitude and
  longitude, which also gives the hemisphere), the average last spring frost
  and first autumn frost dates, and the average coldest winter temperature in
  °C. Zones become a label that can be shown later and is computed from these
  values.

**Plant knowledge:**

- **C. Call a third-party plant API at run time.** It does not work offline,
  it has a licence and a cost per request, and the app breaks when the
  provider changes.
- **D. Knowledge in database tables, edited at run time.** Needs an admin tool
  and a content team that we do not have.
- **E. A dataset in our own format, built from sources by import scripts,
  published as versioned static files, and cached by the client.**

## Decision

Options B and E.

1. **Garden climate.** `gardens` stores `latitude`, `longitude`, `time_zone`,
   `last_frost` and `first_frost` (day and month), and `min_winter_temp_c`.
   When the location is set (BED-003), a `ClimateSource` port fills the three
   climate values once from a global data set (for example ERA5 reanalysis
   through Open-Meteo). The values are stored on the garden, so nothing calls
   the source at run time. The owner can edit them (brief assumption A2). A
   garden with no frost has no frost dates.
2. **Plant facts.** One record per plant with a stable `plantId`. Facts:
   family, water need (low, medium, high), default watering interval in days
   per stage, sun need, spacing, days to harvest, minimum temperature it
   survives in °C, sow and plant-out windows, pest ids and companion ids.
   Where it is known, the record also has a taxonomy reference (Plants of the
   World Online, GBIF or Wikidata id), so different sources can be matched.
3. **Windows relative to frost.** A window is stored in weeks before or after
   the last or first frost (for example "sow outdoors from 2 weeks before to 4
   weeks after last frost"), so one dataset serves both hemispheres and many
   regions. For frost-free climates a plant can also give a window by month
   and hemisphere. `windowDates(window, climate, year)` is a pure function in
   `shared/`.
4. **Text per language.** Names, descriptions, care notes and pest pages are in
   one file per language, apart from the facts.
5. **Delivery.** The dataset is static files with a `datasetVersion`. The
   client caches the facts of every plant used in its gardens, so suggestions
   and bed screens work offline. Plant search and plant pages need a connection
   in R1 (OFF-004).
6. **References.** A planting stores `plant_id`, not a copy of the facts. A
   custom plant (PLT-003) has no `plant_id` and gets no suggestions.
7. **Sources are adapters.** Each content source has an import script that
   writes the dataset format. A new source needs no app change.

## Consequences

- The Q2 answer decides which import scripts and languages we build, not the
  app design. Content sourcing stays a separate task. No licence has been
  checked yet; candidate sources are Kew's Plants of the World Online, GBIF and
  Wikidata (taxonomy), open plant datasets or commercial plant APIs such as
  Perenual (growing guidance), and ERA5 through Open-Meteo (climate).
- A climate source must be chosen and its licence checked before KNOW-002 can
  ship.
- Content fixes ship as a new dataset version, with no app release.
- Users cannot edit library plants. A grower who needs other values uses a
  custom plant or edits the care plan.
- Day length is not modelled. It matters for some crops (for example onions)
  and can be added later as a fact and a computed value from latitude.
