# Pipelines built

## ingest_data task group

A re-usable task group called by most of the Airflow ingestion DAGs I built.
Takes as input a data file saved in GCS (JSON, CSV or Parquet).
Kept each item intact (no transformation at this stage, just put in a JSON column) and added metadata to each row, such as ID and date of crawl and used DuckDB to save as intermediate Parquet file in GCS.
Loaded the Parquet file into a temp table in BigQuery. Compared the temp table to the canonical table and produce diffs for items that had changed (measured by a different hash of the item JSON). For items in the diff, update the canonical item JSON value, update the last changed timestamp, and publish an event to Pub/Sub.
Then clean up the temp table.

All events published to Pub/Sub get sinked into a GCS bucket for full audit logging, and also a BigQuery table.
Events are all in cloudevents format, so the schemas of the tables are consistent and partitioned on `time`.

## PayCircle

Hourly crawl of complete list of client companies in PayCircle.
Airflow DAG to make HTTP request to API. API key from Google Secret Manager.
Raw response saved to a JSON file in GCS.
ingest_data task group used to load into BigQuery and produce events for companies with updates.
If the workflow stage on the company profile changed to submitted, then another dag would be triggered to crawl the final pay run details for that pay period. This is done by the event that lands in Pub/Sub then being sinked to BigQuery, and then the dag checks bigquery for any new events, and processes them in a batch rather than one by one, which is more efficient, since each payrun crawl goes through the whole ingest_data task group itself. But for visualisation purposes, its essentially the Pub/Sub event that triggers a crawl of a payrun.

## CCH practice management

Private networking from GCP to Azure where the SQL Server is hosted.
Google Datastream setup to transfer data in realtime from SQL Server to BigQuery, averaging a 9 second delay.
These were raw tables, which then went through dbt modeling before being used in BigQuery.
This data included: client list, jobs/assignments, financials like time booked, wip, bills, debt, cash receipts.

## Alphatax

A particularly challenging data source to ingest due to a legacy database structure.
The tables had no primary keys, and included columns which held large binary values of zipped data.
We tried CDC with Datastream, but the very large values caused it to hit server limits which affected operational usage of the database.
So Datastream (or any CDC based replication method) was out of the question.
We used an Airflow DAG on a schedule to copy the entire contents of each table to GCS in Parquet format and load that into BigQuery.
The schedules for each table where staggered to distribute load on the database.
The SQL Server credentials were stored in Google Secret Manager.
