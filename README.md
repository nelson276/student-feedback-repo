# Student Feedback Portal — AWS Teaching Demo

> **Stack**: Node.js + Express → RDS MySQL → S3 → Athena  
> **Infra**: CloudFormation (EC2 + RDS + S3) + IAM Roles + Resource Groups

---

## Architecture

```
Browser  →  EC2 (Node.js :3000)  →  RDS MySQL (private subnet)
                                         ↓  /api/export
                                      S3 Bucket (CSV)
                                         ↓
                                   AWS Glue / Athena
```

---

## Phase 1 — Deploy Infrastructure (CloudFormation)

```bash
aws cloudformation deploy \
  --template-file cloudformation/stack.yaml \
  --stack-name student-feedback-stack \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides \
      DBPassword=YourStrongPass123 \
      KeyPairName=your-keypair-name
```

After deploy, grab the Outputs:
```bash
aws cloudformation describe-stacks \
  --stack-name student-feedback-stack \
  --query "Stacks[0].Outputs"
```

### Resource Group (tag-based)
In the AWS Console → Resource Groups → Create group:
- Tag key: `Project`, value: `StudentFeedback`
- This shows all your EC2 + RDS + S3 + IAM in one view

---

## Phase 2 — Deploy App to EC2

```bash
# 1. Copy project to EC2
scp -i your-key.pem -r . ec2-user@<EC2_IP>:~/app

# 2. SSH in
ssh -i your-key.pem ec2-user@<EC2_IP>

# 3. Set up environment (paste values from CF Outputs)
cd ~/app
cp .env.example .env
nano .env

# 4. Install and start
npm install
pm2 start index.js --name feedback-app
pm2 startup        # survive reboots
pm2 save
```

Visit: `http://<EC2_IP>:3000`

---

## Phase 3 — Export to S3

Click **"Export to S3"** in the UI — or via API:
```bash
curl -X POST http://localhost:3000/api/export
```

This creates a file at:
```
s3://student-feedback-data-<ACCOUNT_ID>/data/year=YYYY/month=MM/feedback_<ts>.csv
```

---

## Phase 4 — Athena Setup

1. Open Athena console → Query Editor
2. Set query results location: `s3://student-feedback-data-<ACCOUNT>/athena-results/`
3. Run the DDL (see UI Step 04 section or below):

```sql
CREATE EXTERNAL TABLE feedback_data (
  id           INT,
  name         STRING,
  email        STRING,
  course       STRING,
  rating       INT,
  comments     STRING,
  submitted_at STRING
)
ROW FORMAT DELIMITED
  FIELDS TERMINATED BY ','
STORED AS TEXTFILE
LOCATION 's3://student-feedback-data-<ACCOUNT>/data/'
TBLPROPERTIES ('skip.header.line.count'='1');
```

4. Now query it:
```sql
SELECT course, ROUND(AVG(rating),2) AS avg_rating
FROM feedback_data
GROUP BY course ORDER BY avg_rating DESC;
```

---

## Tear Down

```bash
# Empty the S3 bucket first (required before CF can delete it)
aws s3 rm s3://student-feedback-data-<ACCOUNT> --recursive

# Delete the whole stack
aws cloudformation delete-stack --stack-name student-feedback-stack
```

---

## Key Teaching Points

| Concept | Where it appears |
|---|---|
| Security Groups | RDS only accepts traffic from EC2's SG |
| IAM Roles | EC2 writes to S3 without any API keys |
| CloudFormation | All infra defined as code, deleteable in one command |
| Resource Groups | Tag-based view of all project resources |
| Connection Pooling | `mysql2` pool in `db.js` |
| IaC | Outputs auto-populate the config values |
| Data Lake pattern | S3 + Athena — query without a running DB |
