import { animate, createTimer, utils } from "animejs";
import { logoAspect, logoSymbols, type LogoId } from "./logos";

const SVG_NS = "http://www.w3.org/2000/svg";
const W = 1400;
const H = 840;

type Lane = "paycircle" | "alphatax" | "cch";

const laneColor: Record<Lane, string> = {
  paycircle: "#db2d72",
  alphatax: "#d97706",
  cch: "#0d9488",
};

const laneTint: Record<Lane, string> = {
  paycircle: "#fdf2f8",
  alphatax: "#fffbeb",
  cch: "#f0fdfa",
};

const colors = {
  key: "#ca8a04",
  event: "#4285f4",
  trigger: "#7c3aed",
  dbt: "#ff694a",
  fail: "#ef4444",
};

type Info = { kicker: string; title: string; body: string; points?: string[] };

type NodeSpec = {
  id: string;
  layer: "container" | "leaf";
  x: number;
  y: number;
  w: number;
  h: number;
  lanes: Lane[];
  accent: string;
  tint: string;
  label: string;
  markup: string;
  info: Info;
};

type EdgeSpec = {
  id: string;
  d: string;
  lanes: Lane[];
  color: string;
  style?: "flow" | "ghost" | "key";
  label?: string;
  labelAt?: number;
};

/* ---------- Markup helpers ---------- */

function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function logo(id: LogoId, x: number, y: number, size: number): string {
  const aspect = logoAspect[id];
  const w = aspect >= 1 ? size : size * aspect;
  const h = aspect >= 1 ? size / aspect : size;
  return `<use href="#logo-${id}" x="${x + (size - w) / 2}" y="${y + (size - h) / 2}" width="${w}" height="${h}" />`;
}

function panel(x: number, y: number, w: number, h: number, rx: number, cls = "card-bg"): string {
  return `<rect class="card-shadow" x="${x}" y="${y + 2}" width="${w}" height="${h}" rx="${rx}" />
    <rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" />`;
}

function tableGlyph(x: number, y: number): string {
  return `<g class="table-glyph" transform="translate(${x} ${y})">
    <rect width="12" height="10" rx="2" /><path d="M0 3.5h12M4.5 3.5V10" />
  </g>`;
}

type CardOpts = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lanes: Lane[];
  logo: LogoId;
  logoSize?: number;
  title: string;
  titleSize?: number;
  sub?: string;
  lines?: string[];
  accent?: string;
  tint?: string;
  info: Info;
};

function card(o: CardOpts): NodeSpec {
  const pad = 14;
  const ls = o.logoSize ?? 30;
  const tx = o.x + pad + ls + 10;
  const mid = o.y + pad + ls / 2;
  const lines = (o.lines ?? [])
    .map(
      (line, i) =>
        `<text class="t-line" x="${o.x + pad}" y="${o.y + pad + ls + 20 + i * 15}">${esc(line)}</text>`,
    )
    .join("");
  return {
    ...pick(o),
    layer: "leaf",
    markup: `${panel(o.x, o.y, o.w, o.h, 12)}
      ${logo(o.logo, o.x + pad, o.y + pad, ls)}
      <text class="t-title" x="${tx}" y="${o.sub ? mid - 2 : mid + 5}" font-size="${o.titleSize ?? 15}">${esc(o.title)}</text>
      ${o.sub ? `<text class="t-sub" x="${tx}" y="${mid + 13}">${esc(o.sub)}</text>` : ""}
      ${lines}`,
  };
}

function pick(o: CardOpts | ChipOpts): Omit<NodeSpec, "layer" | "markup"> {
  const lane = o.lanes[0];
  return {
    id: o.id,
    x: o.x,
    y: o.y,
    w: o.w,
    h: o.h,
    lanes: o.lanes,
    accent: o.accent ?? laneColor[lane],
    tint: o.tint ?? laneTint[lane],
    label: o.info.title,
    info: o.info,
  };
}

type ChipOpts = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lanes: Lane[];
  title: string;
  meta?: string;
  logo?: LogoId;
  accent?: string;
  tint?: string;
  info: Info;
};

function chip(o: ChipOpts): NodeSpec {
  const mid = o.y + o.h / 2;
  const color = o.accent ?? laneColor[o.lanes[0]];
  const lead = o.logo
    ? logo(o.logo, o.x + 9, mid - 8, 16)
    : `<circle cx="${o.x + 14}" cy="${mid}" r="3.5" fill="${color}" />`;
  return {
    ...pick(o),
    layer: "leaf",
    markup: `<rect class="chip-bg" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="8" />
      ${lead}
      <text class="t-chip" x="${o.x + (o.logo ? 31 : 26)}" y="${mid + 4}">${esc(o.title)}</text>
      ${o.meta ? `<text class="t-meta" x="${o.x + o.w - 10}" y="${mid + 4}" text-anchor="end">${esc(o.meta)}</text>` : ""}`,
  };
}

type StepOpts = {
  id: string;
  x: number;
  logo?: LogoId;
  glyph?: string;
  lines: [string, string];
  info: Info;
};

const STEP_Y = 222;
const STEP_W = 66;
const STEP_H = 88;

function step(o: StepOpts): NodeSpec {
  const cx = o.x + STEP_W / 2;
  const icon = o.logo
    ? logo(o.logo, cx - 14, STEP_Y + 12, 28)
    : `<circle cx="${cx}" cy="${STEP_Y + 26}" r="14" fill="#fce7f3" />
       <text x="${cx}" y="${STEP_Y + 32}" text-anchor="middle" class="t-glyph">${esc(o.glyph ?? "")}</text>`;
  return {
    id: o.id,
    layer: "leaf",
    x: o.x,
    y: STEP_Y,
    w: STEP_W,
    h: STEP_H,
    lanes: ["paycircle"],
    accent: laneColor.paycircle,
    tint: laneTint.paycircle,
    label: o.info.title,
    info: o.info,
    markup: `${panel(o.x, STEP_Y, STEP_W, STEP_H, 10)}
      ${icon}
      <text class="t-step" x="${cx}" y="${STEP_Y + 60}" text-anchor="middle">${esc(o.lines[0])}</text>
      <text class="t-step" x="${cx}" y="${STEP_Y + 74}" text-anchor="middle">${esc(o.lines[1])}</text>`,
  };
}

type DatasetOpts = {
  id: string;
  y: number;
  h: number;
  lanes: Lane[];
  name: string;
  lines?: string[];
  info: Info;
};

const DS_X = 1164;
const DS_W = 194;

function dataset(o: DatasetOpts): NodeSpec {
  const lines = (o.lines ?? [])
    .map(
      (line, i) =>
        `<text class="t-line" x="${DS_X + 14}" y="${o.y + 40 + i * 15}">${esc(line)}</text>`,
    )
    .join("");
  return {
    id: o.id,
    layer: "leaf",
    x: DS_X,
    y: o.y,
    w: DS_W,
    h: o.h,
    lanes: o.lanes,
    accent: laneColor[o.lanes[0]],
    tint: laneTint[o.lanes[0]],
    label: o.info.title,
    info: o.info,
    markup: `${panel(DS_X, o.y, DS_W, o.h, 10, "card-bg dataset-bg")}
      ${tableGlyph(DS_X + 14, o.y + 11)}
      <text class="t-mono" x="${DS_X + 32}" y="${o.y + 20}">${esc(o.name)}</text>
      ${lines}`,
  };
}

function row(id: string, y: number, lane: Lane, name: string, info: Info): NodeSpec {
  const x = DS_X + 12;
  const w = DS_W - 24;
  const h = 24;
  return {
    id,
    layer: "leaf",
    x,
    y,
    w,
    h,
    lanes: [lane],
    accent: laneColor[lane],
    tint: laneTint[lane],
    label: info.title,
    info,
    markup: `<rect class="row-bg" x="${x}" y="${y}" width="${w}" height="${h}" rx="6" />
      ${tableGlyph(x + 10, y + 7)}
      <text class="t-row" x="${x + 28}" y="${y + 16}">${esc(name)}</text>`,
  };
}

/* ---------- Diagram content ---------- */

const alphaTableInfo: Info = {
  kicker: "Airflow DAG · Alphatax",
  title: "Staggered table copies",
  body: "On a schedule, each Alphatax table is copied in full to Cloud Storage as Parquet, then loaded into BigQuery.",
  points: [
    "Schedules are staggered table by table to spread the load on the database",
    "SQL Server credentials come from Secret Manager",
    "Full copies need no primary keys or change tracking",
  ],
};

const alphaRowInfo: Info = {
  kicker: "BigQuery table · Alphatax",
  title: "Full-refresh table",
  body: "Each Alphatax table is reloaded in full from its latest Parquet copy, so BigQuery always mirrors the source as of the last scheduled run.",
};

const nodes: NodeSpec[] = [
  /* Containers */
  {
    id: "airflow",
    layer: "container",
    x: 300,
    y: 150,
    w: 220,
    h: 400,
    lanes: ["paycircle", "alphatax"],
    accent: "#017cee",
    tint: "#f0f7ff",
    label: "Apache Airflow",
    info: {
      kicker: "Orchestration",
      title: "Apache Airflow",
      body: "Runs the batch ingestion pipelines as DAGs, with the schedules, retries and dependencies for each source.",
      points: [
        "Hourly PayCircle company crawl",
        "PayCircle pay run crawl, triggered by change events",
        "Staggered Alphatax table copies",
      ],
    },
    markup: `${panel(300, 150, 220, 400, 16, "container-bg")}
      ${logo("airflow", 316, 164, 24)}
      <text class="t-title" x="348" y="182" font-size="14">Apache Airflow</text>
      <text class="t-group" x="316" y="206">PAYCIRCLE</text>
      <text class="t-group" x="316" y="404">ALPHATAX · STAGGERED</text>`,
  },
  {
    id: "ingest",
    layer: "container",
    x: 740,
    y: 160,
    w: 362,
    h: 170,
    lanes: ["paycircle"],
    accent: laneColor.paycircle,
    tint: laneTint.paycircle,
    label: "ingest_data task group",
    info: {
      kicker: "Reusable Airflow task group",
      title: "ingest_data",
      body: "Called by most of the Airflow ingestion DAGs. It takes a data file saved in Cloud Storage (JSON, CSV or Parquet) and loads it into a change-tracked BigQuery table.",
      points: [
        "Items are kept intact: no transformation at this stage",
        "Only items whose content changed are updated",
        "Each change publishes an event to Pub/Sub",
      ],
    },
    markup: `<rect class="ingest-bg" x="740" y="160" width="362" height="170" rx="16" />
      ${logo("airflow", 756, 173, 16)}
      <text x="778" y="186" class="t-title" font-size="13.5"><tspan class="mono">ingest_data</tspan> task group</text>
      <text class="t-sub" x="756" y="206">Reused by most ingestion DAGs</text>`,
  },
  {
    id: "bigquery",
    layer: "container",
    x: 1150,
    y: 150,
    w: 222,
    h: 662,
    lanes: ["paycircle", "alphatax", "cch"],
    accent: "#4285f4",
    tint: "#eef4ff",
    label: "BigQuery",
    info: {
      kicker: "Data warehouse",
      title: "BigQuery",
      body: "Stores the raw data from every pipeline. dbt then stages and models it into marts used for reporting, automations and AI.",
    },
    markup: `<rect class="card-shadow" x="1150" y="152" width="222" height="662" rx="18" />
      <rect class="bq-bg" x="1150" y="150" width="222" height="662" rx="18" />
      ${logo("bigquery", 1164, 162, 34)}
      <text class="t-title" x="1206" y="180" font-size="18">BigQuery</text>
      <text class="t-sub" x="1206" y="196">Data warehouse</text>`,
  },

  /* Sources */
  card({
    id: "paycircle",
    x: 30,
    y: 166,
    w: 200,
    h: 136,
    lanes: ["paycircle"],
    logo: "paycircle",
    logoSize: 34,
    title: "PayCircle",
    titleSize: 17,
    sub: "Payroll software",
    lines: ["Client companies", "Pay runs", "REST API"],
    info: {
      kicker: "Source · SaaS",
      title: "PayCircle",
      body: "Cloud payroll platform holding the practice's payroll clients and their pay runs.",
      points: [
        "The full list of client companies is crawled every hour over the REST API",
        "Final pay run details are fetched when a company's workflow stage changes to submitted",
        "The API key is held in Secret Manager",
      ],
    },
  }),
  card({
    id: "alphatax",
    x: 30,
    y: 410,
    w: 200,
    h: 120,
    lanes: ["alphatax"],
    logo: "sql-server",
    logoSize: 34,
    title: "Alphatax",
    titleSize: 17,
    sub: "Legacy SQL Server",
    lines: ["No primary keys", "Large zipped binary values"],
    info: {
      kicker: "Source · SQL Server",
      title: "Alphatax",
      body: "A particularly challenging source because of its legacy database structure.",
      points: [
        "Tables have no primary keys",
        "Some columns hold large binary values of zipped data",
        "Ingested with scheduled full copies, not change data capture",
      ],
    },
  }),
  card({
    id: "cch",
    x: 34,
    y: 641,
    w: 192,
    h: 110,
    lanes: ["cch"],
    logo: "sql-server",
    logoSize: 32,
    title: "CCH",
    titleSize: 17,
    sub: "Practice management",
    lines: ["Clients · jobs · time · WIP", "Bills · debt · cash receipts"],
    info: {
      kicker: "Source · SQL Server on Azure",
      title: "CCH Practice Management",
      body: "The practice management system, on SQL Server hosted in Azure.",
      points: [
        "Client list",
        "Jobs and assignments",
        "Time booked and work in progress",
        "Bills, debt and cash receipts",
      ],
    },
  }),

  /* Google Cloud services */
  card({
    id: "secret-manager",
    x: 320,
    y: 66,
    w: 180,
    h: 54,
    lanes: ["paycircle", "alphatax"],
    logo: "secret-manager",
    logoSize: 26,
    title: "Secret Manager",
    titleSize: 13,
    sub: "API key · DB credentials",
    accent: colors.key,
    tint: "#fefce8",
    info: {
      kicker: "Security",
      title: "Secret Manager",
      body: "Holds the PayCircle API key and the Alphatax SQL Server credentials. The DAGs read them at run time, so no secrets live in pipeline code.",
    },
  }),
  chip({
    id: "dag-companies",
    x: 316,
    y: 212,
    w: 188,
    h: 32,
    lanes: ["paycircle"],
    title: "Crawl companies",
    meta: "hourly",
    info: {
      kicker: "Airflow DAG · PayCircle",
      title: "Hourly company crawl",
      body: "Every hour, makes an HTTP request to the PayCircle API for the complete list of client companies. The raw response is saved as a JSON file in Cloud Storage, then loaded with the ingest_data task group.",
    },
  }),
  chip({
    id: "dag-payruns",
    x: 316,
    y: 262,
    w: 188,
    h: 32,
    lanes: ["paycircle"],
    title: "Crawl pay run",
    meta: "on change",
    info: {
      kicker: "Airflow DAG · PayCircle",
      title: "Pay run crawl",
      body: "Triggered by the Pub/Sub event published when a company's workflow stage changes to submitted. It crawls the final pay run details for that pay period and loads them through the same ingest_data task group.",
      points: [
        "Events reach Airflow through the events_log table that Pub/Sub sinks into BigQuery",
        "Submitted companies are picked up from that table in batches",
      ],
    },
  }),
  chip({
    id: "dag-alpha-a",
    x: 316,
    y: 412,
    w: 188,
    h: 32,
    lanes: ["alphatax"],
    title: "Copy clients",
    meta: ":00",
    info: alphaTableInfo,
  }),
  chip({
    id: "dag-alpha-b",
    x: 316,
    y: 452,
    w: 188,
    h: 32,
    lanes: ["alphatax"],
    title: "Copy tax returns",
    meta: ":20",
    info: alphaTableInfo,
  }),
  chip({
    id: "dag-alpha-c",
    x: 316,
    y: 492,
    w: 188,
    h: 32,
    lanes: ["alphatax"],
    title: "Copy facts",
    meta: ":40",
    info: alphaTableInfo,
  }),
  card({
    id: "gcs-raw",
    x: 566,
    y: 192,
    w: 140,
    h: 72,
    lanes: ["paycircle"],
    logo: "cloud-storage",
    logoSize: 26,
    title: "Cloud Storage",
    titleSize: 12.5,
    sub: "Raw landing",
    lines: ["JSON responses"],
    info: {
      kicker: "Cloud Storage",
      title: "Raw landing files",
      body: "Each raw API response is saved untouched as a JSON file before anything is loaded into BigQuery.",
    },
  }),
  card({
    id: "gcs-parquet",
    x: 566,
    y: 432,
    w: 140,
    h: 72,
    lanes: ["alphatax"],
    logo: "cloud-storage",
    logoSize: 26,
    title: "Cloud Storage",
    titleSize: 12.5,
    sub: "Raw landing",
    lines: ["Parquet table copies"],
    info: {
      kicker: "Cloud Storage",
      title: "Parquet table copies",
      body: "The entire contents of each Alphatax table land in Cloud Storage as Parquet before a BigQuery load job picks them up.",
    },
  }),
  step({
    id: "step-duckdb",
    x: 756,
    logo: "duckdb",
    lines: ["Wrap JSON", "with DuckDB"],
    info: {
      kicker: "ingest_data · step 1",
      title: "Wrap items with DuckDB",
      body: "Each item is kept intact in a JSON column. DuckDB adds metadata to every row, such as an ID and the crawl date.",
    },
  }),
  step({
    id: "step-parquet",
    x: 844,
    logo: "parquet",
    lines: ["Parquet", "in GCS"],
    info: {
      kicker: "ingest_data · step 2",
      title: "Intermediate Parquet",
      body: "DuckDB saves the result as an intermediate Parquet file in Cloud Storage.",
    },
  }),
  step({
    id: "step-temp",
    x: 932,
    logo: "bigquery",
    lines: ["Load temp", "table"],
    info: {
      kicker: "ingest_data · step 3",
      title: "Temporary table",
      body: "The Parquet file is loaded into a temporary BigQuery table, ready to compare with the canonical table.",
    },
  }),
  step({
    id: "step-diff",
    x: 1020,
    glyph: "#",
    lines: ["Compare", "differences"],
    info: {
      kicker: "ingest_data · step 4",
      title: "Compare differences",
      body: "The temp table is compared with the canonical table using a hash of each item's JSON.",
      points: [
        "Changed items get their JSON and last-changed timestamp updated",
        "An event is published to Pub/Sub for each changed item",
        "The temp table is cleaned up afterwards",
      ],
    },
  }),
  card({
    id: "pubsub",
    x: 900,
    y: 345,
    w: 150,
    h: 54,
    lanes: ["paycircle"],
    logo: "pubsub",
    logoSize: 26,
    title: "Pub/Sub",
    titleSize: 13,
    sub: "Change events",
    accent: colors.event,
    tint: "#eef4ff",
    info: {
      kicker: "Messaging",
      title: "Pub/Sub change events",
      body: "An event is published for every item whose content changed, so other processes can react to changes instead of polling for them.",
      points: [
        "Every event is sunk into the events_log table in BigQuery",
        "Events are also sunk into a Cloud Storage bucket as a full audit log",
        "A company's workflow stage changing to submitted triggers the pay run crawl",
      ],
    },
  }),
  {
    id: "network",
    layer: "leaf",
    x: 242,
    y: 676,
    w: 40,
    h: 40,
    lanes: ["cch"],
    accent: laneColor.cch,
    tint: laneTint.cch,
    label: "Private network",
    info: {
      kicker: "Networking",
      title: "Private network to Azure",
      body: "Private networking from Google Cloud to Azure, where the CCH SQL Server is hosted. Datastream connects to the database privately, so it never has to be exposed to the public internet.",
    },
    markup: `<circle class="card-bg" cx="262" cy="696" r="20" />
      ${logo("cloud-vpn", 250, 684, 24)}
      <text class="t-meta t-halo" x="262" y="731" text-anchor="middle">Private</text>
      <text class="t-meta t-halo" x="262" y="743" text-anchor="middle">network</text>`,
  },
  card({
    id: "datastream",
    x: 300,
    y: 656,
    w: 220,
    h: 80,
    lanes: ["cch"],
    logo: "datastream",
    title: "Datastream",
    titleSize: 14,
    sub: "Change data capture",
    lines: ["Real time · ~9 s average delay"],
    info: {
      kicker: "Replication",
      title: "Google Datastream",
      body: "Transfers changes from SQL Server to BigQuery in real time, with an average delay of about 9 seconds.",
    },
  }),
  {
    id: "cdc-attempt",
    layer: "leaf",
    x: 248,
    y: 571,
    w: 24,
    h: 24,
    lanes: ["alphatax"],
    accent: colors.fail,
    tint: "#fef2f2",
    label: "Why not CDC for Alphatax?",
    info: {
      kicker: "Ruled out",
      title: "Why not CDC for Alphatax?",
      body: "Change data capture with Datastream was tried first. The very large binary values hit server limits, which affected operational use of the database, so any CDC-based replication was ruled out in favour of scheduled full copies.",
    },
    markup: "",
  },

  /* BigQuery contents */
  dataset({
    id: "ds-paycircle",
    y: 212,
    h: 122,
    lanes: ["paycircle"],
    name: "paycircle_raw",
    info: {
      kicker: "BigQuery dataset",
      title: "PayCircle raw tables",
      body: "Stores the raw JSON representation of data from PayCircle.",
    },
  }),
  row("row-companies", 240, "paycircle", "companies", {
    kicker: "BigQuery table · PayCircle",
    title: "companies",
    body: "The full list of client companies in PayCircle.",
  }),
  row("row-payruns", 270, "paycircle", "pay_runs", {
    kicker: "BigQuery table · PayCircle",
    title: "pay_runs",
    body: "Final pay run details for each submitted pay period.",
  }),
  row("row-events", 300, "paycircle", "events_log", {
    kicker: "BigQuery table · PayCircle",
    title: "events_log",
    body: "Every change event published to Pub/Sub, sunk straight into BigQuery. The pay run crawl picks up submitted companies from here in batches.",
  }),
  dataset({
    id: "ds-alphatax",
    y: 412,
    h: 122,
    lanes: ["alphatax"],
    name: "alphatax",
    info: {
      kicker: "BigQuery dataset",
      title: "Alphatax tables",
      body: "A copy of each Alphatax table, reloaded in full on its own staggered schedule.",
    },
  }),
  row("row-alpha-a", 440, "alphatax", "clients", alphaRowInfo),
  row("row-alpha-b", 470, "alphatax", "tax_returns", alphaRowInfo),
  row("row-alpha-c", 500, "alphatax", "facts", alphaRowInfo),
  dataset({
    id: "ds-cch-raw",
    y: 592,
    h: 62,
    lanes: ["cch"],
    name: "cch_raw",
    lines: ["Replicated tables, kept live"],
    info: {
      kicker: "BigQuery dataset",
      title: "Raw CCH tables",
      body: "Raw tables kept in sync with SQL Server by Datastream. They aren't queried directly: dbt models them first.",
    },
  }),
  chip({
    id: "dbt",
    x: 1211,
    y: 671,
    w: 100,
    h: 26,
    lanes: ["cch"],
    logo: "dbt",
    title: "dbt models",
    accent: colors.dbt,
    tint: "#fff4f1",
    info: {
      kicker: "Transformation",
      title: "dbt",
      body: "The raw replicated tables go through dbt modelling before they're used in BigQuery, producing clean, tested models for reporting.",
    },
  }),
  dataset({
    id: "ds-cch",
    y: 712,
    h: 86,
    lanes: ["cch"],
    name: "practice",
    lines: ["Clients · jobs · time · WIP", "Bills · debt · cash receipts"],
    info: {
      kicker: "BigQuery dataset",
      title: "Modelled practice data",
      body: "Clients, jobs and assignments, time booked, work in progress, bills, debt and cash receipts, modelled with dbt and ready for reporting.",
    },
  }),
];

const edges: EdgeSpec[] = [
  /* PayCircle */
  {
    id: "pc-companies",
    d: "M 230 228 L 316 228",
    lanes: ["paycircle"],
    color: laneColor.paycircle,
  },
  { id: "pc-payruns", d: "M 230 278 L 316 278", lanes: ["paycircle"], color: laneColor.paycircle },
  {
    id: "secret",
    d: "M 410 120 L 410 150",
    lanes: ["paycircle", "alphatax"],
    color: colors.key,
    style: "key",
  },
  {
    id: "companies-gcs",
    d: "M 504 228 L 566 228",
    lanes: ["paycircle"],
    color: laneColor.paycircle,
  },
  {
    id: "payruns-gcs",
    d: "M 504 278 C 535 278 535 246 566 246",
    lanes: ["paycircle"],
    color: laneColor.paycircle,
  },
  {
    id: "gcs-ingest",
    d: "M 706 228 C 731 228 731 266 756 266",
    lanes: ["paycircle"],
    color: laneColor.paycircle,
  },
  { id: "step-1-2", d: "M 822 266 L 844 266", lanes: ["paycircle"], color: laneColor.paycircle },
  { id: "step-2-3", d: "M 910 266 L 932 266", lanes: ["paycircle"], color: laneColor.paycircle },
  { id: "step-3-4", d: "M 998 266 L 1020 266", lanes: ["paycircle"], color: laneColor.paycircle },
  {
    id: "diff-companies",
    d: "M 1086 258 C 1125 258 1125 252 1164 252",
    lanes: ["paycircle"],
    color: laneColor.paycircle,
  },
  {
    id: "diff-payruns",
    d: "M 1086 274 C 1125 274 1125 282 1164 282",
    lanes: ["paycircle"],
    color: laneColor.paycircle,
  },
  { id: "diff-pubsub", d: "M 1036 310 L 1036 345", lanes: ["paycircle"], color: colors.event },
  {
    id: "events-sink",
    d: "M 1050 372 C 1107 372 1107 312 1164 312",
    lanes: ["paycircle"],
    color: colors.event,
  },
  { id: "fan-1", d: "M 1050 372 L 1100 372", lanes: ["paycircle"], color: colors.event },
  {
    id: "fan-2",
    d: "M 1050 372 C 1072 372 1078 391 1100 391",
    lanes: ["paycircle"],
    color: colors.event,
  },
  {
    id: "trigger",
    d: "M 900 372 L 432 372 Q 420 372 420 360 L 420 294",
    lanes: ["paycircle"],
    color: colors.trigger,
    label: "workflow stage → submitted",
    labelAt: 0.48,
  },

  /* Alphatax */
  { id: "alpha-a", d: "M 230 428 L 316 428", lanes: ["alphatax"], color: laneColor.alphatax },
  { id: "alpha-b", d: "M 230 468 L 316 468", lanes: ["alphatax"], color: laneColor.alphatax },
  { id: "alpha-c", d: "M 230 508 L 316 508", lanes: ["alphatax"], color: laneColor.alphatax },
  {
    id: "chip-a-gcs",
    d: "M 504 428 C 535 428 535 456 566 456",
    lanes: ["alphatax"],
    color: laneColor.alphatax,
  },
  { id: "chip-b-gcs", d: "M 504 468 L 566 468", lanes: ["alphatax"], color: laneColor.alphatax },
  {
    id: "chip-c-gcs",
    d: "M 504 508 C 535 508 535 480 566 480",
    lanes: ["alphatax"],
    color: laneColor.alphatax,
  },
  {
    id: "gcs-a",
    d: "M 706 456 C 940 456 940 452 1164 452",
    lanes: ["alphatax"],
    color: laneColor.alphatax,
  },
  {
    id: "gcs-b",
    d: "M 706 468 C 940 468 940 482 1164 482",
    lanes: ["alphatax"],
    color: laneColor.alphatax,
    label: "BigQuery load job · full refresh",
    labelAt: 0.5,
  },
  {
    id: "gcs-c",
    d: "M 706 480 C 940 480 940 512 1164 512",
    lanes: ["alphatax"],
    color: laneColor.alphatax,
  },
  {
    id: "ghost",
    d: "M 130 530 C 130 600 400 590 410 656",
    lanes: ["alphatax"],
    color: colors.fail,
    style: "ghost",
  },

  /* CCH */
  { id: "cch-ds", d: "M 226 696 L 300 696", lanes: ["cch"], color: laneColor.cch },
  {
    id: "ds-raw",
    d: "M 520 696 C 840 696 880 623 1164 623",
    lanes: ["cch"],
    color: laneColor.cch,
    label: "real-time CDC · ~9 s",
    labelAt: 0.3,
  },
  { id: "raw-models", d: "M 1261 654 L 1261 712", lanes: ["cch"], color: colors.dbt },
];

/* ---------- Rendering ---------- */

const pathEls = new Map<string, { el: SVGPathElement; len: number; lanes: Lane[] }>();
const nodeEls = new Map<string, SVGGElement>();
const nodeSpecs = new Map<string, NodeSpec>();
let packetLayer: SVGGElement;

function renderDiagram(svg: SVGSVGElement): void {
  const symbols = Object.keys(logoSymbols)
    .map((key) => logoSymbols[key as LogoId])
    .join("");

  const edgeMarkup = edges
    .map(
      (
        e,
      ) => `<g class="edge edge-${e.style ?? "flow"}" data-lanes="${e.lanes.join(" ")}" style="--lane:${e.color}">
        <path class="edge-base" id="edge-${e.id}" d="${e.d}" />
        ${e.style === "ghost" ? "" : `<path class="edge-flow" d="${e.d}" />`}
      </g>`,
    )
    .join("");

  const nodeMarkup = (layer: NodeSpec["layer"]): string =>
    nodes
      .filter((n) => n.layer === layer)
      .map(
        (n) => `<g class="node node-${layer}" id="node-${n.id}" data-node="${n.id}"
          data-lanes="${n.lanes.join(" ")}" style="--lane:${n.accent};--lane-tint:${n.tint}"
          tabindex="0" role="button" aria-label="${esc(n.label)}">${n.markup}</g>`,
      )
      .join("");

  svg.innerHTML = `
    <defs>
      ${symbols}
      <pattern id="dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="1" fill="#e2e8f0" />
      </pattern>
      <linearGradient id="bq-gradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#eef4ff" />
        <stop offset="1" stop-color="#f8fbff" />
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#dot-grid)" />

    <g class="regions" aria-hidden="true">
      <text class="t-region" x="30" y="53">Source systems</text>
      <rect class="region-gcp" x="262" y="20" width="1124" height="804" rx="20" />
      ${logo("google-cloud", 282, 35, 26)}
      <text class="t-region" x="316" y="53">Google Cloud</text>
      <rect class="region-azure" x="16" y="606" width="228" height="196" rx="16" />
      ${logo("azure", 30, 617, 18)}
      <text class="t-region-small" x="54" y="631">Microsoft Azure</text>
    </g>

    <g class="containers">${nodeMarkup("container")}</g>
    <g class="edges" aria-hidden="true">${edgeMarkup}</g>
    <g class="packets" aria-hidden="true"></g>
    <g class="labels" aria-hidden="true"></g>
    <g class="leaves">${nodeMarkup("leaf")}</g>
  `;

  edges.forEach((e) => {
    const el = svg.querySelector<SVGPathElement>(`#edge-${e.id}`)!;
    pathEls.set(e.id, { el, len: el.getTotalLength(), lanes: e.lanes });
  });
  nodes.forEach((n) => {
    nodeEls.set(n.id, svg.querySelector<SVGGElement>(`#node-${n.id}`)!);
    nodeSpecs.set(n.id, n);
  });
  packetLayer = svg.querySelector<SVGGElement>(".packets")!;

  renderLabels(svg.querySelector<SVGGElement>(".labels")!);
  renderGhostMarker();
}

function renderLabels(layer: SVGGElement): void {
  const markup = edges
    .filter((e) => e.label)
    .map((e) => {
      const { el, len } = pathEls.get(e.id)!;
      const pt = el.getPointAtLength(len * (e.labelAt ?? 0.5));
      const w = e.label!.length * 5.6 + 20;
      return `<g transform="translate(${pt.x} ${pt.y})" data-lanes="${e.lanes.join(" ")}" style="--lane:${e.color}">
        <rect class="edge-label-bg" x="${-w / 2}" y="-10" width="${w}" height="20" rx="10" />
        <text class="t-edge-label" y="3.5" text-anchor="middle">${esc(e.label!)}</text>
      </g>`;
    })
    .join("");

  const fanEnds = [372, 391]
    .map((y) => `<circle cx="1103" cy="${y}" r="3.5" fill="${colors.event}" opacity="0.6" />`)
    .join("");
  layer.innerHTML = `${markup}
    <g data-lanes="paycircle">
      ${fanEnds}
      <text class="t-meta" x="1103" y="412" text-anchor="middle">Subscribers</text>
    </g>`;
}

// How far along the ghost edge the failed CDC attempt stops
const GHOST_AT = 0.62;

function renderGhostMarker(): void {
  const { el, len } = pathEls.get("ghost")!;
  const pt = el.getPointAtLength(len * GHOST_AT);
  const spec = nodeSpecs.get("cdc-attempt")!;
  spec.x = pt.x - 12;
  spec.y = pt.y - 12;
  nodeEls.get("cdc-attempt")!.innerHTML = `
    <circle class="ghost-marker" cx="${pt.x}" cy="${pt.y}" r="11" />
    <path class="ghost-cross" d="M ${pt.x - 4} ${pt.y - 4} L ${pt.x + 4} ${pt.y + 4} M ${pt.x + 4} ${pt.y - 4} L ${pt.x - 4} ${pt.y + 4}" />
    <text class="t-ghost" x="${pt.x + 14}" y="${pt.y - 24}">CDC tried, ruled out</text>
    <text class="t-ghost-sub" x="${pt.x + 14}" y="${pt.y - 11}">too heavy on the database</text>`;
}

/* ---------- Animation primitives ---------- */

type PacketKind = "dot" | "doc" | "block" | "key";

type TravelOpts = {
  kind?: PacketKind;
  color?: string;
  reverse?: boolean;
  duration?: number;
  until?: number;
  keep?: boolean;
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    createTimer({ duration: ms, onComplete: () => resolve() });
  });
}

function createPacket(kind: PacketKind, color: string): SVGGElement {
  const g = document.createElementNS(SVG_NS, "g");
  g.classList.add("packet");
  const shapes: Record<PacketKind, string> = {
    dot: `<circle r="8" fill="${color}" opacity="0.16" /><circle r="3.8" fill="${color}" />`,
    doc: `<circle r="10" fill="${color}" opacity="0.14" />
      <path d="M -4.5 -6 H 2 L 5 -3 V 6 H -4.5 Z" fill="#fff" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M -2 -1 H 2.5 M -2 2 H 2.5" stroke="${color}" stroke-width="1.2" />`,
    block: `<rect x="-11" y="-11" width="22" height="22" rx="7" fill="${color}" opacity="0.14" />
      <rect x="-6" y="-6" width="12" height="12" rx="3" fill="${color}" />
      <path d="M -6 -1.5 H 6 M -1.5 -1.5 V 6" stroke="#fff" stroke-width="1.2" opacity="0.85" />`,
    key: `<circle r="9" fill="${color}" opacity="0.16" />
      <circle cx="-2" cy="0" r="3" fill="none" stroke="${color}" stroke-width="1.8" />
      <path d="M 1 0 H 6 M 4.5 0 V 2.5" stroke="${color}" stroke-width="1.8" stroke-linecap="round" />`,
  };
  g.innerHTML = `<g class="packet-body">${shapes[kind]}</g>`;
  return g;
}

function travel(edgeId: string, opts: TravelOpts = {}): Promise<SVGGElement> {
  const edge = pathEls.get(edgeId)!;
  const spec = edges.find((e) => e.id === edgeId)!;
  const packet = createPacket(opts.kind ?? "dot", opts.color ?? spec.color);
  packet.dataset.lanes = edge.lanes.join(" ");
  applyDim(packet);
  packetLayer.appendChild(packet);

  const until = opts.until ?? 1;
  const state = { t: opts.reverse ? 1 : 0 };
  const target = opts.reverse ? 1 - until : until;
  const place = (): void => {
    const pt = edge.el.getPointAtLength(state.t * edge.len);
    packet.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
  };
  place();

  return new Promise((resolve) => {
    animate(state, {
      t: target,
      duration: opts.duration ?? Math.max(420, edge.len * until * 4.2),
      ease: "inOutSine",
      onUpdate: place,
      onComplete: () => {
        if (!opts.keep) packet.remove();
        resolve(packet);
      },
    });
  });
}

async function burst(edgeId: string, count: number, gap: number, opts: TravelOpts = {}) {
  const trips: Promise<SVGGElement>[] = [];
  for (let i = 0; i < count; i++) {
    trips.push(travel(edgeId, opts));
    if (i < count - 1) await wait(gap);
  }
  await Promise.all(trips);
}

function pulse(nodeId: string, ms = 900): void {
  const el = nodeEls.get(nodeId);
  if (!el) return;
  const active = Number(el.dataset.pulses ?? 0) + 1;
  el.dataset.pulses = String(active);
  el.classList.add("is-active");
  createTimer({
    duration: ms,
    onComplete: () => {
      const left = Number(el.dataset.pulses ?? 1) - 1;
      el.dataset.pulses = String(left);
      if (left <= 0) el.classList.remove("is-active");
    },
  });
}

/* ---------- Pipeline stories ---------- */

async function ingestData(table: "companies" | "payruns", triggersPayRun: boolean) {
  pulse("ingest", 3600);
  await travel("gcs-ingest", { kind: "doc" });
  pulse("step-duckdb");
  await travel("step-1-2", { kind: "doc", duration: 520 });
  pulse("step-parquet");
  await travel("step-2-3", { kind: "doc", duration: 520 });
  pulse("step-temp");
  await travel("step-3-4", { kind: "doc", duration: 520 });
  pulse("step-diff", 1400);
  await wait(350);

  const changed = utils.random(2, 4);
  const toTable = burst(`diff-${table}`, changed, 160).then(() => {
    pulse(`row-${table}`, 1100);
    pulse("ds-paycircle", 1100);
  });
  const toEvents = burst("diff-pubsub", changed, 160, { color: colors.event }).then(async () => {
    pulse("pubsub");
    const fans = ["fan-1", "fan-2"].map((id) => travel(id, { duration: 650 }));
    fans.push(
      travel("events-sink", { duration: 900 }).then((packet) => {
        pulse("row-events", 1100);
        return packet;
      }),
    );
    // A submitted workflow stage arrives as a Pub/Sub event, which triggers the pay run crawl
    if (triggersPayRun) fans.push(travel("trigger", { color: colors.trigger, duration: 2600 }));
    await Promise.all(fans);
  });
  await Promise.all([toTable, toEvents]);
}

async function crawl(dag: "companies" | "payruns", responses: number) {
  pulse(`dag-${dag}`, 1400);
  await travel("secret", { kind: "key", duration: 650 });
  pulse(`dag-${dag}`, 3200);
  await travel(`pc-${dag}`, { reverse: true, duration: 620 });
  pulse("paycircle");
  await burst(`pc-${dag}`, responses, 110, { duration: 620 });
  await travel(`${dag}-gcs`, { kind: "doc", duration: 750 });
  pulse("gcs-raw", 1200);
}

async function payCircleLoop(): Promise<never> {
  for (let cycle = 0; ; cycle++) {
    const submitted = cycle % 2 === 1;
    await crawl("companies", 6);
    await ingestData("companies", submitted);
    if (submitted) {
      await crawl("payruns", 3);
      await ingestData("payruns", false);
    }
    await wait(utils.random(1400, 2200));
  }
}

const alphaTables = ["a", "b", "c"] as const;

async function alphataxLoop(): Promise<never> {
  await wait(1800);
  for (let cycle = 0; ; cycle++) {
    for (const table of alphaTables) {
      pulse(`dag-alpha-${table}`, 1200);
      await travel("secret", { kind: "key", duration: 650 });
      pulse(`dag-alpha-${table}`, 4200);
      await travel(`alpha-${table}`, { reverse: true, duration: 600 });
      pulse("alphatax", 1500);
      await burst(`alpha-${table}`, 3, 260, { kind: "block", duration: 1100 });
      await travel(`chip-${table}-gcs`, { kind: "doc", duration: 750 });
      pulse("gcs-parquet", 1200);
      await travel(`gcs-${table}`, { kind: "block", duration: 2200 });
      pulse(`row-alpha-${table}`, 1400);
      pulse("ds-alphatax", 1400);
      await wait(1600);
    }
    if (cycle % 2 === 0) await cdcAttempt();
    await wait(2400);
  }
}

async function cdcAttempt() {
  const packet = await travel("ghost", {
    kind: "block",
    color: colors.fail,
    until: GHOST_AT,
    duration: 1500,
    keep: true,
  });
  pulse("cdc-attempt", 1400);
  const body = packet.querySelector(".packet-body")!;
  await new Promise<void>((resolve) => {
    animate(body, {
      scale: [1, 1.9],
      opacity: [1, 0],
      duration: 650,
      ease: "outQuad",
      onComplete: () => resolve(),
    });
  });
  packet.remove();
}

function cchStream(): void {
  const send = async () => {
    await travel("cch-ds", { duration: 650 });
    pulse("datastream", 500);
    await travel("ds-raw", { duration: 2300 });
    pulse("ds-cch-raw", 500);
  };
  const tick = () => {
    send();
    createTimer({ duration: utils.random(450, 1100), onComplete: tick });
  };
  tick();
}

async function dbtLoop(): Promise<never> {
  await wait(3000);
  for (;;) {
    pulse("dbt", 2200);
    await burst("raw-models", 4, 200, { color: colors.dbt, duration: 700 });
    pulse("ds-cch", 1200);
    await wait(utils.random(5000, 7000));
  }
}

/* ---------- Interaction ---------- */

let focusLanes: Lane[] | null = null;

function applyDim(el: Element): void {
  const lanes = (el.getAttribute("data-lanes") ?? "").split(" ") as Lane[];
  const dim = focusLanes !== null && !lanes.some((lane) => focusLanes!.includes(lane));
  el.classList.toggle("is-dim", dim);
}

function setFocus(svg: SVGSVGElement, lanes: Lane[] | null): void {
  focusLanes = lanes;
  svg.querySelectorAll("[data-lanes]").forEach(applyDim);
}

function initInteraction(svg: SVGSVGElement, stage: HTMLElement, popover: HTMLElement): void {
  let pinned: string | null = null;
  let shown: string | null = null;
  let pressedLane: Lane | null = null;
  const restingFocus = (): Lane[] | null => (pressedLane ? [pressedLane] : null);

  const show = (id: string): void => {
    const spec = nodeSpecs.get(id)!;
    const { info } = spec;
    shown = id;
    popover.style.setProperty("--lane", spec.accent);
    popover.innerHTML = `
      <p class="popover-kicker">${esc(info.kicker)}</p>
      <h3 class="popover-title">${esc(info.title)}</h3>
      <p class="popover-body">${esc(info.body)}</p>
      ${info.points ? `<ul>${info.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      ${pinned ? `<button type="button" class="popover-close" aria-label="Close">×</button>` : ""}`;
    popover.hidden = false;

    const scale = stage.clientWidth / W;
    const pw = popover.offsetWidth;
    const ph = popover.offsetHeight;
    const gap = 12;
    const right = (spec.x + spec.w) * scale + gap;
    const left = spec.x * scale - gap - pw;
    let x = spec.x + spec.w / 2 < W * 0.55 ? right : left;
    if (x + pw > stage.clientWidth - 8) x = left;
    if (x < 8) x = Math.min(right, stage.clientWidth - pw - 8);
    const y = Math.min(Math.max(8, spec.y * scale - 6), stage.clientHeight - ph - 8);
    popover.style.left = `${x}px`;
    popover.style.top = `${y}px`;

    nodeEls.forEach((el, key) => el.classList.toggle("is-selected", key === id));
    setFocus(svg, spec.lanes);
  };

  const hide = (): void => {
    shown = null;
    popover.hidden = true;
    nodeEls.forEach((el) => el.classList.remove("is-selected"));
    setFocus(svg, restingFocus());
  };

  const nodeFrom = (target: EventTarget | null): string | null => {
    const el = target instanceof Element ? target.closest<SVGGElement>("[data-node]") : null;
    return el ? el.dataset.node! : null;
  };

  svg.addEventListener("pointerover", (event) => {
    if (pinned || event.pointerType === "touch") return;
    const id = nodeFrom(event.target);
    if (id && id !== shown) show(id);
    if (!id && shown) hide();
  });
  svg.addEventListener("pointerleave", () => {
    if (!pinned) hide();
  });
  svg.addEventListener("click", (event) => {
    const id = nodeFrom(event.target);
    if (!id || id === pinned) {
      pinned = null;
      hide();
      return;
    }
    pinned = id;
    show(id);
  });
  svg.addEventListener("focusin", (event) => {
    const id = nodeFrom(event.target);
    if (id && !pinned) show(id);
  });
  svg.addEventListener("focusout", () => {
    if (!pinned) hide();
  });
  svg.addEventListener("keydown", (event) => {
    const id = nodeFrom(event.target);
    if ((event.key === "Enter" || event.key === " ") && id) {
      event.preventDefault();
      pinned = pinned === id ? null : id;
      show(id);
    }
  });
  popover.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest(".popover-close")) {
      pinned = null;
      hide();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && shown) {
      pinned = null;
      hide();
    }
  });
  document.addEventListener("click", (event) => {
    if (pinned && event.target instanceof Node && !stage.contains(event.target)) {
      pinned = null;
      hide();
    }
  });
  window.addEventListener("resize", () => {
    if (shown) show(shown);
  });

  const laneButtons = document.querySelectorAll<HTMLButtonElement>("[data-lane-focus]");
  laneButtons.forEach((button) => {
    const lane = button.dataset.laneFocus as Lane;
    const enter = (): void => {
      if (!pinned) setFocus(svg, [lane]);
    };
    const leave = (): void => {
      if (!pinned && !shown) setFocus(svg, restingFocus());
    };
    button.addEventListener("pointerenter", enter);
    button.addEventListener("focus", enter);
    button.addEventListener("pointerleave", leave);
    button.addEventListener("blur", leave);
    button.addEventListener("click", () => {
      pressedLane = pressedLane === lane ? null : lane;
      laneButtons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.laneFocus === pressedLane)),
      );
      pinned = null;
      hide();
    });
  });
}

/* ---------- Start ---------- */

function initPipelines(): void {
  const svg = document.querySelector<SVGSVGElement>("#pipeline-diagram");
  const stage = document.querySelector<HTMLElement>(".pipeline-stage");
  const popover = document.querySelector<HTMLElement>(".pipeline-popover");
  if (!svg || !stage || !popover) return;

  renderDiagram(svg);
  initInteraction(svg, stage, popover);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  payCircleLoop();
  alphataxLoop();
  cchStream();
  dbtLoop();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPipelines);
} else {
  initPipelines();
}
