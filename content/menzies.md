# Menzies projects

Amidst a busy year of consulting building out a data warehouse, these were some individual projects I worked on.

## IDV compliance report

Using Companies House data loaded into the data warehouse, I generated a compliance report showing any clients we act for which have not complied with Companies House identity verification requirements. Menzies has a policy to not file on behalf of companies or directors which are non-compliant.
This identified more than 1,000 individuals, who could then be contacted to be made aware of the requirements and how we could help them comply.
I also joined in the accounts deadlines for each company, and whether they use our accounts service line, so that we could flag potential issues early.

## Platform engineering

Advised on using Vercel and Supabase for internal app development. This architecture was then chosen by the team and used for all internal apps going forward.
I advised them to use Next.js, which no one else on the team had suggested, and that is now their chosen framework.

## PayCircle integration

Built an Airflow DAG and pipeline to fetch their payroll data from PayCircle, stage in Google Cloud Storage, and then load to BigQuery on a schedule.

## DayShape integration

Menzies wanted to introduce the Dayshape software for resourcing.
I built a pipeline to load their client, job and employee data into Dayshape on a recurring basis, to avoid manual data entry.
This integration brought together data from practice management software (CCH), HR (HiBob) and IT (Entra), which was well supported by the central warehouse I had built and would have been substantially more difficult to do directly from source systems.
